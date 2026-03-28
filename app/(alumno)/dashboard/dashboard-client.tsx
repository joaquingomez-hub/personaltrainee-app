'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

interface AlumnoDashboardClientProps {
  asignacionId: number;
}

export function AlumnoDashboardClient({ asignacionId }: AlumnoDashboardClientProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const iniciarSesion = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/sesiones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ asignacionId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Error al iniciar sesión');
        return;
      }
      router.push(`/alumno/rutina/${data.sesion.id}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {error && <p className="text-sm text-red-600 mb-3">{error}</p>}
      <Button onClick={iniciarSesion} loading={loading} className="w-full">
        Iniciar sesión de hoy
      </Button>
    </div>
  );
}
