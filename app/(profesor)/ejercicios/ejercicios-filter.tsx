'use client';

import { useRouter, usePathname } from 'next/navigation';
import { Input, Select } from '@/components/ui/input';

interface Categoria {
  id: number;
  nombre: string;
}

interface EjerciciosFilterProps {
  categorias: Categoria[];
  currentSearch: string;
  currentCategoriaId: string;
}

export function EjerciciosFilter({
  categorias,
  currentSearch,
  currentCategoriaId,
}: EjerciciosFilterProps) {
  const router = useRouter();
  const pathname = usePathname();

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams();
    if (key === 'search') {
      if (value) params.set('search', value);
      if (currentCategoriaId) params.set('categoriaId', currentCategoriaId);
    } else {
      if (currentSearch) params.set('search', currentSearch);
      if (value) params.set('categoriaId', value);
    }
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <div className="flex-1">
        <Input
          placeholder="Buscar ejercicio..."
          defaultValue={currentSearch}
          onChange={(e) => {
            const timeout = setTimeout(() => updateFilter('search', e.target.value), 400);
            return () => clearTimeout(timeout);
          }}
        />
      </div>
      <Select
        value={currentCategoriaId}
        onChange={(e) => updateFilter('categoriaId', e.target.value)}
        options={categorias.map((c) => ({ value: c.id, label: c.nombre }))}
        placeholder="Todas las categorías"
        className="sm:w-52"
      />
    </div>
  );
}
