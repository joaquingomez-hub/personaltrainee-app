import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import { RutinaForm } from '@/components/profesor/rutina-form';
import { AsignarRutinaWidget } from './asignar-widget';
import { EstadoRutinaBadge } from '@/components/ui/badge';

export default async function EditarRutinaPage({ params }: { params: { id: string } }) {
  const session = await auth();
  const userId = parseInt(session!.user!.id!);
  const id = parseInt(params.id);

  const rutina = await prisma.rutina.findFirst({
    where: { id, profesorId: userId },
    include: {
      dias: true,
      ejercicios: {
        include: {
          ejercicio: {
            include: { categoria: true },
          },
        },
        orderBy: { orden: 'asc' },
      },
      asignaciones: {
        where: { activa: true },
        include: {
          alumno: { select: { id: true, nombre: true, email: true } },
        },
      },
    },
  });

  if (!rutina) notFound();

  const conexiones = await prisma.conexionSolicitud.findMany({
    where: {
      estado: 'ACEPTADA',
      OR: [{ solicitanteId: userId }, { receptorId: userId }],
    },
    include: {
      solicitante: { select: { id: true, nombre: true, email: true, rolCuenta: true } },
      receptor: { select: { id: true, nombre: true, email: true, rolCuenta: true } },
    },
  });

  const alumnosConectados = conexiones
    .map((c) => (c.solicitante.rolCuenta === 'ALUMNO' ? c.solicitante : c.receptor))
    .filter((u) => u.rolCuenta === 'ALUMNO');

  const initialData = {
    nombre: rutina.nombre,
    descripcion: rutina.descripcion || '',
    dias: rutina.dias.map((d) => d.dia),
    ejercicios: rutina.ejercicios.map((re) => ({
      id: re.id,
      ejercicioId: re.ejercicioId,
      ejercicio: re.ejercicio,
      orden: re.orden,
      seriesOverride: re.seriesOverride,
      repeticionesOverride: re.repeticionesOverride,
      duracionSegOverride: re.duracionSegOverride,
      descansoSegOverride: re.descansoSegOverride,
      notas: re.notas,
    })),
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{rutina.nombre}</h1>
            <EstadoRutinaBadge estado={rutina.estado} />
          </div>
          <p className="text-slate-500 mt-1">Editar rutina</p>
        </div>
      </div>

      {rutina.estado === 'ACTIVA' && alumnosConectados.length > 0 && (
        <AsignarRutinaWidget
          rutinaId={id}
          alumnosConectados={alumnosConectados}
          asignacionesActivas={rutina.asignaciones as any}
        />
      )}

      <RutinaForm rutinaId={id} initialData={initialData as any} />
    </div>
  );
}
