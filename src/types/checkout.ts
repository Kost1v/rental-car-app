import type { Car } from './car'

export interface CheckoutDraft {
  car: Car
  startDate: string
  endDate: string
  totalDays: number
  totalPrice: number
}
