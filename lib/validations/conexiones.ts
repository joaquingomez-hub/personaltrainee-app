import { z } from 'zod';

export const enviarConexionSchema = z.object({
  receptorId: z.number().int().positive('Usuario inválido'),
});

export const responderConexionSchema = z.object({
  accion: z.enum(['ACEPTAR', 'RECHAZAR'], {
    required_error: 'Acción inválida',
  }),
});

export type EnviarConexionInput = z.infer<typeof enviarConexionSchema>;
export type ResponderConexionInput = z.infer<typeof responderConexionSchema>;
