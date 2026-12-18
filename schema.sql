CREATE DATABASE IF NOT EXISTS Compra_Y_Disfruta;
USE Compra_Y_Disfruta;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS reporte_sugerencia;
DROP TABLE IF EXISTS reporte_historial;
DROP TABLE IF EXISTS reporte;
DROP TABLE IF EXISTS resenia;
DROP TABLE IF EXISTS sesion_token;
DROP TABLE IF EXISTS contacto;
DROP TABLE IF EXISTS ticket;
DROP TABLE IF EXISTS sesion;
DROP TABLE IF EXISTS butaca;
DROP TABLE IF EXISTS sala;
DROP TABLE IF EXISTS tipo_sala;
DROP TABLE IF EXISTS pelicula;
DROP TABLE IF EXISTS genero;
DROP TABLE IF EXISTS usuario;
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- TABLAS
-- ============================================================

CREATE TABLE genero (
  id int NOT NULL AUTO_INCREMENT,
  nombre varchar(100) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY nombre (nombre)
);

CREATE TABLE usuario (
  id int NOT NULL AUTO_INCREMENT,
  nombre varchar(100) NOT NULL,
  email varchar(100) NOT NULL,
  passwd varchar(100) NOT NULL,
  rol enum('ADMIN','SUPPORTER','CLIENTE') NOT NULL DEFAULT 'CLIENTE',
  resueltos int NOT NULL DEFAULT 0,
  foto mediumtext DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY email (email)
);

CREATE TABLE pelicula (
  id int NOT NULL AUTO_INCREMENT,
  nombre varchar(100) NOT NULL,
  genero_id int NOT NULL,
  resumen text NOT NULL,
  imagen varchar(255) NOT NULL,
  duracion_min int NOT NULL DEFAULT 120,
  PRIMARY KEY (id),
  UNIQUE KEY nombre (nombre),
  KEY genero_id (genero_id),
  CONSTRAINT pelicula_ibfk_1 FOREIGN KEY (genero_id) REFERENCES genero (id)
);

CREATE TABLE tipo_sala (
  id int NOT NULL AUTO_INCREMENT,
  nombre varchar(100) NOT NULL,
  precio_aleatorio decimal(5,2) NOT NULL,
  precio_elegido decimal(5,2) NOT NULL,
  descripcion text,
  PRIMARY KEY (id),
  UNIQUE KEY nombre (nombre)
);

CREATE TABLE sala (
  id int NOT NULL AUTO_INCREMENT,
  nombre varchar(100) NOT NULL,
  tipo_sala_id int NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY nombre (nombre),
  KEY tipo_sala_id (tipo_sala_id),
  CONSTRAINT sala_ibfk_1 FOREIGN KEY (tipo_sala_id) REFERENCES tipo_sala (id)
);

CREATE TABLE sesion (
  id int NOT NULL AUTO_INCREMENT,
  fecha_hora datetime NOT NULL,
  pelicula_id int NOT NULL,
  sala_id int NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY sala_id (sala_id, fecha_hora),
  KEY pelicula_id (pelicula_id),
  CONSTRAINT sesion_ibfk_1 FOREIGN KEY (pelicula_id) REFERENCES pelicula (id),
  CONSTRAINT sesion_ibfk_2 FOREIGN KEY (sala_id) REFERENCES sala (id)
);

CREATE TABLE butaca (
  id int NOT NULL AUTO_INCREMENT,
  fila int NOT NULL,
  numero_butaca int NOT NULL,
  sala_id int NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY sala_id (sala_id, fila, numero_butaca),
  CONSTRAINT butaca_ibfk_1 FOREIGN KEY (sala_id) REFERENCES sala (id)
);

CREATE TABLE ticket (
  id int NOT NULL AUTO_INCREMENT,
  usuario_id int NOT NULL,
  sesion_id int NOT NULL,
  butaca_id int NOT NULL,
  seleccion enum('Elegida','Aleatoria') NOT NULL,
  precio_total decimal(5,2) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY sesion_id (sesion_id, butaca_id),
  KEY usuario_id (usuario_id),
  KEY butaca_id (butaca_id),
  CONSTRAINT ticket_ibfk_1 FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE,
  CONSTRAINT ticket_ibfk_2 FOREIGN KEY (sesion_id) REFERENCES sesion (id),
  CONSTRAINT ticket_ibfk_3 FOREIGN KEY (butaca_id) REFERENCES butaca (id)
);

-- ============================================================
-- TABLAS DE LA AMPLIACIÓN (IDEAS.pdf)
-- ============================================================

-- Tokens de sesión (login con Bearer token)
CREATE TABLE sesion_token (
  token char(36) NOT NULL,
  usuario_id int NOT NULL,
  creado_en timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (token),
  KEY sesion_token_usuario (usuario_id),
  CONSTRAINT sesion_token_usuario_fk FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE
);

-- Reseñas: una por usuario (restricción única) y puntuación opcional de 1 a 5
CREATE TABLE resenia (
  id int NOT NULL AUTO_INCREMENT,
  usuario_id int NOT NULL,
  puntuacion tinyint DEFAULT NULL,
  texto text NOT NULL,
  fecha timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY resenia_usuario_unico (usuario_id),
  CONSTRAINT resenia_usuario_fk FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE,
  CONSTRAINT resenia_puntuacion_chk CHECK (puntuacion IS NULL OR puntuacion BETWEEN 1 AND 5)
);

-- Reportes (panel de reportes del staff)
CREATE TABLE reporte (
  id int NOT NULL AUTO_INCREMENT,
  usuario_id int DEFAULT NULL,
  contacto_nombre varchar(100) DEFAULT NULL,
  contacto_email varchar(150) DEFAULT NULL,
  tipo varchar(30) NOT NULL DEFAULT 'Problema',
  asunto varchar(150) NOT NULL DEFAULT '',
  descripcion text NOT NULL,
  estado enum('PENDIENTE','EN_CURSO','RESUELTO','DESESTIMADO') NOT NULL DEFAULT 'PENDIENTE',
  responsable_id int DEFAULT NULL,
  fecha_creacion timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY reporte_usuario (usuario_id),
  KEY reporte_responsable (responsable_id),
  KEY reporte_estado (estado),
  CONSTRAINT reporte_responsable_fk FOREIGN KEY (responsable_id) REFERENCES usuario (id) ON DELETE SET NULL,
  CONSTRAINT reporte_usuario_fk FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE SET NULL
);

-- Historial de cada reporte (quién asumió, sugirió, respondió, resolvió... y cuándo)
CREATE TABLE reporte_historial (
  id int NOT NULL AUTO_INCREMENT,
  reporte_id int NOT NULL,
  usuario_id int DEFAULT NULL,
  accion varchar(30) NOT NULL,
  detalle text,
  fecha timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY reporte_historial_reporte (reporte_id),
  KEY reporte_historial_usuario (usuario_id),
  CONSTRAINT reporte_historial_reporte_fk FOREIGN KEY (reporte_id) REFERENCES reporte (id) ON DELETE CASCADE,
  CONSTRAINT reporte_historial_usuario_fk FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE SET NULL
);

-- Sugerencias para el responsable de un reporte (no cambian el responsable)
CREATE TABLE reporte_sugerencia (
  id int NOT NULL AUTO_INCREMENT,
  reporte_id int NOT NULL,
  usuario_id int NOT NULL,
  texto text NOT NULL,
  fecha timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY reporte_sugerencia_reporte (reporte_id),
  KEY reporte_sugerencia_usuario_fk (usuario_id),
  CONSTRAINT reporte_sugerencia_reporte_fk FOREIGN KEY (reporte_id) REFERENCES reporte (id) ON DELETE CASCADE,
  CONSTRAINT reporte_sugerencia_usuario_fk FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE
);

-- Mensajes del formulario de contacto
CREATE TABLE contacto (
  id int NOT NULL AUTO_INCREMENT,
  nombre varchar(100) NOT NULL,
  email varchar(150) NOT NULL,
  tipo varchar(30) NOT NULL DEFAULT 'General',
  asunto varchar(150) NOT NULL DEFAULT '',
  mensaje text NOT NULL,
  creado_en timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
);

-- ============================================================
-- TRIGGERS
-- ============================================================

DELIMITER $$

-- Al crear una sala se generan sus 12 filas x 14 butacas = 168 butacas.
-- Como se insertan en orden (fila, número), los ids salen correlativos:
--   Sala 1: 1-168, Sala 2: 169-336, ... Sala 10: 1513-1680
CREATE TRIGGER sala_crear_butacas
AFTER INSERT ON sala
FOR EACH ROW
BEGIN
  DECLARE f INT DEFAULT 1;
  DECLARE n INT;
  WHILE f <= 12 DO
    SET n = 1;
    WHILE n <= 14 DO
      INSERT INTO butaca (fila, numero_butaca, sala_id) VALUES (f, n, NEW.id);
      SET n = n + 1;
    END WHILE;
    SET f = f + 1;
  END WHILE;
END$$

-- Al crear un tipo de sala se crea automáticamente una sala de ese tipo
-- ('Sala <id del tipo>'). A su vez, sala_crear_butacas genera sus 168 butacas.
CREATE TRIGGER tipo_sala_crear_sala
AFTER INSERT ON tipo_sala
FOR EACH ROW
BEGIN
  INSERT INTO sala (nombre, tipo_sala_id)
  VALUES (CONCAT('Sala ', NEW.id), NEW.id);
END$$

-- Al borrar un tipo de sala se borran antes sus butacas y su sala.
-- Si la sala tiene sesiones o tickets, el borrado falla por las FK.
CREATE TRIGGER tipo_sala_borrar_sala
BEFORE DELETE ON tipo_sala
FOR EACH ROW
BEGIN
  DELETE FROM butaca WHERE sala_id IN (SELECT id FROM sala WHERE tipo_sala_id = OLD.id);
  DELETE FROM sala WHERE tipo_sala_id = OLD.id;
END$$

-- No permite crear una sesión que se solape con otra de la misma sala.
-- Cada sesión ocupa [inicio, inicio + duración de la película + 15 min de limpieza).
CREATE TRIGGER sesion_no_solape_ins
BEFORE INSERT ON sesion
FOR EACH ROW
BEGIN
  DECLARE v_dur INT;
  DECLARE v_solapes INT;

  SELECT duracion_min INTO v_dur FROM pelicula WHERE id = NEW.pelicula_id;

  SELECT COUNT(*) INTO v_solapes
  FROM sesion s
  JOIN pelicula p ON p.id = s.pelicula_id
  WHERE s.sala_id = NEW.sala_id
    AND NEW.fecha_hora < DATE_ADD(s.fecha_hora, INTERVAL p.duracion_min + 15 MINUTE)
    AND DATE_ADD(NEW.fecha_hora, INTERVAL v_dur + 15 MINUTE) > s.fecha_hora;

  IF v_solapes > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La sala ya tiene una sesión que se solapa con ese horario';
  END IF;
END$$

-- Lo mismo al modificar una sesión existente (se excluye a sí misma).
CREATE TRIGGER sesion_no_solape_upd
BEFORE UPDATE ON sesion
FOR EACH ROW
BEGIN
  DECLARE v_dur INT;
  DECLARE v_solapes INT;

  SELECT duracion_min INTO v_dur FROM pelicula WHERE id = NEW.pelicula_id;

  SELECT COUNT(*) INTO v_solapes
  FROM sesion s
  JOIN pelicula p ON p.id = s.pelicula_id
  WHERE s.sala_id = NEW.sala_id
    AND s.id <> NEW.id
    AND NEW.fecha_hora < DATE_ADD(s.fecha_hora, INTERVAL p.duracion_min + 15 MINUTE)
    AND DATE_ADD(NEW.fecha_hora, INTERVAL v_dur + 15 MINUTE) > s.fecha_hora;

  IF v_solapes > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La sala ya tiene una sesión que se solapa con ese horario';
  END IF;
END$$

DELIMITER ;

-- ============================================================
-- DATOS
-- ============================================================

INSERT INTO genero (id, nombre) VALUES
(1, 'drama'),
(2, 'animación'),
(3, 'ciencia ficción'),
(4, 'terror'),
(5, 'comedia');

INSERT INTO pelicula (id, nombre, genero_id, resumen, imagen, duracion_min) VALUES
(1, 'Cars',                    2, 'Un coche de carreras novato descubre que hay cosas más importantes que ganar.', 'https://en.wikipedia.org/wiki/Special:FilePath/Cars_2006.jpg?width=400', 117),
(2, 'Inception',               3, 'Un ladrón que roba secretos a través de los sueños recibe una misión imposible.', 'https://en.wikipedia.org/wiki/Special:FilePath/Inception_(2010)_theatrical_poster.jpg?width=400', 148),
(3, 'La bola negra',           1, 'Tres historias en distintas épocas unidas por un mismo secreto y por el peso de la fe y el deseo.', 'imagenes/Carteleras/LaBolaNegra.jpg', 115),
(4, 'Tiburón',                 4, 'Un tiburón blanco siembra el pánico en una playa y tres hombres salen a cazarlo en alta mar.', 'https://en.wikipedia.org/wiki/Special:FilePath/Jaws_movie_poster.jpg?width=400', 124),
(5, 'El gran hotel Budapest',  5, 'Un conserje legendario y su joven aprendiz se ven envueltos en el robo de un cuadro famoso.', 'https://en.wikipedia.org/wiki/Special:FilePath/The_Grand_Budapest_Hotel.png?width=400', 99);

-- Tipos de sala: al insertar cada uno, el trigger tipo_sala_crear_sala
-- crea su sala (Sala 1..10) y sala_crear_butacas sus 168 butacas (1.680 en total).
INSERT INTO tipo_sala (id, nombre, precio_aleatorio, precio_elegido, descripcion) VALUES
(1,  'Cine infantil',     5.00,  6.00, 'Sesiones para peques con volumen suave y luz tenue.'),
(2,  'Cine 3D',           9.00, 10.50, 'Proyección en tres dimensiones con gafas incluidas.'),
(3,  'Cine IMAX',        10.00, 12.00, 'Pantalla gigante y sonido envolvente.'),
(4,  'Cine VIP',         11.00, 13.00, 'Butacas reclinables y más espacio entre filas.'),
(5,  'Cine Dolby Atmos', 10.00, 12.00, 'Sonido tridimensional con altavoces sobre y alrededor del público.'),
(6,  'Cine',              6.00,  7.50, 'La sala de siempre: pantalla grande y butacas cómodas.'),
(7,  'Cine 35mm',         7.00,  8.50, 'Proyección en película clásica, con su grano y su sonido de antes.'),
(8,  'Cine 4D',          12.00, 14.00, 'Butacas que se mueven y efectos de viento, agua y aroma.'),
(9,  'Teatro',           15.00, 18.00, 'Obras en directo con escenario y patio de butacas.'),
(10, 'Conciertos',       20.00, 25.00, 'Música en directo con un sonido pensado para el escenario.');

-- Sesiones: los triggers validan que no haya solapes en cada sala
INSERT INTO sesion (id, fecha_hora, pelicula_id, sala_id) VALUES
(1,  '2026-10-24 17:00:00', 1, 1),
(2,  '2026-10-24 18:30:00', 1, 2),
(3,  '2026-10-24 20:00:00', 1, 3),
(4,  '2026-10-24 19:00:00', 2, 4),
(5,  '2026-10-24 21:30:00', 2, 5),
(6,  '2026-10-23 18:00:00', 3, 6),
(7,  '2026-10-25 20:00:00', 3, 4),
(8,  '2026-10-24 22:00:00', 4, 7),
(9,  '2026-10-25 17:30:00', 4, 6),
(10, '2026-10-24 16:30:00', 5, 6),
(11, '2026-10-25 18:00:00', 5, 5);

-- Cartelera ampliada de diciembre: más películas y horarios variados
INSERT INTO sesion (id, fecha_hora, pelicula_id, sala_id) VALUES
(16, '2026-12-02 17:00:00', 2, 2),
(17, '2026-12-02 17:30:00', 1, 1),
(18, '2026-12-02 18:00:00', 3, 3),
(19, '2026-12-02 20:00:00', 4, 2),
(20, '2026-12-02 20:30:00', 5, 4),
(21, '2026-12-03 17:00:00', 5, 3),
(22, '2026-12-03 18:00:00', 1, 5),
(23, '2026-12-03 18:30:00', 4, 8),
(24, '2026-12-03 19:00:00', 2, 4),
(25, '2026-12-03 21:00:00', 3, 1),
(26, '2026-12-04 16:30:00', 5, 6),
(27, '2026-12-04 17:00:00', 4, 1),
(28, '2026-12-04 18:30:00', 2, 3),
(29, '2026-12-04 20:30:00', 3, 2),
(30, '2026-12-04 21:00:00', 1, 7),
(31, '2026-12-05 16:30:00', 1, 6),
(32, '2026-12-05 17:30:00', 2, 4),
(33, '2026-12-05 19:00:00', 3, 5),
(34, '2026-12-05 20:30:00', 4, 3),
(35, '2026-12-05 21:00:00', 5, 8);

INSERT INTO usuario (id, nombre, email, passwd, rol, resueltos) VALUES
(1,  'Admin',  'admin@cine.com',  'admin123', 'ADMIN', 1),
(2,  'Lucía',  'lucia@mail.com',  '1234',     'CLIENTE', 0),
(3,  'Carlos', 'carlos@mail.com', '1234',     'CLIENTE', 0),
(4,  'Marta',  'marta@mail.com',  '1234',     'CLIENTE', 0),
(5,  'Pablo',  'pablo@mail.com',  '1234',     'CLIENTE', 0),
(6,  'Elena',  'elena@mail.com',  '1234',     'CLIENTE', 0),
(7,  'Javier', 'javier@mail.com', '1234',     'CLIENTE', 0),
(8,  'Sofía',  'sofia@mail.com',  '1234',     'CLIENTE', 0),
(9,  'Diego',  'diego@mail.com',  '1234',     'CLIENTE', 0),
(10, 'Laura',  'laura@mail.com',  '1234',     'CLIENTE', 0),
(11, 'Soporte','soporte@cine.com','soporte123','SUPPORTER', 0);

-- Tickets: sesiones 3 (Sala 3, IMAX), 4 (Sala 4, VIP) y 8 (Sala 7, 35mm)
-- ocupadas justo a la mitad: 84 de 168 butacas cada una (252 tickets en total).
-- Las butacas ocupadas siguen un patrón de tablero (fila + número par),
-- los usuarios 2-10 se reparten entre ellas, 1 de cada 3 es de selección
-- 'Aleatoria' y el precio sale del tipo de sala (tipo_sala) según el tipo de selección.
INSERT INTO ticket (usuario_id, sesion_id, butaca_id, seleccion, precio_total)
SELECT t.usuario_id,
       t.sesion_id,
       t.butaca_id,
       t.seleccion,
       CASE t.seleccion
         WHEN 'Aleatoria' THEN ts.precio_aleatorio
         ELSE ts.precio_elegido
       END
FROM (
  SELECT 2 + MOD(b.id, 9) AS usuario_id,
         se.id AS sesion_id,
         b.id AS butaca_id,
         se.sala_id,
         IF(MOD(b.id, 3) = 0, 'Aleatoria', 'Elegida') AS seleccion
  FROM sesion se
  JOIN butaca b ON b.sala_id = se.sala_id
  WHERE se.id IN (3, 4, 8)
    AND MOD(b.fila + b.numero_butaca, 2) = 0
) t
JOIN sala s ON s.id = t.sala_id
JOIN tipo_sala ts ON ts.id = s.tipo_sala_id
ORDER BY t.sesion_id, t.butaca_id;

-- ============================================================
-- DATOS DE EJEMPLO DE LA AMPLIACIÓN (IDEAS.pdf)
-- ============================================================

-- Reseñas de ejemplo (una por usuario)
INSERT INTO resenia (id, usuario_id, puntuacion, texto, fecha) VALUES
(1, 2, 5, 'Taquik hace que ir al cine sea facilísimo: elegí la butaca en dos minutos y entré sin colas.', '2026-12-10 18:20:00'),
(2, 3, 4, 'La web va muy rápida y las entradas se ven al momento en Tickets. Repetiré seguro.', '2026-12-11 12:05:00'),
(3, 4, 5, 'Muy cómodo poder elegir la butaca exacta y ver el aforo antes de comprar.', '2026-12-12 21:40:00');

-- Reportes de ejemplo en los cuatro estados
INSERT INTO reporte (id, usuario_id, contacto_nombre, contacto_email, tipo, asunto, descripcion, estado, responsable_id, fecha_creacion) VALUES
(1, 2, 'Lucía', 'lucia@mail.com', 'Problema', 'El mapa de butacas tarda en cargar', 'Al pulsar en una sesión de la Sala 3 el mapa de butacas tarda bastante en aparecer.', 'PENDIENTE', NULL, '2026-12-13 10:15:00'),
(2, 5, 'Pablo', 'pablo@mail.com', 'Sugerencia', 'Añadir filtros por género', 'Estaría genial poder filtrar la cartelera por género y duración para elegir más rápido.', 'EN_CURSO', 1, '2026-12-13 16:40:00'),
(3, 7, 'Javier', 'javier@mail.com', 'Bug', 'Aviso raro al devolver una entrada', 'Al pulsar Devolver en una entrada de Inception salió un aviso raro, aunque la devolución se hizo.', 'RESUELTO', 1, '2026-12-12 09:30:00'),
(4, 9, 'Diego', 'diego@mail.com', 'Problema', 'Duda con el precio de la sala VIP', '¿El precio de butaca elegida incluye algo extra o es el precio final?', 'DESESTIMADO', 1, '2026-12-11 19:05:00');

-- Historial de ejemplo (12 entradas)
INSERT INTO reporte_historial (id, reporte_id, usuario_id, accion, detalle, fecha) VALUES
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

-- Sugerencia de ejemplo (visible para el responsable del reporte 2 y para ADMIN)
INSERT INTO reporte_sugerencia (id, reporte_id, usuario_id, texto, fecha) VALUES
(1, 2, 11, 'Se podría reutilizar el buscador de sesiones para filtrar por género.', '2026-12-13 17:30:00');

-- ============================================================
-- PRUEBAS (opcionales, descomenta para probar)
-- ============================================================
-- Debe FALLAR: la Sala 4 ya tiene Inception el 24/10 a las 19:00
-- INSERT INTO sesion (fecha_hora, pelicula_id, sala_id) VALUES ('2026-10-24 20:00:00', 1, 4);
--
-- Debe FUNCIONAR: horario libre
-- INSERT INTO sesion (fecha_hora, pelicula_id, sala_id) VALUES ('2026-10-24 23:30:00', 1, 4);
--
-- Debe crear automáticamente 'Sala 11' con 168 butacas
-- INSERT INTO tipo_sala (nombre, precio_aleatorio, precio_elegido, descripcion)
-- VALUES ('Cine Premium', 13.00, 15.00, 'Prueba del trigger');
-- SELECT * FROM sala WHERE tipo_sala_id = 11;
-- SELECT COUNT(*) FROM butaca WHERE sala_id = 11;  -- 168
--
-- Debe borrar el tipo, su sala y sus butacas
-- DELETE FROM tipo_sala WHERE nombre = 'Cine Premium';