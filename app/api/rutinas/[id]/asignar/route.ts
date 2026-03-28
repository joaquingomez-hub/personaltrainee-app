import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { asignarRutinaSchema } from '@/lib/validations/rutinas';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).rolCuenta !== 'PROFESOR') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);
    const rutinaId = parseInt(params.id);

    const rutina = await prisma.rutina.findFirst({
      where: { id: rutinaId, profesorId: userId },
    });

    if (!rutina) {
      return NextResponse.json({ error: 'Rutina no encontrada' }, { status: 404 });
    }

    if (rutina.estado === 'BORRADOR') {
      return NextResponse.json(
        { error: 'No se puede asignar una rutina en estado BORRADOR' },
        { status: 400 }
      );
    }

    const body = await req.json();
    const parsed = asignarRutinaSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { alumnoId, fechaInicio, fechaFin } = parsed.data;

    const conexion = await prisma.conexionSolicitud.findFirst({
      where: {
        estado: 'ACEPTADA',
        OR: [
          { solicitanteId: userId, receptorId: alumnoId },
          { solicitanteId: alumnoId, receptorId: userId },
        ],
      },
    });

    if (!conexion) {
      return NextResponse.json(
        { error: 'No tienes una conexión aceptada con este alumno' },
        { status: 403 }
      );
    }

    await prisma.rutinaAsignacion.updateMany({
      where: { alumnoId, activa: true },
      data: { activa: false },
    });

    const asignacion = await prisma.rutinaAsignacion.create({
      data: {
        rutinaId,
        alumnoId,
        profesorId: userId,
        fechaInicio: new Date(fechaInicio),
        fechaFin: fechaFin ? new Date(fechaFin) : null,
      },
      include: {
        rutina: true,
        alumno: { select: { id: true, nombre: true, email: true } },
      },
    });

    return NextResponse.json({ asignacion }, { status: 201 });
  } catch (error) {
    console.error('POST asignar rutina error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
