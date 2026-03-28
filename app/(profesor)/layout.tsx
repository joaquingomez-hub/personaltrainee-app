import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Navbar } from '@/components/ui/navbar';

export default async function ProfesorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  const rolCuenta = (session.user as any).rolCuenta;
  if (rolCuenta !== 'PROFESOR') {
    redirect('/alumno/dashboard');
  }

  const nombre = (session.user as any).nombre || session.user.name || 'Profesor';

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar rol="PROFESOR" nombre={nombre} />
      <main className="md:ml-64 pt-16 md:pt-0">
        <div className="p-4 md:p-8 pb-24 md:pb-8">{children}</div>
      </main>
    </div>
  );
}
