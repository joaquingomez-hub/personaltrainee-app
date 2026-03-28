import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).rolCuenta !== 'PROFESOR') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);
    const id = parseInt(params.id);

    const rutina = await prisma.rutina.findFirst({
      where: { id, profesorId: userId },
      include: {
        dias: true,
        ejercicios: true,
      },
    });

    if (!rutina) {
      return NextResponse.json({ error: 'Rutina no encontrada' }, { status: 404 });
    }

    if (rutina.estado !== 'BORRADOR') {
      return NextResponse.json(
        { error: 'Solo se pueden publicar rutinas en estado BORRADOR' },
        { status: 400 }
      );
    }

    if (rutina.ejercicios.length === 0) {
      return NextResponse.json(
        { error: 'La rutina debe tener al menos 1 ejercicio para publicarse' },
        { status: 400 }
      );
    }

    if (rutina.dias.length === 0) {
      return NextResponse.json(
        { error: 'La rutina debe tener al menos 1 día de entrenamiento para publicarse' },
        { status: 400 }
      );
    }

    const updated = await prisma.rutina.update({
      where: { id },
      data: { estado: 'ACTIVA' },
    });

    return NextResponse.json({ rutina: updated });
  } catch (error) {
    console.error('POST publicar rutina error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
