import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

if (typeof window !== 'undefined') {
  supabase.auth.onAuthStateChange((event, session) => {
    if (session?.access_token) {
      localStorage.setItem('access_token', session.access_token);
      localStorage.setItem('gathr_token', session.access_token);
    } else if (event === 'SIGNED_OUT') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('gathr_token');
    }
  });
}
