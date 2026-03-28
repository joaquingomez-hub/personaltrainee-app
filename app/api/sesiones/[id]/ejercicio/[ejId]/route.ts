import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { actualizarSesionEjercicioSchema } from '@/lib/validations/sesiones';

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string; ejId: string } }
) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).rolCuenta !== 'ALUMNO') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);
    const sesionId = parseInt(params.id);
    const sesionEjercicioId = parseInt(params.ejId);

    const sesion = await prisma.sesionEntrenamiento.findFirst({
      where: { id: sesionId, alumnoId: userId, estado: 'EN_CURSO' },
    });

    if (!sesion) {
      return NextResponse.json({ error: 'Sesión no encontrada o no está en curso' }, { status: 404 });
    }

    const sesionEjercicio = await prisma.sesionEjercicio.findFirst({
      where: { id: sesionEjercicioId, sesionId },
    });

    if (!sesionEjercicio) {
      return NextResponse.json({ error: 'Ejercicio de sesión no encontrado' }, { status: 404 });
    }

    const body = await req.json();
    const parsed = actualizarSesionEjercicioSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updateData: any = {
      estado: parsed.data.estado,
      notas: parsed.data.notas ?? null,
    };

    if (parsed.data.seriesCompletadas !== undefined) {
      updateData.seriesCompletadas = parsed.data.seriesCompletadas;
    }

    if (parsed.data.estado === 'COMPLETADO' || parsed.data.estado === 'SALTADO') {
      updateData.completadoEn = new Date();
    }

    const updated = await prisma.sesionEjercicio.update({
      where: { id: sesionEjercicioId },
      data: updateData,
      include: {
        rutinaEjercicio: {
          include: {
            ejercicio: { include: { categoria: true } },
          },
        },
      },
    });

    return NextResponse.json({ sesionEjercicio: updated });
  } catch (error) {
    console.error('PUT sesion ejercicio error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
