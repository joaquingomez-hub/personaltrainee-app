import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ejercicioSchema } from '@/lib/validations/ejercicios';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);
    const rolCuenta = (session.user as any).rolCuenta;
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const categoriaId = searchParams.get('categoriaId');

    const where: any = {
      activo: true,
    };

    if (rolCuenta === 'PROFESOR') {
      where.profesorId = userId;
    }

    if (search) {
      where.nombre = { contains: search };
    }

    if (categoriaId) {
      where.categoriaId = parseInt(categoriaId);
    }

    const ejercicios = await prisma.ejercicio.findMany({
      where,
      include: {
        categoria: true,
        pasos: { orderBy: { orden: 'asc' } },
      },
      orderBy: { creadoEn: 'desc' },
    });

    return NextResponse.json({ ejercicios });
  } catch (error) {
    console.error('GET ejercicios error:', error);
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
    const parsed = ejercicioSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { pasos, videoUrl, ...data } = parsed.data;

    const ejercicio = await prisma.ejercicio.create({
      data: {
        ...data,
        videoUrl: videoUrl || null,
        profesorId: userId,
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

    return NextResponse.json({ ejercicio }, { status: 201 });
  } catch (error) {
    console.error('POST ejercicios error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
