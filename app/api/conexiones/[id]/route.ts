import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { responderConexionSchema } from '@/lib/validations/conexiones';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);
    const id = parseInt(params.id);

    const conexion = await prisma.conexionSolicitud.findFirst({
      where: { id, receptorId: userId, estado: 'PENDIENTE' },
    });

    if (!conexion) {
      return NextResponse.json({ error: 'Solicitud no encontrada' }, { status: 404 });
    }

    const body = await req.json();
    const parsed = responderConexionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const nuevoEstado = parsed.data.accion === 'ACEPTAR' ? 'ACEPTADA' : 'RECHAZADA';

    const updated = await prisma.conexionSolicitud.update({
      where: { id },
      data: { estado: nuevoEstado as any },
      include: {
        solicitante: {
          select: { id: true, nombre: true, email: true, rolCuenta: true },
        },
      },
    });

    return NextResponse.json({ conexion: updated });
  } catch (error) {
    console.error('PUT conexion error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);
    const id = parseInt(params.id);

    const conexion = await prisma.conexionSolicitud.findFirst({
      where: {
        id,
        OR: [{ solicitanteId: userId }, { receptorId: userId }],
      },
    });

    if (!conexion) {
      return NextResponse.json({ error: 'Conexión no encontrada' }, { status: 404 });
    }

    await prisma.conexionSolicitud.delete({ where: { id } });

    return NextResponse.json({ message: 'Conexión eliminada' });
  } catch (error) {
    console.error('DELETE conexion error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
