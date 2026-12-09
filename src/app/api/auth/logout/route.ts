import { NextRequest, NextResponse } from 'next/server';
import { isSameOriginRequest, sessionCookieName } from '@/lib/backend';

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Cross-origin sign-out is not allowed.' }, { status: 403 });
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(sessionCookieName);
  return response;
}
