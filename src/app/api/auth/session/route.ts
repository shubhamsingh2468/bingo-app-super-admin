import { NextResponse } from 'next/server';
import { backendApiUrl, getSessionToken, sessionCookieName } from '@/lib/backend';

export async function GET() {
  const token = await getSessionToken();
  if (!token) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  try {
    const result = await fetch(backendApiUrl('me'), {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    const body = await result.json().catch(() => ({}));
    if (!result.ok || !['ADMIN', 'SUPER_ADMIN'].includes(body.user?.role)) {
      const response = NextResponse.json({ error: body.error || 'Administrator session expired.' }, { status: 401 });
      response.cookies.delete(sessionCookieName);
      return response;
    }
    return NextResponse.json({ user: body.user });
  } catch {
    return NextResponse.json({ error: 'The authentication service is unavailable.' }, { status: 502 });
  }
}
