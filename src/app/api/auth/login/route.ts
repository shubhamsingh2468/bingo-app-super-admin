import { NextRequest, NextResponse } from 'next/server';
import { backendApiUrl, isSameOriginRequest, sessionCookieName } from '@/lib/backend';

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Cross-origin sign-in is not allowed.' }, { status: 403 });
  let body: { mode?: string; accessKey?: string; username?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid sign-in request.' }, { status: 400 });
  }

  const adminLogin = body.mode === 'admin';
  const credentials = adminLogin
    ? { username: body.username, password: body.password }
    : { accessKey: body.accessKey };
  const path = adminLogin ? 'auth/admin' : 'auth/super-admin';
  let backendResponse: Response;
  try {
    backendResponse = await fetch(backendApiUrl(path), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json({ error: 'The authentication service is unavailable.' }, { status: 502 });
  }

  const result = await backendResponse.json().catch(() => ({}));
  if (!backendResponse.ok) {
    return NextResponse.json({ error: result.error || 'Unable to sign in.' }, { status: backendResponse.status });
  }
  if (!result.token || !['ADMIN', 'SUPER_ADMIN'].includes(result.user?.role)) {
    return NextResponse.json({ error: 'The backend did not return an administrator session.' }, { status: 502 });
  }

  const response = NextResponse.json({ user: result.user });
  response.cookies.set(sessionCookieName, result.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });
  return response;
}
