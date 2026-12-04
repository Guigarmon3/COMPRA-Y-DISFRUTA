CREATE DATABASE IF NOT EXISTS Compra_Y_Disfruta;
USE Compra_Y_Disfruta;

SET FOREIGN_KEY_CHECKS = 0;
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
  rol enum('ADMIN','CLIENTE') NOT NULL DEFAULT 'CLIENTE',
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

-- Películas añadidas para la cartelera de diciembre
INSERT INTO pelicula (id, nombre, genero_id, resumen, imagen, duracion_min) VALUES
(6,  'Interstellar',     3, 'Un grupo de exploradores atraviesa un agujero de gusano en busca de un nuevo hogar para la humanidad.', 'https://en.wikipedia.org/wiki/Special:FilePath/Interstellar_film_poster.jpg?width=400', 169),
(7,  'Pulp Fiction',     1, 'Historias cruzadas de gánsteres, boxeadores y ladrones en el Los Ángeles de los noventa.', 'https://en.wikipedia.org/wiki/Special:FilePath/Pulp_Fiction_(1994)_poster.jpg?width=400', 154),
(8,  'The Dark Knight',  1, 'Batman se enfrenta al Joker, un criminal que quiere sumir Gotham en el caos.', 'https://en.wikipedia.org/wiki/Special:FilePath/The%20Dark%20Knight%20(2008%20film).jpg?width=400', 152),
(9,  'The Matrix',       3, 'Un programador descubre que el mundo que conoce es una simulación y se une a la resistencia.', 'https://en.wikipedia.org/wiki/Special:FilePath/The%20Matrix.png?width=400', 136),
(10, 'Monsters, Inc.',   2, 'Dos monstruos que asustan a niños descubren que la risa es una fuente de energía mucho mejor.', 'https://en.wikipedia.org/wiki/Special:FilePath/Monsters%20Inc.JPG?width=400', 92),
(11, 'The Shining',      4, 'Un escritor se aísla con su familia en un hotel de montaña donde empieza a perder la razón.', 'https://en.wikipedia.org/wiki/Special:FilePath/The%20Shining%20(1980).png?width=400', 146);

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

-- 75 sesiones nuevas: 5 al día del 6 al 20 de diciembre de 2026
INSERT INTO sesion (id, fecha_hora, pelicula_id, sala_id) VALUES
(36, '2026-12-06 16:00:00', 1, 1),
(37, '2026-12-06 17:30:00', 5, 2),
(38, '2026-12-06 19:00:00', 3, 3),
(39, '2026-12-06 20:30:00', 2, 4),
(40, '2026-12-06 22:00:00', 4, 5),
(41, '2026-12-07 16:00:00', 9, 4),
(42, '2026-12-07 17:30:00', 10, 5),
(43, '2026-12-07 19:00:00', 7, 6),
(44, '2026-12-07 20:30:00', 6, 7),
(45, '2026-12-07 22:00:00', 8, 8),
(46, '2026-12-08 16:00:00', 1, 7),
(47, '2026-12-08 17:30:00', 4, 8),
(48, '2026-12-08 19:00:00', 3, 1),
(49, '2026-12-08 20:30:00', 2, 2),
(50, '2026-12-08 22:00:00', 11, 3),
(51, '2026-12-09 16:00:00', 9, 2),
(52, '2026-12-09 17:30:00', 5, 3),
(53, '2026-12-09 19:00:00', 7, 4),
(54, '2026-12-09 20:30:00', 6, 5),
(55, '2026-12-09 22:00:00', 8, 6),
(56, '2026-12-10 16:00:00', 10, 5),
(57, '2026-12-10 17:30:00', 1, 6),
(58, '2026-12-10 19:00:00', 3, 7),
(59, '2026-12-10 20:30:00', 2, 8),
(60, '2026-12-10 22:00:00', 11, 1),
(61, '2026-12-11 16:00:00', 8, 8),
(62, '2026-12-11 17:30:00', 5, 1),
(63, '2026-12-11 19:00:00', 7, 2),
(64, '2026-12-11 20:30:00', 6, 3),
(65, '2026-12-11 22:00:00', 4, 4),
(66, '2026-12-12 16:00:00', 10, 3),
(67, '2026-12-12 17:30:00', 1, 4),
(68, '2026-12-12 19:00:00', 2, 5),
(69, '2026-12-12 20:30:00', 9, 6),
(70, '2026-12-12 22:00:00', 11, 7),
(71, '2026-12-13 16:00:00', 7, 6),
(72, '2026-12-13 17:30:00', 5, 7),
(73, '2026-12-13 19:00:00', 3, 8),
(74, '2026-12-13 20:30:00', 6, 1),
(75, '2026-12-13 22:00:00', 4, 2),
(76, '2026-12-14 16:00:00', 10, 1),
(77, '2026-12-14 17:30:00', 1, 2),
(78, '2026-12-14 19:00:00', 8, 3),
(79, '2026-12-14 20:30:00', 9, 4),
(80, '2026-12-14 22:00:00', 11, 5),
(81, '2026-12-15 16:00:00', 6, 4),
(82, '2026-12-15 17:30:00', 5, 5),
(83, '2026-12-15 19:00:00', 3, 6),
(84, '2026-12-15 20:30:00', 2, 7),
(85, '2026-12-15 22:00:00', 4, 8),
(86, '2026-12-16 16:00:00', 10, 7),
(87, '2026-12-16 17:30:00', 11, 8),
(88, '2026-12-16 19:00:00', 7, 1),
(89, '2026-12-16 20:30:00', 8, 2),
(90, '2026-12-16 22:00:00', 9, 3),
(91, '2026-12-17 16:00:00', 1, 2),
(92, '2026-12-17 17:30:00', 5, 3),
(93, '2026-12-17 19:00:00', 3, 4),
(94, '2026-12-17 20:30:00', 2, 5),
(95, '2026-12-17 22:00:00', 4, 6),
(96, '2026-12-18 16:00:00', 9, 5),
(97, '2026-12-18 17:30:00', 10, 6),
(98, '2026-12-18 19:00:00', 7, 7),
(99, '2026-12-18 20:30:00', 6, 8),
(100, '2026-12-18 22:00:00', 8, 1),
(101, '2026-12-19 16:00:00', 1, 8),
(102, '2026-12-19 17:30:00', 4, 1),
(103, '2026-12-19 19:00:00', 3, 2),
(104, '2026-12-19 20:30:00', 2, 3),
(105, '2026-12-19 22:00:00', 11, 4),
(106, '2026-12-20 16:00:00', 9, 3),
(107, '2026-12-20 17:30:00', 5, 4),
(108, '2026-12-20 19:00:00', 7, 5),
(109, '2026-12-20 20:30:00', 6, 6),
(110, '2026-12-20 22:00:00', 8, 7);

INSERT INTO usuario (id, nombre, email, passwd, rol) VALUES
(1,  'Admin',  'admin@cine.com',  'admin123', 'ADMIN'),
(2,  'Lucía',  'lucia@mail.com',  '1234',     'CLIENTE'),
(3,  'Carlos', 'carlos@mail.com', '1234',     'CLIENTE'),
(4,  'Marta',  'marta@mail.com',  '1234',     'CLIENTE'),
(5,  'Pablo',  'pablo@mail.com',  '1234',     'CLIENTE'),
(6,  'Elena',  'elena@mail.com',  '1234',     'CLIENTE'),
(7,  'Javier', 'javier@mail.com', '1234',     'CLIENTE'),
(8,  'Sofía',  'sofia@mail.com',  '1234',     'CLIENTE'),
(9,  'Diego',  'diego@mail.com',  '1234',     'CLIENTE'),
(10, 'Laura',  'laura@mail.com',  '1234',     'CLIENTE');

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