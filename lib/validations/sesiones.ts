import { z } from 'zod';

export const iniciarSesionSchema = z.object({
  asignacionId: z.number().int().positive('Asignación inválida'),
});

export const actualizarSesionEjercicioSchema = z.object({
  estado: z.enum(['PENDIENTE', 'EN_CURSO', 'COMPLETADO', 'SALTADO']),
  seriesCompletadas: z.number().int().min(0).optional(),
  notas: z.string().max(500).optional().nullable(),
});

export type IniciarSesionInput = z.infer<typeof iniciarSesionSchema>;
export type ActualizarSesionEjercicioInput = z.infer<typeof actualizarSesionEjercicioSchema>;
