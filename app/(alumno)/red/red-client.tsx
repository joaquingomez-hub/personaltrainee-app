'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ConexionCard, BuscarUsuarioCard } from '@/components/profesor/conexion-card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rolCuenta: string;
}

interface ConexionItem {
  id: number;
  usuario: Usuario;
}

interface AlumnoRedClientProps {
  conexionesIniciales: ConexionItem[];
  pendientesIniciales: ConexionItem[];
  userId: number;
}

export function AlumnoRedClient({
  conexionesIniciales,
  pendientesIniciales,
  userId,
}: AlumnoRedClientProps) {
  const router = useRouter();
  const [conexiones, setConexiones] = useState(conexionesIniciales);
  const [pendientes, setPendientes] = useState(pendientesIniciales);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Usuario[]>([]);
  const [searching, setSearching] = useState(false);

  const handleSearch = async (q: string) => {
    setSearchQuery(q);
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(`/api/conexiones/buscar?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setSearchResults(data.usuarios || []);
    } finally {
      setSearching(false);
    }
  };

  const handleSendRequest = async (receptorId: number) => {
    const res = await fetch('/api/conexiones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ receptorId }),
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || 'Error al enviar solicitud');
    }
  };

  const handleAccept = (id: number) => {
    const item = pendientes.find((p) => p.id === id);
    if (item) {
      setConexiones((prev) => [...prev, item]);
      setPendientes((prev) => prev.filter((p) => p.id !== id));
    }
    router.refresh();
  };

  const handleReject = (id: number) => {
    setPendientes((prev) => prev.filter((p) => p.id !== id));
    router.refresh();
  };

  const handleDelete = (id: number) => {
    setConexiones((prev) => prev.filter((c) => c.id !== id));
    router.refresh();
  };

  const getEstadoConexion = (userId: number): string | undefined => {
    if (conexiones.find((c) => c.usuario.id === userId)) return 'ACEPTADA';
    if (pendientes.find((p) => p.usuario.id === userId)) return 'PENDIENTE';
    return undefined;
  };

  return (
    <div className="space-y-8">
      <div>
        <label className="text-sm font-medium text-slate-700 block mb-2">
          Buscar profesores
        </label>
        <Input
          placeholder="Buscar por nombre o email..."
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
        />

        {searching && <p className="text-sm text-slate-500 mt-2">Buscando...</p>}

        {searchResults.length > 0 && (
          <div className="mt-3 space-y-2">
            <p className="text-xs text-slate-500">{searchResults.length} resultado(s)</p>
            {searchResults.map((user) => (
              <BuscarUsuarioCard
                key={user.id}
                usuario={user}
                onSendRequest={handleSendRequest}
                estadoConexion={getEstadoConexion(user.id)}
              />
            ))}
          </div>
        )}

        {searchQuery.length >= 2 && !searching && searchResults.length === 0 && (
          <p className="text-sm text-slate-500 mt-2">No se encontraron profesores</p>
        )}
      </div>

      {pendientes.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            Solicitudes recibidas
            <Badge variant="warning">{pendientes.length}</Badge>
          </h2>
          <div className="space-y-3">
            {pendientes.map((item) => (
              <ConexionCard
                key={item.id}
                conexionId={item.id}
                usuario={item.usuario}
                tipo="pendiente"
                onAccept={handleAccept}
                onReject={handleReject}
              />
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-lg font-semibold text-slate-900 mb-4">
          Profesores conectados
          <span className="text-slate-400 font-normal text-base ml-2">({conexiones.length})</span>
        </h2>

        {conexiones.length === 0 ? (
          <div className="text-center py-8 bg-white border border-slate-200 rounded-xl">
            <p className="text-slate-500 text-sm">No tienes profesores conectados todavía</p>
            <p className="text-slate-400 text-xs mt-1">
              Busca profesores y envía solicitudes de conexión
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {conexiones.map((item) => (
              <ConexionCard
                key={item.id}
                conexionId={item.id}
                usuario={item.usuario}
                tipo="activa"
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
