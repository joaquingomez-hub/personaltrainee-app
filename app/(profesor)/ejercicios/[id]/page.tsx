import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import { EjercicioForm } from '@/components/profesor/ejercicio-form';
import { DeleteEjercicioButton } from './delete-button';

export default async function EditarEjercicioPage({ params }: { params: { id: string } }) {
  const session = await auth();
  const userId = parseInt(session!.user!.id!);
  const id = parseInt(params.id);

  const ejercicio = await prisma.ejercicio.findFirst({
    where: { id, profesorId: userId, activo: true },
    include: {
      categoria: true,
      pasos: { orderBy: { orden: 'asc' } },
    },
  });

  if (!ejercicio) notFound();

  const initialData = {
    id: ejercicio.id,
    nombre: ejercicio.nombre,
    descripcion: ejercicio.descripcion || '',
    categoriaId: ejercicio.categoriaId,
    series: ejercicio.series,
    repeticiones: ejercicio.repeticiones,
    duracionSeg: ejercicio.duracionSeg,
    descansoSeg: ejercicio.descansoSeg,
    videoUrl: ejercicio.videoUrl || '',
    pasos: ejercicio.pasos,
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Editar ejercicio</h1>
          <p className="text-slate-500 mt-1">{ejercicio.nombre}</p>
        </div>
        <DeleteEjercicioButton ejercicioId={id} />
      </div>
      <EjercicioForm ejercicioId={id} initialData={initialData as any} />
    </div>
  );
}
