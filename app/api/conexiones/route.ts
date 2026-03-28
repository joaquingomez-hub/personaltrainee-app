import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { enviarConexionSchema } from '@/lib/validations/conexiones';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);

    const conexiones = await prisma.conexionSolicitud.findMany({
      where: {
        OR: [{ solicitanteId: userId }, { receptorId: userId }],
        estado: 'ACEPTADA',
      },
      include: {
        solicitante: {
          select: { id: true, nombre: true, email: true, rolCuenta: true, avatarUrl: true },
        },
        receptor: {
          select: { id: true, nombre: true, email: true, rolCuenta: true, avatarUrl: true },
        },
      },
      orderBy: { actualizadoEn: 'desc' },
    });

    const pendientes = await prisma.conexionSolicitud.findMany({
      where: {
        receptorId: userId,
        estado: 'PENDIENTE',
      },
      include: {
        solicitante: {
          select: { id: true, nombre: true, email: true, rolCuenta: true, avatarUrl: true },
        },
      },
      orderBy: { creadoEn: 'desc' },
    });

    return NextResponse.json({ conexiones, pendientes });
  } catch (error) {
    console.error('GET conexiones error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);
    const rolCuenta = (session.user as any).rolCuenta;
    const body = await req.json();
    const parsed = enviarConexionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { receptorId } = parsed.data;

    if (receptorId === userId) {
      return NextResponse.json(
        { error: 'No puedes enviarte una solicitud a ti mismo' },
        { status: 400 }
      );
    }

    const receptor = await prisma.usuario.findUnique({
      where: { id: receptorId },
      select: { id: true, rolCuenta: true },
    });

    if (!receptor) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
    }

    if (receptor.rolCuenta === rolCuenta) {
      return NextResponse.json(
        { error: 'Solo puedes conectarte con usuarios de rol diferente' },
        { status: 400 }
      );
    }

    const existente = await prisma.conexionSolicitud.findFirst({
      where: {
        OR: [
          { solicitanteId: userId, receptorId },
          { solicitanteId: receptorId, receptorId: userId },
        ],
      },
      orderBy: { creadoEn: 'desc' },
    });

    if (existente) {
      if (existente.estado === 'PENDIENTE' || existente.estado === 'ACEPTADA') {
        return NextResponse.json(
          { error: 'Ya existe una solicitud pendiente o conexión activa' },
          { status: 409 }
        );
      }

      if (existente.estado === 'RECHAZADA') {
        const diasDesdeRechazo = Math.floor(
          (Date.now() - existente.actualizadoEn.getTime()) / (1000 * 60 * 60 * 24)
        );

        if (diasDesdeRechazo < 7) {
          return NextResponse.json(
            { error: `Debes esperar ${7 - diasDesdeRechazo} día(s) más para reenviar la solicitud` },
            { status: 429 }
          );
        }

        await prisma.conexionSolicitud.delete({ where: { id: existente.id } });
      }
    }

    const conexion = await prisma.conexionSolicitud.create({
      data: {
        solicitanteId: userId,
        receptorId,
      },
      include: {
        receptor: {
          select: { id: true, nombre: true, email: true, rolCuenta: true },
        },
      },
    });

    return NextResponse.json({ conexion }, { status: 201 });
  } catch (error) {
    console.error('POST conexion error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
