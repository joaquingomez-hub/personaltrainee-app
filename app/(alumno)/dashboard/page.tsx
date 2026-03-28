import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge, EstadoSesionBadge } from '@/components/ui/badge';
import { AlumnoDashboardClient } from './dashboard-client';

const DIAS_ES: Record<string, string> = {
  LUNES: 'Lunes',
  MARTES: 'Martes',
  MIERCOLES: 'Miércoles',
  JUEVES: 'Jueves',
  VIERNES: 'Viernes',
  SABADO: 'Sábado',
  DOMINGO: 'Domingo',
};

const DIAS_HOY: Record<number, string> = {
  0: 'DOMINGO',
  1: 'LUNES',
  2: 'MARTES',
  3: 'MIERCOLES',
  4: 'JUEVES',
  5: 'VIERNES',
  6: 'SABADO',
};

export default async function AlumnoDashboard() {
  const session = await auth();
  const userId = parseInt(session!.user!.id!);

  const hoy = DIAS_HOY[new Date().getDay()];

  const [asignacionActiva, sesionEnCurso, historialSesiones] = await Promise.all([
    prisma.rutinaAsignacion.findFirst({
      where: { alumnoId: userId, activa: true },
      include: {
        rutina: {
          include: {
            dias: true,
            ejercicios: {
              include: { ejercicio: { include: { categoria: true } } },
              orderBy: { orden: 'asc' },
            },
          },
        },
      },
    }),
    prisma.sesionEntrenamiento.findFirst({
      where: { alumnoId: userId, estado: 'EN_CURSO' },
      include: {
        ejercicios: true,
        asignacion: { include: { rutina: { select: { nombre: true } } } },
      },
    }),
    prisma.sesionEntrenamiento.findMany({
      where: { alumnoId: userId },
      orderBy: { iniciadaEn: 'desc' },
      take: 10,
    }),
  ]);

  const totalSesiones = historialSesiones.length;
  const completadas = historialSesiones.filter((s) => s.estado === 'COMPLETADA').length;
  const porcentajeCompletado = totalSesiones > 0 ? Math.round((completadas / totalSesiones) * 100) : 0;

  let racha = 0;
  const fechas = historialSesiones
    .filter((s) => s.estado === 'COMPLETADA')
    .map((s) => s.fechaSesion.toISOString().split('T')[0])
    .sort((a, b) => b.localeCompare(a));

  if (fechas.length > 0) {
    let currentDate = new Date();
    for (const fecha of fechas) {
      const diff = Math.floor(
        (currentDate.getTime() - new Date(fecha).getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diff <= 1) {
        racha++;
        currentDate = new Date(fecha);
      } else break;
    }
  }

  const esHoyDiaEntrenamiento = asignacionActiva?.rutina.dias.some((d) => d.dia === hoy) ?? false;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          ¡Hola, {(session!.user as any).nombre?.split(' ')[0]}!
        </h1>
        <p className="text-slate-500 mt-1">
          {esHoyDiaEntrenamiento ? '¡Hoy es día de entrenamiento!' : 'No tienes entrenamiento hoy'}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="py-4 text-center">
            <p className="text-2xl font-bold text-slate-900">{totalSesiones}</p>
            <p className="text-xs text-slate-500 mt-1">Sesiones totales</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4 text-center">
            <p className="text-2xl font-bold text-green-600">{porcentajeCompletado}%</p>
            <p className="text-xs text-slate-500 mt-1">Completadas</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4 text-center">
            <p className="text-2xl font-bold text-orange-500">{racha}</p>
            <p className="text-xs text-slate-500 mt-1">Racha actual</p>
          </CardContent>
        </Card>
      </div>

      {sesionEnCurso && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="py-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <Badge variant="info">En curso</Badge>
                <p className="font-semibold text-slate-900 mt-2">
                  {sesionEnCurso.asignacion.rutina.nombre}
                </p>
              </div>
            </div>
            <div className="mb-3">
              <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                <span>Progreso</span>
                <span>
                  {sesionEnCurso.ejercicios.filter((e) => e.estado === 'COMPLETADO').length} /
                  {sesionEnCurso.ejercicios.length}
                </span>
              </div>
              <div className="h-2 bg-blue-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all"
                  style={{
                    width: `${(sesionEnCurso.ejercicios.filter((e) => e.estado === 'COMPLETADO').length / sesionEnCurso.ejercicios.length) * 100}%`,
                  }}
                />
              </div>
            </div>
            <Link
              href={`/alumno/rutina/${sesionEnCurso.id}`}
              className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              Continuar sesión
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </CardContent>
        </Card>
      )}

      {asignacionActiva && !sesionEnCurso && (
        <Card>
          <CardContent className="py-5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wide font-medium">Rutina asignada</p>
                <h2 className="text-lg font-bold text-slate-900 mt-1">
                  {asignacionActiva.rutina.nombre}
                </h2>
              </div>
            </div>

            <div className="flex gap-1 mb-4">
              {['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'].map((dia) => {
                const esDia = asignacionActiva.rutina.dias.some((d) => d.dia === dia);
                const esHoy = dia === hoy;
                return (
                  <span
                    key={dia}
                    className={`
                      flex-1 h-1.5 rounded-full
                      ${esDia
                        ? esHoy
                          ? 'bg-blue-600'
                          : 'bg-blue-300'
                        : 'bg-slate-200'
                      }
                    `}
                  />
                );
              })}
            </div>

            <p className="text-sm text-slate-600 mb-4">
              {asignacionActiva.rutina.ejercicios.length} ejercicios en esta rutina
            </p>

            {esHoyDiaEntrenamiento && (
              <AlumnoDashboardClient asignacionId={asignacionActiva.id} />
            )}
          </CardContent>
        </Card>
      )}

      {!asignacionActiva && (
        <Card>
          <CardContent className="text-center py-10">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <p className="text-slate-600 font-medium">No tienes rutina asignada</p>
            <p className="text-slate-400 text-sm mt-1">
              Conéctate con un profesor para recibir tu rutina
            </p>
            <Link href="/alumno/red" className="inline-block mt-4">
              <span className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                Buscar profesor
              </span>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
