// @ts-nocheck
import { NextResponse, type NextRequest } from 'next/server'

const PUBLIC_PATHS = ['/login', '/apply', '/video-prescreen', '/candidate-interview', '/text-prescreen']

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isPublic    = PUBLIC_PATHS.some(p => pathname.startsWith(p))
  const isApiAuth         = pathname.startsWith('/api/auth')
  const isApiPortal       = pathname.startsWith('/api/portals')
  const isApiJobs         = pathname === '/api/jobs' && request.method === 'GET'
  const isApiTalentPool   = pathname === '/api/talent-pool-data' && request.method === 'GET'
  const isApiDebug        = pathname.startsWith('/api/debug') ||
                            pathname.startsWith('/api/simli-debug')
  // Public API routes used by the candidate interview page (no auth required)
  const isApiCandidate    = pathname.startsWith('/api/tts') ||
                            pathname.startsWith('/api/simli-token')
  const isApiInternal     = pathname.startsWith('/api/candidates') ||
                            pathname.startsWith('/api/applications') ||
                            pathname.startsWith('/api/screening') ||
                            pathname.startsWith('/api/interviews') ||
                            pathname.startsWith('/api/ai') ||
                            pathname.startsWith('/api/cron') ||
                            pathname.startsWith('/api/pre-screen')
  const session           = request.cookies.get('v-ai-session')?.value

  if (!isPublic && !isApiAuth && !isApiPortal && !isApiJobs && !isApiTalentPool && !isApiDebug && !isApiCandidate && !isApiInternal && session !== 'authenticated') {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  if (pathname === '/' && session === 'authenticated') {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
