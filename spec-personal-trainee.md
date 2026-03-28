# spec-personal-trainee.md
# Personal Trainee — Especificación técnica para agente de desarrollo

---

## 1. Resumen del proyecto

Aplicación web fullstack para la gestión de entrenamientos personalizados. Conecta **profesores** con **alumnos** mediante un sistema de red social. Los profesores crean ejercicios y rutinas; los alumnos las ejecutan y registran su progreso.

---

## 2. Stack tecnológico

| Capa | Tecnología |
|---|---|
| Framework | Next.js 14+ (App Router) |
| Lenguaje | TypeScript |
| Estilos | Tailwind CSS |
| ORM | Prisma |
| Base de datos | SQL Server (Microsoft SQL Server 2019+) |
| Autenticación | NextAuth.js v5 (credentials provider) |
| Validación | Zod |
| Deploy | Docker + Docker Compose en VPS |

---

## 3. Estructura del proyecto

```
personal-trainee/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   │   └── page.tsx
│   │   └── register/
│   │       └── page.tsx
│   ├── (profesor)/
│   │   ├── layout.tsx
│   │   ├── dashboard/
│   │   │   └── page.tsx
│   │   ├── ejercicios/
│   │   │   ├── page.tsx
│   │   │   ├── nuevo/
│   │   │   │   └── page.tsx
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   ├── rutinas/
│   │   │   ├── page.tsx
│   │   │   ├── nueva/
│   │   │   │   └── page.tsx
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   └── red/
│   │       └── page.tsx
│   ├── (alumno)/
│   │   ├── layout.tsx
│   │   ├── dashboard/
│   │   │   └── page.tsx
│   │   ├── rutina/
│   │   │   ├── [id]/
│   │   │   │   └── page.tsx
│   │   │   └── [id]/ejercicio/
│   │   │       └── [ejercicioId]/
│   │   │           └── page.tsx
│   │   ├── historial/
│   │   │   └── page.tsx
│   │   └── red/
│   │       └── page.tsx
│   └── api/
│       ├── auth/
│       │   └── [...nextauth]/
│       │       └── route.ts
│       ├── ejercicios/
│       │   ├── route.ts
│       │   └── [id]/
│       │       └── route.ts
│       ├── rutinas/
│       │   ├── route.ts
│       │   └── [id]/
│       │       └── route.ts
│       ├── conexiones/
│       │   ├── route.ts
│       │   └── [id]/
│       │       └── route.ts
│       └── sesiones/
│           ├── route.ts
│           └── [id]/
│               └── route.ts
├── components/
│   ├── ui/
│   ├── profesor/
│   └── alumno/
├── lib/
│   ├── prisma.ts
│   ├── auth.ts
│   └── validations/
├── prisma/
│   └── schema.prisma
├── docker-compose.yml
└── Dockerfile
```

---

## 4. Base de datos — SQL Server

### 4.1 Diagrama de entidades

```
Usuario (1) ──< Ejercicio (solo profesores crean)
Usuario (1) ──< Rutina (solo profesores crean)
Rutina (1) ──< RutinaEjercicio >── Ejercicio
Ejercicio (1) ──< EjercicioPaso
Rutina (1) ──< RutinaAsignacion >── Usuario (alumno)
RutinaAsignacion (1) ──< SesionEntrenamiento
SesionEntrenamiento (1) ──< SesionEjercicio
Usuario (1) ──< ConexionSolicitud >── Usuario (otro)
```

### 4.2 Script DDL completo — SQL Server

```sql
-- ============================================================
-- BASE DE DATOS: PersonalTrainee
-- Motor: SQL Server 2019+
-- ============================================================

CREATE DATABASE PersonalTrainee
  COLLATE Latin1_General_CI_AI;
GO

USE PersonalTrainee;
GO

-- ------------------------------------------------------------
-- TABLA: Usuario
-- Almacena tanto profesores como alumnos.
-- El campo rolCuenta determina el tipo.
-- ------------------------------------------------------------
CREATE TABLE Usuario (
  id            INT IDENTITY(1,1) PRIMARY KEY,
  nombre        NVARCHAR(100)  NOT NULL,
  email         NVARCHAR(255)  NOT NULL,
  passwordHash  NVARCHAR(255)  NOT NULL,
  rolCuenta     NVARCHAR(20)   NOT NULL CHECK (rolCuenta IN ('PROFESOR', 'ALUMNO')),
  avatarUrl     NVARCHAR(500)  NULL,
  bio           NVARCHAR(500)  NULL,
  activo        BIT            NOT NULL DEFAULT 1,
  creadoEn      DATETIME2      NOT NULL DEFAULT GETUTCDATE(),
  actualizadoEn DATETIME2      NOT NULL DEFAULT GETUTCDATE(),
  CONSTRAINT UQ_Usuario_Email UNIQUE (email)
);
GO

-- ------------------------------------------------------------
-- TABLA: CategoriaEjercicio
-- Catálogo de categorías: Fuerza, Cardio, Flexibilidad, Core
-- ------------------------------------------------------------
CREATE TABLE CategoriaEjercicio (
  id     INT IDENTITY(1,1) PRIMARY KEY,
  nombre NVARCHAR(80) NOT NULL,
  CONSTRAINT UQ_CategoriaEjercicio_Nombre UNIQUE (nombre)
);
GO

INSERT INTO CategoriaEjercicio (nombre)
VALUES ('Fuerza'), ('Cardio'), ('Flexibilidad'), ('Core'), ('Movilidad');
GO

-- ------------------------------------------------------------
-- TABLA: Ejercicio
-- Creado por un profesor. Contiene la definición del ejercicio.
-- ------------------------------------------------------------
CREATE TABLE Ejercicio (
  id           INT IDENTITY(1,1) PRIMARY KEY,
  profesorId   INT            NOT NULL,
  categoriaId  INT            NOT NULL,
  nombre       NVARCHAR(150)  NOT NULL,
  descripcion  NVARCHAR(1000) NULL,
  series       INT            NOT NULL DEFAULT 1,
  repeticiones INT            NULL,          -- NULL si la unidad es tiempo
  duracionSeg  INT            NULL,          -- NULL si la unidad son repeticiones
  descansoSeg  INT            NOT NULL DEFAULT 60,
  videoUrl     NVARCHAR(500)  NULL,          -- URL de YouTube u otro servicio
  activo       BIT            NOT NULL DEFAULT 1,
  creadoEn     DATETIME2      NOT NULL DEFAULT GETUTCDATE(),
  actualizadoEn DATETIME2     NOT NULL DEFAULT GETUTCDATE(),
  CONSTRAINT FK_Ejercicio_Profesor  FOREIGN KEY (profesorId)  REFERENCES Usuario(id),
  CONSTRAINT FK_Ejercicio_Categoria FOREIGN KEY (categoriaId) REFERENCES CategoriaEjercicio(id),
  CONSTRAINT CHK_Ejercicio_Unidad   CHECK (repeticiones IS NOT NULL OR duracionSeg IS NOT NULL)
);
GO

-- ------------------------------------------------------------
-- TABLA: EjercicioPaso
-- Pasos ordenados de un ejercicio para guiar al alumno.
-- ------------------------------------------------------------
CREATE TABLE EjercicioPaso (
  id          INT IDENTITY(1,1) PRIMARY KEY,
  ejercicioId INT            NOT NULL,
  orden       INT            NOT NULL,
  descripcion NVARCHAR(500)  NOT NULL,
  CONSTRAINT FK_EjercicioPaso_Ejercicio FOREIGN KEY (ejercicioId) REFERENCES Ejercicio(id) ON DELETE CASCADE,
  CONSTRAINT UQ_EjercicioPaso_Orden UNIQUE (ejercicioId, orden)
);
GO

-- ------------------------------------------------------------
-- TABLA: Rutina
-- Creada por un profesor. Define el plan de entrenamiento.
-- ------------------------------------------------------------
CREATE TABLE Rutina (
  id           INT IDENTITY(1,1) PRIMARY KEY,
  profesorId   INT            NOT NULL,
  nombre       NVARCHAR(150)  NOT NULL,
  descripcion  NVARCHAR(1000) NULL,
  estado       NVARCHAR(20)   NOT NULL DEFAULT 'BORRADOR'
                 CHECK (estado IN ('BORRADOR', 'ACTIVA', 'ARCHIVADA')),
  creadoEn     DATETIME2      NOT NULL DEFAULT GETUTCDATE(),
  actualizadoEn DATETIME2     NOT NULL DEFAULT GETUTCDATE(),
  CONSTRAINT FK_Rutina_Profesor FOREIGN KEY (profesorId) REFERENCES Usuario(id)
);
GO

-- ------------------------------------------------------------
-- TABLA: RutinaDia
-- Días de la semana en los que se debe ejecutar la rutina.
-- Un registro por cada día asignado (puede haber varios).
-- ------------------------------------------------------------
CREATE TABLE RutinaDia (
  id       INT IDENTITY(1,1) PRIMARY KEY,
  rutinaId INT          NOT NULL,
  dia      NVARCHAR(10) NOT NULL CHECK (dia IN ('LUNES','MARTES','MIERCOLES','JUEVES','VIERNES','SABADO','DOMINGO')),
  CONSTRAINT FK_RutinaDia_Rutina FOREIGN KEY (rutinaId) REFERENCES Rutina(id) ON DELETE CASCADE,
  CONSTRAINT UQ_RutinaDia UNIQUE (rutinaId, dia)
);
GO

-- ------------------------------------------------------------
-- TABLA: RutinaEjercicio
-- Tabla de unión entre Rutina y Ejercicio con orden y overrides.
-- ------------------------------------------------------------
CREATE TABLE RutinaEjercicio (
  id              INT IDENTITY(1,1) PRIMARY KEY,
  rutinaId        INT NOT NULL,
  ejercicioId     INT NOT NULL,
  orden           INT NOT NULL,
  seriesOverride       INT NULL,     -- Sobreescribe el valor del ejercicio base
  repeticionesOverride INT NULL,
  duracionSegOverride  INT NULL,
  descansoSegOverride  INT NULL,
  notas           NVARCHAR(500) NULL,
  CONSTRAINT FK_RutinaEjercicio_Rutina    FOREIGN KEY (rutinaId)    REFERENCES Rutina(id)    ON DELETE CASCADE,
  CONSTRAINT FK_RutinaEjercicio_Ejercicio FOREIGN KEY (ejercicioId) REFERENCES Ejercicio(id),
  CONSTRAINT UQ_RutinaEjercicio_Orden     UNIQUE (rutinaId, orden)
);
GO

-- ------------------------------------------------------------
-- TABLA: ConexionSolicitud
-- Sistema de red social: solicitudes entre profesor y alumno.
-- Regla: un PROFESOR solo puede conectar con ALUMNOs y viceversa.
-- ------------------------------------------------------------
CREATE TABLE ConexionSolicitud (
  id           INT IDENTITY(1,1) PRIMARY KEY,
  solicitanteId INT          NOT NULL,
  receptorId    INT          NOT NULL,
  estado        NVARCHAR(20) NOT NULL DEFAULT 'PENDIENTE'
                  CHECK (estado IN ('PENDIENTE', 'ACEPTADA', 'RECHAZADA', 'BLOQUEADA')),
  creadoEn      DATETIME2    NOT NULL DEFAULT GETUTCDATE(),
  actualizadoEn DATETIME2    NOT NULL DEFAULT GETUTCDATE(),
  CONSTRAINT FK_ConexionSolicitud_Solicitante FOREIGN KEY (solicitanteId) REFERENCES Usuario(id),
  CONSTRAINT FK_ConexionSolicitud_Receptor    FOREIGN KEY (receptorId)    REFERENCES Usuario(id),
  CONSTRAINT CHK_ConexionSolicitud_NoAutoConexion CHECK (solicitanteId <> receptorId),
  CONSTRAINT UQ_ConexionSolicitud UNIQUE (solicitanteId, receptorId)
);
GO

-- ------------------------------------------------------------
-- TABLA: RutinaAsignacion
-- Asignación de una rutina a un alumno por parte de un profesor.
-- Solo puede asignarse si existe una ConexionSolicitud ACEPTADA.
-- ------------------------------------------------------------
CREATE TABLE RutinaAsignacion (
  id          INT IDENTITY(1,1) PRIMARY KEY,
  rutinaId    INT       NOT NULL,
  alumnoId    INT       NOT NULL,
  profesorId  INT       NOT NULL,
  fechaInicio DATE      NOT NULL,
  fechaFin    DATE      NULL,
  activa      BIT       NOT NULL DEFAULT 1,
  creadoEn    DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
  CONSTRAINT FK_RutinaAsignacion_Rutina   FOREIGN KEY (rutinaId)   REFERENCES Rutina(id),
  CONSTRAINT FK_RutinaAsignacion_Alumno   FOREIGN KEY (alumnoId)   REFERENCES Usuario(id),
  CONSTRAINT FK_RutinaAsignacion_Profesor FOREIGN KEY (profesorId) REFERENCES Usuario(id)
);
GO

-- ------------------------------------------------------------
-- TABLA: SesionEntrenamiento
-- Registro de cada vez que un alumno ejecuta una rutina.
-- ------------------------------------------------------------
CREATE TABLE SesionEntrenamiento (
  id            INT IDENTITY(1,1) PRIMARY KEY,
  asignacionId  INT          NOT NULL,
  alumnoId      INT          NOT NULL,
  fechaSesion   DATE         NOT NULL,
  estado        NVARCHAR(20) NOT NULL DEFAULT 'EN_CURSO'
                  CHECK (estado IN ('EN_CURSO', 'COMPLETADA', 'ABANDONADA')),
  iniciadaEn    DATETIME2    NOT NULL DEFAULT GETUTCDATE(),
  finalizadaEn  DATETIME2    NULL,
  CONSTRAINT FK_SesionEntrenamiento_Asignacion FOREIGN KEY (asignacionId) REFERENCES RutinaAsignacion(id),
  CONSTRAINT FK_SesionEntrenamiento_Alumno     FOREIGN KEY (alumnoId)     REFERENCES Usuario(id)
);
GO

-- ------------------------------------------------------------
-- TABLA: SesionEjercicio
-- Registro del progreso de cada ejercicio dentro de una sesión.
-- ------------------------------------------------------------
CREATE TABLE SesionEjercicio (
  id                INT IDENTITY(1,1) PRIMARY KEY,
  sesionId          INT          NOT NULL,
  rutinaEjercicioId INT          NOT NULL,
  estado            NVARCHAR(20) NOT NULL DEFAULT 'PENDIENTE'
                      CHECK (estado IN ('PENDIENTE', 'EN_CURSO', 'COMPLETADO', 'SALTADO')),
  seriesCompletadas INT          NOT NULL DEFAULT 0,
  completadoEn      DATETIME2    NULL,
  notas             NVARCHAR(500) NULL,
  CONSTRAINT FK_SesionEjercicio_Sesion          FOREIGN KEY (sesionId)          REFERENCES SesionEntrenamiento(id) ON DELETE CASCADE,
  CONSTRAINT FK_SesionEjercicio_RutinaEjercicio FOREIGN KEY (rutinaEjercicioId) REFERENCES RutinaEjercicio(id),
  CONSTRAINT UQ_SesionEjercicio UNIQUE (sesionId, rutinaEjercicioId)
);
GO

-- ============================================================
-- ÍNDICES para consultas frecuentes
-- ============================================================

CREATE INDEX IX_Ejercicio_ProfesorId    ON Ejercicio(profesorId);
CREATE INDEX IX_Ejercicio_CategoriaId   ON Ejercicio(categoriaId);
CREATE INDEX IX_Rutina_ProfesorId       ON Rutina(profesorId);
CREATE INDEX IX_Rutina_Estado           ON Rutina(estado);
CREATE INDEX IX_RutinaAsignacion_Alumno ON RutinaAsignacion(alumnoId) WHERE activa = 1;
CREATE INDEX IX_ConexionSolicitud_Receptor   ON ConexionSolicitud(receptorId, estado);
CREATE INDEX IX_ConexionSolicitud_Solicitante ON ConexionSolicitud(solicitanteId, estado);
CREATE INDEX IX_SesionEntrenamiento_Alumno   ON SesionEntrenamiento(alumnoId, fechaSesion);
GO
```

---

## 5. Schema Prisma (`prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlserver"
  url      = env("DATABASE_URL")
}

enum RolCuenta {
  PROFESOR
  ALUMNO
}

enum EstadoRutina {
  BORRADOR
  ACTIVA
  ARCHIVADA
}

enum EstadoConexion {
  PENDIENTE
  ACEPTADA
  RECHAZADA
  BLOQUEADA
}

enum EstadoSesion {
  EN_CURSO
  COMPLETADA
  ABANDONADA
}

enum EstadoSesionEjercicio {
  PENDIENTE
  EN_CURSO
  COMPLETADO
  SALTADO
}

enum DiaSemana {
  LUNES
  MARTES
  MIERCOLES
  JUEVES
  VIERNES
  SABADO
  DOMINGO
}

model Usuario {
  id            Int      @id @default(autoincrement())
  nombre        String   @db.NVarChar(100)
  email         String   @unique @db.NVarChar(255)
  passwordHash  String   @db.NVarChar(255)
  rolCuenta     RolCuenta
  avatarUrl     String?  @db.NVarChar(500)
  bio           String?  @db.NVarChar(500)
  activo        Boolean  @default(true)
  creadoEn      DateTime @default(now())
  actualizadoEn DateTime @updatedAt

  ejerciciosCreados     Ejercicio[]           @relation("ProfesorEjercicios")
  rutinasCreadas        Rutina[]              @relation("ProfesorRutinas")
  asignacionesComoAlumno RutinaAsignacion[]   @relation("AlumnoAsignaciones")
  asignacionesComoProfesor RutinaAsignacion[] @relation("ProfesorAsignaciones")
  solicitudesEnviadas   ConexionSolicitud[]   @relation("Solicitante")
  solicitudesRecibidas  ConexionSolicitud[]   @relation("Receptor")
  sesiones              SesionEntrenamiento[]

  @@map("Usuario")
}

model CategoriaEjercicio {
  id         Int         @id @default(autoincrement())
  nombre     String      @unique @db.NVarChar(80)
  ejercicios Ejercicio[]

  @@map("CategoriaEjercicio")
}

model Ejercicio {
  id            Int      @id @default(autoincrement())
  profesorId    Int
  categoriaId   Int
  nombre        String   @db.NVarChar(150)
  descripcion   String?  @db.NVarChar(1000)
  series        Int      @default(1)
  repeticiones  Int?
  duracionSeg   Int?
  descansoSeg   Int      @default(60)
  videoUrl      String?  @db.NVarChar(500)
  activo        Boolean  @default(true)
  creadoEn      DateTime @default(now())
  actualizadoEn DateTime @updatedAt

  profesor   Usuario            @relation("ProfesorEjercicios", fields: [profesorId], references: [id])
  categoria  CategoriaEjercicio @relation(fields: [categoriaId], references: [id])
  pasos      EjercicioPaso[]
  enRutinas  RutinaEjercicio[]

  @@map("Ejercicio")
}

model EjercicioPaso {
  id          Int    @id @default(autoincrement())
  ejercicioId Int
  orden       Int
  descripcion String @db.NVarChar(500)

  ejercicio Ejercicio @relation(fields: [ejercicioId], references: [id], onDelete: Cascade)

  @@unique([ejercicioId, orden])
  @@map("EjercicioPaso")
}

model Rutina {
  id            Int          @id @default(autoincrement())
  profesorId    Int
  nombre        String       @db.NVarChar(150)
  descripcion   String?      @db.NVarChar(1000)
  estado        EstadoRutina @default(BORRADOR)
  creadoEn      DateTime     @default(now())
  actualizadoEn DateTime     @updatedAt

  profesor    Usuario            @relation("ProfesorRutinas", fields: [profesorId], references: [id])
  dias        RutinaDia[]
  ejercicios  RutinaEjercicio[]
  asignaciones RutinaAsignacion[]

  @@map("Rutina")
}

model RutinaDia {
  id       Int       @id @default(autoincrement())
  rutinaId Int
  dia      DiaSemana

  rutina Rutina @relation(fields: [rutinaId], references: [id], onDelete: Cascade)

  @@unique([rutinaId, dia])
  @@map("RutinaDia")
}

model RutinaEjercicio {
  id                  Int  @id @default(autoincrement())
  rutinaId            Int
  ejercicioId         Int
  orden               Int
  seriesOverride      Int?
  repeticionesOverride Int?
  duracionSegOverride Int?
  descansoSegOverride Int?
  notas               String? @db.NVarChar(500)

  rutina    Rutina    @relation(fields: [rutinaId], references: [id], onDelete: Cascade)
  ejercicio Ejercicio @relation(fields: [ejercicioId], references: [id])
  sesionesEjercicio SesionEjercicio[]

  @@unique([rutinaId, orden])
  @@map("RutinaEjercicio")
}

model ConexionSolicitud {
  id             Int            @id @default(autoincrement())
  solicitanteId  Int
  receptorId     Int
  estado         EstadoConexion @default(PENDIENTE)
  creadoEn       DateTime       @default(now())
  actualizadoEn  DateTime       @updatedAt

  solicitante Usuario @relation("Solicitante", fields: [solicitanteId], references: [id])
  receptor    Usuario @relation("Receptor",    fields: [receptorId],    references: [id])

  @@unique([solicitanteId, receptorId])
  @@map("ConexionSolicitud")
}

model RutinaAsignacion {
  id          Int      @id @default(autoincrement())
  rutinaId    Int
  alumnoId    Int
  profesorId  Int
  fechaInicio DateTime @db.Date
  fechaFin    DateTime? @db.Date
  activa      Boolean  @default(true)
  creadoEn    DateTime @default(now())

  rutina   Rutina   @relation(fields: [rutinaId],   references: [id])
  alumno   Usuario  @relation("AlumnoAsignaciones",  fields: [alumnoId],   references: [id])
  profesor Usuario  @relation("ProfesorAsignaciones", fields: [profesorId], references: [id])
  sesiones SesionEntrenamiento[]

  @@map("RutinaAsignacion")
}

model SesionEntrenamiento {
  id            Int          @id @default(autoincrement())
  asignacionId  Int
  alumnoId      Int
  fechaSesion   DateTime     @db.Date
  estado        EstadoSesion @default(EN_CURSO)
  iniciadaEn    DateTime     @default(now())
  finalizadaEn  DateTime?

  asignacion RutinaAsignacion @relation(fields: [asignacionId], references: [id])
  alumno     Usuario          @relation(fields: [alumnoId],     references: [id])
  ejercicios SesionEjercicio[]

  @@map("SesionEntrenamiento")
}

model SesionEjercicio {
  id                Int                   @id @default(autoincrement())
  sesionId          Int
  rutinaEjercicioId Int
  estado            EstadoSesionEjercicio @default(PENDIENTE)
  seriesCompletadas Int                   @default(0)
  completadoEn      DateTime?
  notas             String?               @db.NVarChar(500)

  sesion          SesionEntrenamiento @relation(fields: [sesionId],          references: [id], onDelete: Cascade)
  rutinaEjercicio RutinaEjercicio     @relation(fields: [rutinaEjercicioId], references: [id])

  @@unique([sesionId, rutinaEjercicioId])
  @@map("SesionEjercicio")
}
```

---

## 6. Variables de entorno (`.env`)

```env
# SQL Server — formato Prisma
DATABASE_URL="sqlserver://localhost:1433;database=PersonalTrainee;user=sa;password=TuPassword;encrypt=true;trustServerCertificate=true"

# NextAuth
NEXTAUTH_SECRET="genera-uno-con-openssl-rand-base64-32"
NEXTAUTH_URL="http://localhost:3000"
```

---

## 7. Autenticación y sesiones

**Archivo:** `lib/auth.ts`

- Usar **NextAuth.js v5** con `CredentialsProvider`.
- Al iniciar sesión, incluir en el token JWT: `id`, `nombre`, `email`, `rolCuenta`.
- El middleware de Next.js debe proteger los grupos de rutas:
  - `/profesor/*` → solo accesible si `rolCuenta === 'PROFESOR'`
  - `/alumno/*` → solo accesible si `rolCuenta === 'ALUMNO'`
  - Redireccionar a `/login` si no hay sesión activa.

**Registro:**
- El formulario de registro debe solicitar obligatoriamente el tipo de cuenta (`PROFESOR` o `ALUMNO`).
- Hashear la contraseña con `bcryptjs` (salt rounds: 12) antes de almacenar.

---

## 8. Reglas de negocio

### 8.1 Sistema de red social (conexiones)

1. Cualquier usuario puede buscar otros usuarios por nombre o email.
2. Solo se puede enviar solicitud a un usuario de **rol diferente** (un alumno busca profesores, un profesor busca alumnos).
3. La solicitud queda en estado `PENDIENTE` hasta que el receptor la acepte o rechace.
4. Solo con estado `ACEPTADA` el profesor puede asignar rutinas al alumno.
5. No puede existir más de una solicitud activa entre el mismo par de usuarios.
6. Al rechazar, el registro queda como `RECHAZADA`; se puede volver a enviar solicitud luego de 7 días.

### 8.2 Ejercicios

1. Solo un profesor puede crear, editar o eliminar sus propios ejercicios.
2. Un ejercicio debe tener al menos un campo de medida: `repeticiones` o `duracionSeg`.
3. Los pasos son opcionales pero si existen deben estar ordenados (campo `orden` sin gaps recomendado).
4. El `videoUrl` acepta cualquier URL válida; el frontend renderiza un thumbnail o iframe según el dominio.
5. Un ejercicio con `activo = false` no aparece en listas pero sus datos históricos se conservan.

### 8.3 Rutinas

1. Solo profesores pueden crear rutinas.
2. Una rutina en estado `BORRADOR` no puede asignarse a alumnos.
3. Una rutina debe tener al menos 1 ejercicio y al menos 1 día configurado para publicarse.
4. Al publicar (estado `ACTIVA`) la rutina queda disponible para asignar.
5. Archivar una rutina no elimina asignaciones activas existentes.

### 8.4 Asignación de rutinas

1. El profesor solo puede asignar a alumnos con conexión `ACEPTADA`.
2. Un alumno puede tener múltiples asignaciones activas simultáneamente.
3. La `fechaInicio` es obligatoria; `fechaFin` es opcional.
4. Al desactivar (`activa = false`) una asignación, las sesiones en curso quedan en estado `ABANDONADA`.

### 8.5 Sesiones de entrenamiento

1. El alumno inicia una sesión → se crea `SesionEntrenamiento` con estado `EN_CURSO`.
2. Al crear la sesión se generan automáticamente todos los registros `SesionEjercicio` en estado `PENDIENTE`.
3. El alumno avanza ejercicio por ejercicio; puede marcar series completadas individualmente.
4. Al completar todos los ejercicios (o forzar finalización), la sesión pasa a `COMPLETADA` con `finalizadaEn = now()`.
5. Un alumno no puede iniciar una nueva sesión de la misma asignación mientras exista una sesión `EN_CURSO`.

---

## 9. API Routes

Todas las rutas son prefijadas con `/api`. Usar `zod` para validar el body de entrada.

### Autenticación
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/register` | Registrar nuevo usuario |
| POST | `/api/auth/[...nextauth]` | Manejado por NextAuth |

### Ejercicios (solo PROFESOR)
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/ejercicios` | Listar ejercicios del profesor autenticado |
| POST | `/api/ejercicios` | Crear ejercicio con pasos |
| GET | `/api/ejercicios/:id` | Obtener ejercicio con pasos y categoría |
| PUT | `/api/ejercicios/:id` | Editar ejercicio y sus pasos (reemplazar pasos completo) |
| DELETE | `/api/ejercicios/:id` | Soft delete (`activo = false`) |

### Rutinas (solo PROFESOR)
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/rutinas` | Listar rutinas del profesor |
| POST | `/api/rutinas` | Crear rutina con días y ejercicios |
| GET | `/api/rutinas/:id` | Obtener rutina completa |
| PUT | `/api/rutinas/:id` | Editar rutina |
| PATCH | `/api/rutinas/:id/publicar` | Cambiar estado a ACTIVA |
| DELETE | `/api/rutinas/:id` | Archivar rutina |

### Asignaciones (solo PROFESOR)
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/rutinas/:id/asignar` | Asignar rutina a un alumno |
| DELETE | `/api/rutinas/:rutinaId/asignar/:alumnoId` | Desactivar asignación |

### Conexiones
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/conexiones` | Listar conexiones y solicitudes del usuario |
| POST | `/api/conexiones` | Enviar solicitud de conexión |
| PATCH | `/api/conexiones/:id` | Aceptar o rechazar solicitud |
| GET | `/api/conexiones/buscar?q=` | Buscar usuarios para conectar |

### Sesiones (solo ALUMNO)
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/sesiones` | Listar sesiones del alumno (historial) |
| POST | `/api/sesiones` | Iniciar nueva sesión de entrenamiento |
| GET | `/api/sesiones/:id` | Obtener sesión con ejercicios |
| PATCH | `/api/sesiones/:id/ejercicio/:ejId` | Actualizar estado de un ejercicio en sesión |
| PATCH | `/api/sesiones/:id/finalizar` | Finalizar sesión (COMPLETADA o ABANDONADA) |

### Rutinas del alumno
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/alumno/rutinas` | Listar rutinas asignadas activas |
| GET | `/api/alumno/rutinas/:asignacionId` | Ver detalle con ejercicios |

---

## 10. Páginas y componentes clave

### 10.1 Registro (`/register`)
- Selector de rol obligatorio (Profesor / Alumno), visual con cards seleccionables.
- Campos: nombre, email, contraseña.
- Validación con Zod en cliente y servidor.
- Redirigir al dashboard según rol tras registro exitoso.

### 10.2 Dashboard Profesor (`/profesor/dashboard`)
- Métricas: total alumnos conectados, rutinas activas, ejercicios creados.
- Widget de solicitudes de conexión pendientes con acciones rápidas (aceptar/rechazar).
- Lista de alumnos activos con su rutina actual.

### 10.3 Gestión de ejercicios (`/profesor/ejercicios`)
- Listado con búsqueda y filtro por categoría.
- Formulario de creación/edición con:
  - Campos base del ejercicio.
  - Lista dinámica de pasos (agregar/reordenar/eliminar).
  - Campo `videoUrl` con preview del video si es YouTube.
  - Selector de categoría.

### 10.4 Gestión de rutinas (`/profesor/rutinas`)
- Listado con filtro por estado.
- Formulario de creación con:
  - Nombre y descripción.
  - Selector de días de la semana (toggle visual).
  - Buscador para agregar ejercicios con override de series/reps/descanso por ejercicio.
  - Drag-and-drop para reordenar ejercicios (librería: `@dnd-kit/core`).
  - Selector de alumnos conectados para asignar.

### 10.5 Dashboard Alumno (`/alumno/dashboard`)
- Rutina del día con progreso visual.
- Acceso rápido a continuar sesión en curso.
- Próximos días de entrenamiento.
- Estadísticas: sesiones totales, porcentaje de completadas, racha actual.

### 10.6 Ejecución de rutina (`/alumno/rutina/:id`)
- Lista de ejercicios con estado visual (completado / en curso / pendiente).
- Al tocar un ejercicio navegar al detalle de ejecución.
- Botón para finalizar sesión anticipadamente.

### 10.7 Ejecución de ejercicio (`/alumno/rutina/:id/ejercicio/:ejId`)
- Nombre, categoría, series y repeticiones.
- Visor de video embebido (YouTube iframe o link externo).
- Pasos del ejercicio con checklist progresivo.
- Control de series completadas.
- Botón "Serie completada" con countdown de descanso.
- Botón "Marcar ejercicio completo" al terminar todas las series.

### 10.8 Red social (`/profesor/red` y `/alumno/red`)
- Buscador de usuarios por nombre o email.
- Sección de solicitudes pendientes con acciones.
- Listado de conexiones activas.

---

## 11. Docker Compose

```yaml
# docker-compose.yml
version: '3.9'

services:
  app:
    build: .
    container_name: personal-trainee-app
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=${DATABASE_URL}
      - NEXTAUTH_SECRET=${NEXTAUTH_SECRET}
      - NEXTAUTH_URL=${NEXTAUTH_URL}
    depends_on:
      - sqlserver

  sqlserver:
    image: mcr.microsoft.com/mssql/server:2019-latest
    container_name: personal-trainee-db
    restart: unless-stopped
    environment:
      - ACCEPT_EULA=Y
      - SA_PASSWORD=${SA_PASSWORD}
      - MSSQL_PID=Express
    ports:
      - "1433:1433"
    volumes:
      - sqlserver_data:/var/opt/mssql

volumes:
  sqlserver_data:
```

```dockerfile
# Dockerfile
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
EXPOSE 3000
CMD ["node", "server.js"]
```

---

## 12. Comandos de inicialización

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env
# Editar .env con los valores correctos

# 3. Generar cliente Prisma
npx prisma generate

# 4. Ejecutar migraciones sobre SQL Server
npx prisma migrate deploy

# 5. (Opcional) Seed de categorías iniciales
npx prisma db seed

# 6. Levantar en desarrollo
npm run dev

# 7. Levantar con Docker
docker-compose up -d
```

---

## 13. Convenciones de desarrollo

- **Nomenclatura de archivos:** `kebab-case` para carpetas y archivos de página, `PascalCase` para componentes.
- **Server vs Client components:** usar `'use client'` solo cuando sea necesario (formularios, estado local, eventos del DOM). Todo lo demás debe ser Server Component.
- **Fetching de datos:** usar `fetch` o Prisma directamente en Server Components y Server Actions. No usar `useEffect` para carga de datos.
- **Server Actions:** preferir Server Actions sobre API Routes para mutaciones del formulario.
- **Manejo de errores:** usar el patrón `try/catch` con respuestas tipadas `{ data, error }` en todas las llamadas a la base de datos.
- **Transacciones:** toda operación que modifique múltiples tablas debe usar `prisma.$transaction([...])`.
- **Soft delete:** nunca eliminar registros de `Ejercicio`, `Rutina` o `Usuario`. Usar campos `activo = false` o `estado = ARCHIVADA`.

---

## 14. Checklist de implementación para el agente

### Fase 1 — Fundamentos
- [ ] Inicializar proyecto Next.js con TypeScript y Tailwind
- [ ] Configurar Prisma con provider `sqlserver`
- [ ] Crear la base de datos en SQL Server con el DDL del punto 4.2
- [ ] Ejecutar `prisma migrate` y verificar el schema
- [ ] Configurar NextAuth v5 con CredentialsProvider
- [ ] Implementar registro con selección de rol
- [ ] Implementar middleware de protección de rutas por rol

### Fase 2 — Módulo Profesor
- [ ] Dashboard del profesor
- [ ] CRUD completo de ejercicios (con pasos y videoUrl)
- [ ] CRUD completo de rutinas (con días y ejercicios)
- [ ] Asignación de rutinas a alumnos
- [ ] Pantalla de perfil del alumno desde la vista del profesor

### Fase 3 — Módulo Alumno
- [ ] Dashboard del alumno con rutina del día
- [ ] Vista de rutina asignada con lista de ejercicios
- [ ] Ejecución de ejercicio paso a paso con control de series
- [ ] Embed de video de referencia
- [ ] Marcar sesión como completada
- [ ] Historial de entrenamientos

### Fase 4 — Red social
- [ ] Buscador de usuarios por nombre/email
- [ ] Enviar solicitud de conexión
- [ ] Aceptar / rechazar solicitud
- [ ] Listado de conexiones activas

### Fase 5 — Docker y deploy
- [ ] Dockerfile multi-stage
- [ ] docker-compose.yml con app + SQL Server
- [ ] Variables de entorno documentadas
- [ ] Verificar `prisma migrate deploy` en contenedor
