import { NextResponse } from 'next/server';

export function proxy() {
  // Frontend-only mode: session and route guards run client-side against browser demo storage.
  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/dashboard/:path*'],
};
