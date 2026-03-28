import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: { asignacionId: string } }
) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).rolCuenta !== 'ALUMNO') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);
    const asignacionId = parseInt(params.asignacionId);

    const asignacion = await prisma.rutinaAsignacion.findFirst({
      where: { id: asignacionId, alumnoId: userId },
      include: {
        rutina: {
          include: {
            dias: true,
            ejercicios: {
              include: {
                ejercicio: {
                  include: {
                    categoria: true,
                    pasos: { orderBy: { orden: 'asc' } },
                  },
                },
              },
              orderBy: { orden: 'asc' },
            },
          },
        },
        sesiones: {
          orderBy: { iniciadaEn: 'desc' },
          include: {
            ejercicios: true,
          },
        },
      },
    });

    if (!asignacion) {
      return NextResponse.json({ error: 'Asignación no encontrada' }, { status: 404 });
    }

    return NextResponse.json({ asignacion });
  } catch (error) {
    console.error('GET alumno asignacion error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
