'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

// Change this if your login page lives at a different path
const LOGIN_PATH = '/login';

// User-experience guard only. The backend is the real protection.
export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.replace(LOGIN_PATH);
      else setOk(true);
    });
  }, [router]);

  return ok ? <>{children}</> : null;
}