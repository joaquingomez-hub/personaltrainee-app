import { auth } from '@/lib/auth';
import { NextResponse } from 'next/server';

export default auth((req) => {
  const { nextUrl, auth: session } = req;
  const isLoggedIn = !!session;
  const rolCuenta = (session?.user as any)?.rolCuenta;

  const isProfesorRoute = nextUrl.pathname.startsWith('/profesor');
  const isAlumnoRoute = nextUrl.pathname.startsWith('/alumno');
  const isAuthRoute = nextUrl.pathname.startsWith('/login') || nextUrl.pathname.startsWith('/register');

  if (isAuthRoute) {
    if (isLoggedIn) {
      if (rolCuenta === 'PROFESOR') {
        return NextResponse.redirect(new URL('/profesor/dashboard', nextUrl));
      }
      return NextResponse.redirect(new URL('/alumno/dashboard', nextUrl));
    }
    return NextResponse.next();
  }

  if (!isLoggedIn && (isProfesorRoute || isAlumnoRoute)) {
    return NextResponse.redirect(new URL('/login', nextUrl));
  }

  if (isLoggedIn && isProfesorRoute && rolCuenta !== 'PROFESOR') {
    return NextResponse.redirect(new URL('/alumno/dashboard', nextUrl));
  }

  if (isLoggedIn && isAlumnoRoute && rolCuenta !== 'ALUMNO') {
    return NextResponse.redirect(new URL('/profesor/dashboard', nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
