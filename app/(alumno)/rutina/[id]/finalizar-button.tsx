'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function FinalizarSesionButton({ sesionId }: { sesionId: number }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleFinalizar = async () => {
    if (!confirm('¿Finalizar la sesión de entrenamiento?')) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/sesiones/${sesionId}/finalizar`, { method: 'POST' });
      if (res.ok) {
        router.push('/alumno/historial');
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant="danger"
      className="w-full shadow-lg"
      size="lg"
      loading={loading}
      onClick={handleFinalizar}
    >
      Finalizar sesión
    </Button>
  );
}
