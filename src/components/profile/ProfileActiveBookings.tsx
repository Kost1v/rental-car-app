import { CalendarDays, CarFront, CheckCircle2, ChevronRight, CircleX, Clock3, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getCarMedia } from '../../data/carMedia'
import { getBookingStatus, type ProfileBooking } from '../../hooks/useProfile'
import type { Booking } from '../../types'
import { formatDate, formatPrice } from '../../utils/formatters'

interface ProfileActiveBookingsProps {
  bookings: ProfileBooking[]
  allBookings: Booking[]
  now: number
  loading: boolean
  error: string
  carDetailsError: boolean
}

function ProfileActiveBookings({
  bookings,
  allBookings,
  now,
  loading,
  error,
  carDetailsError,
}: ProfileActiveBookingsProps) {
  return (
    <section className="mt-10">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Останні бронювання</h2>
          <p className="mt-1 text-sm text-slate-500">Показано до п’яти останніх автомобілів.</p>
        </div>
        <Link className="inline-flex items-center gap-1 text-sm font-bold text-indigo-600 transition hover:text-indigo-700" to="/bookings">
          Переглянути всі бронювання <ChevronRight className="h-4 w-4" />
        </Link>
      </div>

      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center text-slate-500">
          Завантаження бронювань...
        </div>
      )}
      {!loading && error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>
      )}
      {!loading && !error && carDetailsError && (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Не вдалося завантажити фото або деталі деяких автомобілів.
        </p>
      )}
      {!loading && !error && allBookings.length === 0 && (
        <div className="rounded-3xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <CalendarDays className="h-7 w-7" />
          </span>
          <h3 className="mt-5 text-xl font-extrabold text-slate-900">Бронювань поки немає</h3>
          <p className="mt-2 text-slate-500">Знайдіть авто для своєї наступної подорожі.</p>
          <Link className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white shadow-md shadow-indigo-100 transition hover:bg-indigo-700" to="/cars">
            <CarFront className="h-4 w-4" /> Перейти до каталогу
          </Link>
        </div>
      )}
      {!loading && !error && bookings.length > 0 && (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const carName = booking.resolvedCar
              ? `${booking.resolvedCar.brand} ${booking.resolvedCar.model}`
              : booking.car?.brand && booking.car?.model
                ? `${booking.car.brand} ${booking.car.model}`
                : `Автомобіль #${booking.car_id}`
            const media = booking.resolvedCar ? getCarMedia(booking.resolvedCar) : null
            const status = getBookingStatus(booking, now)

            return (
              <article className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:p-5" key={booking.id}>
                {media ? (
                  <img alt={carName} className="h-36 w-full rounded-xl object-cover sm:h-28 sm:w-40" src={media.imageUrl} />
                ) : (
                  <div className="flex h-36 w-full items-center justify-center rounded-xl bg-slate-100 text-slate-400 sm:h-28 sm:w-40">
                    <CarFront className="h-9 w-9" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link className="text-lg font-extrabold text-slate-900 transition hover:text-indigo-600" to={`/cars/${booking.car_id}`}>
                      {carName}
                    </Link>
                    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                      status === 'cancelled'
                        ? 'bg-rose-50 text-rose-600'
                        : status === 'completed'
                          ? 'bg-slate-100 text-slate-600'
                          : status === 'planned'
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-emerald-50 text-emerald-700'
                    }`}>
                      {status === 'cancelled'
                        ? <><CircleX className="h-3.5 w-3.5" /> Скасоване</>
                        : status === 'completed'
                          ? <><CheckCircle2 className="h-3.5 w-3.5" /> Виконане</>
                          : status === 'planned'
                            ? <><Clock3 className="h-3.5 w-3.5" /> Заплановане</>
                            : <><ShieldCheck className="h-3.5 w-3.5" /> Активне</>}
                    </span>
                  </div>
                  <div className="mt-4 flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                    <p className="inline-flex items-center gap-2 text-slate-600">
                      <CalendarDays className="h-4 w-4 shrink-0 text-indigo-600" />
                      {formatDate(booking.start_date)} — {formatDate(booking.end_date)}
                    </p>
                    <p className="font-extrabold text-slate-900">
                      Загальна вартість: {formatPrice(booking.total_price)}
                    </p>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default ProfileActiveBookings
