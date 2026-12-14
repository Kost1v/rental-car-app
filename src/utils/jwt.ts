import type { AuthUser } from '../types'

const isRecord = (value: unknown): value is AuthUser =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export const decodeJwtPayload = (token: string | null | undefined): AuthUser | null => {
  if (!token) return null

  try {
    const segments = token.split('.')
    if (segments.length !== 3 || !segments[1] || !/^[\w-]+$/.test(segments[1])) return null

    const base64 = segments[1].replace(/-/g, '+').replace(/_/g, '/')
    if (base64.length % 4 === 1) return null

    const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    const bytes = Uint8Array.from(atob(paddedBase64), (character) => character.charCodeAt(0))
    const payload: unknown = JSON.parse(new TextDecoder().decode(bytes))
    return isRecord(payload) ? payload : null
  } catch {
    return null
  }
}
