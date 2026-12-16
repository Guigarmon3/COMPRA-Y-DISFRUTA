# COMPRA-Y-DISFRUTA (Taquik)

Web de cine para comprar entradas y elegir butacas. Frontend en HTML/CSS/JS, backend en Spring Boot y base de datos MySQL.

## Puesta en marcha
1. Importar la base de datos (crea la base, las tablas, los triggers y los datos de ejemplo):
   ```bash
   mysql -u root -p < schema.sql
   ```
2. Arrancar el backend desde la carpeta `SpringBoot/` (puerto `8080`, conexión a `localhost:3306/Compra_Y_Disfruta`).
3. Abrir `index.html` en el navegador.

## Compra de entradas y butacas
- El usuario inicia sesión y crea un carrito con entradas para una película.
- En el carrito puede elegir la sala, la fecha y la hora entre las sesiones existentes de esa película; los desplegables se actualizan según la selección.
- Puede elegir tipo de butaca: Aleatoria (más barata, asignación automática) o Elegida (selecciona butacas en el mapa).
- Solo se pueden seleccionar butacas libres en esa sesión.
- La cantidad máxima de entradas se limita a las butacas libres restantes de la sala/sesión.
- Se evita la compra doble de la misma butaca con transacción + bloqueo pesimista (`FOR UPDATE`) y la restricción única `(sesion_id, butaca_id)`.

## Películas
- La cartelera muestra el cartel, el nombre y la **duración** de cada película (formato `2 h 28 min`).
- Al pulsar un cartel se abre la ficha con género, duración y resumen.
- La duración se guarda en minutos en `pelicula.duracion_min`.

## Base de datos (`schema.sql`)
Un único archivo con todo: tablas, triggers y datos de ejemplo.
- **Tablas:** `genero`, `usuario` (rol `ADMIN`, `SUPPORTER` o `CLIENTE`), `pelicula`, `tipo_sala`, `sala`, `sesion`, `butaca`, `ticket`, `sesion_token`, `resenia`, `reporte`, `reporte_historial`, `reporte_sugerencia` y `contacto`.
- **Trigger `sala_crear_butacas`:** al crear una sala genera sus 12 filas x 14 butacas (168).
- **Triggers `sesion_no_solape_ins` / `sesion_no_solape_upd`:** impiden que dos sesiones se solapen en la misma sala (duración de la película + 15 min de limpieza).
- **Datos de ejemplo:** 5 películas, 10 tipos de sala, 10 salas, sesiones, 11 usuarios (incluye `admin@cine.com` / `admin123` y el Supporter `soporte@cine.com` / `soporte123`), reseñas y reportes de ejemplo con sus hilos.
- Al ejecutarlo se borran y recrean las tablas, así que se pierde lo que hubiera en la base.

### Actualizar una base existente
Si ya tenías la base creada, aplica la migración idempotente:
```bash
mysql -u root -p Compra_Y_Disfruta < migracion-ideas.sql
```
Añade el rol `SUPPORTER`, las tablas `sesion_token`, `resenia`, `reporte`, `reporte_historial` y `reporte_sugerencia`, y los datos de ejemplo (usuario Soporte, reseñas y reportes).

## Roles y sesión
- `POST /api/login` con `{ "email", "passwd" }` devuelve `{ ok, token, usuario }`; se envía como `Authorization: Bearer <token>` y se cierra con `POST /api/logout`. Se mantiene `GET /api/login/{email}/{passwd}` por compatibilidad.
- **CLIENTE**: compra, consulta y escribe/edita su propia reseña.
- **SUPPORTER** (Work Panel): lectura total (salas, películas, sesiones, usuarios y tickets), atiende reportes y procesa devoluciones de tickets. No puede crear, editar ni borrar películas, salas ni sesiones, ni crear/eliminar usuarios o cambiar roles (el servidor responde `403`).
- **ADMIN** (Admin Panel): todo lo anterior más el catálogo (crear películas, salas y sesiones; editar/eliminar salas), usuarios (crear, cambiar rol entre Cliente y Supporter, eliminar) y todas las acciones de reportes.

## Reseñas
- Sección pública con autor, texto, puntuación opcional (1–5) y fecha.
- Con sesión iniciada, el botón **Escribir reseña** abre un formulario (en su propia sección, ya no dentro de Contacto) con contador de 1000 caracteres.
- Una reseña por usuario (`UNIQUE usuario_id`). Si ya existe, al guardar se pide confirmación con «¿Seguro que quieres cambiar tu reseña anterior?» y la elección «Sí, cambiarla» / «Cancelar»; el servidor exige `confirmar: true` y responde `409` si se intenta sin confirmar. Validación en servidor de longitud y puntuación.

## Panel de staff (Admin Panel / Work Panel)
- `ADMIN` ve **Admin Panel** con las pestañas Reportes, Tickets, Usuarios y Catálogo; `SUPPORTER` ve **Work Panel** con Reportes, Tickets y Usuarios en modo solo lectura (sin Catálogo ni acciones de administración).
- **Reportes**: filtros *Pendientes*, *En curso* (míos / de otros), *Resueltos* y *Desestimados* con contador. Acciones: leer el detalle, responder, asumir, resolver, desestimar, delegar (vuelve a Pendientes) y sugerencias (solo si hay responsable, visibles para el responsable y admin; no cambian el responsable). Solo el responsable o un admin pueden resolver, desestimar o delegar. Todo queda en el historial del reporte.
- **Tickets**: listado de todas las entradas y botón **Procesar devolución** que elimina el ticket y libera la butaca.
- **Usuarios**: listado; solo el admin puede cambiar el rol, crear usuarios o eliminar cuentas sin registros asociados.
- **Catálogo** (solo admin): alta de eventos/películas, salas y sesiones.

## Salas, FAQ y sesiones
- **Salas**: una tarjeta independiente por tipo de sala en cuadrícula responsive (nombre y descripción arriba, las dos tarifas en recuadros en fila, hover y sombra suave). Los botones Editar/Eliminar solo aparecen al admin; modal de edición con validación.
- **FAQ**: dos columnas en escritorio (Preguntas frecuentes a la izquierda, Tutoriales a la derecha) que se apilan en móvil. Contacto ya no ofrece la opción «Reseña».
- **Sesiones**: tarjetas con borde redondeado, sombra y hover; las fotos (44 px, proporción 2:3) se conservan.

## Endpoints principales
- `GET /api/Peliculas`, `GET /api/Salas`
- `GET /api/getsesiones/{idPelicula}`
- `GET /api/getIdSesion/{nombrePelicula}`
- `GET /api/getButacasFromSesion/{sesionId}`
- `GET /api/tickets/{nombreUsuario}` (incluye fila y número de butaca)
- `POST /api/comprar` body: `{ usuario, sesion_id, seleccion, cantidad, butaca_ids }`
- `DELETE /api/ticket/{id}` (staff o dueño), `GET /api/tickets` (staff), `GET /api/tickets/mios`
- `DELETE /api/usuario/{id}` (solo admin)
- `POST /api/login`, `POST /api/logout`, `GET /api/me`, `GET /api/login/{email}/{passwd}` (compatibilidad)
- `GET /api/resenas`, `GET /api/resenas/mia`, `POST /api/resenas` body `{ texto, puntuacion, confirmar }`
- `GET /api/Salas`, `PUT /api/salas/{tipo_sala_id}`, `DELETE /api/salas/{tipo_sala_id}`, `GET /api/salas/crear`
- `GET /api/eventos/crear`, `POST /api/sesiones/crear/{fecha}/{hora}/{pelicula_id}/{sala_id}` (fecha `dd-mm-yyyy`, hora `HH:mm:ss`)
- `GET /api/reportes`, `GET /api/reportes/{id}`, `POST /api/reportes/{id}/asumir|sugerir|responder|resolver|desestimar|delegar`
- `GET /api/usuarios`, `PUT /api/usuarios/{id}/rol`, `POST /api/crearUsuario`

---

## Pendiente / Por hacer

### Panel de administración
El panel (`Admin Panel` / `Work Panel`) ya tiene pestañas reales de Reportes, Tickets, Usuarios y Catálogo. Pendiente:
- [ ] Que el admin pueda **editar y borrar películas** (nombre, género, resumen, imagen y duración) desde el panel
- [ ] Que el admin pueda **editar y borrar sesiones** (película, sala, fecha y hora), mostrando el error del trigger si hay solape
- [ ] Gestionar **géneros** desde el panel
- [ ] Panel con estadísticas básicas (entradas vendidas, ocupación por sesión, recaudación)

### Funciones para el usuario
- [ ] Historico de compras: perfil completo, cambiar contraseña, historial de compras, etc.)
- [ ] Buscador y filtros de películas (por género, duración, fecha)
- [ ] Valoraciones vinculadas a cada película (las reseñas actuales son generales de la web)
- [ ] Lista de favoritos o "quiero verla"
- [ ] Recuperar contraseña
- [ ] Descargar o imprimir la entrada (PDF o código QR)

### Seguridad y calidad
- [ ] Guardar las contraseñas cifradas (ahora están en texto plano)
- [ ] Sacar la contraseña de la base de datos de `application.properties`
- [ ] Ampliar la validación del backend a todos los endpoints antiguos (campos vacíos, formatos, longitudes)
- [ ] Pruebas automáticas del backend dentro del proyecto (`ApplicationTests` sigue vacío; las suites de QA externas no están en el repo)
- [ ] Revisar la zona horaria de las sesiones

### Hecho
- [x] Compra de entradas con butaca aleatoria o elegida
- [x] Evitar la compra doble de una butaca
- [x] Devolución de entradas y borrado de usuarios en cascada
- [x] Butacas generadas automáticamente al crear una sala (trigger)
- [x] Evitar sesiones solapadas en la misma sala (triggers)
- [x] Duración de cada película (base de datos y web)
- [x] Todo el esquema y los datos en un único `schema.sql`
- [x] Login por `POST` con token Bearer (`sesion_token`), logout y `GET /api/me`; se conserva `GET /api/login/{email}/{passwd}` por compatibilidad
- [x] Roles `ADMIN` / `SUPPORTER` / `CLIENTE` con permisos comprobados en el servidor
- [x] Reseñas públicas con una reseña por usuario, puntuación opcional y confirmación al editarla
- [x] Panel de reportes con filtros, responsable, sugerencias, respuestas, delegar, resolver y desestimar con historial
- [x] Panel de tickets con procesado de devoluciones y panel de usuarios (solo admin modifica)
- [x] Gestión de salas (crear, editar, eliminar) y catálogo de eventos/sesiones desde el panel, protegido para admin
- [x] Salas en tarjetas, FAQ en dos columnas y sesiones pulidas