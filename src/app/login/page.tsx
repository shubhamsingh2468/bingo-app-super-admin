'use client';

import { ArrowRight, KeyRound, ShieldCheck } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/context/auth';

function LoginForm() {
  const { user, loading, login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<'super-admin' | 'admin'>('super-admin');
  const [accessKey, setAccessKey] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && user) router.replace('/dashboard');
  }, [loading, user, router]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'super-admin') await login({ mode, accessKey });
      else await login({ mode, username, password });
      const requestedPath = searchParams.get('next');
      router.replace(requestedPath?.startsWith('/') && !requestedPath.startsWith('//') ? requestedPath : '/dashboard');
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen grid lg:grid-cols-[1.05fr_.95fr] bg-white">
      <section className="hidden lg:flex flex-col justify-between p-12 xl:p-16 text-white bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-white/15 text-2xl font-black">B</div>
          <div><strong className="tracking-wide">GOOD BINGO</strong><small className="block mt-1 text-[10px] tracking-[.2em] text-blue-100">OPERATIONS</small></div>
        </div>
        <div className="max-w-lg">
          <p className="mb-3 text-xs font-bold tracking-[.22em] text-blue-100">SUPER ADMIN CONTROL CENTER</p>
          <h1 className="text-4xl font-extrabold leading-tight xl:text-5xl">One clear view of every live operation.</h1>
          <p className="mt-5 max-w-md text-sm leading-6 text-blue-100">Review real game, player and ledger information through the existing GOOD BINGO backend.</p>
        </div>
        <p className="text-xs text-blue-100/80">Secure access · Live room monitoring · Audited operations</p>
      </section>
      <section className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
        <div className="w-full max-w-[410px] rounded-2xl border border-slate-200 bg-white p-7 shadow-[0_20px_65px_rgba(27,50,91,.08)] sm:p-9">
          <div className="mb-7 flex items-center gap-3 lg:hidden">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-xl font-black text-white">B</div>
            <strong className="tracking-wide text-slate-800">GOOD BINGO</strong>
          </div>
          <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><ShieldCheck size={21} /></div>
          <p className="text-[10px] font-extrabold tracking-[.18em] text-blue-600">ADMINISTRATION</p>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-800">Welcome back</h2>
          <p className="mt-2 text-xs leading-5 text-slate-500">Sign in with the configured Super Admin key or your named admin credentials.</p>

          <div className="mt-6 grid grid-cols-2 rounded-lg bg-slate-100 p-1">
            <button type="button" className={`rounded-md py-2 text-[10px] font-bold ${mode === 'super-admin' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500'}`} onClick={() => setMode('super-admin')}>SUPER ADMIN</button>
            <button type="button" className={`rounded-md py-2 text-[10px] font-bold ${mode === 'admin' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500'}`} onClick={() => setMode('admin')}>ADMIN ACCOUNT</button>
          </div>

          <form onSubmit={submit} className="mt-5 grid gap-4">
            {mode === 'super-admin' ? (
              <label className="field">
                Access key
                <span className="relative">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                  <input autoComplete="current-password" className="input pl-9" type="password" value={accessKey} onChange={(event) => setAccessKey(event.target.value)} required />
                </span>
              </label>
            ) : (
              <>
                <label className="field">Admin username<input className="input" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required /></label>
                <label className="field">Password<input className="input" autoComplete="current-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
              </>
            )}
            {error ? <div role="alert" className="error-banner">{error}</div> : null}
            <button type="submit" disabled={busy || loading} className="primary-button mt-1 h-10 w-full">
              {busy ? 'Signing in…' : 'Sign in'} {!busy && <ArrowRight size={15} />}
            </button>
          </form>
          <p className="mt-5 text-[10px] leading-4 text-slate-400">Session tokens are stored in an HTTP-only cookie and never placed in browser storage.</p>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<main className="full-screen-loading"><span className="spinner" />Loading sign-in…</main>}><LoginForm /></Suspense>;
}
