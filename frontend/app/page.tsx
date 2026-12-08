import { redirect } from 'next/navigation';

// The design starts at the login screen.
export default function Home() {
  redirect('/login');
}
