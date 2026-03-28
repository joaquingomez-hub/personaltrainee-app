import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { EstadoRutinaBadge } from '@/components/ui/badge';
import { RutinasFilter } from './rutinas-filter';

const DIAS_LABELS: Record<string, string> = {
  LUNES: 'L',
  MARTES: 'M',
  MIERCOLES: 'X',
  JUEVES: 'J',
  VIERNES: 'V',
  SABADO: 'S',
  DOMINGO: 'D',
};

export default async function RutinasPage({
  searchParams,
}: {
  searchParams: { estado?: string };
}) {
  const session = await auth();
  const userId = parseInt(session!.user!.id!);

  const rutinas = await prisma.rutina.findMany({
    where: {
      profesorId: userId,
      estado: searchParams.estado ? (searchParams.estado as any) : undefined,
    },
    include: {
      dias: true,
      ejercicios: true,
      _count: { select: { asignaciones: { where: { activa: true } } } },
    },
    orderBy: { creadoEn: 'desc' },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Rutinas</h1>
          <p className="text-slate-500 mt-1">{rutinas.length} rutina(s)</p>
        </div>
        <Link href="/profesor/rutinas/nueva">
          <Button>+ Nueva rutina</Button>
        </Link>
      </div>

      <RutinasFilter currentEstado={searchParams.estado || ''} />

      {rutinas.length === 0 ? (
        <Card>
          <CardContent className="text-center py-16">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <p className="text-slate-600 font-medium">No hay rutinas todavía</p>
            <p className="text-slate-400 text-sm mt-1">
              {searchParams.estado ? 'No hay rutinas con este estado' : 'Crea tu primera rutina'}
            </p>
            {!searchParams.estado && (
              <Link href="/profesor/rutinas/nueva" className="inline-block mt-4">
                <Button>Crear rutina</Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rutinas.map((rutina) => (
            <Link key={rutina.id} href={`/profesor/rutinas/${rutina.id}`}>
              <Card className="h-full hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer">
                <CardContent className="py-5">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-slate-900 text-sm pr-2 leading-tight">
                      {rutina.nombre}
                    </h3>
                    <EstadoRutinaBadge estado={rutina.estado} />
                  </div>

                  {rutina.descripcion && (
                    <p className="text-xs text-slate-500 mb-3 line-clamp-2">{rutina.descripcion}</p>
                  )}

                  <div className="flex items-center gap-1 mb-3">
                    {['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'].map((dia) => (
                      <span
                        key={dia}
                        className={`
                          w-7 h-7 rounded-full text-xs flex items-center justify-center font-medium
                          ${rutina.dias.some((d) => d.dia === dia)
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-400'
                          }
                        `}
                      >
                        {DIAS_LABELS[dia]}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span>{rutina.ejercicios.length} ejercicio(s)</span>
                    <span>{rutina._count.asignaciones} alumno(s) activo(s)</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
