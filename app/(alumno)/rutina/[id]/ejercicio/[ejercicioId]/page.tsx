import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { EjercicioSesionClient } from './ejercicio-client';

function getYouTubeId(url: string): string | null {
  const match = url.match(
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/
  );
  return match ? match[1] : null;
}

export default async function EjercicioSesionPage({
  params,
}: {
  params: { id: string; ejercicioId: string };
}) {
  const session = await auth();
  const userId = parseInt(session!.user!.id!);
  const sesionId = parseInt(params.id);
  const sesionEjercicioId = parseInt(params.ejercicioId);

  const sesionEjercicio = await prisma.sesionEjercicio.findFirst({
    where: {
      id: sesionEjercicioId,
      sesionId,
      sesion: { alumnoId: userId },
    },
    include: {
      sesion: true,
      rutinaEjercicio: {
        include: {
          ejercicio: {
            include: {
              categoria: true,
              pasos: { orderBy: { orden: 'asc' } },
            },
          },
        },
      },
    },
  });

  if (!sesionEjercicio) notFound();

  const re = sesionEjercicio.rutinaEjercicio;
  const ej = re.ejercicio;
  const series = re.seriesOverride ?? ej.series;
  const repeticiones = re.repeticionesOverride ?? ej.repeticiones;
  const duracionSeg = re.duracionSegOverride ?? ej.duracionSeg;
  const descansoSeg = re.descansoSegOverride ?? ej.descansoSeg;

  const youtubeId = ej.videoUrl ? getYouTubeId(ej.videoUrl) : null;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href={`/alumno/rutina/${sesionId}`} className="text-slate-400 hover:text-slate-600">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-slate-900">{ej.nombre}</h1>
          <Badge variant="gray" className="mt-1">{ej.categoria.nombre}</Badge>
        </div>
      </div>

      {ej.descripcion && (
        <p className="text-slate-600 text-sm">{ej.descripcion}</p>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Series', value: series },
          repeticiones ? { label: 'Repeticiones', value: repeticiones } : null,
          duracionSeg ? { label: 'Duración', value: `${duracionSeg}s` } : null,
          { label: 'Descanso', value: `${descansoSeg}s` },
        ]
          .filter(Boolean)
          .map((item) => (
            <div key={item!.label} className="bg-white border border-slate-200 rounded-xl p-3 text-center">
              <p className="text-lg font-bold text-slate-900">{item!.value}</p>
              <p className="text-xs text-slate-500">{item!.label}</p>
            </div>
          ))}
      </div>

      {ej.videoUrl && (
        <div>
          {youtubeId ? (
            <div className="aspect-video rounded-xl overflow-hidden bg-slate-100">
              <iframe
                src={`https://www.youtube.com/embed/${youtubeId}`}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <a
              href={ej.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Ver video
            </a>
          )}
        </div>
      )}

      {ej.pasos.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-slate-900 mb-3">Pasos de ejecución</h2>
          <div className="space-y-2">
            {ej.pasos.map((paso) => (
              <div key={paso.id} className="flex items-start gap-3 bg-white border border-slate-200 rounded-lg p-3">
                <span className="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {paso.orden}
                </span>
                <p className="text-sm text-slate-700">{paso.descripcion}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {re.notas && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
          <p className="text-xs font-medium text-yellow-800 mb-1">Notas del profesor</p>
          <p className="text-sm text-yellow-700">{re.notas}</p>
        </div>
      )}

      <EjercicioSesionClient
        sesionId={sesionId}
        sesionEjercicioId={sesionEjercicioId}
        series={series}
        descansoSeg={descansoSeg}
        estadoInicial={sesionEjercicio.estado}
        seriesCompletadasInicial={sesionEjercicio.seriesCompletadas}
        sesionActiva={sesionEjercicio.sesion.estado === 'EN_CURSO'}
      />
    </div>
  );
}
