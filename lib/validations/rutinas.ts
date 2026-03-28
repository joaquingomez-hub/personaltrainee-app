import { z } from 'zod';

const diasValidos = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'] as const;

export const rutinaSchema = z.object({
  nombre: z
    .string()
    .min(2, 'El nombre debe tener al menos 2 caracteres')
    .max(150, 'El nombre no puede tener más de 150 caracteres'),
  descripcion: z.string().max(1000).optional().nullable(),
  dias: z.array(z.enum(diasValidos)).optional().default([]),
  ejercicios: z
    .array(
      z.object({
        ejercicioId: z.number().int().positive(),
        orden: z.number().int().min(1),
        seriesOverride: z.number().int().min(1).max(20).optional().nullable(),
        repeticionesOverride: z.number().int().min(1).max(1000).optional().nullable(),
        duracionSegOverride: z.number().int().min(1).max(7200).optional().nullable(),
        descansoSegOverride: z.number().int().min(0).max(600).optional().nullable(),
        notas: z.string().max(500).optional().nullable(),
      })
    )
    .optional()
    .default([]),
});

export const asignarRutinaSchema = z.object({
  alumnoId: z.number().int().positive('Alumno inválido'),
  fechaInicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha de inicio inválida'),
  fechaFin: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha de fin inválida')
    .optional()
    .nullable(),
});

export type RutinaInput = z.infer<typeof rutinaSchema>;
export type AsignarRutinaInput = z.infer<typeof asignarRutinaSchema>;
