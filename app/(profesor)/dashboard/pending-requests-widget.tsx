'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ConexionCard } from '@/components/profesor/conexion-card';

interface Solicitud {
  id: number;
  solicitante: {
    id: number;
    nombre: string;
    email: string;
    rolCuenta: string;
    avatarUrl?: string | null;
  };
}

interface PendingRequestsWidgetProps {
  solicitudes: Solicitud[];
}

export function PendingRequestsWidget({ solicitudes }: PendingRequestsWidgetProps) {
  const router = useRouter();
  const [items, setItems] = useState(solicitudes);

  const handleAccept = (id: number) => {
    setItems((prev) => prev.filter((s) => s.id !== id));
    router.refresh();
  };

  const handleReject = (id: number) => {
    setItems((prev) => prev.filter((s) => s.id !== id));
    router.refresh();
  };

  if (items.length === 0) return null;

  return (
    <div className="space-y-3">
      {items.map((solicitud) => (
        <ConexionCard
          key={solicitud.id}
          conexionId={solicitud.id}
          usuario={solicitud.solicitante}
          tipo="pendiente"
          onAccept={handleAccept}
          onReject={handleReject}
        />
      ))}
    </div>
  );
}
