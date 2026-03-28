'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface Alumno {
  id: number;
  nombre: string;
  email: string;
}

interface Asignacion {
  id: number;
  alumnoId: number;
  alumno: Alumno;
}

interface AsignarRutinaWidgetProps {
  rutinaId: number;
  alumnosConectados: Alumno[];
  asignacionesActivas: Asignacion[];
}

export function AsignarRutinaWidget({
  rutinaId,
  alumnosConectados,
  asignacionesActivas,
}: AsignarRutinaWidgetProps) {
  const router = useRouter();
  const [selectedAlumno, setSelectedAlumno] = useState<number | ''>('');
  const [fechaInicio, setFechaInicio] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const asignadosIds = asignacionesActivas.map((a) => a.alumnoId);
  const alumnosNoAsignados = alumnosConectados.filter((a) => !asignadosIds.includes(a.id));

  const handleAsignar = async () => {
    if (!selectedAlumno) {
      setError('Selecciona un alumno');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/rutinas/${rutinaId}/asignar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alumnoId: Number(selectedAlumno), fechaInicio }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Error al asignar');
        return;
      }
      setSelectedAlumno('');
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const handleDesasignar = async (alumnoId: number) => {
    if (!confirm('¿Desasignar esta rutina al alumno?')) return;
    try {
      await fetch(`/api/rutinas/${rutinaId}/asignar/${alumnoId}`, { method: 'DELETE' });
      router.refresh();
    } catch {}
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Asignación a alumnos</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {asignacionesActivas.length > 0 && (
          <div>
            <p className="text-sm font-medium text-slate-700 mb-2">Alumnos con esta rutina</p>
            <div className="space-y-2">
              {asignacionesActivas.map((asig) => (
                <div key={asig.id} className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 bg-green-200 rounded-full flex items-center justify-center text-green-800 text-sm font-bold">
                      {asig.alumno.nombre.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-800">{asig.alumno.nombre}</p>
                      <p className="text-xs text-slate-500">{asig.alumno.email}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDesasignar(asig.alumnoId)}
                    className="text-xs text-red-500 hover:text-red-700"
                  >
                    Quitar
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {alumnosNoAsignados.length > 0 && (
          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-700">Asignar a nuevo alumno</p>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex gap-2">
              <select
                value={selectedAlumno}
                onChange={(e) => setSelectedAlumno(Number(e.target.value) || '')}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Selecciona un alumno</option>
                {alumnosNoAsignados.map((a) => (
                  <option key={a.id} value={a.id}>{a.nombre}</option>
                ))}
              </select>
              <input
                type="date"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Button size="sm" loading={loading} onClick={handleAsignar}>
                Asignar
              </Button>
            </div>
          </div>
        )}

        {alumnosNoAsignados.length === 0 && asignacionesActivas.length === 0 && (
          <p className="text-sm text-slate-500">No hay alumnos conectados para asignar</p>
        )}
      </CardContent>
    </Card>
  );
}
