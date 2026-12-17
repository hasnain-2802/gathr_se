import AuthGuard from '@/components/shared/AuthGuard';

export default function EventsLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
