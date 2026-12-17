import AuthGuard from '@/components/shared/AuthGuard';

export default function AttendeeLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard role="attendee">{children}</AuthGuard>;
}
