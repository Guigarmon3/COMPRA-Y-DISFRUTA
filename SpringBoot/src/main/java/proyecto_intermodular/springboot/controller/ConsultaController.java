package proyecto_intermodular.springboot.controller;

import org.springframework.web.bind.annotation.*;
import proyecto_intermodular.springboot.Modal.ROL;
import proyecto_intermodular.springboot.Modal.Usuario;
import proyecto_intermodular.springboot.Modal.UsuarioSesion;
import proyecto_intermodular.springboot.error.ApiException;
import proyecto_intermodular.springboot.service.AuthService;
import proyecto_intermodular.springboot.service.ConsultaService;

import org.springframework.http.ResponseEntity;
import java.util.List;
import java.util.Map;

@RestController
@CrossOrigin
public class ConsultaController {
    private final ConsultaService cs;
    private final AuthService auth;

    public ConsultaController(ConsultaService cs, AuthService auth) {
        this.cs = cs;
        this.auth = auth;
    }

    @GetMapping("/api/Peliculas")
    public List<Map<String, Object>> ObtenerPeliculas() {
        return cs.ObtenerPeliculas();
    }

    @GetMapping("/api/Salas")
    public List<Map<String, Object>> ObtenerSalas(){return cs.ObtenerSalas();}

    @GetMapping("/api/getcat/{id}")
    public Map<String, Object> obtenerCategoria(@PathVariable int id) {
        return cs.ObtenerCat(id);
    }

    @PostMapping("/api/crearUsuario")
    public ResponseEntity<?> crearUsuario(
            @RequestBody Usuario usuario,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        try {
            cs.CrearUsuario(authHeader, usuario);
            return ResponseEntity.ok(Map.of("ok", true));
        } catch (ApiException e) {
            throw e;
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("ok", false, "mensaje", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(500)
                    .body(Map.of("ok", false, "mensaje", e.getMessage()));
        } catch (Exception e) {
            String mensaje = e.getMessage() == null || e.getMessage().isBlank()
                    ? "Error inesperado al crear el usuario"
                    : "Error inesperado al crear el usuario: " + e.getMessage();
            return ResponseEntity.status(500)
                    .body(Map.of("ok", false, "mensaje", mensaje));
        }
    }

    // Compatibilidad: login antiguo por URL (el frontend nuevo usa POST /api/login)
    @GetMapping("/api/login/{email}/{passwd}")
    public boolean login(@PathVariable String email, @PathVariable String passwd) {
        return cs.login(email, passwd);
    }

    @GetMapping("/api/getnombre/{email}")
    public String getNombre(@PathVariable String email) {return cs.getNombre(email);}

    @GetMapping("/api/getrol/{email}")
    public ROL getRol(@PathVariable String email){return cs.getRol(email);}

    @GetMapping("/api/getrol2/{nombre}")
    public ROL getRolAdmin(@PathVariable String nombre){return cs.getRolAdmin(nombre);}

    @GetMapping("/api/contuser/{nombre}/{email}")
    public int countUser(@PathVariable String nombre, @PathVariable String email){return cs.contUser(nombre, email);}

    @GetMapping("/api/getImage/{nombre}")
    public String getImage(@PathVariable String nombre) {return cs.getImagen(nombre);}

    @GetMapping("/api/getidpeli/{nombre}")
    public int getIdPeli(@PathVariable String nombre) {return cs.getIdPeli(nombre);}

    @GetMapping("/api/getsesiones/{id}")
    public List<Map<String, Object>> getSesiones(@PathVariable int id) {return cs.getSesiones(id);}

    @GetMapping("/api/getButacasFromSesion/{sesion_id}")
    public List<Map<String, Object>> getButacasFromSesion(@PathVariable int sesion_id) {return cs.getButacasFromSesion(sesion_id);}

    @GetMapping("/api/getIdSesion/{nombrePelicula}")
    public List<Map<String, Object>> getIdSesion(@PathVariable String nombrePelicula) {return cs.getIdSesion(nombrePelicula);}

    // Compra: si llega un token válido se usa el usuario de la sesión; si no, el nombre (compatibilidad)
    @PostMapping("/api/comprar")
    public ResponseEntity<?> comprar(@RequestBody Map<String, Object> body,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        try {
            UsuarioSesion usuario = auth.usuarioOpcional(authHeader);
            int sesionId = Integer.parseInt(String.valueOf(body.get("sesion_id")));
            String seleccion = String.valueOf(body.get("seleccion"));
            int cantidad = Integer.parseInt(String.valueOf(body.get("cantidad")));
            List<Integer> butacaIds = new java.util.ArrayList<>();
            Object raw = body.get("butaca_ids");
            if (raw instanceof List<?> lista) {
                for (Object o : lista) butacaIds.add(Integer.parseInt(String.valueOf(o)));
            }
            if (usuario != null) {
                cs.comprarConUsuarioId(usuario.id, sesionId, seleccion, cantidad, butacaIds);
            } else {
                String nombreUsuario = String.valueOf(body.get("usuario"));
                cs.comprar(nombreUsuario, sesionId, seleccion, cantidad, butacaIds);
            }
            return ResponseEntity.ok(Map.of("ok", true));
        } catch (Exception e) {
            String mensaje = e.getMessage() == null || e.getMessage().isBlank()
                    ? "No se pudo completar la compra" : e.getMessage();
            return ResponseEntity.status(409).body(Map.of("ok", false, "mensaje", mensaje));
        }
    }

    // Eliminar ticket: solo su dueño o el staff (ADMIN / SUPPORTER)
    @DeleteMapping("/api/ticket/{id}")
    public Map<String, Object> deleteTicket(@PathVariable int id,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        cs.deleteTicket(authHeader, id);
        return Map.of("ok", true, "mensaje", "Ticket eliminado");
    }

    // Eliminar usuario: solo ADMIN
    @DeleteMapping("/api/usuario/{id}")
    public Map<String, Object> deleteUser(@PathVariable int id,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        cs.deleteUser(authHeader, id);
        return Map.of("ok", true, "mensaje", "Usuario eliminado");
    }

    // Todos los tickets (staff: ADMIN y SUPPORTER)
    @GetMapping("/api/tickets")
    public List<Map<String, Object>> getAllTickets(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        return cs.getAllTickets(authHeader);
    }

    // Tickets del usuario autenticado
    @GetMapping("/api/tickets/mios")
    public List<Map<String, Object>> getMisTickets(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        return cs.getTicketsByUsuarioId(authHeader);
    }

    // Compatibilidad con el flujo antiguo por nombre
    @GetMapping("/api/tickets/{nombre}")
    public List<Map<String, Object>> getTicketsByUsuario(@PathVariable String nombre) { return cs.getTicketsByUsuario(nombre); }

    @GetMapping("/api/categorias/all")
    public List<Map<String, Object>> getAllCategorias() {return cs.getAllCategorias();}

    // ---------- Catálogo: solo ADMIN ----------

    @GetMapping("/api/eventos/crear")
    public ResponseEntity<String> crearEvento(
            @RequestParam String nombre,
            @RequestParam("genero_id") int generoId,
            @RequestParam String resumen,
            @RequestParam String imagen,
            @RequestParam("duracion_min") int duracionMin,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        cs.crearEvento(authHeader, nombre, generoId, resumen, imagen, duracionMin);
        return ResponseEntity.ok("Evento creado");
    }

    @GetMapping("/api/salas/crear")
    public ResponseEntity<String> crearSala(@RequestParam String nombre,
            @RequestParam double precio_aleatorio,
            @RequestParam double precio_elegido,
            @RequestParam String descripcion,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        cs.crearSala(authHeader, nombre, precio_aleatorio, precio_elegido, descripcion);
        return ResponseEntity.ok("Sala creada");
    }

    // Editar una sala (tarjeta = tipo_sala) y eliminar una sala: solo ADMIN
    @PutMapping("/api/salas/{id}")
    public Map<String, Object> actualizarSala(@PathVariable int id,
            @RequestBody(required = false) Map<String, Object> body,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        Map<String, Object> datos = body == null ? Map.of() : body;
        return cs.actualizarSala(authHeader, id, datos.get("nombre"), datos.get("precio_aleatorio"),
                datos.get("precio_elegido"), datos.get("descripcion"));
    }

    @DeleteMapping("/api/salas/{id}")
    public Map<String, Object> eliminarSala(@PathVariable int id,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        return cs.eliminarSala(authHeader, id);
    }

    @GetMapping("/api/sesiones/")
    public List<Map<String, Object>> getSesiones() {return cs.getSesiones();}

    // Me cuenta cuantas sesiones existen que entren dentro de el rango de la nueva sesion
    @GetMapping("/api/sesiones/buscar/{fecha}/{hora}/{sala_id}/{duracion_minutos}")
    public int buscarSesiones(@PathVariable String fecha, @PathVariable String hora, @PathVariable int sala_id, @PathVariable int duracion_minutos) {
        return cs.buscarSesiones(fecha, hora, sala_id, duracion_minutos);
    }

    // Crear sesiones: solo ADMIN
    @PostMapping("/api/sesiones/crear/{fecha}/{hora}/{pelicula_id}/{sala_id}")
    public void crearSesion(@PathVariable String fecha, @PathVariable String hora, @PathVariable int pelicula_id, @PathVariable int sala_id,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        cs.crearSesion(authHeader, fecha, hora, pelicula_id, sala_id);
    }

    // Get de la duración de una película
    @GetMapping("/api/eventos/getDuracion/{pelicula_id}")
    public Integer getDuracion(@PathVariable int pelicula_id) {return cs.getDuracion(pelicula_id);}

    // Mensajes del formulario de contacto: se guardan en "contacto" y crean un reporte PENDIENTE
    @PostMapping("/api/contacto")
    public ResponseEntity<?> enviarContacto(@RequestBody Map<String, String> datos,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        try {
            cs.enviarMensajeContacto(
                    authHeader,
                    datos.get("nombre"),
                    datos.get("email"),
                    datos.get("tipo"),
                    datos.get("asunto"),
                    datos.get("mensaje")
            );
            return ResponseEntity.ok(Map.of("ok", true));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("ok", false, "mensaje", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500)
                    .body(Map.of("ok", false, "mensaje", "No se ha podido enviar el mensaje. Inténtalo de nuevo."));
        }
    }
}
