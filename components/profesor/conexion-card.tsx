'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rolCuenta: string;
  avatarUrl?: string | null;
}

interface ConexionCardProps {
  conexionId: number;
  usuario: Usuario;
  tipo: 'pendiente' | 'activa';
  onAccept?: (id: number) => void;
  onReject?: (id: number) => void;
  onDelete?: (id: number) => void;
}

export function ConexionCard({
  conexionId,
  usuario,
  tipo,
  onAccept,
  onReject,
  onDelete,
}: ConexionCardProps) {
  const [loading, setLoading] = useState(false);

  const handleAccept = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/conexiones/${conexionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accion: 'ACEPTAR' }),
      });
      if (res.ok) onAccept?.(conexionId);
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/conexiones/${conexionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accion: 'RECHAZAR' }),
      });
      if (res.ok) onReject?.(conexionId);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('¿Estás seguro de que deseas eliminar esta conexión?')) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/conexiones/${conexionId}`, { method: 'DELETE' });
      if (res.ok) onDelete?.(conexionId);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center font-bold text-blue-700 text-lg flex-shrink-0">
          {usuario.nombre.charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="font-medium text-slate-900 text-sm">{usuario.nombre}</p>
          <p className="text-xs text-slate-500">{usuario.email}</p>
          <Badge variant={usuario.rolCuenta === 'PROFESOR' ? 'default' : 'info'} className="mt-1">
            {usuario.rolCuenta === 'PROFESOR' ? 'Profesor' : 'Alumno'}
          </Badge>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        {tipo === 'pendiente' && (
          <>
            <Button
              variant="primary"
              size="sm"
              loading={loading}
              onClick={handleAccept}
            >
              Aceptar
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={loading}
              onClick={handleReject}
            >
              Rechazar
            </Button>
          </>
        )}
        {tipo === 'activa' && (
          <Button
            variant="ghost"
            size="sm"
            loading={loading}
            onClick={handleDelete}
            className="text-red-500 hover:text-red-700 hover:bg-red-50"
          >
            Eliminar
          </Button>
        )}
      </div>
    </div>
  );
}

interface BuscarUsuarioCardProps {
  usuario: Usuario;
  onSendRequest: (userId: number) => Promise<void>;
  estadoConexion?: string;
}

export function BuscarUsuarioCard({
  usuario,
  onSendRequest,
  estadoConexion,
}: BuscarUsuarioCardProps) {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSend = async () => {
    setLoading(true);
    try {
      await onSendRequest(usuario.id);
      setSent(true);
    } finally {
      setLoading(false);
    }
  };

  const isConnected = estadoConexion === 'ACEPTADA';
  const isPending = estadoConexion === 'PENDIENTE';

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center font-bold text-slate-600 text-lg flex-shrink-0">
          {usuario.nombre.charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="font-medium text-slate-900 text-sm">{usuario.nombre}</p>
          <p className="text-xs text-slate-500">{usuario.email}</p>
        </div>
      </div>

      <div className="flex-shrink-0">
        {isConnected ? (
          <Badge variant="success">Conectado</Badge>
        ) : isPending ? (
          <Badge variant="warning">Pendiente</Badge>
        ) : sent ? (
          <Badge variant="warning">Enviada</Badge>
        ) : (
          <Button size="sm" variant="outline" loading={loading} onClick={handleSend}>
            Conectar
          </Button>
        )}
      </div>
    </div>
  );
}
