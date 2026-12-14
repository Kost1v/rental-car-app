import { useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { Navigate, useLocation } from 'react-router-dom'
import { createBooking } from '../api/bookings.api'
import CheckoutOrderSummary from '../components/checkout/CheckoutOrderSummary'
import CheckoutPaymentForm from '../components/checkout/CheckoutPaymentForm'
import CheckoutSuccess from '../components/checkout/CheckoutSuccess'
import type { CheckoutDraft } from '../types'
import {
  formatCardNumber,
  formatCvv,
  formatExpiry,
  validateCheckoutForm,
  type CheckoutFormValues,
  type FormErrors,
  type FormField,
  type PaymentMethod,
} from '../utils/checkoutValidation'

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

  const updateTextField = (field: FormField, value: string) => {
    const formattedValue = field === 'cardNumber'
      ? formatCardNumber(value)
      : field === 'expiry'
        ? formatExpiry(value)
        : field === 'cvv'
          ? formatCvv(value)
          : value
    setForm((current) => ({ ...current, [field]: formattedValue }))
    setErrors((current) => ({ ...current, [field]: '' }))
    setSubmissionError('')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validateCheckoutForm(form, paymentMethod)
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
    return <CheckoutSuccess draft={draft} receiptNumber={receiptNumber} submissionError={submissionError} />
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
          <CheckoutPaymentForm
            draft={draft}
            errors={errors}
            form={form}
            isProcessing={isProcessing}
            onAgreementChange={(agreed) => {
              setForm((current) => ({ ...current, agreed }))
              setErrors((current) => ({ ...current, agreement: '' }))
            }}
            onPaymentMethodChange={(method) => {
              setPaymentMethod(method)
              setSubmissionError('')
            }}
            onSubmit={(event) => void handleSubmit(event)}
            onUpdateTextField={updateTextField}
            paymentMethod={paymentMethod}
            submissionError={submissionError}
          />
          <CheckoutOrderSummary dailyPrice={dailyPrice} draft={draft} />
        </div>
      </div>
    </main>
  )
}

export default Checkout
