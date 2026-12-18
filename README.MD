# COMPRA-Y-DISFRUTA (Taquik)

Web de cine para comprar entradas y elegir butacas. Frontend en HTML/CSS/JS, backend en Spring Boot y base de datos MySQL.

## Puesta en marcha
1. Importar la base de datos (crea la base, las tablas, los triggers y los datos de ejemplo):
   ```bash
   mysql -u root -p < schema.sql
   ```
2. Arrancar el backend desde la carpeta `SpringBoot/` (puerto `8080`, conexión a `localhost:3306/Compra_Y_Disfruta`).
3. Abrir la web principal en `http://localhost:8080/` (el backend sirve también el frontend) o abrir `index.html` directamente en el navegador.
4. El panel de gestión independiente está en `http://localhost:8080/panel/` (también se puede abrir `panel/index.html`).

## Compra de entradas y butacas
- El usuario inicia sesión y crea un carrito con entradas para una película.
- En el carrito puede elegir la sala, la fecha y la hora entre las sesiones existentes de esa película; los desplegables se actualizan según la selección.
- Puede elegir tipo de butaca: Aleatoria (más barata, asignación automática) o Elegida (selecciona butacas en el mapa).
- Solo se pueden seleccionar butacas libres en esa sesión.
- Cualquier cambio en la sala, fecha, hora, cantidad o tipo de butaca invalida las butacas confirmadas: hay que volver a seleccionarlas antes de pagar, nunca se reutiliza una selección antigua.
- La cantidad máxima de entradas se limita a las butacas libres restantes de la sala/sesión.
- Se evita la compra doble de la misma butaca con transacción + bloqueo pesimista (`FOR UPDATE`) y la restricción única `(sesion_id, butaca_id)`.

## Películas
- La cartelera muestra el cartel, el nombre y la **duración** de cada película (formato `2 h 28 min`).
- Al pulsar un cartel se abre la ficha con género, duración y resumen.
- La duración se guarda en minutos en `pelicula.duracion_min`.

## Base de datos (`schema.sql`)
Un único archivo con todo: tablas, triggers y datos de ejemplo.
- **Tablas:** `genero`, `usuario` (rol `ADMIN`, `SUPPORTER` o `CLIENTE`, y contador `resueltos`), `pelicula`, `tipo_sala`, `sala`, `sesion`, `butaca`, `ticket`, `sesion_token`, `resenia`, `reporte`, `reporte_historial`, `reporte_sugerencia` y `contacto`.
- **Trigger `sala_crear_butacas`:** al crear una sala genera sus 12 filas x 14 butacas (168).
- **Triggers `sesion_no_solape_ins` / `sesion_no_solape_upd`:** impiden que dos sesiones se solapen en la misma sala (duración de la película + 15 min de limpieza).
- **Datos de ejemplo:** 5 películas, 10 tipos de sala, 10 salas, sesiones, 11 usuarios (incluye `admin@cine.com` / `admin123` y el Supporter `soporte@cine.com` / `soporte123`), reseñas y reportes de ejemplo con sus hilos.
- Al ejecutarlo se borran y recrean las tablas, así que se pierde lo que hubiera en la base.

### Actualizar una base existente
Si ya tenías la base creada, aplica la migración idempotente:
```bash
mysql -u root -p Compra_Y_Disfruta < migracion-ideas.sql
```
Añade el rol `SUPPORTER`, la columna `usuario.resueltos` (contador de reportes resueltos, con relleno inicial desde `reporte_historial`), las tablas `sesion_token`, `resenia`, `reporte`, `reporte_historial` y `reporte_sugerencia`, y los datos de ejemplo (usuario Soporte, reseñas y reportes).

## Roles y sesión
- `POST /api/login` con `{ "email", "passwd" }` devuelve `{ ok, token, usuario }`; se envía como `Authorization: Bearer <token>` y se cierra con `POST /api/logout`. Se mantiene `GET /api/login/{email}/{passwd}` por compatibilidad.
- **CLIENTE**: compra, consulta y escribe/edita su propia reseña.
- **SUPPORTER** (Work Panel): lectura total (salas, películas, sesiones, usuarios y tickets), atiende reportes y procesa devoluciones de tickets. No puede crear, editar ni borrar películas, salas ni sesiones, ni crear/eliminar usuarios o cambiar roles (el servidor responde `403`).
- **ADMIN** (Admin Panel): todo lo anterior más el catálogo (crear películas, salas y sesiones; editar/eliminar salas), usuarios (crear con rol Cliente, Supporter o Administrador, cambiar rol entre Cliente y Supporter, eliminar) y todas las acciones de reportes.
- **Crear usuario con rol**: `POST /api/crearUsuario` acepta `rol` opcional (`CLIENTE` por defecto). El registro público solo puede crear `CLIENTE`; para crear `SUPPORTER` o `ADMIN` hace falta sesión de administrador (sin sesión responde `401` y con otro rol `403`).
- **Formularios de acceso**: login y registro son `<form>` semánticos (`autocomplete="username"`, `current-password`, `name`, `new-password` y botón `submit`), pensados para que el navegador pueda guardar y rellenar la contraseña.

## Reseñas
- Sección pública con autor, texto, puntuación opcional (1–5) y fecha.
- Con sesión iniciada, el botón **Escribir reseña** abre un formulario (en su propia sección, ya no dentro de Contacto) con contador de 1000 caracteres.
- Una reseña por usuario (`UNIQUE usuario_id`). Al publicar una nueva se pide confirmación con SweetAlert («¿Publicar tu reseña?»); al editar se pregunta «¿Guardar los cambios de tu reseña?» y se envía `confirmar: true`. Si el servidor responde `409` sin confirmación, se ofrece «¿Seguro que quieres cambiar tu reseña anterior?» (Sí, cambiarla / Cancelar). Validación en servidor de longitud y puntuación.
- Confirmaciones con SweetAlert (estilo oscuro) en las acciones sensibles: cerrar sesión, enviar un mensaje de contacto y publicar o editar una reseña.

## Panel de staff (Admin Panel / Work Panel)
- **Panel independiente (`/panel/`)**: página completa dedicada solo al panel, con su propio login para personal. Acepta únicamente cuentas `ADMIN` o `SUPPORTER` (una cuenta `CLIENTE` se rechaza y no se guarda la sesión). Pide siempre correo y contraseña al entrar, aunque exista una sesión guardada en el navegador: descarta la sesión anterior al cargar, no rellena cuentas guardadas y bloquea el autocompletado de credenciales. Mantiene las pestañas Reportes, Tickets, Usuarios, Catálogo y Debug, además de la lista de salas editables y el catálogo de películas. `SUPPORTER` entra en modo Work Panel (sin Catálogo/Debug y con Usuarios en solo lectura). El botón **Admin Panel / Work Panel** de la web original sigue abriendo el modal de siempre, que incluye el enlace **Abrir panel completo ↗** hacia `/panel/`.
- **Web original**: `ADMIN` ve **Admin Panel** con las pestañas Reportes, Tickets, Usuarios, Catálogo y **Debug**; `SUPPORTER` ve **Work Panel** con Reportes, Tickets y Usuarios en modo solo lectura (sin Catálogo, sin Debug y sin acciones de administración).
- **Reportes**: cabecera fija al hacer scroll y tarjetas en cuadrícula de 4 por fila. Al pulsar una tarjeta se abre la vista previa en grande a la derecha y la lista pasa a 1 por fila; se cierra con **Cerrar vista previa** (o al cambiar de filtro). Filtros *Pendientes*, *En curso* (míos / de otros), *Resueltos* y *Desestimados* con contador. Acciones: leer el detalle, responder, asumir, resolver, desestimar, delegar (vuelve a Pendientes) y sugerencias (solo si hay responsable, visibles para el responsable y admin; no cambian el responsable). Solo el responsable o un admin pueden resolver, desestimar o delegar. Todo queda en el historial del reporte.
- **Retención de reportes cerrados**: los reportes `RESUELTO` y `DESESTIMADO` indican en la tarjeta y en el detalle la fecha en que se borrarán (5 días después de cerrarse). En Resueltos y Desestimados se muestra un aviso de que se borran automáticamente a los 5 días. El backend lo hace de verdad: `fecha_borrado = fecha_actualizacion + 5 días`, purga al listar/consultar y cada hora mediante tarea programada, y el borrado arrastra en cascada historial y sugerencias.
- **Contador de resueltos**: cada miembro del staff tiene `resueltos` (se muestra en Usuarios y en la franja «Resueltos por persona», visible si eres staff o si tienes resueltos). Suma 1 al resolver un reporte (para quien lo resuelve) y no suma al desestimar ni al repetir la acción.
- **Tickets**: listado de todas las entradas y botón **Procesar devolución** que elimina el ticket y libera la butaca. Filtros por nombre del cliente, correo, película, sala, tipo de sala, butaca (selección), fecha de sesión y cuenta (con cuenta / invitados), con botón **Limpiar filtros** y contador «N tickets» o «X de Y tickets».
- **Usuarios**: listado con reseñas, reportes y resueltos de cada persona; solo el admin puede cambiar el rol, crear usuarios (eligiendo Cliente, Supporter o Administrador) o eliminar cuentas sin registros asociados.
- **Catálogo** (solo admin): alta de eventos/películas, salas y sesiones; los botones de prueba ya no están aquí.
- **Debug** (solo admin): los antiguos botones de Testing más funciones nuevas: contar categorías, duraciones de películas, contar tickets, butacas libres y ocupadas por sesión, comprobar solape de una sesión, `/api/me`, `401` con login incorrecto, `401` sin token, `404` y salud del backend. Los desplegables de película, sala física y sesión se cargan solos.

## Salas, FAQ y sesiones
- **Salas**: una tarjeta independiente por tipo de sala en cuadrícula responsive (nombre y descripción arriba, las dos tarifas en recuadros en fila, hover y sombra suave). Cada tipo tiene su propio acento de color (borde superior, fondo rayado, punto y hover) sin tocar las imágenes. Los botones Editar/Eliminar solo aparecen al admin; modal de edición con validación.
- **FAQ**: dos columnas en escritorio (Preguntas frecuentes a la izquierda, Tutoriales a la derecha, sin flecha ▶) que se apilan en móvil. Contacto ya no ofrece la opción «Reseña».
- **Información** ocupa el mismo ancho que el resto de secciones (hasta 1200 px, alineada con la cabecera).
- **Sesiones**: tarjetas con borde redondeado, sombra y hover; las fotos (44 px, proporción 2:3) se conservan.

## Contacto e interfaz
- **Contacto**: formulario compacto que cabe entero en pantalla (1440×900). Si hay sesión iniciada, rellena automáticamente **nombre y email originales** de la cuenta con un aviso que indica que son los originales y que se pueden modificar; al enviar o cerrar sesión se limpia lo que no haya cambiado el usuario.
- **Cabecera**: el logo se muestra normal, sin filtro `drop-shadow` ni brillo al pasar el ratón.
- **Avisos**: los resultados (éxito o error) se muestran con notificaciones Simple Notify; las confirmaciones antes de actuar usan SweetAlert.
- **Diseño**: la versión de los recursos (`?v=ui-24`) se actualiza para forzar la recarga de CSS/JS tras los cambios.

## Endpoints principales
- `GET /panel` (redirige a `/panel/`), `GET /panel/` (panel independiente) y `GET /` (web principal); el backend sirve los recursos estáticos del frontend (`styles.css`, `script.js`, `panel/`, `imagenes/`, `Testing/` y `Librerias/`)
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
- `GET /api/reportes`, `GET /api/reportes/{id}` (incluyen `fecha_borrado` en cerrados), `POST /api/reportes/{id}/asumir|sugerir|responder|resolver|desestimar|delegar`
- `GET /api/usuarios` (incluye `resueltos`), `PUT /api/usuarios/{id}/rol`, `POST /api/crearUsuario` (body `{ nombre, email, passwd, rol }`; `rol` opcional)

---

## Pendiente / Por hacer

### Panel de administración
El panel (`Admin Panel` / `Work Panel`) ya tiene pestañas reales de Reportes, Tickets, Usuarios y Catálogo, además de Debug (solo admin). Pendiente:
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
- [x] Salas con acento de color por tipo, Información a ancho completo y Tutoriales sin flecha
- [x] Contacto compacto, precarga de nombre/email originales con sesión y aviso de que se pueden modificar
- [x] Logo normal sin brillo ni sombra; confirmaciones SweetAlert al cerrar sesión, enviar contacto y publicar/editar reseña
- [x] Formularios de login y registro semánticos para que el navegador guarde la contraseña
- [x] Reportes: cabecera fija, cuadrícula de 4, vista previa grande con lista a 1 por fila, cierre, aviso de borrado a 5 días y contador de resueltos por persona
- [x] Borrado automático real de reportes cerrados a los 5 días y contador `resueltos` en backend
- [x] Tickets: filtros por nombre, correo, fecha, película, sala, tipo de sala, selección y cuenta
- [x] Crear usuario con rol desde el panel (solo admin) y pestaña Debug separada con más pruebas
- [x] Panel independiente a página completa en `/panel/` con login propio para ADMIN/SUPPORTER y enlace desde el modal original