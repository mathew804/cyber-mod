'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react';
import { LogoMark } from '@/components/Logo';
import { Button } from '@/components/ui';

const BENEFITS = [
  'Seven specialist AI agents with one shared safety policy',
  '23 guided lessons with labs, quizzes and progress tracking',
  'Defensive automation for emails, URLs, code, logs and reports',
  'A safe simulated terminal that never runs real commands'
];

export function AuthForm({ mode, next, initialError = null }: { mode: 'login' | 'register'; next: string; initialError?: string | null }) {
  const router = useRouter();
  const isLogin = mode === 'login';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(false);

  const switchHref = `${isLogin ? '/register' : '/login'}${next ? `?next=${encodeURIComponent(next)}` : ''}`;
  const googleHref = `/api/auth/google${next ? `?next=${encodeURIComponent(next)}` : ''}`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError(null);

    if (!isLogin && name.trim().length < 2) {
      setError('Enter your name (at least 2 characters).');
      return;
    }
    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (!isLogin && (!/[A-Za-z]/.test(password) || !/\d/.test(password))) {
      setError('Password must include at least one letter and one number.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/auth/${isLogin ? 'login' : 'register'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isLogin ? { email: email.trim(), password } : { name: name.trim(), email: email.trim(), password })
      });
      let data: { error?: string } = {};
      try {
        data = (await response.json()) as { error?: string };
      } catch {
        // ignore non-JSON error responses
      }
      if (!response.ok) {
        setError(data.error || 'Something went wrong. Please try again.');
        setLoading(false);
        return;
      }
      router.replace(next || '/dashboard');
      router.refresh();
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
      setLoading(false);
    }
  }

  return (
    <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/[0.08] bg-ink-900/70 shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)] backdrop-blur-xl lg:grid-cols-[1.02fr_1fr]">
      {/* Story panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-white/[0.06] bg-gradient-to-br from-emerald-400/[0.1] via-ink-900 to-ink-950 p-9 lg:flex">
        <div className="pointer-events-none absolute inset-0 dot-grid opacity-30" aria-hidden="true" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/[0.08] px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-lime-300" aria-hidden="true" />
            Your AI Cybersecurity Command Center
          </span>
          <h2 className="mt-6 font-display text-3xl font-semibold leading-tight tracking-tight text-white">
            Learn. Automate.<br />
            <span className="text-gradient">Defend.</span>
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
            One workspace for ethical hacking education, AI-guided troubleshooting and defensive security automation.
          </p>
          <ul className="mt-8 space-y-3.5">
            {BENEFITS.map((item) => (
              <li key={item} className="flex items-start gap-3 text-[13px] leading-relaxed text-slate-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mt-10 rounded-2xl border border-white/[0.08] bg-black/30 p-4">
          <div className="flex items-center gap-2.5 text-[12px] font-semibold text-emerald-300">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Authorized learning only
          </div>
          <p className="mt-2 text-[12px] leading-relaxed text-slate-400">
            CYBER MOD teaches offensive ideas for defence and refuses unauthorized access, credential theft, malware creation and phishing deployment.
          </p>
        </div>
      </div>

      {/* Form panel */}
      <div className="relative p-6 sm:p-9">
        <div className="mb-7 flex items-center gap-3 lg:hidden">
          <LogoMark className="h-9 w-9" />
          <div>
            <p className="font-display text-sm font-bold tracking-[0.12em] text-white">CYBER<span className="text-emerald-400">MOD</span></p>
            <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Command Center</p>
          </div>
        </div>

        <div className="mb-6">
          <p className="eyebrow">{isLogin ? 'Welcome back' : 'Create your account'}</p>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
            {isLogin ? 'Sign in to your command center' : 'Start your cybersecurity path'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            {isLogin ? 'Continue your lessons, labs and AI conversations.' : 'Free account. No card required. Your progress is saved as you learn.'}
          </p>
        </div>

        {error ? (
          <div role="alert" className="mb-5 rounded-xl border border-rose-400/25 bg-rose-500/[0.08] px-4 py-3 text-sm leading-relaxed text-rose-100">
            {error}
          </div>
        ) : null}

        <a
          href={googleHref}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/15 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.95-2.86l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24Z" />
            <path fill="#FBBC05" d="M5.27 14.33A7.2 7.2 0 0 1 4.9 12c0-.81.14-1.6.37-2.33v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.43l4-3.1Z" />
            <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.57l4 3.1C6.22 6.86 8.87 4.75 12 4.75Z" />
          </svg>
          Continue with Google
        </a>
        <div className="my-5 flex items-center gap-3 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-slate-500">
          <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
          or use email
          <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {!isLogin ? (
            <div>
              <label htmlFor="auth-name" className="label">Full name</label>
              <input
                id="auth-name"
                name="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="field"
                placeholder="Alex Defender"
                maxLength={60}
                required
              />
            </div>
          ) : null}

          <div>
            <label htmlFor="auth-email" className="label">Email address</label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="field"
              placeholder="you@example.com"
              maxLength={254}
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="auth-password" className="label">Password</label>
              {!isLogin ? <span className="mb-1.5 text-[11px] text-slate-500">8+ characters, letter and number</span> : null}
            </div>
            <div className="relative">
              <input
                id="auth-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="field pr-11"
                placeholder={isLogin ? 'Your password' : 'Create a strong password'}
                maxLength={128}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
          </div>

          <Button type="submit" size="lg" loading={loading} className="mt-2 w-full">
            {!loading ? (isLogin ? <LockKeyhole className="h-4 w-4" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />) : null}
            {loading ? (isLogin ? 'Signing in…' : 'Creating account…') : isLogin ? 'Sign in' : 'Create free account'}
            {!loading ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          {isLogin ? 'New to CYBER MOD?' : 'Already have an account?'}{' '}
          <Link href={switchHref} className="font-semibold text-emerald-300 underline-offset-4 transition hover:text-emerald-200 hover:underline">
            {isLogin ? 'Create an account' : 'Sign in instead'}
          </Link>
        </p>

        <div className="mt-6 flex items-start gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3 text-[11.5px] leading-relaxed text-slate-500">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400/80" aria-hidden="true" />
          <span>Google sign-in does not store a password. Email passwords are hashed with bcrypt. Sessions use an HttpOnly, SameSite cookie. CYBER MOD only supports ethical, authorized security learning.</span>
        </div>
      </div>
    </div>
  );
}
