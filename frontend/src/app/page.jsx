import { redirect } from 'next/navigation';

// The main layout sends signed-out visitors on to the login page
export default function HomePage() {
  redirect('/main/dashboard');
}
