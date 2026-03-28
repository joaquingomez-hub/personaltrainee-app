import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { rutinaSchema } from '@/lib/validations/rutinas';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const id = parseInt(params.id);
    const rutina = await prisma.rutina.findUnique({
      where: { id },
      include: {
        dias: true,
        ejercicios: {
          include: {
            ejercicio: {
              include: { categoria: true, pasos: { orderBy: { orden: 'asc' } } },
            },
          },
          orderBy: { orden: 'asc' },
        },
        asignaciones: {
          where: { activa: true },
          include: {
            alumno: { select: { id: true, nombre: true, email: true, avatarUrl: true } },
          },
        },
      },
    });

    if (!rutina) {
      return NextResponse.json({ error: 'Rutina no encontrada' }, { status: 404 });
    }

    return NextResponse.json({ rutina });
  } catch (error) {
    console.error('GET rutina error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).rolCuenta !== 'PROFESOR') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);
    const id = parseInt(params.id);

    const existing = await prisma.rutina.findFirst({
      where: { id, profesorId: userId },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Rutina no encontrada' }, { status: 404 });
    }

    const body = await req.json();
    const parsed = rutinaSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { dias, ejercicios, ...data } = parsed.data;

    await prisma.rutinaDia.deleteMany({ where: { rutinaId: id } });
    await prisma.rutinaEjercicio.deleteMany({ where: { rutinaId: id } });

    const rutina = await prisma.rutina.update({
      where: { id },
      data: {
        ...data,
        dias: {
          create: dias.map((dia) => ({ dia: dia as any })),
        },
        ejercicios: {
          create: ejercicios.map((e) => ({
            ejercicioId: e.ejercicioId,
            orden: e.orden,
            seriesOverride: e.seriesOverride ?? null,
            repeticionesOverride: e.repeticionesOverride ?? null,
            duracionSegOverride: e.duracionSegOverride ?? null,
            descansoSegOverride: e.descansoSegOverride ?? null,
            notas: e.notas ?? null,
          })),
        },
      },
      include: {
        dias: true,
        ejercicios: {
          include: { ejercicio: { include: { categoria: true } } },
          orderBy: { orden: 'asc' },
        },
      },
    });

    return NextResponse.json({ rutina });
  } catch (error) {
    console.error('PUT rutina error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).rolCuenta !== 'PROFESOR') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);
    const id = parseInt(params.id);

    const existing = await prisma.rutina.findFirst({
      where: { id, profesorId: userId },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Rutina no encontrada' }, { status: 404 });
    }

    await prisma.rutina.delete({ where: { id } });

    return NextResponse.json({ message: 'Rutina eliminada' });
  } catch (error) {
    console.error('DELETE rutina error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
