'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input, Textarea, Select } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface Paso {
  orden: number;
  descripcion: string;
}

interface Categoria {
  id: number;
  nombre: string;
}

interface EjercicioFormData {
  nombre: string;
  descripcion: string;
  categoriaId: number | '';
  series: number;
  repeticiones: number | '';
  duracionSeg: number | '';
  descansoSeg: number;
  videoUrl: string;
  pasos: Paso[];
}

interface EjercicioFormProps {
  ejercicioId?: number;
  initialData?: Partial<EjercicioFormData> & { id?: number };
}

function getYouTubeId(url: string): string | null {
  const match = url.match(
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/
  );
  return match ? match[1] : null;
}

export function EjercicioForm({ ejercicioId, initialData }: EjercicioFormProps) {
  const router = useRouter();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tipoMedida, setTipoMedida] = useState<'repeticiones' | 'duracion'>('repeticiones');

  const [form, setForm] = useState<EjercicioFormData>({
    nombre: initialData?.nombre || '',
    descripcion: initialData?.descripcion || '',
    categoriaId: initialData?.categoriaId || '',
    series: initialData?.series || 3,
    repeticiones: initialData?.repeticiones || 10,
    duracionSeg: initialData?.duracionSeg || '',
    descansoSeg: initialData?.descansoSeg || 60,
    videoUrl: initialData?.videoUrl || '',
    pasos: initialData?.pasos || [],
  });

  useEffect(() => {
    fetch('/api/ejercicios')
      .then((r) => r.json())
      .catch(() => {});

    fetch('/api/categorias')
      .then((r) => r.json())
      .then((d) => setCategorias(d.categorias || []))
      .catch(() => {});

    if (initialData?.duracionSeg) {
      setTipoMedida('duracion');
    }
  }, []);

  const handleChange = (field: keyof EjercicioFormData, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const addPaso = () => {
    const orden = form.pasos.length + 1;
    setForm((prev) => ({
      ...prev,
      pasos: [...prev.pasos, { orden, descripcion: '' }],
    }));
  };

  const removePaso = (index: number) => {
    setForm((prev) => ({
      ...prev,
      pasos: prev.pasos
        .filter((_, i) => i !== index)
        .map((p, i) => ({ ...p, orden: i + 1 })),
    }));
  };

  const updatePaso = (index: number, descripcion: string) => {
    setForm((prev) => ({
      ...prev,
      pasos: prev.pasos.map((p, i) => (i === index ? { ...p, descripcion } : p)),
    }));
  };

  const movePaso = (index: number, direction: 'up' | 'down') => {
    const newPasos = [...form.pasos];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newPasos.length) return;
    [newPasos[index], newPasos[targetIndex]] = [newPasos[targetIndex], newPasos[index]];
    setForm((prev) => ({
      ...prev,
      pasos: newPasos.map((p, i) => ({ ...p, orden: i + 1 })),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const payload = {
      nombre: form.nombre,
      descripcion: form.descripcion || null,
      categoriaId: Number(form.categoriaId),
      series: Number(form.series),
      repeticiones: tipoMedida === 'repeticiones' ? Number(form.repeticiones) : null,
      duracionSeg: tipoMedida === 'duracion' ? Number(form.duracionSeg) : null,
      descansoSeg: Number(form.descansoSeg),
      videoUrl: form.videoUrl || null,
      pasos: form.pasos,
    };

    try {
      const url = ejercicioId ? `/api/ejercicios/${ejercicioId}` : '/api/ejercicios';
      const method = ejercicioId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Error al guardar ejercicio');
        return;
      }

      router.push('/profesor/ejercicios');
      router.refresh();
    } catch {
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const youtubeId = form.videoUrl ? getYouTubeId(form.videoUrl) : null;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Información básica</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            label="Nombre del ejercicio"
            value={form.nombre}
            onChange={(e) => handleChange('nombre', e.target.value)}
            placeholder="Ej: Sentadilla con barra"
            required
          />

          <Textarea
            label="Descripción (opcional)"
            value={form.descripcion}
            onChange={(e) => handleChange('descripcion', e.target.value)}
            placeholder="Describe el ejercicio..."
            rows={3}
          />

          <Select
            label="Categoría"
            value={form.categoriaId.toString()}
            onChange={(e) => handleChange('categoriaId', Number(e.target.value))}
            options={categorias.map((c) => ({ value: c.id, label: c.nombre }))}
            placeholder="Selecciona una categoría"
            required
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Configuración</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Series"
              type="number"
              value={form.series}
              onChange={(e) => handleChange('series', Number(e.target.value))}
              min={1}
              max={20}
              required
            />
            <Input
              label="Descanso entre series (segundos)"
              type="number"
              value={form.descansoSeg}
              onChange={(e) => handleChange('descansoSeg', Number(e.target.value))}
              min={0}
              max={600}
              required
            />
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700 block mb-2">
              Tipo de medida
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  checked={tipoMedida === 'repeticiones'}
                  onChange={() => setTipoMedida('repeticiones')}
                  className="text-blue-600"
                />
                <span className="text-sm text-slate-700">Repeticiones</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  checked={tipoMedida === 'duracion'}
                  onChange={() => setTipoMedida('duracion')}
                  className="text-blue-600"
                />
                <span className="text-sm text-slate-700">Duración (segundos)</span>
              </label>
            </div>
          </div>

          {tipoMedida === 'repeticiones' ? (
            <Input
              label="Repeticiones por serie"
              type="number"
              value={form.repeticiones}
              onChange={(e) => handleChange('repeticiones', Number(e.target.value))}
              min={1}
              required
            />
          ) : (
            <Input
              label="Duración por serie (segundos)"
              type="number"
              value={form.duracionSeg}
              onChange={(e) => handleChange('duracionSeg', Number(e.target.value))}
              min={1}
              required
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Video (opcional)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            label="URL del video (YouTube)"
            value={form.videoUrl}
            onChange={(e) => handleChange('videoUrl', e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            type="url"
          />

          {youtubeId && (
            <div className="aspect-video rounded-lg overflow-hidden bg-slate-100">
              <iframe
                src={`https://www.youtube.com/embed/${youtubeId}`}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Pasos de ejecución</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addPaso}>
              + Agregar paso
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {form.pasos.length === 0 ? (
            <p className="text-slate-500 text-sm text-center py-4">
              No hay pasos definidos. Agrega pasos para guiar al alumno.
            </p>
          ) : (
            <div className="space-y-3">
              {form.pasos.map((paso, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className="flex flex-col gap-1 pt-2">
                    <button
                      type="button"
                      onClick={() => movePaso(index, 'up')}
                      disabled={index === 0}
                      className="text-slate-400 hover:text-slate-600 disabled:opacity-30"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => movePaso(index, 'down')}
                      disabled={index === form.pasos.length - 1}
                      className="text-slate-400 hover:text-slate-600 disabled:opacity-30"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                  <div className="flex-1 flex items-start gap-2">
                    <span className="text-sm font-medium text-slate-500 mt-2 w-6">{index + 1}.</span>
                    <input
                      value={paso.descripcion}
                      onChange={(e) => updatePaso(index, e.target.value)}
                      placeholder={`Paso ${index + 1}...`}
                      className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removePaso(index)}
                    className="text-red-400 hover:text-red-600 mt-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex gap-3 justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={loading}
        >
          Cancelar
        </Button>
        <Button type="submit" loading={loading}>
          {ejercicioId ? 'Actualizar ejercicio' : 'Crear ejercicio'}
        </Button>
      </div>
    </form>
  );
}
