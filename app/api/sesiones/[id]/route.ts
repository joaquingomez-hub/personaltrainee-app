import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);
    const id = parseInt(params.id);

    const sesion = await prisma.sesionEntrenamiento.findFirst({
      where: { id, alumnoId: userId },
      include: {
        asignacion: {
          include: { rutina: { select: { id: true, nombre: true, descripcion: true } } },
        },
        ejercicios: {
          include: {
            rutinaEjercicio: {
              include: {
                ejercicio: {
                  include: {
                    categoria: true,
                    pasos: { orderBy: { orden: 'asc' } },
                  },
                },
              },
            },
          },
          orderBy: { id: 'asc' },
        },
      },
    });

    if (!sesion) {
      return NextResponse.json({ error: 'Sesión no encontrada' }, { status: 404 });
    }

    return NextResponse.json({ sesion });
  } catch (error) {
    console.error('GET sesion error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
