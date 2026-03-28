import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EstadoSesionBadge } from '@/components/ui/badge';
import { SesionEjercicioCard } from '@/components/alumno/sesion-ejercicio-card';
import { FinalizarSesionButton } from './finalizar-button';

export default async function SesionPage({ params }: { params: { id: string } }) {
  const session = await auth();
  const userId = parseInt(session!.user!.id!);
  const sesionId = parseInt(params.id);

  const sesion = await prisma.sesionEntrenamiento.findFirst({
    where: { id: sesionId, alumnoId: userId },
    include: {
      asignacion: {
        include: { rutina: { select: { id: true, nombre: true, descripcion: true } } },
      },
      ejercicios: {
        include: {
          rutinaEjercicio: {
            include: {
              ejercicio: { include: { categoria: true } },
            },
          },
        },
        orderBy: { id: 'asc' },
      },
    },
  });

  if (!sesion) notFound();

  const totalEjercicios = sesion.ejercicios.length;
  const completados = sesion.ejercicios.filter((e) => e.estado === 'COMPLETADO').length;
  const progreso = totalEjercicios > 0 ? Math.round((completados / totalEjercicios) * 100) : 0;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/alumno/dashboard" className="text-slate-400 hover:text-slate-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <EstadoSesionBadge estado={sesion.estado} />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            {sesion.asignacion.rutina.nombre}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {new Date(sesion.fechaSesion).toLocaleDateString('es-ES', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="py-4">
          <div className="flex items-center justify-between text-sm text-slate-600 mb-2">
            <span>Progreso</span>
            <span className="font-semibold">{completados}/{totalEjercicios} ejercicios</span>
          </div>
          <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-500"
              style={{ width: `${progreso}%` }}
            />
          </div>
          <p className="text-xs text-slate-400 mt-1">{progreso}% completado</p>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {sesion.ejercicios.map((se, index) => {
          const re = se.rutinaEjercicio;
          const ej = re.ejercicio;
          return (
            <SesionEjercicioCard
              key={se.id}
              sesionId={sesionId}
              sesionEjercicioId={se.id}
              nombre={ej.nombre}
              categoria={ej.categoria.nombre}
              series={re.seriesOverride ?? ej.series}
              repeticiones={re.repeticionesOverride ?? ej.repeticiones}
              duracionSeg={re.duracionSegOverride ?? ej.duracionSeg}
              estado={se.estado}
              orden={index + 1}
            />
          );
        })}
      </div>

      {sesion.estado === 'EN_CURSO' && (
        <div className="sticky bottom-20 md:bottom-6">
          <FinalizarSesionButton sesionId={sesionId} />
        </div>
      )}

      {sesion.estado !== 'EN_CURSO' && (
        <div className="text-center py-4">
          <p className="text-slate-500 text-sm">Esta sesión ha finalizado</p>
          <Link href="/alumno/historial" className="text-blue-600 hover:text-blue-700 text-sm font-medium mt-2 inline-block">
            Ver historial
          </Link>
        </div>
      )}
    </div>
  );
}
