'use client';
// Sign-up page for Gathr
// GTR-8:  sign up with name, email and password
// GTR-12: tell the user if their email is already registered
// GTR-13: choose a role (Attendee or Organizer) while signing up
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import AuthCover from '@/components/auth/AuthCover';

const inputClass =
  'h-12 w-full rounded-2xl border-[1.5px] border-night bg-white px-5 text-base text-night outline-none placeholder:text-night/50 focus:ring-2 focus:ring-lilac';

const DUPLICATE_EMAIL_MSG = 'This email is already registered.';

// GTR-13: the two roles a user can pick
const roles = [
  { value: 'attendee', title: 'Attend Events', text: 'Browse, RSVP & explore' },
  { value: 'organizer', title: 'Host Events', text: 'Create & track events' },
];

export default function SignupPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('attendee');
  const [organizationName, setOrganizationName] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // GTR-8 + GTR-13: check the form before sending it
  function validate() {
    const newErrors = {};
    if (!fullName.trim()) newErrors.fullName = 'Please enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) newErrors.email = 'Please enter a valid email address.';
    if (password.length < 8) newErrors.password = 'Password must be at least 8 characters.';
    if (confirmPassword !== password) newErrors.confirmPassword = 'Passwords do not match.';
    if (!role) newErrors.role = 'Please choose Attend Events or Host Events.';
    return newErrors;
  }

  async function handleSignup(e) {
    e.preventDefault();
    setMessage('');

    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);

    // GTR-8: create the account in Supabase Auth.
    // Name, role and organization are saved as user data; a database trigger
    // (database/signup_trigger.sql) copies them into the profiles table.
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          role, // GTR-13
          organization_name: role === 'organizer' ? organizationName.trim() : null,
        },
      },
    });

    setLoading(false);

    if (error) {
      // GTR-12: Supabase says the email is taken (when email confirmation is OFF)
      if (error.code === 'user_already_exists' || /already registered/i.test(error.message)) {
        setErrors({ email: DUPLICATE_EMAIL_MSG });
      } else if (error.code === 'weak_password') {
        setErrors({ password: 'Please choose a stronger password.' });
      } else {
        setErrors({ general: 'Something went wrong. Please try again.' });
      }
      return;
    }

    // GTR-12: when email confirmation is ON, Supabase doesn't send an error for a taken email.
    // Instead it returns a user with no identities, so we check for that.
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      setErrors({ email: DUPLICATE_EMAIL_MSG });
      return;
    }

    if (data.session) {
      if (data.session.access_token) {
        localStorage.setItem('access_token', data.session.access_token);
        localStorage.setItem('gathr_token', data.session.access_token);
      }

      if (role === 'organizer') {
        router.push('/dashboard');
      } else {
        router.push('/events');
      }
    } else {
      // Email confirmation is ON
      setMessage('Account created! Check your email to confirm it, then log in.');
    }
  }

  return (
    <div className="grid min-h-screen font-sans text-night lg:grid-cols-2">
      <AuthCover />

      <section className="relative flex items-center justify-center bg-oat px-6 py-24">
        <p className="absolute right-8 top-8 text-sm">
          Already a member?{' '}
          <Link href="/login" className="font-bold underline">
            Log in
          </Link>
        </p>

        <div className="anim-pop w-full max-w-lg rounded-[2rem] border-2 border-night bg-white p-8 shadow-[0_20px_60px_rgba(0,0,0,0.08)]">
          <h2 className="anim-title mb-5 text-center font-display text-4xl font-bold leading-tight">
            Create your account
          </h2>

          <form onSubmit={handleSignup} noValidate className="flex flex-col gap-2">
            {/* GTR-13: role selection */}
            <label className="text-sm font-bold">I want to:</label>
            <div className="grid grid-cols-2 gap-3">
              {roles.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRole(r.value)}
                  className={`rounded-2xl border-2 p-3 text-left transition ${
                    role === r.value
                      ? 'border-night bg-lilac'
                      : 'border-transparent bg-oat hover:border-night/40'
                  }`}
                >
                  <p className="font-bold">{r.title}</p>
                  <p className="text-xs text-night/70">{r.text}</p>
                </button>
              ))}
            </div>
            {errors.role && <p className="anim-shake text-sm text-red-600">{errors.role}</p>}

            {/* GTR-8: name */}
            <label className="mt-2 text-sm font-bold">Full name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass}
            />
            {errors.fullName && <p className="anim-shake text-sm text-red-600">{errors.fullName}</p>}

            {/* GTR-8 + GTR-12: email */}
            <label className="mt-2 text-sm font-bold">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
            {errors.email && (
              <p className="anim-shake text-sm text-red-600">
                {errors.email}{' '}
                {errors.email === DUPLICATE_EMAIL_MSG && (
                  <Link href="/login" className="font-bold underline">
                    Log in instead
                  </Link>
                )}
              </p>
            )}

            {/* Organizers can add their organization (optional, saved to profiles.organization_name) */}
            {role === 'organizer' && (
              <>
                <label className="mt-2 text-sm font-bold">Organization name (optional)</label>
                <input
                  type="text"
                  placeholder="e.g. IBA Music Society"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  className={inputClass}
                />
              </>
            )}

            {/* GTR-8: password */}
            <label className="mt-2 text-sm font-bold">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
            {errors.password && <p className="anim-shake text-sm text-red-600">{errors.password}</p>}

            <label className="mt-2 text-sm font-bold">Confirm password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputClass}
            />
            {errors.confirmPassword && (
              <p className="anim-shake text-sm text-red-600">{errors.confirmPassword}</p>
            )}

            {errors.general && <p className="anim-shake text-sm text-red-600">{errors.general}</p>}
            {message && <p className="text-sm text-green-700">{message}</p>}

            <button
              type="submit"
              disabled={loading}
              className="mt-4 h-14 w-full rounded-full bg-night font-bold text-white hover:opacity-90 disabled:opacity-60"
            >
              {loading ? 'Creating account...' : 'Sign up'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}