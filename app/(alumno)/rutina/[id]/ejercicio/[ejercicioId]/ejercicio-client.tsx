'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { CountdownTimer } from '@/components/alumno/countdown-timer';

interface EjercicioSesionClientProps {
  sesionId: number;
  sesionEjercicioId: number;
  series: number;
  descansoSeg: number;
  estadoInicial: string;
  seriesCompletadasInicial: number;
  sesionActiva: boolean;
}

export function EjercicioSesionClient({
  sesionId,
  sesionEjercicioId,
  series,
  descansoSeg,
  estadoInicial,
  seriesCompletadasInicial,
  sesionActiva,
}: EjercicioSesionClientProps) {
  const router = useRouter();
  const [estado, setEstado] = useState(estadoInicial);
  const [seriesCompletadas, setSeriesCompletadas] = useState(seriesCompletadasInicial);
  const [showCountdown, setShowCountdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notas, setNotas] = useState('');

  const isCompleted = estado === 'COMPLETADO' || estado === 'SALTADO';

  const updateEjercicio = async (data: {
    estado?: string;
    seriesCompletadas?: number;
    notas?: string;
  }) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/sesiones/${sesionId}/ejercicio/${sesionEjercicioId}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            estado: data.estado || estado,
            seriesCompletadas: data.seriesCompletadas ?? seriesCompletadas,
            notas: data.notas ?? notas,
          }),
        }
      );
      const result = await res.json();
      if (res.ok) {
        if (data.estado) setEstado(data.estado);
        if (data.seriesCompletadas !== undefined) setSeriesCompletadas(data.seriesCompletadas);
      }
    } finally {
      setLoading(false);
    }
  };

  const iniciarEjercicio = async () => {
    await updateEjercicio({ estado: 'EN_CURSO' });
  };

  const completarSerie = async () => {
    const nuevasSeries = seriesCompletadas + 1;
    setShowCountdown(true);
    await updateEjercicio({ seriesCompletadas: nuevasSeries });
    if (nuevasSeries >= series) {
      setShowCountdown(false);
      await updateEjercicio({ estado: 'COMPLETADO', seriesCompletadas: nuevasSeries });
    }
  };

  const completarEjercicio = async () => {
    await updateEjercicio({ estado: 'COMPLETADO', seriesCompletadas: series });
    router.push(`/alumno/rutina/${sesionId}`);
  };

  const saltarEjercicio = async () => {
    if (!confirm('¿Saltarte este ejercicio?')) return;
    await updateEjercicio({ estado: 'SALTADO' });
    router.push(`/alumno/rutina/${sesionId}`);
  };

  if (!sesionActiva) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
        <p className="text-slate-500 text-sm">La sesión ya no está activa</p>
      </div>
    );
  }

  if (isCompleted) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center">
        <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-3">
          <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="font-semibold text-green-800 mb-1">
          {estado === 'COMPLETADO' ? 'Ejercicio completado' : 'Ejercicio saltado'}
        </p>
        <Button
          variant="outline"
          onClick={() => router.push(`/alumno/rutina/${sesionId}`)}
          className="mt-3"
        >
          Volver a la sesión
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-slate-700">Progreso de series</span>
          <span className="text-sm font-bold text-slate-900">{seriesCompletadas}/{series}</span>
        </div>
        <div className="flex gap-2">
          {Array.from({ length: series }).map((_, i) => (
            <div
              key={i}
              className={`
                flex-1 h-3 rounded-full transition-colors
                ${i < seriesCompletadas ? 'bg-green-500' : 'bg-slate-100'}
              `}
            />
          ))}
        </div>
      </div>

      {showCountdown && seriesCompletadas < series && (
        <CountdownTimer
          seconds={descansoSeg}
          onComplete={() => setShowCountdown(false)}
        />
      )}

      {estado === 'PENDIENTE' && (
        <Button className="w-full" size="lg" loading={loading} onClick={iniciarEjercicio}>
          Comenzar ejercicio
        </Button>
      )}

      {estado === 'EN_CURSO' && !showCountdown && (
        <div className="space-y-3">
          <Button
            className="w-full"
            size="lg"
            loading={loading}
            onClick={completarSerie}
            disabled={seriesCompletadas >= series}
          >
            Serie {seriesCompletadas + 1} completada
          </Button>

          <Button
            variant="secondary"
            className="w-full"
            size="lg"
            loading={loading}
            onClick={completarEjercicio}
          >
            Marcar ejercicio como completado
          </Button>
        </div>
      )}

      {!isCompleted && (
        <div className="space-y-2">
          <textarea
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Notas sobre este ejercicio (opcional)..."
            rows={2}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
          <button
            type="button"
            onClick={saltarEjercicio}
            className="text-sm text-slate-400 hover:text-slate-600 w-full text-center"
          >
            Saltar este ejercicio
          </button>
        </div>
      )}
    </div>
  );
}
