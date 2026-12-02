import { NextRequest, NextResponse } from 'next/server'
import { createSessionToken, safeEqual, SESSION_MAX_AGE } from '@/lib/session'

// shortcut: compteur en mémoire (par instance serveur), suffisant pour un petit
// déploiement; passer à Redis/Upstash si l'app tourne sur plusieurs instances.
const MAX_TRIES = 5
const WINDOW_MS = 15 * 60 * 1000
const attempts = new Map<string, { count: number; reset: number }>()

export async function POST(req: NextRequest) {
  const correct = process.env.APP_PASSWORD
  if (!correct) {
    return NextResponse.json({ error: 'APP_PASSWORD non configuré' }, { status: 500 })
  }

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local'
  const now = Date.now()
  const entry = attempts.get(ip)
  if (entry && entry.reset > now && entry.count >= MAX_TRIES) {
    return NextResponse.json(
      { error: 'Trop de tentatives. Réessayez dans quelques minutes.' },
      { status: 429 }
    )
  }

  const body = await req.json().catch(() => ({}))
  const password = typeof body.password === 'string' ? body.password : ''

  if (!safeEqual(password, correct)) {
    const e = entry && entry.reset > now ? entry : { count: 0, reset: now + WINDOW_MS }
    e.count++
    attempts.set(ip, e)
    return NextResponse.json({ error: 'Mot de passe incorrect' }, { status: 401 })
  }

  attempts.delete(ip)
  const response = NextResponse.json({ ok: true })
  response.cookies.set('session', createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_MAX_AGE,
    path: '/',
  })
  return response
}
