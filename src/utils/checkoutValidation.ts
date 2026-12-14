export type PaymentMethod = 'card' | 'wallet' | 'cash'
export type FormField = 'phone' | 'license' | 'cardNumber' | 'expiry' | 'cvv'
export type FormErrors = Partial<Record<FormField | 'agreement', string>>

export interface CheckoutFormValues {
  phone: string
  license: string
  cardNumber: string
  expiry: string
  cvv: string
  agreed: boolean
}

export const formatCardNumber = (value: string): string =>
  value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ')

export const formatExpiry = (value: string): string => {
  const digits = value.replace(/\D/g, '').slice(0, 4)
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
}

export const formatCvv = (value: string): string => value.replace(/\D/g, '').slice(0, 3)

export const validatePhone = (value: string): string =>
  /^[+\d\s()-]+$/.test(value) && value.replace(/\D/g, '').length >= 10
    ? ''
    : 'Введіть коректний номер телефону щонайменше з 10 цифр.'

export const validateLicense = (value: string): string =>
  value.trim().length >= 6 ? '' : 'Введіть номер посвідчення щонайменше з 6 символів.'

export const validateCardNumber = (value: string): string =>
  value.replace(/\D/g, '').length === 16 ? '' : 'Номер картки має містити 16 цифр.'

export const validateExpiry = (value: string, now = new Date()): string => {
  const expiryMatch = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(value)
  if (!expiryMatch) return 'Введіть термін дії у форматі MM/YY.'

  const month = Number(expiryMatch[1])
  const year = 2000 + Number(expiryMatch[2])
  return year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)
    ? 'Термін дії картки завершився.'
    : ''
}

export const validateCvv = (value: string): string =>
  /^\d{3}$/.test(value) ? '' : 'CVV має містити 3 цифри.'

export const validateCheckoutForm = (
  form: CheckoutFormValues,
  paymentMethod: PaymentMethod,
): FormErrors => {
  const errors: FormErrors = {}
  const phoneError = validatePhone(form.phone)
  const licenseError = validateLicense(form.license)
  if (phoneError) errors.phone = phoneError
  if (licenseError) errors.license = licenseError

  if (paymentMethod === 'card') {
    const cardNumberError = validateCardNumber(form.cardNumber)
    const expiryError = validateExpiry(form.expiry)
    const cvvError = validateCvv(form.cvv)
    if (cardNumberError) errors.cardNumber = cardNumberError
    if (expiryError) errors.expiry = expiryError
    if (cvvError) errors.cvv = cvvError
  }

  if (!form.agreed) errors.agreement = 'Підтвердіть правильність даних та згоду з умовами оренди.'
  return errors
}
