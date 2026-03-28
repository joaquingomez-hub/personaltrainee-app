-- ============================================================
-- SEED: Usuarios iniciales para Personal Trainee
-- Ejecutar en la base de datos PersonalTrainee
-- ============================================================

USE PersonalTrainee;
GO

INSERT INTO Usuario (nombre, email, passwordHash, rolCuenta, activo)
VALUES
  (
    'Profesor Demo',
    'profesor@demo.com',
    '$2a$12$h3PGVAzThXP7J5HfjLGz8OZ2DNijGXlETo0sQylGzjuthHdo5Mhkq',
    'PROFESOR',
    1
  ),
  (
    'Alumno Demo',
    'alumno@demo.com',
    '$2a$12$rYdNb2UlUihXcJH7MGIiMeubAbUKTT8B7VfdK6SbGq22vjI8fslmG',
    'ALUMNO',
    1
  );
GO

-- Verificar inserción
SELECT id, nombre, email, rolCuenta, activo, creadoEn
FROM Usuario;
GO
