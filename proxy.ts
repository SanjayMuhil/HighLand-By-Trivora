import { NextRequest, NextResponse } from 'next/server';

const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE !== 'false';

export async function proxy(request: NextRequest) {
  // In browser demo mode, auth sessions reside in localStorage and route guards run client-side.
  if (IS_DEMO_MODE) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  const token = request.cookies.get('hbt_token')?.value;

  if (!token) {
    const signInUrl = new URL('/signin', request.url);
    signInUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(signInUrl);
  }

  const backendBase = (process.env.API_BASE_URL || '').replace(/\/$/, '');
  if (!backendBase) {
    return NextResponse.next();
  }

  try {
    const res = await fetch(`${backendBase}/api/auth/me`, {
      headers: { Cookie: `hbt_token=${token}` },
      cache: 'no-store',
    });

    if (!res.ok) {
      const signInUrl = new URL('/signin', request.url);
      signInUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(signInUrl);
    }

    const data = (await res.json()) as { user?: { role?: string } };
    if (pathname.startsWith('/admin') && data.user?.role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  } catch {
    if (pathname.startsWith('/admin')) {
      const signInUrl = new URL('/signin', request.url);
      signInUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(signInUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/dashboard/:path*'],
};
