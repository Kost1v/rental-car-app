import { useEffect, useState } from 'react'
import { getBookings } from '../api/bookings.api'
import { getCarById } from '../api/cars.api'
import type { Booking, BookingWithCar, Car } from '../types'

export interface ProfileBooking extends BookingWithCar {
  resolvedCar?: Car
}

type BookingStatus = 'active' | 'planned' | 'completed' | 'cancelled'

const getBookingTimestamp = (value: string, isEndDate = false) => {
  const dateValue = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T${isEndDate ? '23:59:59.999' : '00:00:00'}`
    : value
  return new Date(dateValue).getTime()
}

export const getBookingStatus = (booking: Booking, now: number): BookingStatus => {
  const normalizedStatus = booking.status.toLowerCase()
  if (['cancelled', 'canceled'].includes(normalizedStatus)) return 'cancelled'
  if (['completed', 'complete'].includes(normalizedStatus)) return 'completed'

  const startTime = getBookingTimestamp(booking.start_date)
  const endTime = getBookingTimestamp(booking.end_date, true)
  if (Number.isFinite(startTime) && now < startTime) return 'planned'
  if (Number.isFinite(endTime) && now > endTime) return 'completed'
  return 'active'
}

function useProfile() {
  const [allBookings, setAllBookings] = useState<Booking[]>([])
  const [bookings, setBookings] = useState<ProfileBooking[]>([])
  const [now, setNow] = useState(() => Date.now())
  const [loadingBookings, setLoadingBookings] = useState(true)
  const [bookingsError, setBookingsError] = useState('')
  const [carDetailsError, setCarDetailsError] = useState(false)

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
        const loadedBookings = await getBookings()
        const latestBookings = [...loadedBookings]
          .sort((first, second) =>
            getBookingTimestamp(second.start_date) - getBookingTimestamp(first.start_date)
              || second.id - first.id,
          )
          .slice(0, 5)
        const carResults = await Promise.allSettled(
          latestBookings.map((booking) => getCarById(booking.car_id)),
        )

        if (!isCurrentRequest) return

        setAllBookings(loadedBookings)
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

  const activeBookingCount = allBookings.filter((booking) => getBookingStatus(booking, now) === 'active').length

  return {
    activeBookingCount,
    allBookings,
    bookings,
    bookingsError,
    carDetailsError,
    loadingBookings,
    now,
  }
}

export default useProfile
