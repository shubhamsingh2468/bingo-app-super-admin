import { cookies } from 'next/headers';

export const sessionCookieName = 'good-bingo-admin';

export function backendApiUrl(path: string) {
  const configured = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL;
  const base = (configured || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:4000/api'))
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/api$/i, '');
  if (!base) throw new Error('BACKEND_API_URL must be configured on the server.');
  return `${base}/api/${path.replace(/^\/+/, '')}`;
}

export async function getSessionToken() {
  return (await cookies()).get(sessionCookieName)?.value;
}

export function isSameOriginRequest(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  return origin === new URL(request.url).origin;
}
