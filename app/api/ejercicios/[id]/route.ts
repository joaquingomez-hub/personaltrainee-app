import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ejercicioSchema } from '@/lib/validations/ejercicios';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const id = parseInt(params.id);
    const ejercicio = await prisma.ejercicio.findFirst({
      where: {
        id,
        activo: true,
      },
      include: {
        categoria: true,
        pasos: { orderBy: { orden: 'asc' } },
      },
    });

    if (!ejercicio) {
      return NextResponse.json({ error: 'Ejercicio no encontrado' }, { status: 404 });
    }

    return NextResponse.json({ ejercicio });
  } catch (error) {
    console.error('GET ejercicio error:', error);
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

    const existing = await prisma.ejercicio.findFirst({
      where: { id, profesorId: userId, activo: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Ejercicio no encontrado' }, { status: 404 });
    }

    const body = await req.json();
    const parsed = ejercicioSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { pasos, videoUrl, ...data } = parsed.data;

    await prisma.ejercicioPaso.deleteMany({ where: { ejercicioId: id } });

    const ejercicio = await prisma.ejercicio.update({
      where: { id },
      data: {
        ...data,
        videoUrl: videoUrl || null,
        pasos: {
          create: pasos.map((p) => ({
            orden: p.orden,
            descripcion: p.descripcion,
          })),
        },
      },
      include: {
        categoria: true,
        pasos: { orderBy: { orden: 'asc' } },
      },
    });

    return NextResponse.json({ ejercicio });
  } catch (error) {
    console.error('PUT ejercicio error:', error);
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

    const existing = await prisma.ejercicio.findFirst({
      where: { id, profesorId: userId, activo: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Ejercicio no encontrado' }, { status: 404 });
    }

    await prisma.ejercicio.update({
      where: { id },
      data: { activo: false },
    });

    return NextResponse.json({ message: 'Ejercicio eliminado' });
  } catch (error) {
    console.error('DELETE ejercicio error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
