import React from 'react';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'gray';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-blue-100 text-blue-800',
  success: 'bg-green-100 text-green-800',
  warning: 'bg-yellow-100 text-yellow-800',
  danger: 'bg-red-100 text-red-800',
  info: 'bg-sky-100 text-sky-800',
  gray: 'bg-slate-100 text-slate-700',
};

export function Badge({ children, variant = 'default', className = '' }: BadgeProps) {
  return (
    <span
      className={`
        inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
        ${variantClasses[variant]}
        ${className}
      `}
    >
      {children}
    </span>
  );
}

export function EstadoRutinaBadge({ estado }: { estado: string }) {
  const variants: Record<string, BadgeVariant> = {
    BORRADOR: 'gray',
    ACTIVA: 'success',
    ARCHIVADA: 'warning',
  };

  const labels: Record<string, string> = {
    BORRADOR: 'Borrador',
    ACTIVA: 'Activa',
    ARCHIVADA: 'Archivada',
  };

  return <Badge variant={variants[estado] || 'gray'}>{labels[estado] || estado}</Badge>;
}

export function EstadoSesionBadge({ estado }: { estado: string }) {
  const variants: Record<string, BadgeVariant> = {
    EN_CURSO: 'info',
    COMPLETADA: 'success',
    ABANDONADA: 'danger',
  };

  const labels: Record<string, string> = {
    EN_CURSO: 'En curso',
    COMPLETADA: 'Completada',
    ABANDONADA: 'Abandonada',
  };

  return <Badge variant={variants[estado] || 'gray'}>{labels[estado] || estado}</Badge>;
}

export function EstadoConexionBadge({ estado }: { estado: string }) {
  const variants: Record<string, BadgeVariant> = {
    PENDIENTE: 'warning',
    ACEPTADA: 'success',
    RECHAZADA: 'danger',
    BLOQUEADA: 'danger',
  };

  const labels: Record<string, string> = {
    PENDIENTE: 'Pendiente',
    ACEPTADA: 'Conectado',
    RECHAZADA: 'Rechazada',
    BLOQUEADA: 'Bloqueada',
  };

  return <Badge variant={variants[estado] || 'gray'}>{labels[estado] || estado}</Badge>;
}
