import { RutinaForm } from '@/components/profesor/rutina-form';

export default function NuevaRutinaPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Nueva rutina</h1>
        <p className="text-slate-500 mt-1">Crea una nueva rutina de entrenamiento</p>
      </div>
      <RutinaForm />
    </div>
  );
}
