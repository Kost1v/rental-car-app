import { CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { CheckoutDraft } from '../../types'
import { formatDate, formatPrice } from '../../utils/formatters'

interface CheckoutSuccessProps {
  draft: CheckoutDraft
  receiptNumber: string
  submissionError: string
}

function CheckoutSuccess({ draft, receiptNumber, submissionError }: CheckoutSuccessProps) {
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
            <p className="text-right text-lg font-extrabold text-indigo-700">{formatPrice(draft.totalPrice, draft.car.currency)}</p>
          </div>
          <p className="pt-4 font-bold text-slate-900">{draft.car.brand} {draft.car.model} ({draft.car.year})</p>
          <p className="mt-1 text-sm text-slate-600">{formatDate(draft.startDate, 'long')} — {formatDate(draft.endDate, 'long')} · {draft.totalDays} дн.</p>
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

export default CheckoutSuccess
