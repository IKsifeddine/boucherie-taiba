import { NextRequest, NextResponse } from 'next/server'
import { verifySessionToken } from '@/lib/session'

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Pages publiques — toujours accessibles
  if (
    pathname.startsWith('/login') ||
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname === '/logo.png'
  ) {
    return NextResponse.next()
  }

  if (!verifySessionToken(req.cookies.get('session')?.value)) {
    // Les appels API reçoivent un 401, les pages sont redirigées
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    return NextResponse.redirect(new URL('/login', req.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
