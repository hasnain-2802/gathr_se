'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { fetchMe } from '@/lib/api';
import AuthCover from '@/components/auth/AuthCover';

const inputClass =
  'h-12 w-full rounded-2xl border-[1.5px] border-night bg-white px-5 text-base text-night outline-none placeholder:text-night/50 focus:ring-2 focus:ring-lilac';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setLoading(false);
      setError('Invalid email or password');
      return;
    }

    if (data?.session?.access_token) {
      localStorage.setItem('access_token', data.session.access_token);
      localStorage.setItem('gathr_token', data.session.access_token);
    }

    let role = null;
    try {
      role = (await fetchMe()).role;
    } catch {
      role = data?.user?.app_metadata?.role ?? null;
    }

    if (role === 'organizer') {
      router.push('/dashboard');
    } else {
      router.push('/events');
    }
  }

  return (
    <div className="grid min-h-screen font-sans text-night lg:grid-cols-2">
      <AuthCover />

      <section className="flex items-center justify-center bg-oat px-6 py-16">
        <div className="anim-pop w-full max-w-md rounded-[2rem] border-2 border-night bg-white p-8 shadow-[0_20px_60px_rgba(0,0,0,0.08)]">
          <h2 className="anim-title mb-6 text-center font-display text-4xl font-bold leading-tight">
            Log in to your account
          </h2>

          <form onSubmit={handleLogin} className="flex flex-col gap-2">
            <label className="text-sm font-bold">Email</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={inputClass}
            />

            <label className="mt-2 text-sm font-bold">Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className={inputClass}
            />

            {error && <p className="anim-shake text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="mt-4 h-14 w-full rounded-full bg-night font-bold text-white hover:opacity-90 disabled:opacity-60"
            >
              {loading ? 'Logging in...' : 'Log in'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-night/70">or</p>
          <p className="mb-3 text-center text-sm text-night/70">Don&apos;t have an account?</p>
          <Link
            href="/signup"
            className="flex h-14 w-full items-center justify-center rounded-full border-2 border-night bg-white font-bold hover:bg-oat"
          >
            Sign up
          </Link>
        </div>
      </section>
    </div>
  );
}