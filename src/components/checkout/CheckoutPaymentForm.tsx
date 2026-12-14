import type { FormEvent } from 'react'
import {
  Banknote,
  CreditCard,
  IdCard,
  Lock,
  Phone,
  ShieldCheck,
  Smartphone,
} from 'lucide-react'
import type { CheckoutDraft } from '../../types'
import { formatPrice } from '../../utils/formatters'
import type { CheckoutFormValues, FormErrors, FormField, PaymentMethod } from '../../utils/checkoutValidation'

interface CheckoutPaymentFormProps {
  draft: CheckoutDraft
  form: CheckoutFormValues
  errors: FormErrors
  paymentMethod: PaymentMethod
  submissionError: string
  isProcessing: boolean
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onUpdateTextField: (field: FormField, value: string) => void
  onPaymentMethodChange: (method: PaymentMethod) => void
  onAgreementChange: (agreed: boolean) => void
}

const paymentOptions = [
  { value: 'card', title: 'Банківська картка', description: 'Visa / Mastercard', icon: CreditCard },
  { value: 'wallet', title: 'Apple Pay / Google Pay', description: 'Швидка оплата', icon: Smartphone },
  { value: 'cash', title: 'Оплата при отриманні', description: 'Карткою або готівкою', icon: Banknote },
] as const

function CheckoutPaymentForm({
  draft,
  form,
  errors,
  paymentMethod,
  submissionError,
  isProcessing,
  onSubmit,
  onUpdateTextField,
  onPaymentMethodChange,
  onAgreementChange,
}: CheckoutPaymentFormProps) {
  return (
    <section className="lg:col-span-7">
      <form className="space-y-7 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-8" noValidate onSubmit={onSubmit}>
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
                  onChange={(event) => onUpdateTextField('phone', event.target.value)}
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
                  onChange={(event) => onUpdateTextField('license', event.target.value)}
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
                onClick={() => onPaymentMethodChange(value)}
                type="button"
              >
                <Icon className={`h-5 w-5 ${paymentMethod === value ? 'text-indigo-600' : 'text-slate-500'}`} />
                <span className="mt-3 block text-sm font-bold text-slate-800">{title}</span>
                <span className="mt-1 block text-xs text-slate-500">{description}</span>
              </button>
            ))}
          </div>

          <div className={`overflow-hidden transition-all duration-300 ease-in-out ${
            paymentMethod === 'card' ? 'mt-5 max-h-125 opacity-100' : 'max-h-0 opacity-0'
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
                      onChange={(event) => onUpdateTextField('cardNumber', event.target.value)}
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
                    onChange={(event) => onUpdateTextField('expiry', event.target.value)}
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
                    onChange={(event) => onUpdateTextField('cvv', event.target.value)}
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
              onChange={(event) => onAgreementChange(event.target.checked)}
              type="checkbox"
            />
            <span>Я підтверджую правильність даних і погоджуюся з умовами оренди автомобіля</span>
          </label>
          {errors.agreement && <p className="ml-7 mt-1 text-xs font-medium text-rose-600">{errors.agreement}</p>}
        </div>

        {submissionError && (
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
              : `Оплатити та підтвердити (${formatPrice(draft.totalPrice, draft.car.currency)})`}
        </button>
        <p className="text-center text-xs text-slate-400">Дані картки використовуються лише для симуляції оплати та не зберігаються.</p>
      </form>
    </section>
  )
}

export default CheckoutPaymentForm
