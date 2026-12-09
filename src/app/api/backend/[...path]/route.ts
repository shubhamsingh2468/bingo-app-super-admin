import { NextRequest, NextResponse } from 'next/server';
import { backendApiUrl, getSessionToken, isSameOriginRequest } from '@/lib/backend';

type RouteContext = { params: Promise<{ path: string[] }> };

async function proxy(request: NextRequest, context: RouteContext) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 });
  const token = await getSessionToken();
  if (!token) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  const { path } = await context.params;
  if (!path.length || path[0] !== 'admin') {
    return NextResponse.json({ error: 'Only authenticated admin API routes may be proxied.' }, { status: 404 });
  }
  const method = request.method;
  const body = ['GET', 'HEAD'].includes(method) ? undefined : await request.text();
  try {
    const upstream = await fetch(`${backendApiUrl(path.map(encodeURIComponent).join('/'))}${request.nextUrl.search}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': request.headers.get('content-type') || 'application/json' } : {}),
      },
      body,
      cache: 'no-store',
    });
    const responseBody = await upstream.arrayBuffer();
    return new NextResponse(responseBody, {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('content-type') || 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json({ error: 'The backend service is unavailable.' }, { status: 502 });
  }
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
