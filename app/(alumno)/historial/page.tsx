import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { EstadoSesionBadge } from '@/components/ui/badge';

export default async function HistorialPage() {
  const session = await auth();
  const userId = parseInt(session!.user!.id!);

  const sesiones = await prisma.sesionEntrenamiento.findMany({
    where: { alumnoId: userId },
    include: {
      asignacion: {
        include: { rutina: { select: { id: true, nombre: true } } },
      },
      ejercicios: true,
    },
    orderBy: { iniciadaEn: 'desc' },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Historial</h1>
        <p className="text-slate-500 mt-1">{sesiones.length} sesión(es) registrada(s)</p>
      </div>

      {sesiones.length === 0 ? (
        <Card>
          <CardContent className="text-center py-16">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-slate-600 font-medium">No hay sesiones todavía</p>
            <p className="text-slate-400 text-sm mt-1">Completa tu primera sesión de entrenamiento</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {sesiones.map((sesion) => {
            const totalEj = sesion.ejercicios.length;
            const completados = sesion.ejercicios.filter((e) => e.estado === 'COMPLETADO').length;
            const progreso = totalEj > 0 ? Math.round((completados / totalEj) * 100) : 0;

            const duracionMs = sesion.finalizadaEn
              ? sesion.finalizadaEn.getTime() - sesion.iniciadaEn.getTime()
              : null;
            const duracionMin = duracionMs ? Math.round(duracionMs / 60000) : null;

            return (
              <Link
                key={sesion.id}
                href={sesion.estado === 'EN_CURSO' ? `/alumno/rutina/${sesion.id}` : '#'}
                className={sesion.estado === 'EN_CURSO' ? 'block' : 'block cursor-default'}
              >
                <Card className={sesion.estado === 'EN_CURSO' ? 'hover:border-blue-300 hover:shadow-sm transition-all' : ''}>
                  <CardContent className="py-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-medium text-slate-900 text-sm">
                          {sesion.asignacion.rutina.nombre}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {new Date(sesion.fechaSesion).toLocaleDateString('es-ES', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </p>
                      </div>
                      <EstadoSesionBadge estado={sesion.estado} />
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-500">
                      <span>{completados}/{totalEj} ejercicios</span>
                      {duracionMin !== null && <span>{duracionMin} min</span>}
                      <span>{progreso}% completado</span>
                    </div>

                    {totalEj > 0 && (
                      <div className="mt-3 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            sesion.estado === 'COMPLETADA' ? 'bg-green-500' : 'bg-blue-500'
                          }`}
                          style={{ width: `${progreso}%` }}
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
