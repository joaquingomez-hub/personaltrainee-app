import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).rolCuenta !== 'ALUMNO') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);

    const asignaciones = await prisma.rutinaAsignacion.findMany({
      where: { alumnoId: userId, activa: true },
      include: {
        rutina: {
          include: {
            dias: true,
            ejercicios: {
              include: {
                ejercicio: { include: { categoria: true } },
              },
              orderBy: { orden: 'asc' },
            },
          },
        },
        sesiones: {
          orderBy: { iniciadaEn: 'desc' },
          take: 1,
        },
      },
      orderBy: { creadoEn: 'desc' },
    });

    return NextResponse.json({ asignaciones });
  } catch (error) {
    console.error('GET alumno rutinas error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
