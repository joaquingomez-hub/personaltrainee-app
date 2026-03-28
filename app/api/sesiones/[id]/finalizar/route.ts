import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).rolCuenta !== 'ALUMNO') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);
    const id = parseInt(params.id);

    const sesion = await prisma.sesionEntrenamiento.findFirst({
      where: { id, alumnoId: userId, estado: 'EN_CURSO' },
      include: { ejercicios: true },
    });

    if (!sesion) {
      return NextResponse.json({ error: 'Sesión no encontrada o no está en curso' }, { status: 404 });
    }

    const totalEjercicios = sesion.ejercicios.length;
    const completados = sesion.ejercicios.filter((e) => e.estado === 'COMPLETADO').length;

    const nuevoEstado = completados === totalEjercicios ? 'COMPLETADA' : 'COMPLETADA';

    const updated = await prisma.sesionEntrenamiento.update({
      where: { id },
      data: {
        estado: nuevoEstado as any,
        finalizadaEn: new Date(),
      },
    });

    return NextResponse.json({ sesion: updated });
  } catch (error) {
    console.error('POST finalizar sesion error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
