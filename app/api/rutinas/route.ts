import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { rutinaSchema } from '@/lib/validations/rutinas';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).rolCuenta !== 'PROFESOR') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);
    const { searchParams } = new URL(req.url);
    const estado = searchParams.get('estado');

    const where: any = { profesorId: userId };
    if (estado) where.estado = estado;

    const rutinas = await prisma.rutina.findMany({
      where,
      include: {
        dias: true,
        ejercicios: {
          include: { ejercicio: { include: { categoria: true } } },
          orderBy: { orden: 'asc' },
        },
        _count: { select: { asignaciones: { where: { activa: true } } } },
      },
      orderBy: { creadoEn: 'desc' },
    });

    return NextResponse.json({ rutinas });
  } catch (error) {
    console.error('GET rutinas error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).rolCuenta !== 'PROFESOR') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);
    const body = await req.json();
    const parsed = rutinaSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { dias, ejercicios, ...data } = parsed.data;

    const rutina = await prisma.rutina.create({
      data: {
        ...data,
        profesorId: userId,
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

    return NextResponse.json({ rutina }, { status: 201 });
  } catch (error) {
    console.error('POST rutinas error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
