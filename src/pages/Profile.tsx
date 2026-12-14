import { useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import DeleteAccountModal from '../components/DeleteAccountModal'
import ProfileActiveBookings from '../components/profile/ProfileActiveBookings'
import ProfileDangerZone from '../components/profile/ProfileDangerZone'
import ProfileHeaderCard from '../components/profile/ProfileHeaderCard'
import { useFavorites } from '../hooks/useFavorites'
import useProfile from '../hooks/useProfile'
import { logout } from '../store/slices/authSlice'
import type { AuthUser } from '../types'
import type { AppDispatch, RootState } from '../store/store'
import { decodeJwtPayload } from '../utils/jwt'

const isRecord = (value: unknown): value is AuthUser =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const getStoredUser = (): AuthUser | null => {
  try {
    const storedUser = localStorage.getItem('user')
    if (!storedUser) return null

    const parsed: unknown = JSON.parse(storedUser)
    return isRecord(parsed) ? parsed : null
  } catch {
    return null
  }
}

const getFirstString = (sources: readonly unknown[], keys: readonly string[]): string => {
  for (const source of sources) {
    if (!source || typeof source !== 'object' || Array.isArray(source)) continue
    const candidate = source as Record<string, unknown>

    for (const key of keys) {
      const value = candidate[key]
      if (typeof value === 'string' && value.trim()) return value.trim()
    }
  }
  return ''
}

const getProfileDetails = (user: AuthUser | null | undefined, token: string | null | undefined) => {
  const candidates: unknown[] = []
  for (const source of [user, getStoredUser(), decodeJwtPayload(token)]) {
    if (!source || typeof source !== 'object') continue
    candidates.push(source)
  }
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

function Profile() {
  const dispatch = useDispatch<AppDispatch>()
  const navigate = useNavigate()
  const { user, accessToken } = useSelector((state: RootState) => state.auth)
  const favorites = useFavorites()
  const {
    activeBookingCount,
    allBookings,
    bookings,
    bookingsError,
    carDetailsError,
    loadingBookings,
    now,
  } = useProfile()
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const profile = useMemo(() => getProfileDetails(user, accessToken), [user, accessToken])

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

        <ProfileHeaderCard
          activeBookingCount={activeBookingCount}
          email={profile.email}
          favoriteCount={favorites.favoriteIds.length}
          loadingBookings={loadingBookings}
          loadingFavorites={favorites.loading}
          name={profile.name}
        />
        <ProfileActiveBookings
          allBookings={allBookings}
          bookings={bookings}
          carDetailsError={carDetailsError}
          error={bookingsError}
          loading={loadingBookings}
          now={now}
        />
        <ProfileDangerZone onDelete={() => setIsDeleteModalOpen(true)} />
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
