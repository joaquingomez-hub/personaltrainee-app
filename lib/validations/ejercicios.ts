import { z } from 'zod';

export const ejercicioSchema = z
  .object({
    nombre: z
      .string()
      .min(2, 'El nombre debe tener al menos 2 caracteres')
      .max(150, 'El nombre no puede tener más de 150 caracteres'),
    descripcion: z.string().max(1000).optional().nullable(),
    categoriaId: z.number().int().positive('Categoría inválida'),
    series: z.number().int().min(1, 'Mínimo 1 serie').max(20),
    repeticiones: z.number().int().min(1).max(1000).optional().nullable(),
    duracionSeg: z.number().int().min(1).max(7200).optional().nullable(),
    descansoSeg: z.number().int().min(0).max(600).default(60),
    videoUrl: z.string().url('URL inválida').max(500).optional().nullable().or(z.literal('')),
    pasos: z
      .array(
        z.object({
          orden: z.number().int().min(1),
          descripcion: z.string().min(1).max(500),
        })
      )
      .optional()
      .default([]),
  })
  .refine(
    (data) => data.repeticiones != null || data.duracionSeg != null,
    {
      message: 'Debes especificar repeticiones O duración en segundos',
      path: ['repeticiones'],
    }
  );

export type EjercicioInput = z.infer<typeof ejercicioSchema>;
