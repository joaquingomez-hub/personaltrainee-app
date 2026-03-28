import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { iniciarSesionSchema } from '@/lib/validations/sesiones';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);

    const sesiones = await prisma.sesionEntrenamiento.findMany({
      where: { alumnoId: userId },
      include: {
        asignacion: {
          include: { rutina: { select: { id: true, nombre: true } } },
        },
        ejercicios: {
          include: {
            rutinaEjercicio: {
              include: { ejercicio: { select: { id: true, nombre: true } } },
            },
          },
        },
      },
      orderBy: { iniciadaEn: 'desc' },
    });

    return NextResponse.json({ sesiones });
  } catch (error) {
    console.error('GET sesiones error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).rolCuenta !== 'ALUMNO') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);
    const body = await req.json();
    const parsed = iniciarSesionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { asignacionId } = parsed.data;

    const asignacion = await prisma.rutinaAsignacion.findFirst({
      where: { id: asignacionId, alumnoId: userId, activa: true },
      include: {
        rutina: {
          include: {
            ejercicios: { orderBy: { orden: 'asc' } },
          },
        },
      },
    });

    if (!asignacion) {
      return NextResponse.json({ error: 'Asignación no encontrada' }, { status: 404 });
    }

    const sesionEnCurso = await prisma.sesionEntrenamiento.findFirst({
      where: { alumnoId: userId, estado: 'EN_CURSO' },
    });

    if (sesionEnCurso) {
      return NextResponse.json(
        { error: 'Ya tienes una sesión en curso. Finalízala antes de iniciar una nueva.' },
        { status: 409 }
      );
    }

    const sesion = await prisma.sesionEntrenamiento.create({
      data: {
        asignacionId,
        alumnoId: userId,
        fechaSesion: new Date(),
        ejercicios: {
          create: asignacion.rutina.ejercicios.map((re) => ({
            rutinaEjercicioId: re.id,
          })),
        },
      },
      include: {
        ejercicios: {
          include: {
            rutinaEjercicio: {
              include: {
                ejercicio: { include: { categoria: true, pasos: { orderBy: { orden: 'asc' } } } },
              },
            },
          },
          orderBy: { id: 'asc' },
        },
      },
    });

    return NextResponse.json({ sesion }, { status: 201 });
  } catch (error) {
    console.error('POST sesiones error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
