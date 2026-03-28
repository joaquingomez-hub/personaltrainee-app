'use client';

import { useRouter, usePathname } from 'next/navigation';

const ESTADOS = [
  { value: '', label: 'Todos' },
  { value: 'BORRADOR', label: 'Borrador' },
  { value: 'ACTIVA', label: 'Activa' },
  { value: 'ARCHIVADA', label: 'Archivada' },
];

export function RutinasFilter({ currentEstado }: { currentEstado: string }) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <div className="flex gap-2 flex-wrap">
      {ESTADOS.map((e) => (
        <button
          key={e.value}
          onClick={() => {
            const params = e.value ? `?estado=${e.value}` : '';
            router.push(`${pathname}${params}`);
          }}
          className={`
            px-4 py-2 rounded-lg text-sm font-medium transition-colors
            ${currentEstado === e.value
              ? 'bg-blue-600 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }
          `}
        >
          {e.label}
        </button>
      ))}
    </div>
  );
}
