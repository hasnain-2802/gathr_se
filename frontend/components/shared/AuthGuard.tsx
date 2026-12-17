'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { fetchMe } from '@/lib/api';

const LOGIN_PATH = '/login';
const HOME_BY_ROLE: Record<string, string> = { organizer: '/dashboard', attendee: '/events' };

export default function AuthGuard({
  children,
  role,
}: {
  children: React.ReactNode;
  role?: 'attendee' | 'organizer';
}) {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    let ignore = false;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        router.replace(LOGIN_PATH);
        return;
      }
      if (role) {
        try {
          const me = await fetchMe();
          if (me.role !== role) {
            router.replace(HOME_BY_ROLE[me.role ?? ''] ?? LOGIN_PATH);
            return;
          }
        } catch {
          router.replace(LOGIN_PATH);
          return;
        }
      }
      if (!ignore) setOk(true);
    })();
    return () => {
      ignore = true;
    };
  }, [router, role]);

  return ok ? <>{children}</> : null;
}
