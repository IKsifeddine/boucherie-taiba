import { NextRequest, NextResponse } from 'next/server'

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

  const session = req.cookies.get('session')?.value
  const correct = process.env.APP_PASSWORD

  if (!session || !correct || session !== Buffer.from(correct).toString('base64')) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}