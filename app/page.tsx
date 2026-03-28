import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';

export default async function RootPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  const rolCuenta = (session.user as any).rolCuenta;

  if (rolCuenta === 'PROFESOR') {
    redirect('/profesor/dashboard');
  } else {
    redirect('/alumno/dashboard');
  }
}
