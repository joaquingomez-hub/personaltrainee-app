import { EjercicioForm } from '@/components/profesor/ejercicio-form';

export default function NuevoEjercicioPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Nuevo ejercicio</h1>
        <p className="text-slate-500 mt-1">Crea un ejercicio para usar en tus rutinas</p>
      </div>
      <EjercicioForm />
    </div>
  );
}
