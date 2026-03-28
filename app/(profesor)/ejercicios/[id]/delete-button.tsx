'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function DeleteEjercicioButton({ ejercicioId }: { ejercicioId: number }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!confirm('¿Estás seguro de eliminar este ejercicio?')) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/ejercicios/${ejercicioId}`, { method: 'DELETE' });
      if (res.ok) {
        router.push('/profesor/ejercicios');
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button variant="danger" size="sm" loading={loading} onClick={handleDelete}>
      Eliminar
    </Button>
  );
}
