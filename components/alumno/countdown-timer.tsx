'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';

interface CountdownTimerProps {
  seconds: number;
  onComplete?: () => void;
  autoStart?: boolean;
}

export function CountdownTimer({ seconds, onComplete, autoStart = false }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState(seconds);
  const [isRunning, setIsRunning] = useState(autoStart);
  const [isCompleted, setIsCompleted] = useState(false);

  const reset = useCallback(() => {
    setTimeLeft(seconds);
    setIsRunning(false);
    setIsCompleted(false);
  }, [seconds]);

  useEffect(() => {
    if (!isRunning || timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsRunning(false);
          setIsCompleted(true);
          onComplete?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, timeLeft, onComplete]);

  const minutes = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const progress = ((seconds - timeLeft) / seconds) * 100;

  if (isCompleted) {
    return (
      <div className="flex flex-col items-center gap-3 p-6 bg-green-50 border border-green-200 rounded-xl">
        <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center">
          <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="text-green-800 font-semibold">Descanso completado</p>
        <Button variant="outline" size="sm" onClick={reset}>
          Reiniciar
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 p-6 bg-slate-50 border border-slate-200 rounded-xl">
      <div className="relative w-24 h-24">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="8"
          />
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="#3b82f6"
            strokeWidth="8"
            strokeDasharray={`${2 * Math.PI * 45}`}
            strokeDashoffset={`${2 * Math.PI * 45 * (1 - progress / 100)}`}
            strokeLinecap="round"
            className="transition-all duration-1000"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-2xl font-bold text-slate-800">
            {minutes > 0 ? `${minutes}:${secs.toString().padStart(2, '0')}` : secs}
          </span>
        </div>
      </div>

      <p className="text-sm text-slate-600 font-medium">
        {isRunning ? 'Descansando...' : 'Listo para el descanso'}
      </p>

      <div className="flex gap-2">
        {!isRunning ? (
          <Button
            size="sm"
            onClick={() => setIsRunning(true)}
          >
            Iniciar descanso
          </Button>
        ) : (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setIsRunning(false)}
          >
            Pausar
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={reset}>
          Reiniciar
        </Button>
      </div>
    </div>
  );
}
