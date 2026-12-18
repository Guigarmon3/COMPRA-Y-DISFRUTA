package proyecto_intermodular.springboot.service;

import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import proyecto_intermodular.springboot.Modal.ROL;
import proyecto_intermodular.springboot.Modal.Usuario;
import proyecto_intermodular.springboot.Modal.UsuarioSesion;
import proyecto_intermodular.springboot.error.ApiException;
import proyecto_intermodular.springboot.repository.ConsultaRepository;
import proyecto_intermodular.springboot.repository.ReporteRepository;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;


@Service
public class ConsultaService {

    private final ConsultaRepository consulta;
    private final ReporteRepository reportes;
    private final AuthService auth;

    public ConsultaService(ConsultaRepository consulta, ReporteRepository reportes, AuthService auth) {
        this.consulta = consulta;
        this.reportes = reportes;
        this.auth = auth;
    }

    public List<Map<String, Object>> ObtenerPeliculas() {
        return consulta.ObtenerPeliculas();
    }

    public List<Map<String, Object>> ObtenerSalas(){return consulta.ObtenerSalas();}

    public Map<String, Object> ObtenerCat(int i ){return consulta.obtenerCategoriaDePelicula(i);}

    public void CrearUsuario(String authHeader, Usuario usuario) {
        if (usuario == null) {
            throw new IllegalArgumentException("Datos de usuario no válidos");
        }
        // Solo un administrador puede crear cuentas con rol distinto de CLIENTE
        ROL rol = usuario.rol == null ? ROL.CLIENTE : usuario.rol;
        if (rol != ROL.CLIENTE) {
            auth.requerirAdmin(authHeader);
        }
        String nombre = usuario.nombre == null ? "" : usuario.nombre.trim();
        String email = usuario.email == null ? "" : usuario.email.trim();
        String passwd = usuario.passwd == null ? "" : usuario.passwd;

        if (nombre.isEmpty() || email.isEmpty() || passwd.isEmpty()) {
            throw new IllegalArgumentException("Por favor, complete todos los campos");
        }
        if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new IllegalArgumentException("El email no tiene un formato válido");
        }
        if (nombre.length() > 100 || email.length() > 100 || passwd.length() > 100) {
            throw new IllegalArgumentException("El nombre, el email y la contraseña no pueden superar los 100 caracteres");
        }
        if (passwd.length() < 6) {
            throw new IllegalArgumentException("La contraseña debe tener al menos 6 caracteres");
        }
        if (consulta.emailExists(email)) {
            throw new IllegalArgumentException("Ya existe una cuenta con ese email");
        }

        usuario.nombre = nombre;
        usuario.email = email;
        usuario.passwd = passwd;
        usuario.rol = rol;
        try {
            consulta.CrearUsuario(usuario);
        } catch (DuplicateKeyException e) {
            throw new IllegalArgumentException("Ya existe una cuenta con ese email");
        } catch (DataAccessException e) {
            String causa = e.getMostSpecificCause().getMessage();
            throw new IllegalStateException("No se pudo guardar el usuario en la base de datos"
                    + (causa == null || causa.isBlank() ? "" : ": " + causa));
        }
    }
    public boolean login(String email, String passwd) {return consulta.login(email,passwd);}
    public String getNombre(String email){return consulta.getName(email);}
    public ROL getRol(String email){return consulta.getRol(email);}
    public ROL getRolAdmin(String nombre){return consulta.getRolAdmin(nombre);}
    public int contUser(String nombre, String email){return consulta.contUser(nombre, email);}
    public String getImagen(String nombre) {return consulta.getImage(nombre);}
    public int getIdPeli(String nombre) {return consulta.getIdPelia(nombre);}
    public List<Map<String, Object>> getSesiones(int id) {return consulta.getSesiones(id);}
    public List<Map<String, Object>> getButacasFromSesion(int sesionId) {return consulta.getButacasFromSesion(sesionId);}
    public List<Map<String, Object>> getIdSesion(String nombrePelicula) {return consulta.getIdSesion(nombrePelicula);}

    // Compra por nombre de usuario (compatibilidad con el flujo antiguo)
    @Transactional
    public boolean comprar(String nombreUsuario, int sesionId, String seleccion, int cantidad, List<Integer> butacaIds) {
        int usuarioId = consulta.getUserIdByNombre(nombreUsuario);
        return comprarConUsuarioId(usuarioId, sesionId, seleccion, cantidad, butacaIds);
    }

    // Compra con el usuario autenticado por token
    @Transactional
    public boolean comprarConUsuarioId(int usuarioId, int sesionId, String seleccion, int cantidad, List<Integer> butacaIds) {
        if (cantidad <= 0) throw new RuntimeException("Cantidad invalida");
        java.sql.Timestamp fechaHora = consulta.getFechaHoraSesion(sesionId);
        if (fechaHora != null && fechaHora.toLocalDateTime().toLocalDate().isBefore(java.time.LocalDate.now())) {
            throw new RuntimeException("No se pueden comprar entradas para un día anterior a hoy");
        }
        int salaId = consulta.getSalaIdBySesion(sesionId);
        // Bloquea todas las butacas de la sala para evitar compras simultaneas
        consulta.lockButacasBySala(salaId);
        java.util.Set<Integer> ocupadas = consulta.getOccupiedButacaIds(sesionId);

        Map<String, Object> precios = consulta.getPreciosBySesion(sesionId);
        double precio = seleccion.equalsIgnoreCase("Aleatoria")
                ? ((Number) precios.get("precio_aleatorio")).doubleValue()
                : ((Number) precios.get("precio_elegido")).doubleValue();
        // El miércoles es el día del espectador: 20% de descuento
        if (fechaHora != null && fechaHora.toLocalDateTime().getDayOfWeek() == java.time.DayOfWeek.WEDNESDAY) {
            precio = Math.round(precio * 0.8 * 100.0) / 100.0;
        }

        List<Integer> aComprar;
        if (seleccion.equalsIgnoreCase("Elegida")) {
            if (butacaIds == null || butacaIds.size() != cantidad) {
                throw new RuntimeException("Debes seleccionar exactamente " + cantidad + " butacas");
            }
            for (Integer b : butacaIds) {
                if (ocupadas.contains(b)) {
                    throw new RuntimeException("La butaca " + b + " ya esta ocupada");
                }
            }
            aComprar = butacaIds;
        } else {
            aComprar = new java.util.ArrayList<>();
            for (Integer b : consulta.getButacaIdsSortedBySala(salaId)) {
                if (!ocupadas.contains(b)) {
                    aComprar.add(b);
                    if (aComprar.size() >= cantidad) break;
                }
            }
            if (aComprar.size() < cantidad) {
                throw new RuntimeException("No hay suficientes butacas libres");
            }
        }

        for (Integer butacaId : aComprar) {
            consulta.insertTicket(usuarioId, sesionId, butacaId, seleccion, precio);
        }
        return true;
    }

    // Eliminar ticket: solo el staff (ADMIN / SUPPORTER). Los clientes deben
    // solicitar la devolución desde Contacto.
    public void deleteTicket(String authHeader, int id) {
        UsuarioSesion usuario = auth.requerirUsuario(authHeader);
        if (!AuthService.esStaff(usuario)) {
            throw new ApiException(403, "Las devoluciones las gestiona el personal desde Contacto");
        }
        Integer propietario = consulta.getTicketOwnerId(id);
        if (propietario == null) {
            throw new ApiException(404, "El ticket no existe");
        }
        consulta.deleteTicket(id);
    }

    // Eliminar usuario: solo ADMIN y nunca a otro administrador
    public void deleteUser(String authHeader, int id) {
        auth.requerirAdmin(authHeader);
        ROL rol = consulta.getRolUsuarioById(id);
        if (rol == null) {
            throw new ApiException(404, "Usuario no encontrado");
        }
        if (rol == ROL.ADMIN) {
            throw new ApiException(400, "No se puede eliminar a un administrador");
        }
        try {
            consulta.deleteUser(id);
        } catch (DataAccessException e) {
            throw new ApiException(409, "No se puede eliminar el usuario porque tiene registros asociados");
        }
    }

    public List<Map<String, Object>> getTicketsByUsuario(String nombre) { return consulta.getTicketsByUsuario(nombre); }

    // Todos los tickets, solo para staff (ADMIN y SUPPORTER)
    public List<Map<String, Object>> getAllTickets(String authHeader) {
        auth.requerirStaff(authHeader);
        return consulta.getAllTickets();
    }

    // Tickets del usuario autenticado
    public List<Map<String, Object>> getTicketsByUsuarioId(String authHeader) {
        UsuarioSesion usuario = auth.requerirUsuario(authHeader);
        return consulta.getTicketsByUsuarioId(usuario.id);
    }

    public List<Map<String, Object>> getAllCategorias() {return consulta.getAllCategorias();}

    // ---------- Catálogo (solo ADMIN) ----------

    public void crearEvento(String authHeader, String nombre, int genero_id, String resumen, String imagen, int duracion_min) {
        auth.requerirAdmin(authHeader);
        if (nombre == null || nombre.trim().isEmpty() || resumen == null || resumen.trim().isEmpty()
                || imagen == null || imagen.trim().isEmpty()) {
            throw new ApiException(400, "Completa el nombre, el resumen y la imagen de la película");
        }
        if (nombre.trim().length() > 100) {
            throw new ApiException(400, "El nombre de la película no puede superar los 100 caracteres");
        }
        if (imagen.trim().length() > 255) {
            throw new ApiException(400, "La ruta de la imagen no puede superar los 255 caracteres");
        }
        if (duracion_min <= 0) {
            throw new ApiException(400, "La duración debe ser mayor que 0 minutos");
        }
        try {
            consulta.crearEvento(nombre.trim(), genero_id, resumen.trim(), imagen.trim(), duracion_min);
        } catch (DuplicateKeyException e) {
            throw new ApiException(409, "Ya existe una película con ese nombre");
        } catch (DataAccessException e) {
            throw new ApiException(400, "Comprueba que la categoría seleccionada existe");
        }
    }

    public void crearSala(String authHeader, String nombre, double precio_aleatorio, double precio_elegido, String descripcion) {
        auth.requerirAdmin(authHeader);
        validarDatosSala(nombre, precio_aleatorio, precio_elegido, descripcion);
        try {
            consulta.crearSala(nombre.trim(), precio_aleatorio, precio_elegido, descripcion == null ? "" : descripcion.trim());
        } catch (DuplicateKeyException e) {
            throw new ApiException(409, "Ya existe una sala con ese nombre");
        } catch (DataAccessException e) {
            throw new ApiException(409, "No se pudo crear la sala: " + mensajeCausa(e));
        }
    }

    public List<Map<String, Object>> getSesiones() {return consulta.getSesiones();}
    public int buscarSesiones(String fecha, String hora, int sala_id, int duracion_minutos) {return consulta.buscarSesiones(fecha, hora, sala_id, duracion_minutos);}

    public void crearSesion(String authHeader, String fecha, String hora, int pelicula_id, int sala_id) {
        auth.requerirAdmin(authHeader);
        if (fecha == null || fecha.trim().isEmpty() || hora == null || hora.trim().isEmpty()) {
            throw new ApiException(400, "Indica la fecha y la hora de la sesión");
        }
        try {
            consulta.crearSesion(fecha.trim(), hora.trim(), pelicula_id, sala_id);
        } catch (DataAccessException e) {
            throw new ApiException(409, "No se pudo crear la sesión: " + mensajeCausa(e));
        }
    }

    public Integer getDuracion(int pelicula_id) {return consulta.getDuracion(pelicula_id);}

    // ---------- Editar / eliminar salas (solo ADMIN) ----------

    public Map<String, Object> actualizarSala(String authHeader, int id, Object nombre, Object precioAleatorio, Object precioElegido, Object descripcion) {
        auth.requerirAdmin(authHeader);
        if (!consulta.existeTipoSala(id)) {
            throw new ApiException(404, "Sala no encontrada");
        }
        String nombreLimpio = nombre == null ? "" : String.valueOf(nombre).trim();
        double pAleatorio = parsearPrecio(precioAleatorio, "aleatorio");
        double pElegido = parsearPrecio(precioElegido, "elegido");
        String desc = descripcion == null ? "" : String.valueOf(descripcion).trim();
        validarDatosSala(nombreLimpio, pAleatorio, pElegido, desc);
        try {
            consulta.actualizarTipoSala(id, nombreLimpio, pAleatorio, pElegido, desc);
        } catch (DuplicateKeyException e) {
            throw new ApiException(409, "Ya existe una sala con ese nombre");
        }
        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("ok", true);
        respuesta.put("mensaje", "Sala actualizada correctamente");
        return respuesta;
    }

    public Map<String, Object> eliminarSala(String authHeader, int id) {
        auth.requerirAdmin(authHeader);
        if (!consulta.existeTipoSala(id)) {
            throw new ApiException(404, "Sala no encontrada");
        }
        try {
            consulta.borrarTipoSala(id);
        } catch (DataIntegrityViolationException e) {
            throw new ApiException(409, "No se puede eliminar la sala porque tiene sesiones o tickets asociados");
        } catch (DataAccessException e) {
            throw new ApiException(409, "No se puede eliminar la sala porque tiene sesiones o tickets asociados");
        }
        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("ok", true);
        respuesta.put("mensaje", "Sala eliminada correctamente");
        return respuesta;
    }

    // ---------- Contacto: guarda el mensaje y crea un reporte PENDIENTE ----------

    public void enviarMensajeContacto(String authHeader, String nombre, String email, String tipo, String asunto, String mensaje) {
        UsuarioSesion usuario = auth.usuarioOpcional(authHeader);
        if (nombre == null || email == null || mensaje == null) {
            throw new IllegalArgumentException("Por favor, complete todos los campos");
        }
        String nombreLimpio = nombre.trim();
        String emailLimpio = email.trim();
        String tipoLimpio = tipo == null ? "General" : tipo.trim();
        String asuntoLimpio = asunto == null ? "" : asunto.trim();
        String mensajeLimpio = mensaje.trim();

        if (nombreLimpio.isEmpty() || emailLimpio.isEmpty() || mensajeLimpio.isEmpty()) {
            throw new IllegalArgumentException("Por favor, complete todos los campos");
        }
        if (tipoLimpio.isEmpty()) {
            tipoLimpio = "General";
        }
        if (tipoLimpio.length() > 30) {
            throw new IllegalArgumentException("El tipo de contacto no es válido");
        }
        if (asuntoLimpio.length() > 150) {
            throw new IllegalArgumentException("El asunto no puede superar los 150 caracteres");
        }
        if (!emailLimpio.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new IllegalArgumentException("El email no tiene un formato válido");
        }
        if (nombreLimpio.length() > 100 || emailLimpio.length() > 150) {
            throw new IllegalArgumentException("El nombre no puede superar los 100 caracteres y el email los 150");
        }
        if (mensajeLimpio.length() < 10) {
            throw new IllegalArgumentException("El mensaje debe tener al menos 10 caracteres");
        }
        if (mensajeLimpio.length() > 2000) {
            throw new IllegalArgumentException("El mensaje no puede superar los 2000 caracteres");
        }

        reportes.crearDesdeContacto(usuario == null ? null : usuario.id,
                nombreLimpio, emailLimpio, tipoLimpio, asuntoLimpio, mensajeLimpio);
    }

    private static void validarDatosSala(String nombre, double precioAleatorio, double precioElegido, String descripcion) {
        if (nombre == null || nombre.trim().isEmpty()) {
            throw new ApiException(400, "El nombre de la sala es obligatorio");
        }
        if (nombre.trim().length() > 100) {
            throw new ApiException(400, "El nombre de la sala no puede superar los 100 caracteres");
        }
        if (Double.isNaN(precioAleatorio) || Double.isInfinite(precioAleatorio) || precioAleatorio < 0 || precioAleatorio > 999.99) {
            throw new ApiException(400, "El precio aleatorio debe estar entre 0 y 999.99");
        }
        if (Double.isNaN(precioElegido) || Double.isInfinite(precioElegido) || precioElegido < 0 || precioElegido > 999.99) {
            throw new ApiException(400, "El precio elegido debe estar entre 0 y 999.99");
        }
        if (descripcion != null && descripcion.trim().length() > 1000) {
            throw new ApiException(400, "La descripción no puede superar los 1000 caracteres");
        }
    }

    private static double parsearPrecio(Object valor, String cual) {
        if (valor == null) {
            throw new ApiException(400, "El precio " + cual + " es obligatorio");
        }
        try {
            double numero = valor instanceof Number n
                    ? n.doubleValue()
                    : Double.parseDouble(String.valueOf(valor).trim().replace(',', '.'));
            if (Double.isNaN(numero) || Double.isInfinite(numero)) {
                throw new NumberFormatException();
            }
            return numero;
        } catch (NumberFormatException e) {
            throw new ApiException(400, "El precio " + cual + " debe ser un número válido");
        }
    }

    private static String mensajeCausa(DataAccessException e) {
        String causa = e.getMostSpecificCause() == null ? null : e.getMostSpecificCause().getMessage();
        return causa == null || causa.isBlank() ? "los datos no son válidos" : causa;
    }
}
