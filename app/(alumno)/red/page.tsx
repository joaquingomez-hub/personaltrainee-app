import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AlumnoRedClient } from './red-client';

export default async function AlumnoRedPage() {
  const session = await auth();
  const userId = parseInt(session!.user!.id!);

  const [conexiones, pendientes] = await Promise.all([
    prisma.conexionSolicitud.findMany({
      where: {
        estado: 'ACEPTADA',
        OR: [{ solicitanteId: userId }, { receptorId: userId }],
      },
      include: {
        solicitante: { select: { id: true, nombre: true, email: true, rolCuenta: true } },
        receptor: { select: { id: true, nombre: true, email: true, rolCuenta: true } },
      },
    }),
    prisma.conexionSolicitud.findMany({
      where: { receptorId: userId, estado: 'PENDIENTE' },
      include: {
        solicitante: { select: { id: true, nombre: true, email: true, rolCuenta: true } },
      },
    }),
  ]);

  const conexionesData = conexiones.map((c) => ({
    id: c.id,
    usuario: c.solicitanteId === userId ? c.receptor : c.solicitante,
  }));

  const pendientesData = pendientes.map((p) => ({
    id: p.id,
    usuario: p.solicitante,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Mi Red</h1>
        <p className="text-slate-500 mt-1">Conecta con profesores para recibir rutinas</p>
      </div>
      <AlumnoRedClient
        conexionesIniciales={conexionesData as any}
        pendientesIniciales={pendientesData as any}
        userId={userId}
      />
    </div>
  );
}
