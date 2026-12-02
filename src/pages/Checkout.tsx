import { useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { Link, Navigate, useLocation } from 'react-router-dom'
import {
  Banknote,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  IdCard,
  Lock,
  Phone,
  ShieldCheck,
  Smartphone,
} from 'lucide-react'
import { createBooking } from '../api/bookings.api'
import { fallbackCarImage, getCarMedia } from '../data/carMedia'
import type { CheckoutDraft } from '../types'

type PaymentMethod = 'card' | 'wallet' | 'cash'
type FormField = 'phone' | 'license' | 'cardNumber' | 'expiry' | 'cvv'
type FormErrors = Partial<Record<FormField | 'agreement', string>>

interface CheckoutFormValues {
  phone: string
  license: string
  cardNumber: string
  expiry: string
  cvv: string
  agreed: boolean
}

const initialFormValues: CheckoutFormValues = {
  phone: '',
  license: '',
  cardNumber: '',
  expiry: '',
  cvv: '',
  agreed: false,
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isCheckoutDraft = (value: unknown): value is CheckoutDraft => {
  if (!isRecord(value) || !isRecord(value.car)) return false
  const car = value.car

  return typeof car.id === 'number'
    && typeof car.brand === 'string'
    && typeof car.model === 'string'
    && typeof car.category === 'string'
    && typeof car.transmission === 'string'
    && typeof car.year === 'number'
    && typeof car.daily_price === 'string'
    && Number.isFinite(Number(car.daily_price))
    && typeof car.currency === 'string'
    && typeof value.startDate === 'string'
    && typeof value.endDate === 'string'
    && typeof value.totalDays === 'number'
    && Number.isInteger(value.totalDays)
    && value.totalDays > 0
    && typeof value.totalPrice === 'number'
    && Number.isFinite(value.totalPrice)
}

const readCheckoutDraft = (locationState: unknown): CheckoutDraft | null => {
  if (isCheckoutDraft(locationState)) return locationState

  try {
    const storedDraft = sessionStorage.getItem('checkout_draft')
    if (!storedDraft) return null

    const parsedDraft: unknown = JSON.parse(storedDraft)
    if (isCheckoutDraft(parsedDraft)) return parsedDraft

    sessionStorage.removeItem('checkout_draft')
  } catch {
    return null
  }

  return null
}

const formatDate = (value: string) => {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  if (!year || !month || !day) return value

  return new Intl.DateTimeFormat('uk-UA', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, day))
}

const formatMoney = (value: number, currency: string) =>
  `${new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 2 }).format(value)} ${currency}`

const formatCardNumber = (value: string) =>
  value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ')

const formatExpiry = (value: string) => {
  const digits = value.replace(/\D/g, '').slice(0, 4)
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
}

const paymentOptions = [
  { value: 'card', title: 'Банківська картка', description: 'Visa / Mastercard', icon: CreditCard },
  { value: 'wallet', title: 'Apple Pay / Google Pay', description: 'Швидка оплата', icon: Smartphone },
  { value: 'cash', title: 'Оплата при отриманні', description: 'Карткою або готівкою', icon: Banknote },
] as const

function Checkout() {
  const location = useLocation()
  const draft = readCheckoutDraft(location.state)
  const [form, setForm] = useState(initialFormValues)
  const [errors, setErrors] = useState<FormErrors>({})
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card')
  const [submissionError, setSubmissionError] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [receiptNumber, setReceiptNumber] = useState('')

  if (!draft) return <Navigate replace to="/cars" />

  const dailyPrice = Number(draft.car.daily_price)
  const media = getCarMedia(draft.car)

  const updateTextField = (field: FormField, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
    setSubmissionError('')
  }

  const validateForm = (): FormErrors => {
    const nextErrors: FormErrors = {}
    const phoneDigits = form.phone.replace(/\D/g, '')

    if (!/^[+\d\s()-]+$/.test(form.phone) || phoneDigits.length < 10) {
      nextErrors.phone = 'Введіть коректний номер телефону щонайменше з 10 цифр.'
    }
    if (form.license.trim().length < 6) {
      nextErrors.license = 'Введіть номер посвідчення щонайменше з 6 символів.'
    }

    if (paymentMethod === 'card') {
      if (form.cardNumber.replace(/\D/g, '').length !== 16) {
        nextErrors.cardNumber = 'Номер картки має містити 16 цифр.'
      }

      const expiryMatch = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(form.expiry)
      if (!expiryMatch) {
        nextErrors.expiry = 'Введіть термін дії у форматі MM/YY.'
      } else {
        const month = Number(expiryMatch[1])
        const year = 2000 + Number(expiryMatch[2])
        const now = new Date()
        if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) {
          nextErrors.expiry = 'Термін дії картки завершився.'
        }
      }

      if (!/^\d{3}$/.test(form.cvv)) {
        nextErrors.cvv = 'CVV має містити 3 цифри.'
      }
    }

    if (!form.agreed) {
      nextErrors.agreement = 'Підтвердіть правильність даних та згоду з умовами оренди.'
    }

    return nextErrors
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validateForm()
    setErrors(nextErrors)
    setSubmissionError('')
    if (Object.values(nextErrors).some(Boolean)) return

    setIsProcessing(true)
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 1500))
      const booking = await createBooking({
        car_id: draft.car.id,
        start_date: draft.startDate,
        end_date: draft.endDate,
      })

      try {
        sessionStorage.removeItem('checkout_draft')
      } catch {
        setSubmissionError('Бронювання створено, але чернетку замовлення не вдалося очистити.')
      }
      setReceiptNumber(`#AR-${String(booking.id).padStart(6, '0')}`)
    } catch (error) {
      if (isAxiosError(error) && (error.response?.status === 409 || error.response?.status === 422)) {
        setSubmissionError('Автомобіль уже недоступний на ці дати. Перевірте дати або оберіть інше авто.')
      } else {
        setSubmissionError('Не вдалося створити бронювання. Перевірте дані та спробуйте ще раз.')
      }
    } finally {
      setIsProcessing(false)
    }
  }

  if (receiptNumber) {
    return (
      <main className="min-h-screen px-4 py-10 sm:py-14">
        <section className="mx-auto max-w-2xl rounded-3xl border border-emerald-100 bg-white p-6 text-center shadow-xl shadow-emerald-100/50 sm:p-10">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-11 w-11" />
          </span>
          <p className="mt-6 text-sm font-bold uppercase tracking-[0.16em] text-emerald-600">Успішно</p>
          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">Бронювання підтверджено</h1>
          <p className="mt-3 text-slate-500">Дякуємо! Деталі замовлення збережено.</p>
          {submissionError && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{submissionError}</p>}

          <div className="mt-7 rounded-2xl bg-slate-50 p-5 text-left">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Квитанція</p>
                <p className="mt-1 text-lg font-extrabold text-slate-900">{receiptNumber}</p>
              </div>
              <p className="text-right text-lg font-extrabold text-indigo-700">{formatMoney(draft.totalPrice, draft.car.currency)}</p>
            </div>
            <p className="pt-4 font-bold text-slate-900">{draft.car.brand} {draft.car.model} ({draft.car.year})</p>
            <p className="mt-1 text-sm text-slate-600">{formatDate(draft.startDate)} — {formatDate(draft.endDate)} · {draft.totalDays} дн.</p>
          </div>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white shadow-md shadow-indigo-100 transition hover:bg-indigo-700" to="/bookings">
              Мої бронювання
            </Link>
            <Link className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-700 transition hover:bg-slate-50" to="/cars">
              Повернутися в каталог
            </Link>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="min-h-screen px-4 py-8 sm:py-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-indigo-600">AutoRent</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Оформлення замовлення</h1>
          <p className="mt-2 text-slate-500">Заповніть контактні дані та оберіть зручний спосіб оплати.</p>
        </header>

        <div className="grid items-start gap-8 lg:grid-cols-12">
          <section className="lg:col-span-7">
            <form className="space-y-7 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-8" noValidate onSubmit={(event) => void handleSubmit(event)}>
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Контактні дані</h2>
                <p className="mt-1 text-sm text-slate-500">Вкажіть дані, необхідні для оформлення оренди.</p>
                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <label className="block text-sm font-semibold text-slate-700" htmlFor="checkout-phone">
                    Контактний номер телефону
                    <span className="relative mt-2 block">
                      <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        autoComplete="tel"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                        disabled={isProcessing}
                        id="checkout-phone"
                        onChange={(event) => updateTextField('phone', event.target.value)}
                        placeholder="+380 (XX) XXX-XX-XX"
                        type="tel"
                        value={form.phone}
                      />
                    </span>
                    {errors.phone && <span className="mt-1 block text-xs font-medium text-rose-600">{errors.phone}</span>}
                  </label>

                  <label className="block text-sm font-semibold text-slate-700" htmlFor="checkout-license">
                    Посвідчення водія
                    <span className="relative mt-2 block">
                      <IdCard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        autoComplete="off"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                        disabled={isProcessing}
                        id="checkout-license"
                        onChange={(event) => updateTextField('license', event.target.value)}
                        placeholder="Напр. BXT 123456"
                        type="text"
                        value={form.license}
                      />
                    </span>
                    {errors.license && <span className="mt-1 block text-xs font-medium text-rose-600">{errors.license}</span>}
                  </label>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-6">
                <h2 className="text-xl font-extrabold text-slate-900">Спосіб оплати</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {paymentOptions.map(({ value, title, description, icon: Icon }) => (
                    <button
                      aria-pressed={paymentMethod === value}
                      className={`rounded-2xl border p-4 text-left transition ${
                        paymentMethod === value
                          ? 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-100'
                          : 'border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50'
                      }`}
                      disabled={isProcessing}
                      key={value}
                      onClick={() => {
                        setPaymentMethod(value)
                        setSubmissionError('')
                      }}
                      type="button"
                    >
                      <Icon className={`h-5 w-5 ${paymentMethod === value ? 'text-indigo-600' : 'text-slate-500'}`} />
                      <span className="mt-3 block text-sm font-bold text-slate-800">{title}</span>
                      <span className="mt-1 block text-xs text-slate-500">{description}</span>
                    </button>
                  ))}
                </div>

                <div className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  paymentMethod === 'card'
                    ? 'mt-5 max-h-[500px] opacity-100'
                    : 'max-h-0 opacity-0'
                }`}>
                  {paymentMethod === 'card' && (
                    <div className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                      <label className="block text-sm font-semibold text-slate-700 sm:col-span-2" htmlFor="checkout-card-number">
                        Номер картки
                        <span className="relative mt-2 block">
                          <CreditCard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            autoComplete="cc-number"
                            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                            disabled={isProcessing}
                            id="checkout-card-number"
                            inputMode="numeric"
                            maxLength={19}
                            onChange={(event) => updateTextField('cardNumber', formatCardNumber(event.target.value))}
                            placeholder="0000 0000 0000 0000"
                            type="text"
                            value={form.cardNumber}
                          />
                        </span>
                        {errors.cardNumber && <span className="mt-1 block text-xs font-medium text-rose-600">{errors.cardNumber}</span>}
                      </label>

                      <label className="block text-sm font-semibold text-slate-700" htmlFor="checkout-expiry">
                        Термін дії
                        <input
                          autoComplete="cc-exp"
                          className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                          disabled={isProcessing}
                          id="checkout-expiry"
                          inputMode="numeric"
                          maxLength={5}
                          onChange={(event) => updateTextField('expiry', formatExpiry(event.target.value))}
                          placeholder="MM/YY"
                          type="text"
                          value={form.expiry}
                        />
                        {errors.expiry && <span className="mt-1 block text-xs font-medium text-rose-600">{errors.expiry}</span>}
                      </label>

                      <label className="block text-sm font-semibold text-slate-700" htmlFor="checkout-cvv">
                        CVV
                        <input
                          autoComplete="cc-csc"
                          className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                          disabled={isProcessing}
                          id="checkout-cvv"
                          inputMode="numeric"
                          maxLength={3}
                          onChange={(event) => updateTextField('cvv', event.target.value.replace(/\D/g, '').slice(0, 3))}
                          placeholder="123"
                          type="password"
                          value={form.cvv}
                        />
                        {errors.cvv && <span className="mt-1 block text-xs font-medium text-rose-600">{errors.cvv}</span>}
                      </label>
                    </div>
                  )}
                </div>
                {paymentMethod === 'wallet' && (
                  <div className="mt-5 flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 text-sm leading-6 text-indigo-900">
                    <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                    Оплату буде підтверджено в один клік після перевірки даних замовлення.
                  </div>
                )}
                {paymentMethod === 'cash' && (
                  <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-100 bg-amber-50/70 p-4 text-sm leading-6 text-amber-900">
                    <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                    Оплатіть карткою або готівкою під час отримання автомобіля.
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 pt-6">
                <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-slate-600" htmlFor="checkout-agreement">
                  <input
                    checked={form.agreed}
                    className="mt-1 h-4 w-4 shrink-0 accent-indigo-600"
                    disabled={isProcessing}
                    id="checkout-agreement"
                    onChange={(event) => {
                      setForm((current) => ({ ...current, agreed: event.target.checked }))
                      setErrors((current) => ({ ...current, agreement: '' }))
                    }}
                    type="checkbox"
                  />
                  <span>Я підтверджую правильність даних і погоджуюся з умовами оренди автомобіля</span>
                </label>
                {errors.agreement && <p className="ml-7 mt-1 text-xs font-medium text-rose-600">{errors.agreement}</p>}
              </div>

              {submissionError && !receiptNumber && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-700">
                  {submissionError}
                </p>
              )}
              {isProcessing && (
                <p aria-live="polite" className="flex items-center gap-3 rounded-xl bg-indigo-50 p-4 text-sm font-semibold text-indigo-700">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
                  Перевірка даних та обробка платежу...
                </p>
              )}
              <button
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-4 font-bold text-white shadow-md shadow-indigo-100 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isProcessing}
                type="submit"
              >
                {paymentMethod === 'cash' ? <ShieldCheck className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                {isProcessing
                  ? 'Обробка...'
                  : paymentMethod === 'cash'
                    ? 'Підтвердити бронювання'
                    : `Оплатити та підтвердити (${formatMoney(draft.totalPrice, draft.car.currency)})`}
              </button>
              <p className="text-center text-xs text-slate-400">Дані картки використовуються лише для симуляції оплати та не зберігаються.</p>
            </form>
          </section>

          <aside className="h-fit lg:sticky lg:top-24 lg:col-span-5">
            <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl shadow-slate-200/40">
              <img
                alt={`${draft.car.brand} ${draft.car.model}`}
                className="h-56 w-full object-cover"
                onError={(event) => {
                  event.currentTarget.onerror = null
                  event.currentTarget.src = fallbackCarImage
                }}
                src={media.imageUrl}
              />
              <div className="p-5 sm:p-6">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold capitalize text-indigo-700">{draft.car.category}</span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">{draft.car.transmission}</span>
                </div>
                <h2 className="mt-4 text-2xl font-extrabold text-slate-900">{draft.car.brand} {draft.car.model}</h2>
                <p className="mt-1 text-sm text-slate-500">{draft.car.year}</p>

                <div className="mt-5 rounded-2xl bg-slate-50 p-4">
                  <div className="flex items-start gap-3">
                    <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                    <div>
                      <p className="text-sm font-bold text-slate-800">{formatDate(draft.startDate)} — {formatDate(draft.endDate)}</p>
                      <p className="mt-1 text-xs text-slate-500">{draft.totalDays} дн. оренди</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 space-y-3 border-b border-slate-100 pb-5 text-sm">
                  <div className="flex justify-between gap-4 text-slate-600">
                    <span>Оренда · {formatMoney(dailyPrice, draft.car.currency)} × {draft.totalDays} дн.</span>
                    <span className="shrink-0 font-semibold text-slate-800">{formatMoney(draft.totalPrice, draft.car.currency)}</span>
                  </div>
                  <p className="text-xs leading-5 text-slate-500">Базове страхування включено у вартість.</p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-4">
                  <span className="font-bold text-slate-700">До сплати</span>
                  <span className="text-2xl font-extrabold text-slate-900">{formatMoney(draft.totalPrice, draft.car.currency)}</span>
                </div>

                <Link
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                  to={`/cars/${draft.car.id}`}
                >
                  ← Змінити авто або дати
                </Link>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  )
}

export default Checkout
