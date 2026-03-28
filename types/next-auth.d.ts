import 'next-auth';
import { DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      nombre: string;
      rolCuenta: 'PROFESOR' | 'ALUMNO';
    } & DefaultSession['user'];
  }

  interface User {
    id: string;
    nombre: string;
    email: string;
    rolCuenta: 'PROFESOR' | 'ALUMNO';
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    nombre: string;
    rolCuenta: 'PROFESOR' | 'ALUMNO';
  }
}
