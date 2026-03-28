-- ============================================================
-- BASE DE DATOS: PersonalTrainee
-- Motor: SQL Server 2019+
-- ============================================================

CREATE DATABASE PersonalTrainee
  COLLATE Latin1_General_CI_AI;
GO

USE PersonalTrainee;
GO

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

CREATE TABLE CategoriaEjercicio (
  id     INT IDENTITY(1,1) PRIMARY KEY,
  nombre NVARCHAR(80) NOT NULL,
  CONSTRAINT UQ_CategoriaEjercicio_Nombre UNIQUE (nombre)
);
GO

INSERT INTO CategoriaEjercicio (nombre)
VALUES ('Fuerza'), ('Cardio'), ('Flexibilidad'), ('Core'), ('Movilidad');
GO

CREATE TABLE Ejercicio (
  id           INT IDENTITY(1,1) PRIMARY KEY,
  profesorId   INT            NOT NULL,
  categoriaId  INT            NOT NULL,
  nombre       NVARCHAR(150)  NOT NULL,
  descripcion  NVARCHAR(1000) NULL,
  series       INT            NOT NULL DEFAULT 1,
  repeticiones INT            NULL,
  duracionSeg  INT            NULL,
  descansoSeg  INT            NOT NULL DEFAULT 60,
  videoUrl     NVARCHAR(500)  NULL,
  activo       BIT            NOT NULL DEFAULT 1,
  creadoEn     DATETIME2      NOT NULL DEFAULT GETUTCDATE(),
  actualizadoEn DATETIME2     NOT NULL DEFAULT GETUTCDATE(),
  CONSTRAINT FK_Ejercicio_Profesor  FOREIGN KEY (profesorId)  REFERENCES Usuario(id),
  CONSTRAINT FK_Ejercicio_Categoria FOREIGN KEY (categoriaId) REFERENCES CategoriaEjercicio(id),
  CONSTRAINT CHK_Ejercicio_Unidad   CHECK (repeticiones IS NOT NULL OR duracionSeg IS NOT NULL)
);
GO

CREATE TABLE EjercicioPaso (
  id          INT IDENTITY(1,1) PRIMARY KEY,
  ejercicioId INT            NOT NULL,
  orden       INT            NOT NULL,
  descripcion NVARCHAR(500)  NOT NULL,
  CONSTRAINT FK_EjercicioPaso_Ejercicio FOREIGN KEY (ejercicioId) REFERENCES Ejercicio(id) ON DELETE CASCADE,
  CONSTRAINT UQ_EjercicioPaso_Orden UNIQUE (ejercicioId, orden)
);
GO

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

CREATE TABLE RutinaDia (
  id       INT IDENTITY(1,1) PRIMARY KEY,
  rutinaId INT          NOT NULL,
  dia      NVARCHAR(10) NOT NULL CHECK (dia IN ('LUNES','MARTES','MIERCOLES','JUEVES','VIERNES','SABADO','DOMINGO')),
  CONSTRAINT FK_RutinaDia_Rutina FOREIGN KEY (rutinaId) REFERENCES Rutina(id) ON DELETE CASCADE,
  CONSTRAINT UQ_RutinaDia UNIQUE (rutinaId, dia)
);
GO

CREATE TABLE RutinaEjercicio (
  id              INT IDENTITY(1,1) PRIMARY KEY,
  rutinaId        INT NOT NULL,
  ejercicioId     INT NOT NULL,
  orden           INT NOT NULL,
  seriesOverride       INT NULL,
  repeticionesOverride INT NULL,
  duracionSegOverride  INT NULL,
  descansoSegOverride  INT NULL,
  notas           NVARCHAR(500) NULL,
  CONSTRAINT FK_RutinaEjercicio_Rutina    FOREIGN KEY (rutinaId)    REFERENCES Rutina(id)    ON DELETE CASCADE,
  CONSTRAINT FK_RutinaEjercicio_Ejercicio FOREIGN KEY (ejercicioId) REFERENCES Ejercicio(id),
  CONSTRAINT UQ_RutinaEjercicio_Orden     UNIQUE (rutinaId, orden)
);
GO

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

CREATE INDEX IX_Ejercicio_ProfesorId    ON Ejercicio(profesorId);
CREATE INDEX IX_Ejercicio_CategoriaId   ON Ejercicio(categoriaId);
CREATE INDEX IX_Rutina_ProfesorId       ON Rutina(profesorId);
CREATE INDEX IX_Rutina_Estado           ON Rutina(estado);
CREATE INDEX IX_RutinaAsignacion_Alumno ON RutinaAsignacion(alumnoId) WHERE activa = 1;
CREATE INDEX IX_ConexionSolicitud_Receptor   ON ConexionSolicitud(receptorId, estado);
CREATE INDEX IX_ConexionSolicitud_Solicitante ON ConexionSolicitud(solicitanteId, estado);
CREATE INDEX IX_SesionEntrenamiento_Alumno   ON SesionEntrenamiento(alumnoId, fechaSesion);
GO
