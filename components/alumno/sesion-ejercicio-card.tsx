'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';

interface SesionEjercicioCardProps {
  sesionId: number;
  sesionEjercicioId: number;
  nombre: string;
  categoria: string;
  series: number;
  repeticiones?: number | null;
  duracionSeg?: number | null;
  estado: string;
  orden: number;
}

const estadoConfig: Record<string, { label: string; variant: any; icon: string }> = {
  PENDIENTE: { label: 'Pendiente', variant: 'gray', icon: '○' },
  EN_CURSO: { label: 'En curso', variant: 'info', icon: '◉' },
  COMPLETADO: { label: 'Completado', variant: 'success', icon: '✓' },
  SALTADO: { label: 'Saltado', variant: 'warning', icon: '→' },
};

export function SesionEjercicioCard({
  sesionId,
  sesionEjercicioId,
  nombre,
  categoria,
  series,
  repeticiones,
  duracionSeg,
  estado,
  orden,
}: SesionEjercicioCardProps) {
  const config = estadoConfig[estado] || estadoConfig.PENDIENTE;
  const isCompleted = estado === 'COMPLETADO';
  const isSkipped = estado === 'SALTADO';

  return (
    <Link
      href={`/alumno/rutina/${sesionId}/ejercicio/${sesionEjercicioId}`}
      className={`
        block bg-white border rounded-xl p-4 transition-all
        ${isCompleted
          ? 'border-green-200 bg-green-50 opacity-75'
          : isSkipped
          ? 'border-slate-200 opacity-60'
          : 'border-slate-200 hover:border-blue-300 hover:shadow-sm'
        }
      `}
    >
      <div className="flex items-start gap-3">
        <div
          className={`
            w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0
            ${isCompleted
              ? 'bg-green-500 text-white'
              : estado === 'EN_CURSO'
              ? 'bg-blue-500 text-white'
              : 'bg-slate-100 text-slate-500'
            }
          `}
        >
          {isCompleted ? '✓' : orden}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className={`font-medium text-sm ${isCompleted ? 'text-green-800 line-through' : 'text-slate-900'}`}>
              {nombre}
            </p>
            <Badge variant={config.variant}>{config.label}</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">{categoria}</p>
          <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
            <span>{series} serie{series > 1 ? 's' : ''}</span>
            {repeticiones && <span>{repeticiones} reps</span>}
            {duracionSeg && <span>{duracionSeg}s</span>}
          </div>
        </div>
      </div>
    </Link>
  );
}
