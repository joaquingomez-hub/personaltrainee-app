import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const userId = parseInt(session.user.id!);
    const rolCuenta = (session.user as any).rolCuenta;
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q') || '';

    if (query.length < 2) {
      return NextResponse.json({ usuarios: [] });
    }

    const rolBuscado = rolCuenta === 'PROFESOR' ? 'ALUMNO' : 'PROFESOR';

    const usuarios = await prisma.usuario.findMany({
      where: {
        rolCuenta: rolBuscado as any,
        activo: true,
        id: { not: userId },
        OR: [
          { nombre: { contains: query } },
          { email: { contains: query } },
        ],
      },
      select: {
        id: true,
        nombre: true,
        email: true,
        rolCuenta: true,
        avatarUrl: true,
      },
      take: 10,
    });

    return NextResponse.json({ usuarios });
  } catch (error) {
    console.error('GET buscar conexiones error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
