import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge, EstadoRutinaBadge } from '@/components/ui/badge';
import { PendingRequestsWidget } from './pending-requests-widget';

export default async function ProfesorDashboard() {
  const session = await auth();
  const userId = parseInt(session!.user!.id!);

  const [alumnosConectados, rutinasActivas, totalEjercicios, solicitudesPendientes, alumnosActivos] =
    await Promise.all([
      prisma.conexionSolicitud.count({
        where: {
          estado: 'ACEPTADA',
          OR: [{ solicitanteId: userId }, { receptorId: userId }],
        },
      }),
      prisma.rutina.count({ where: { profesorId: userId, estado: 'ACTIVA' } }),
      prisma.ejercicio.count({ where: { profesorId: userId, activo: true } }),
      prisma.conexionSolicitud.findMany({
        where: { receptorId: userId, estado: 'PENDIENTE' },
        include: {
          solicitante: {
            select: { id: true, nombre: true, email: true, rolCuenta: true },
          },
        },
        orderBy: { creadoEn: 'desc' },
      }),
      prisma.rutinaAsignacion.findMany({
        where: { profesorId: userId, activa: true },
        include: {
          alumno: { select: { id: true, nombre: true, email: true } },
          rutina: { select: { id: true, nombre: true, estado: true } },
          sesiones: {
            where: { estado: 'EN_CURSO' },
            take: 1,
          },
        },
        take: 10,
      }),
    ]);

  const metrics = [
    {
      label: 'Alumnos conectados',
      value: alumnosConectados,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      color: 'text-blue-600 bg-blue-100',
    },
    {
      label: 'Rutinas activas',
      value: rutinasActivas,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      ),
      color: 'text-green-600 bg-green-100',
    },
    {
      label: 'Ejercicios creados',
      value: totalEjercicios,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
      color: 'text-purple-600 bg-purple-100',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1">Resumen de tu actividad</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {metrics.map((m) => (
          <Card key={m.label}>
            <CardContent className="flex items-center gap-4 py-5">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${m.color}`}>
                {m.icon}
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{m.value}</p>
                <p className="text-sm text-slate-500">{m.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {solicitudesPendientes.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-slate-900 mb-4">
            Solicitudes pendientes
            <Badge variant="warning" className="ml-2">{solicitudesPendientes.length}</Badge>
          </h2>
          <PendingRequestsWidget solicitudes={solicitudesPendientes as any} />
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900">Alumnos activos</h2>
          <Link href="/profesor/red" className="text-sm text-blue-600 hover:text-blue-700">
            Ver todos
          </Link>
        </div>

        {alumnosActivos.length === 0 ? (
          <Card>
            <CardContent className="text-center py-10">
              <p className="text-slate-500 mb-4">
                No tienes alumnos con rutinas asignadas todavía
              </p>
              <Link
                href="/profesor/red"
                className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium text-sm"
              >
                Conectar con alumnos
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {alumnosActivos.map((asig) => (
              <Card key={asig.id}>
                <CardContent className="flex items-center justify-between py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center font-bold text-blue-700">
                      {asig.alumno.nombre.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-slate-900 text-sm">{asig.alumno.nombre}</p>
                      <p className="text-xs text-slate-500">{asig.alumno.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-slate-700 font-medium">{asig.rutina.nombre}</p>
                    <div className="flex items-center gap-2 mt-1 justify-end">
                      <EstadoRutinaBadge estado={asig.rutina.estado} />
                      {asig.sesiones.length > 0 && (
                        <Badge variant="info">Entrenando ahora</Badge>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
