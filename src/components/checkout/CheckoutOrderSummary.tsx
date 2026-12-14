import { CalendarDays } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fallbackCarImage, getCarMedia } from '../../data/carMedia'
import type { CheckoutDraft } from '../../types'
import { formatDate, formatPrice } from '../../utils/formatters'

interface CheckoutOrderSummaryProps {
  draft: CheckoutDraft
  dailyPrice: number
}

function CheckoutOrderSummary({ draft, dailyPrice }: CheckoutOrderSummaryProps) {
  const media = getCarMedia(draft.car)

  return (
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
                <p className="text-sm font-bold text-slate-800">{formatDate(draft.startDate, 'long')} — {formatDate(draft.endDate, 'long')}</p>
                <p className="mt-1 text-xs text-slate-500">{draft.totalDays} дн. оренди</p>
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-3 border-b border-slate-100 pb-5 text-sm">
            <div className="flex justify-between gap-4 text-slate-600">
              <span>Оренда · {formatPrice(dailyPrice, draft.car.currency)} × {draft.totalDays} дн.</span>
              <span className="shrink-0 font-semibold text-slate-800">{formatPrice(draft.totalPrice, draft.car.currency)}</span>
            </div>
            <p className="text-xs leading-5 text-slate-500">Базове страхування включено у вартість.</p>
          </div>

          <div className="mt-5 flex items-center justify-between gap-4">
            <span className="font-bold text-slate-700">До сплати</span>
            <span className="text-2xl font-extrabold text-slate-900">{formatPrice(draft.totalPrice, draft.car.currency)}</span>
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
  )
}

export default CheckoutOrderSummary
