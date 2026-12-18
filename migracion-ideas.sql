-- ============================================================
-- TAQUIK - Migración: reseñas, rol Supporter y panel de reportes
-- Aplicar sobre una base de datos existente:
--   mysql -u root -p Compra_Y_Disfruta < migracion-ideas.sql
-- Es idempotente: se puede volver a ejecutar sin duplicar datos.
-- ============================================================

USE Compra_Y_Disfruta;

-- ------------------------------------------------------------
-- 1. Nuevo rol SUPPORTER en el enum de usuario
-- ------------------------------------------------------------
ALTER TABLE usuario
  MODIFY COLUMN rol ENUM('ADMIN','SUPPORTER','CLIENTE') NOT NULL DEFAULT 'CLIENTE';

-- ------------------------------------------------------------
-- 1b. Contador de reportes resueltos por persona (idempotente)
-- ------------------------------------------------------------
SET @col_resueltos := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuario' AND COLUMN_NAME = 'resueltos');
SET @sql_resueltos := IF(@col_resueltos = 0,
  'ALTER TABLE usuario ADD COLUMN resueltos INT NOT NULL DEFAULT 0',
  'SELECT 1');
PREPARE stmt_resueltos FROM @sql_resueltos;
EXECUTE stmt_resueltos;
DEALLOCATE PREPARE stmt_resueltos;

-- ------------------------------------------------------------
-- 1c. Foto de perfil del usuario (data URL de imagen, idempotente)
-- ------------------------------------------------------------
SET @col_foto := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuario' AND COLUMN_NAME = 'foto');
SET @sql_foto := IF(@col_foto = 0,
  'ALTER TABLE usuario ADD COLUMN foto MEDIUMTEXT NULL DEFAULT NULL AFTER resueltos',
  'SELECT 1');
PREPARE stmt_foto FROM @sql_foto;
EXECUTE stmt_foto;
DEALLOCATE PREPARE stmt_foto;

-- ------------------------------------------------------------
-- 2. Tokens de sesión (autenticación con Bearer token)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sesion_token (
  token CHAR(36) NOT NULL,
  usuario_id INT NOT NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (token),
  KEY sesion_token_usuario (usuario_id),
  CONSTRAINT sesion_token_usuario_fk FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 3. Reseñas: una por usuario (UNIQUE usuario_id)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS resenia (
  id INT NOT NULL AUTO_INCREMENT,
  usuario_id INT NOT NULL,
  puntuacion TINYINT NULL,
  texto TEXT NOT NULL,
  fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY resenia_usuario_unico (usuario_id),
  CONSTRAINT resenia_usuario_fk FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE,
  CONSTRAINT resenia_puntuacion_chk CHECK (puntuacion IS NULL OR puntuacion BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 4. Reportes enviados por los usuarios
--    Estados: PENDIENTE, EN_CURSO, RESUELTO, DESESTIMADO
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reporte (
  id INT NOT NULL AUTO_INCREMENT,
  usuario_id INT NULL,
  contacto_nombre VARCHAR(100) NULL,
  contacto_email VARCHAR(150) NULL,
  tipo VARCHAR(30) NOT NULL DEFAULT 'Problema',
  asunto VARCHAR(150) NOT NULL DEFAULT '',
  descripcion TEXT NOT NULL,
  estado ENUM('PENDIENTE','EN_CURSO','RESUELTO','DESESTIMADO') NOT NULL DEFAULT 'PENDIENTE',
  responsable_id INT NULL,
  fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY reporte_usuario (usuario_id),
  KEY reporte_responsable (responsable_id),
  KEY reporte_estado (estado),
  CONSTRAINT reporte_usuario_fk FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE SET NULL,
  CONSTRAINT reporte_responsable_fk FOREIGN KEY (responsable_id) REFERENCES usuario (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS reporte_historial (
  id INT NOT NULL AUTO_INCREMENT,
  reporte_id INT NOT NULL,
  usuario_id INT NULL,
  accion VARCHAR(30) NOT NULL,
  detalle TEXT NULL,
  fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY reporte_historial_reporte (reporte_id),
  KEY reporte_historial_usuario (usuario_id),
  CONSTRAINT reporte_historial_reporte_fk FOREIGN KEY (reporte_id) REFERENCES reporte (id) ON DELETE CASCADE,
  CONSTRAINT reporte_historial_usuario_fk FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS reporte_sugerencia (
  id INT NOT NULL AUTO_INCREMENT,
  reporte_id INT NOT NULL,
  usuario_id INT NOT NULL,
  texto TEXT NOT NULL,
  fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY reporte_sugerencia_reporte (reporte_id),
  CONSTRAINT reporte_sugerencia_reporte_fk FOREIGN KEY (reporte_id) REFERENCES reporte (id) ON DELETE CASCADE,
  CONSTRAINT reporte_sugerencia_usuario_fk FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 5. Mensajes del formulario de contacto (antes se creaba sola)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contacto (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  tipo VARCHAR(30) NOT NULL DEFAULT 'General',
  asunto VARCHAR(150) NOT NULL DEFAULT '',
  mensaje TEXT NOT NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 6. Datos de ejemplo (INSERT IGNORE: no duplica si se reejecuta)
-- ------------------------------------------------------------
-- Usuario Supporter de ejemplo: soporte@cine.com / soporte123
INSERT IGNORE INTO usuario (id, nombre, email, passwd, rol) VALUES
(11, 'Soporte', 'soporte@cine.com', 'soporte123', 'SUPPORTER');

INSERT IGNORE INTO resenia (id, usuario_id, puntuacion, texto, fecha) VALUES
(1, 2, 5, 'Taquik hace que ir al cine sea facilísimo: elegí la butaca en dos minutos y entré sin colas.', '2026-12-10 18:20:00'),
(2, 3, 4, 'La web va muy rápida y las entradas se ven al momento en Tickets. Repetiré seguro.', '2026-12-11 12:05:00'),
(3, 4, 5, 'Muy cómodo poder elegir la butaca exacta y ver el aforo antes de comprar.', '2026-12-12 21:40:00');

INSERT IGNORE INTO reporte (id, usuario_id, contacto_nombre, contacto_email, tipo, asunto, descripcion, estado, responsable_id, fecha_creacion) VALUES
(1, 2, 'Lucía', 'lucia@mail.com', 'Problema', 'El mapa de butacas tarda en cargar', 'Al pulsar en una sesión de la Sala 3 el mapa de butacas tarda bastante en aparecer.', 'PENDIENTE', NULL, '2026-12-13 10:15:00'),
(2, 5, 'Pablo', 'pablo@mail.com', 'Sugerencia', 'Añadir filtros por género', 'Estaría genial poder filtrar la cartelera por género y duración para elegir más rápido.', 'EN_CURSO', 1, '2026-12-13 16:40:00'),
(3, 7, 'Javier', 'javier@mail.com', 'Bug', 'Aviso raro al devolver una entrada', 'Al pulsar Devolver en una entrada de Inception salió un aviso raro, aunque la devolución se hizo.', 'RESUELTO', 1, '2026-12-12 09:30:00'),
(4, 9, 'Diego', 'diego@mail.com', 'Problema', 'Duda con el precio de la sala VIP', '¿El precio de butaca elegida incluye algo extra o es el precio final?', 'DESESTIMADO', 1, '2026-12-11 19:05:00');

INSERT IGNORE INTO reporte_historial (id, reporte_id, usuario_id, accion, detalle, fecha) VALUES
(1, 1, 2, 'CREADO', 'Reporte enviado desde el formulario de contacto.', '2026-12-13 10:15:00'),
(2, 2, 5, 'CREADO', 'Reporte enviado desde el formulario de contacto.', '2026-12-13 16:40:00'),
(3, 2, 1, 'ASUMIDO', 'Admin asume el reporte.', '2026-12-13 17:05:00'),
(4, 2, 11, 'SUGERENCIA', 'Se podría reutilizar el buscador de sesiones para filtrar por género.', '2026-12-13 17:30:00'),
(5, 3, 7, 'CREADO', 'Reporte enviado desde el formulario de contacto.', '2026-12-12 09:30:00'),
(6, 3, 1, 'ASUMIDO', 'Admin asume el reporte.', '2026-12-12 10:00:00'),
(7, 3, 1, 'RESPUESTA', 'Revisado: era un aviso puntual del navegador; la devolución quedó registrada correctamente.', '2026-12-12 10:20:00'),
(8, 3, 1, 'RESUELTO', 'Resuelto sin cambios en el sistema.', '2026-12-12 10:25:00'),
(9, 4, 9, 'CREADO', 'Reporte enviado desde el formulario de contacto.', '2026-12-11 19:05:00'),
(10, 4, 1, 'ASUMIDO', 'Admin asume el reporte.', '2026-12-11 19:30:00'),
(11, 4, 1, 'RESPUESTA', 'El precio elegido es el precio final de la butaca; no hay cargos adicionales.', '2026-12-11 19:45:00'),
(12, 4, 1, 'DESESTIMADO', 'No es una incidencia: era una consulta de precios.', '2026-12-11 19:50:00');

INSERT IGNORE INTO reporte_sugerencia (id, reporte_id, usuario_id, texto, fecha) VALUES
(1, 2, 11, 'Se podría reutilizar el buscador de sesiones para filtrar por género.', '2026-12-13 17:30:00');

-- ------------------------------------------------------------
-- 7. Relleno inicial del contador de resueltos (solo cuentas aún a cero)
-- ------------------------------------------------------------
UPDATE usuario u
SET resueltos = (SELECT COUNT(*) FROM reporte_historial h WHERE h.usuario_id = u.id AND h.accion = 'RESUELTO')
WHERE u.resueltos = 0;
