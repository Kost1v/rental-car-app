import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { CalendarDays, CarFront, CheckCircle2, ChevronRight, CircleX, Clock3, ShieldCheck, Trash2, User } from 'lucide-react'
import { getBookings } from '../api/bookings.api'
import { getCarById } from '../api/cars.api'
import { getCarMedia } from '../data/carMedia'
import { useFavorites } from '../hooks/useFavorites'
import DeleteAccountModal from '../components/DeleteAccountModal'
import { logout } from '../store/slices/authSlice'
import type { AuthUser, Booking, BookingWithCar, Car } from '../types'
import type { AppDispatch, RootState } from '../store/store'

interface ProfileBooking extends BookingWithCar {
  resolvedCar?: Car
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const getStoredUser = (): AuthUser | null => {
  const storedUser = localStorage.getItem('user')
  if (!storedUser) return null

  try {
    const parsed: unknown = JSON.parse(storedUser)
    return isRecord(parsed) ? parsed : null
  } catch {
    return null
  }
}

const getTokenPayload = (token: string | null): AuthUser | null => {
  if (!token) return null

  try {
    const encodedPayload = token.split('.')[1]
    if (!encodedPayload) return null

    const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/')
    const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    const bytes = Uint8Array.from(atob(paddedBase64), (character) => character.charCodeAt(0))
    const payload: unknown = JSON.parse(new TextDecoder().decode(bytes))
    return isRecord(payload) ? payload : null
  } catch {
    return null
  }
}

const getFirstString = (users: AuthUser[], keys: string[]) => {
  for (const candidate of users) {
    for (const key of keys) {
      const value = candidate[key]
      if (typeof value === 'string' && value.trim()) return value.trim()
    }
  }
  return ''
}

const getProfileDetails = (user: AuthUser | null, token: string | null) => {
  const candidates = [user, getStoredUser(), getTokenPayload(token)].filter(
    (candidate): candidate is AuthUser => candidate !== null,
  )
  const fullName = getFirstString(candidates, ['full_name', 'fullName', 'name', 'display_name'])
    || [getFirstString(candidates, ['first_name']), getFirstString(candidates, ['last_name'])]
      .filter(Boolean)
      .join(' ')
  const email = getFirstString(candidates, ['email', 'email_address'])

  return {
    name: fullName || email.split('@')[0] || 'Користувач AutoRent',
    email: email || 'Електронну пошту не вказано',
  }
}

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/)
  return (parts.length > 1
    ? `${parts[0][0]}${parts[1][0]}`
    : name.slice(0, 2)
  ).toLocaleUpperCase('uk-UA')
}

type BookingStatus = 'active' | 'planned' | 'completed' | 'cancelled'

const getBookingTimestamp = (value: string, isEndDate = false) => {
  const dateValue = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T${isEndDate ? '23:59:59.999' : '00:00:00'}`
    : value
  return new Date(dateValue).getTime()
}

const getBookingStatus = (booking: Booking, now: number): BookingStatus => {
  const normalizedStatus = booking.status.toLowerCase()
  if (['cancelled', 'canceled'].includes(normalizedStatus)) return 'cancelled'
  if (['completed', 'complete'].includes(normalizedStatus)) return 'completed'

  const startTime = getBookingTimestamp(booking.start_date)
  const endTime = getBookingTimestamp(booking.end_date, true)
  if (Number.isFinite(startTime) && now < startTime) return 'planned'
  if (Number.isFinite(endTime) && now > endTime) return 'completed'

  return 'active'
}

const formatDate = (value: string) => {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short', year: 'numeric' })
}

function Profile() {
  const dispatch = useDispatch<AppDispatch>()
  const navigate = useNavigate()
  const { user, accessToken } = useSelector((state: RootState) => state.auth)
  const favorites = useFavorites()
  const [allBookings, setAllBookings] = useState<Booking[]>([])
  const [bookings, setBookings] = useState<ProfileBooking[]>([])
  const [now, setNow] = useState(() => Date.now())
  const [loadingBookings, setLoadingBookings] = useState(true)
  const [bookingsError, setBookingsError] = useState('')
  const [carDetailsError, setCarDetailsError] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const profile = useMemo(() => getProfileDetails(user, accessToken), [user, accessToken])
  const activeBookingCount = allBookings.filter((booking) => getBookingStatus(booking, now) === 'active').length

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(intervalId)
  }, [])

  useEffect(() => {
    let isCurrentRequest = true

    const loadBookings = async () => {
      setLoadingBookings(true)
      setBookingsError('')

      try {
        const allBookings = await getBookings()
        const latestBookings = [...allBookings]
          .sort((first, second) =>
            getBookingTimestamp(second.start_date) - getBookingTimestamp(first.start_date)
              || second.id - first.id,
          )
          .slice(0, 5)
        const carResults = await Promise.allSettled(
          latestBookings.map((booking) => getCarById(booking.car_id)),
        )

        if (!isCurrentRequest) return

        setAllBookings(allBookings)
        setBookings(latestBookings.map((booking, index) => {
          const carResult = carResults[index]
          return {
            ...booking,
            resolvedCar: carResult.status === 'fulfilled' ? carResult.value : undefined,
          }
        }))
        setCarDetailsError(carResults.some((result) => result.status === 'rejected'))
      } catch {
        if (isCurrentRequest) setBookingsError('Не вдалося завантажити активні бронювання.')
      } finally {
        if (isCurrentRequest) setLoadingBookings(false)
      }
    }

    void loadBookings()
    return () => { isCurrentRequest = false }
  }, [])

  const handleDeleteAccount = () => {
    dispatch(logout())
    setIsDeleteModalOpen(false)
    toast.success('Обліковий запис успішно видалено')
    navigate('/cars', { replace: true })
  }

  return (
    <main className="min-h-screen px-4 py-8 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-indigo-600">AutoRent</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Особистий кабінет</h1>
          <p className="mt-2 text-slate-500">Керуйте профілем, бронюваннями та налаштуваннями акаунта.</p>
        </header>

        <section className="overflow-hidden rounded-3xl border border-indigo-100 bg-linear-to-br from-white via-indigo-50/70 to-sky-50 p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-5">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-2xl font-extrabold text-white shadow-lg shadow-indigo-200">
                {profile.name ? getInitials(profile.name) : <User className="h-9 w-9" />}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-2xl font-extrabold text-slate-900">{profile.name}</h2>
                <p className="mt-1 truncate text-slate-600">{profile.email}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  <ShieldCheck className="h-4 w-4" />
                  Активний акаунт
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:min-w-64">
              <div className="rounded-2xl border border-white/80 bg-white/80 p-4">
                <p className="text-2xl font-extrabold text-slate-900">
                  {loadingBookings ? '—' : activeBookingCount}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500">Активні бронювання</p>
              </div>
              <div className="rounded-2xl border border-white/80 bg-white/80 p-4">
                <p className="text-2xl font-extrabold text-slate-900">
                  {favorites.loading ? '—' : favorites.favoriteIds.length}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500">Улюблені авто</p>
              </div>
            </div>
          </div>
        </section>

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

          {loadingBookings && (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center text-slate-500">
              Завантаження бронювань...
            </div>
          )}
          {!loadingBookings && bookingsError && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{bookingsError}</p>
          )}
          {!loadingBookings && !bookingsError && carDetailsError && (
            <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              Не вдалося завантажити фото або деталі деяких автомобілів.
            </p>
          )}
          {!loadingBookings && !bookingsError && allBookings.length === 0 && (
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
          {!loadingBookings && !bookingsError && bookings.length > 0 && (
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
                          Загальна вартість: {booking.total_price}
                        </p>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        <section className="mt-10 rounded-2xl border border-rose-200 bg-rose-50/40 p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-rose-900">Небезпечна зона</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-rose-800/80">
                Видалення акаунта завершує активну сесію та очистить дані авторизації на цьому пристрої. Цю дію неможливо скасувати.
              </p>
            </div>
            <button
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 font-semibold text-white transition hover:bg-rose-700"
              onClick={() => setIsDeleteModalOpen(true)}
              type="button"
            >
              <Trash2 className="h-4 w-4" /> Видалити акаунт
            </button>
          </div>
        </section>
      </div>

      <DeleteAccountModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteAccount}
      />
    </main>
  )
}

export default Profile
