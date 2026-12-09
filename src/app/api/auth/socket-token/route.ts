import { NextResponse } from 'next/server';
import { backendApiUrl, getSessionToken } from '@/lib/backend';

export async function GET() {
  const token = await getSessionToken();
  if (!token) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  try {
    const result = await fetch(backendApiUrl('admin/socket-token'), {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    const body = await result.json().catch(() => ({}));
    if (!result.ok) return NextResponse.json({ error: body.error || 'Unable to authorize live updates.' }, { status: result.status });
    return NextResponse.json({ token: body.token });
  } catch {
    return NextResponse.json({ error: 'The live update service is unavailable.' }, { status: 502 });
  }
}
