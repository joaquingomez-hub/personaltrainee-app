'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const DIAS = [
  { key: 'LUNES', label: 'L' },
  { key: 'MARTES', label: 'M' },
  { key: 'MIERCOLES', label: 'X' },
  { key: 'JUEVES', label: 'J' },
  { key: 'VIERNES', label: 'V' },
  { key: 'SABADO', label: 'S' },
  { key: 'DOMINGO', label: 'D' },
];

interface EjercicioEnRutina {
  id: string;
  ejercicioId: number;
  nombre: string;
  categoria: string;
  orden: number;
  seriesOverride: number | '';
  repeticionesOverride: number | '';
  duracionSegOverride: number | '';
  descansoSegOverride: number | '';
  notas: string;
}

interface Ejercicio {
  id: number;
  nombre: string;
  categoria: { nombre: string };
  series: number;
  repeticiones: number | null;
  duracionSeg: number | null;
  descansoSeg: number;
}

interface Alumno {
  id: number;
  nombre: string;
  email: string;
}

interface RutinaFormProps {
  rutinaId?: number;
  initialData?: {
    nombre: string;
    descripcion: string;
    dias: string[];
    ejercicios: any[];
  };
}

function SortableEjercicioItem({
  item,
  onUpdate,
  onRemove,
}: {
  item: EjercicioEnRutina;
  onUpdate: (id: string, field: string, value: any) => void;
  onRemove: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: item.id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div ref={setNodeRef} style={style} className="bg-white border border-slate-200 rounded-lg p-4">
      <div className="flex items-start gap-3">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="mt-1 text-slate-400 hover:text-slate-600 cursor-grab active:cursor-grabbing"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
          </svg>
        </button>

        <div className="flex-1 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-slate-900 text-sm">{item.nombre}</p>
              <Badge variant="gray" className="mt-1">{item.categoria}</Badge>
            </div>
            <button
              type="button"
              onClick={() => onRemove(item.id)}
              className="text-red-400 hover:text-red-600"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <div>
              <label className="text-xs text-slate-500">Series</label>
              <input
                type="number"
                value={item.seriesOverride}
                onChange={(e) => onUpdate(item.id, 'seriesOverride', e.target.value ? Number(e.target.value) : '')}
                placeholder="Def."
                className="w-full px-2 py-1 border border-slate-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                min={1}
              />
            </div>
            <div>
              <label className="text-xs text-slate-500">Reps</label>
              <input
                type="number"
                value={item.repeticionesOverride}
                onChange={(e) => onUpdate(item.id, 'repeticionesOverride', e.target.value ? Number(e.target.value) : '')}
                placeholder="Def."
                className="w-full px-2 py-1 border border-slate-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                min={1}
              />
            </div>
            <div>
              <label className="text-xs text-slate-500">Duración (s)</label>
              <input
                type="number"
                value={item.duracionSegOverride}
                onChange={(e) => onUpdate(item.id, 'duracionSegOverride', e.target.value ? Number(e.target.value) : '')}
                placeholder="Def."
                className="w-full px-2 py-1 border border-slate-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                min={1}
              />
            </div>
            <div>
              <label className="text-xs text-slate-500">Descanso (s)</label>
              <input
                type="number"
                value={item.descansoSegOverride}
                onChange={(e) => onUpdate(item.id, 'descansoSegOverride', e.target.value ? Number(e.target.value) : '')}
                placeholder="Def."
                className="w-full px-2 py-1 border border-slate-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                min={0}
              />
            </div>
          </div>

          <input
            type="text"
            value={item.notas}
            onChange={(e) => onUpdate(item.id, 'notas', e.target.value)}
            placeholder="Notas opcionales..."
            className="w-full px-2 py-1 border border-slate-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>
    </div>
  );
}

export function RutinaForm({ rutinaId, initialData }: RutinaFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [nombre, setNombre] = useState(initialData?.nombre || '');
  const [descripcion, setDescripcion] = useState(initialData?.descripcion || '');
  const [diasSeleccionados, setDiasSeleccionados] = useState<string[]>(initialData?.dias || []);
  const [ejerciciosEnRutina, setEjerciciosEnRutina] = useState<EjercicioEnRutina[]>([]);
  const [ejerciciosDisponibles, setEjerciciosDisponibles] = useState<Ejercicio[]>([]);
  const [searchEjercicio, setSearchEjercicio] = useState('');
  const [alumnos, setAlumnos] = useState<Alumno[]>([]);
  const [publishingState, setPublishingState] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    fetch('/api/ejercicios')
      .then((r) => r.json())
      .then((d) => setEjerciciosDisponibles(d.ejercicios || []))
      .catch(() => {});

    fetch('/api/conexiones')
      .then((r) => r.json())
      .then((d) => {
        const conexiones = d.conexiones || [];
        const alumnosConectados = conexiones
          .filter((c: any) => c.estado === 'ACEPTADA')
          .map((c: any) => {
            const otro = c.solicitante?.rolCuenta === 'ALUMNO' ? c.solicitante : c.receptor;
            return otro;
          })
          .filter((u: any) => u?.rolCuenta === 'ALUMNO');
        setAlumnos(alumnosConectados);
      })
      .catch(() => {});

    if (initialData?.ejercicios) {
      const items: EjercicioEnRutina[] = initialData.ejercicios.map((re: any) => ({
        id: String(re.id || Math.random()),
        ejercicioId: re.ejercicioId,
        nombre: re.ejercicio?.nombre || '',
        categoria: re.ejercicio?.categoria?.nombre || '',
        orden: re.orden,
        seriesOverride: re.seriesOverride || '',
        repeticionesOverride: re.repeticionesOverride || '',
        duracionSegOverride: re.duracionSegOverride || '',
        descansoSegOverride: re.descansoSegOverride || '',
        notas: re.notas || '',
      }));
      setEjerciciosEnRutina(items);
    }
  }, []);

  const toggleDia = (dia: string) => {
    setDiasSeleccionados((prev) =>
      prev.includes(dia) ? prev.filter((d) => d !== dia) : [...prev, dia]
    );
  };

  const addEjercicio = (ejercicio: Ejercicio) => {
    const newItem: EjercicioEnRutina = {
      id: String(Date.now()),
      ejercicioId: ejercicio.id,
      nombre: ejercicio.nombre,
      categoria: ejercicio.categoria.nombre,
      orden: ejerciciosEnRutina.length + 1,
      seriesOverride: '',
      repeticionesOverride: '',
      duracionSegOverride: '',
      descansoSegOverride: '',
      notas: '',
    };
    setEjerciciosEnRutina((prev) => [...prev, newItem]);
    setSearchEjercicio('');
  };

  const removeEjercicio = (id: string) => {
    setEjerciciosEnRutina((prev) =>
      prev
        .filter((e) => e.id !== id)
        .map((e, i) => ({ ...e, orden: i + 1 }))
    );
  };

  const updateEjercicio = (id: string, field: string, value: any) => {
    setEjerciciosEnRutina((prev) =>
      prev.map((e) => (e.id === id ? { ...e, [field]: value } : e))
    );
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setEjerciciosEnRutina((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex).map((e, i) => ({
          ...e,
          orden: i + 1,
        }));
      });
    }
  };

  const buildPayload = () => ({
    nombre,
    descripcion: descripcion || null,
    dias: diasSeleccionados,
    ejercicios: ejerciciosEnRutina.map((e, i) => ({
      ejercicioId: e.ejercicioId,
      orden: i + 1,
      seriesOverride: e.seriesOverride !== '' ? Number(e.seriesOverride) : null,
      repeticionesOverride: e.repeticionesOverride !== '' ? Number(e.repeticionesOverride) : null,
      duracionSegOverride: e.duracionSegOverride !== '' ? Number(e.duracionSegOverride) : null,
      descansoSegOverride: e.descansoSegOverride !== '' ? Number(e.descansoSegOverride) : null,
      notas: e.notas || null,
    })),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const url = rutinaId ? `/api/rutinas/${rutinaId}` : '/api/rutinas';
      const method = rutinaId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload()),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Error al guardar rutina');
        return;
      }

      router.push('/profesor/rutinas');
      router.refresh();
    } catch {
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const handlePublicar = async () => {
    if (!rutinaId) return;
    setPublishingState(true);
    setError('');

    try {
      const saveRes = await fetch(`/api/rutinas/${rutinaId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload()),
      });

      if (!saveRes.ok) {
        const d = await saveRes.json();
        setError(d.error || 'Error al guardar');
        return;
      }

      const res = await fetch(`/api/rutinas/${rutinaId}/publicar`, { method: 'POST' });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Error al publicar');
        return;
      }

      router.push('/profesor/rutinas');
      router.refresh();
    } catch {
      setError('Error de conexión');
    } finally {
      setPublishingState(false);
    }
  };

  const filteredEjercicios = ejerciciosDisponibles.filter(
    (e) =>
      e.nombre.toLowerCase().includes(searchEjercicio.toLowerCase()) &&
      !ejerciciosEnRutina.find((r) => r.ejercicioId === e.id)
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Información de la rutina</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            label="Nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej: Rutina Full Body 3 días"
            required
          />
          <Textarea
            label="Descripción (opcional)"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Describe los objetivos de esta rutina..."
            rows={3}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Días de entrenamiento</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 flex-wrap">
            {DIAS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => toggleDia(key)}
                className={`
                  w-11 h-11 rounded-full text-sm font-semibold transition-colors
                  ${diasSeleccionados.includes(key)
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }
                `}
              >
                {label}
              </button>
            ))}
          </div>
          {diasSeleccionados.length > 0 && (
            <p className="text-sm text-slate-500 mt-3">
              {diasSeleccionados.length} día(s) seleccionado(s)
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ejercicios</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <Input
              placeholder="Buscar ejercicio para agregar..."
              value={searchEjercicio}
              onChange={(e) => setSearchEjercicio(e.target.value)}
            />
            {searchEjercicio && filteredEjercicios.length > 0 && (
              <div className="absolute top-full mt-1 left-0 right-0 bg-white border border-slate-200 rounded-lg shadow-lg z-10 max-h-48 overflow-y-auto">
                {filteredEjercicios.map((ej) => (
                  <button
                    key={ej.id}
                    type="button"
                    onClick={() => addEjercicio(ej)}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center justify-between border-b border-slate-100 last:border-0"
                  >
                    <span className="text-sm text-slate-900">{ej.nombre}</span>
                    <Badge variant="gray">{ej.categoria.nombre}</Badge>
                  </button>
                ))}
              </div>
            )}
          </div>

          {ejerciciosEnRutina.length === 0 ? (
            <p className="text-slate-500 text-sm text-center py-6">
              Busca y agrega ejercicios a la rutina
            </p>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={ejerciciosEnRutina.map((e) => e.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-3">
                  {ejerciciosEnRutina.map((item) => (
                    <SortableEjercicioItem
                      key={item.id}
                      item={item}
                      onUpdate={updateEjercicio}
                      onRemove={removeEjercicio}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </CardContent>
      </Card>

      <div className="flex gap-3 justify-end flex-wrap">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={loading || publishingState}
        >
          Cancelar
        </Button>
        <Button type="submit" variant="secondary" loading={loading}>
          Guardar borrador
        </Button>
        {rutinaId && (
          <Button
            type="button"
            variant="primary"
            loading={publishingState}
            onClick={handlePublicar}
          >
            Publicar rutina
          </Button>
        )}
      </div>
    </form>
  );
}
