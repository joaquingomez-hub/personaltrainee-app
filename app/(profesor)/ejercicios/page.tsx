import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge, EstadoRutinaBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EjerciciosFilter } from './ejercicios-filter';

export default async function EjerciciosPage({
  searchParams,
}: {
  searchParams: { search?: string; categoriaId?: string };
}) {
  const session = await auth();
  const userId = parseInt(session!.user!.id!);

  const [ejercicios, categorias] = await Promise.all([
    prisma.ejercicio.findMany({
      where: {
        profesorId: userId,
        activo: true,
        nombre: searchParams.search ? { contains: searchParams.search } : undefined,
        categoriaId: searchParams.categoriaId ? parseInt(searchParams.categoriaId) : undefined,
      },
      include: {
        categoria: true,
        pasos: { orderBy: { orden: 'asc' } },
        _count: { select: { rutinaEjercicios: true } },
      },
      orderBy: { creadoEn: 'desc' },
    }),
    prisma.categoriaEjercicio.findMany({ orderBy: { nombre: 'asc' } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ejercicios</h1>
          <p className="text-slate-500 mt-1">{ejercicios.length} ejercicio(s)</p>
        </div>
        <Link href="/profesor/ejercicios/nuevo">
          <Button>+ Nuevo ejercicio</Button>
        </Link>
      </div>

      <EjerciciosFilter
        categorias={categorias}
        currentSearch={searchParams.search || ''}
        currentCategoriaId={searchParams.categoriaId || ''}
      />

      {ejercicios.length === 0 ? (
        <Card>
          <CardContent className="text-center py-16">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <p className="text-slate-600 font-medium">No hay ejercicios todavía</p>
            <p className="text-slate-400 text-sm mt-1">
              {searchParams.search || searchParams.categoriaId
                ? 'Intenta con otros filtros'
                : 'Crea tu primer ejercicio'}
            </p>
            {!searchParams.search && !searchParams.categoriaId && (
              <Link href="/profesor/ejercicios/nuevo" className="inline-block mt-4">
                <Button>Crear ejercicio</Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ejercicios.map((ej) => (
            <Link key={ej.id} href={`/profesor/ejercicios/${ej.id}`}>
              <Card className="h-full hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer">
                <CardContent className="py-5">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-semibold text-slate-900 text-sm leading-tight pr-2">
                      {ej.nombre}
                    </h3>
                    <Badge variant="gray">{ej.categoria.nombre}</Badge>
                  </div>

                  {ej.descripcion && (
                    <p className="text-xs text-slate-500 mb-3 line-clamp-2">{ej.descripcion}</p>
                  )}

                  <div className="flex items-center gap-3 text-xs text-slate-500 mt-auto">
                    <span className="flex items-center gap-1">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                      </svg>
                      {ej.series} series
                    </span>
                    {ej.repeticiones && <span>{ej.repeticiones} reps</span>}
                    {ej.duracionSeg && <span>{ej.duracionSeg}s</span>}
                    <span>{ej.descansoSeg}s descanso</span>
                  </div>

                  {ej._count.rutinaEjercicios > 0 && (
                    <p className="text-xs text-slate-400 mt-2">
                      Usado en {ej._count.rutinaEjercicios} rutina(s)
                    </p>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
