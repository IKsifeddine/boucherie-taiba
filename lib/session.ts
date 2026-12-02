import { createHmac, timingSafeEqual } from 'node:crypto'

const MAX_AGE = 60 * 60 * 24 * 7 // 7 jours (secondes)

// Le secret de signature est dérivé de SESSION_SECRET (ou APP_PASSWORD en secours)
const secret = () => process.env.SESSION_SECRET || process.env.APP_PASSWORD || ''

const sign = (payload: string) => createHmac('sha256', secret()).update(payload).digest('base64url')

export function safeEqual(a: string, b: string) {
  const ha = createHmac('sha256', 'cmp').update(a).digest()
  const hb = createHmac('sha256', 'cmp').update(b).digest()
  return timingSafeEqual(ha, hb)
}

export function createSessionToken() {
  const exp = String(Math.floor(Date.now() / 1000) + MAX_AGE)
  return `${exp}.${sign(exp)}`
}

export function verifySessionToken(token?: string) {
  if (!token || !secret()) return false
  const [exp, sig] = token.split('.')
  if (!exp || !sig || !safeEqual(sig, sign(exp))) return false
  return Number(exp) > Date.now() / 1000
}

export const SESSION_MAX_AGE = MAX_AGE
