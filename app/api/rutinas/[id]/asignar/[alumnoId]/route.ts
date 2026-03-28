import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string; alumnoId: string } }
) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).rolCuenta !== 'PROFESOR') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);
    const rutinaId = parseInt(params.id);
    const alumnoId = parseInt(params.alumnoId);

    const asignacion = await prisma.rutinaAsignacion.findFirst({
      where: {
        rutinaId,
        alumnoId,
        profesorId: userId,
        activa: true,
      },
    });

    if (!asignacion) {
      return NextResponse.json({ error: 'Asignación no encontrada' }, { status: 404 });
    }

    await prisma.sesionEntrenamiento.updateMany({
      where: {
        asignacionId: asignacion.id,
        estado: 'EN_CURSO',
      },
      data: { estado: 'ABANDONADA', finalizadaEn: new Date() },
    });

    await prisma.rutinaAsignacion.update({
      where: { id: asignacion.id },
      data: { activa: false },
    });

    return NextResponse.json({ message: 'Asignación eliminada' });
  } catch (error) {
    console.error('DELETE asignacion error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
