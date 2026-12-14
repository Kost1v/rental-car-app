import { ShieldCheck, User } from 'lucide-react'

interface ProfileHeaderCardProps {
  name: string
  email: string
  loadingBookings: boolean
  activeBookingCount: number
  loadingFavorites: boolean
  favoriteCount: number
}

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/)
  return (parts.length > 1 ? `${parts[0][0]}${parts[1][0]}` : name.slice(0, 2)).toLocaleUpperCase('uk-UA')
}

function ProfileHeaderCard({
  name,
  email,
  loadingBookings,
  activeBookingCount,
  loadingFavorites,
  favoriteCount,
}: ProfileHeaderCardProps) {
  return (
    <section className="overflow-hidden rounded-3xl border border-indigo-100 bg-linear-to-br from-white via-indigo-50/70 to-sky-50 p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-5">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-2xl font-extrabold text-white shadow-lg shadow-indigo-200">
            {name ? getInitials(name) : <User className="h-9 w-9" />}
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-2xl font-extrabold text-slate-900">{name}</h2>
            <p className="mt-1 truncate text-slate-600">{email}</p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <ShieldCheck className="h-4 w-4" />
              Активний акаунт
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:min-w-64">
          <div className="rounded-2xl border border-white/80 bg-white/80 p-4">
            <p className="text-2xl font-extrabold text-slate-900">{loadingBookings ? '—' : activeBookingCount}</p>
            <p className="mt-1 text-xs font-medium text-slate-500">Активні бронювання</p>
          </div>
          <div className="rounded-2xl border border-white/80 bg-white/80 p-4">
            <p className="text-2xl font-extrabold text-slate-900">{loadingFavorites ? '—' : favoriteCount}</p>
            <p className="mt-1 text-xs font-medium text-slate-500">Улюблені авто</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default ProfileHeaderCard
