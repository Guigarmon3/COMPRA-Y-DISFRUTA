package proyecto_intermodular.springboot.service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import proyecto_intermodular.springboot.Modal.UsuarioSesion;
import proyecto_intermodular.springboot.error.ApiException;
import proyecto_intermodular.springboot.repository.ReporteRepository;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReporteService {

    /** Los reportes resueltos o desestimados se conservan este número de días. */
    public static final int DIAS_RETENCION = 5;

    private final ReporteRepository repo;
    private final AuthService auth;

    public ReporteService(ReporteRepository repo, AuthService auth) {
        this.repo = repo;
        this.auth = auth;
    }

    /** Purga periódica (cada hora) de los reportes cerrados que ya han caducado. */
    @Scheduled(fixedDelay = 3600000, initialDelay = 30000)
    public void purgarReportesCerrados() {
        repo.purgarCerrados(DIAS_RETENCION);
    }

    public List<Map<String, Object>> listar(String authHeader) {
        UsuarioSesion usuario = auth.requerirStaff(authHeader);
        repo.purgarCerrados(DIAS_RETENCION);
        List<Map<String, Object>> salida = new ArrayList<>();
        for (Map<String, Object> fila : repo.listar()) {
            salida.add(enriquecer(fila, usuario));
        }
        return salida;
    }

    // ---------- Reportes vistos por su propio autor (perfil de cliente) ----------

    public List<Map<String, Object>> listarMios(String authHeader) {
        UsuarioSesion usuario = auth.requerirUsuario(authHeader);
        repo.purgarCerrados(DIAS_RETENCION);
        List<Map<String, Object>> salida = new ArrayList<>();
        for (Map<String, Object> fila : repo.listarPorUsuario(usuario.id)) {
            salida.add(enriquecerParaCliente(fila));
        }
        return salida;
    }

    @Transactional
    public Map<String, Object> agregarMensajeUsuario(String authHeader, int id, String texto) {
        UsuarioSesion usuario = auth.requerirUsuario(authHeader);
        Map<String, Object> r = exigirReporte(id);
        Object propietario = r.get("usuario_id");
        if (propietario == null || ((Number) propietario).intValue() != usuario.id) {
            throw new ApiException(403, "Solo puedes escribir mensajes en tus propios reportes");
        }
        if (esFinal(String.valueOf(r.get("estado")))) {
            throw new ApiException(409, "El reporte ya está cerrado y no admite más mensajes");
        }
        String limpio = validarTexto(texto, 2, 2000, "El mensaje debe tener entre 2 y 2000 caracteres");
        repo.agregarHistorial(id, usuario.id, "MENSAJE", limpio);
        repo.tocar(id);
        Map<String, Object> salida = new LinkedHashMap<>();
        salida.put("ok", true);
        salida.put("mensaje", "Mensaje añadido al reporte");
        salida.put("reporte", enriquecerParaCliente(exigirReporte(id)));
        return salida;
    }

    /**
     * Vista del reporte para su autor: incluye el hilo con las respuestas del
     * staff y sus propios mensajes, pero nunca las sugerencias internas.
     */
    private Map<String, Object> enriquecerParaCliente(Map<String, Object> fila) {
        Map<String, Object> r = new LinkedHashMap<>(fila);
        int id = ((Number) r.get("id")).intValue();
        String estado = String.valueOf(r.get("estado"));
        boolean finalizado = esFinal(estado);
        List<Map<String, Object>> historial = new ArrayList<>();
        for (Map<String, Object> h : repo.historial(id)) {
            String accion = String.valueOf(h.get("accion"));
            if ("SUGERENCIA".equals(accion) || "DELEGADO".equals(accion)) continue;
            Map<String, Object> copia = new LinkedHashMap<>(h);
            if ("ASUMIDO".equals(accion)) {
                copia.put("detalle", "El equipo ha comenzado a revisar tu reporte.");
            }
            historial.add(copia);
        }
        r.put("historial", historial);
        r.put("puede_escribir", !finalizado);
        r.put("sugerencias", new ArrayList<>());
        r.put("puede_ver_sugerencias", false);
        r.put("es_responsable", false);
        r.put("puede_asumir", false);
        r.put("puede_sugerir", false);
        r.put("puede_responder", false);
        r.put("puede_resolver", false);
        return r;
    }

    public Map<String, Object> obtener(String authHeader, int id) {
        UsuarioSesion usuario = auth.requerirStaff(authHeader);
        repo.purgarCerrados(DIAS_RETENCION);
        return enriquecer(exigirReporte(id), usuario);
    }

    @Transactional
    public Map<String, Object> asumir(String authHeader, int id) {
        UsuarioSesion usuario = auth.requerirStaff(authHeader);
        Map<String, Object> r = exigirReporte(id);
        String estado = String.valueOf(r.get("estado"));
        if (esFinal(estado)) {
            throw new ApiException(409, "El reporte ya está cerrado (" + estado + ") y no se puede asumir");
        }
        Object resp = r.get("responsable_id");
        if (resp != null) {
            int rid = ((Number) resp).intValue();
            if (rid == usuario.id) {
                throw new ApiException(409, "Ya eres el responsable de este reporte");
            }
            throw new ApiException(409, "Este reporte ya tiene un responsable asignado");
        }
        repo.asumir(id, usuario.id);
        repo.agregarHistorial(id, usuario.id, "ASUMIDO", "Reporte asumido.");
        return respuesta(id, usuario, "Has asumido el reporte");
    }

    @Transactional
    public Map<String, Object> sugerir(String authHeader, int id, String texto) {
        UsuarioSesion usuario = auth.requerirStaff(authHeader);
        Map<String, Object> r = exigirReporte(id);
        if (esFinal(String.valueOf(r.get("estado")))) {
            throw new ApiException(409, "El reporte ya está cerrado y no admite sugerencias");
        }
        if (r.get("responsable_id") == null) {
            throw new ApiException(409, "Solo se pueden enviar sugerencias cuando el reporte ya tiene un responsable");
        }
        String limpio = validarTexto(texto, 3, 1000, "La sugerencia debe tener entre 3 y 1000 caracteres");
        repo.insertarSugerencia(id, usuario.id, limpio);
        repo.tocar(id);
        return respuesta(id, usuario, "Sugerencia enviada al responsable");
    }

    @Transactional
    public Map<String, Object> responder(String authHeader, int id, String texto) {
        UsuarioSesion usuario = auth.requerirStaff(authHeader);
        Map<String, Object> r = exigirReporte(id);
        if (esFinal(String.valueOf(r.get("estado")))) {
            throw new ApiException(409, "El reporte ya está cerrado y no admite respuestas");
        }
        String limpio = validarTexto(texto, 2, 2000, "La respuesta debe tener entre 2 y 2000 caracteres");
        repo.agregarHistorial(id, usuario.id, "RESPUESTA", limpio);
        repo.tocar(id);
        return respuesta(id, usuario, "Respuesta registrada");
    }

    @Transactional
    public Map<String, Object> resolver(String authHeader, int id, String texto, boolean desestimar) {
        UsuarioSesion usuario = auth.requerirStaff(authHeader);
        Map<String, Object> r = exigirReporte(id);
        String estado = String.valueOf(r.get("estado"));
        if (esFinal(estado)) {
            throw new ApiException(409, "El reporte ya está cerrado (" + estado + ")");
        }
        Object resp = r.get("responsable_id");
        boolean esAdmin = AuthService.esAdmin(usuario);
        boolean esResponsable = resp != null && ((Number) resp).intValue() == usuario.id;
        if (!esAdmin && !esResponsable) {
            throw new ApiException(403, "Solo el responsable del reporte o un administrador puede "
                    + (desestimar ? "desestimarlo" : "resolverlo"));
        }
        String limpio = texto == null ? "" : texto.trim();
        if (limpio.length() > 2000) {
            throw new ApiException(400, "El comentario no puede superar los 2000 caracteres");
        }
        String nuevoEstado = desestimar ? "DESESTIMADO" : "RESUELTO";
        String accion = desestimar ? "DESESTIMADO" : "RESUELTO";
        String detalle = limpio.isEmpty()
                ? (desestimar ? "Reporte desestimado." : "Reporte resuelto.")
                : limpio;
        repo.cambiarEstado(id, nuevoEstado);
        repo.agregarHistorial(id, usuario.id, accion, detalle);
        if (!desestimar) {
            // Cuenta como resuelto para quien lo cierra (el responsable o el admin)
            repo.incrementarResueltos(usuario.id);
        }
        return respuesta(id, usuario, desestimar ? "Reporte desestimado" : "Reporte resuelto");
    }

    @Transactional
    public Map<String, Object> delegar(String authHeader, int id, String texto) {
        UsuarioSesion usuario = auth.requerirStaff(authHeader);
        Map<String, Object> r = exigirReporte(id);
        String estado = String.valueOf(r.get("estado"));
        if (esFinal(estado)) {
            throw new ApiException(409, "El reporte ya está cerrado (" + estado + ")");
        }
        Object resp = r.get("responsable_id");
        if (resp == null) {
            throw new ApiException(409, "El reporte no tiene responsable asignado: ya está en Pendientes");
        }
        boolean esAdmin = AuthService.esAdmin(usuario);
        boolean esResponsable = ((Number) resp).intValue() == usuario.id;
        if (!esAdmin && !esResponsable) {
            throw new ApiException(403, "Solo el responsable del reporte o un administrador puede delegarlo");
        }
        String limpio = texto == null ? "" : texto.trim();
        if (limpio.length() > 2000) {
            throw new ApiException(400, "El comentario no puede superar los 2000 caracteres");
        }
        repo.delegar(id);
        String detalle = limpio.isEmpty() ? "Reporte devuelto a Pendientes." : "Devuelto a Pendientes: " + limpio;
        repo.agregarHistorial(id, usuario.id, "DELEGADO", detalle);
        return respuesta(id, usuario, "Reporte devuelto a Pendientes");
    }

    private Map<String, Object> exigirReporte(int id) {
        Map<String, Object> r = repo.buscarPorId(id);
        if (r == null) {
            throw new ApiException(404, "Reporte no encontrado");
        }
        return r;
    }

    private Map<String, Object> respuesta(int id, UsuarioSesion usuario, String mensaje) {
        Map<String, Object> salida = new LinkedHashMap<>();
        salida.put("ok", true);
        salida.put("mensaje", mensaje);
        salida.put("reporte", enriquecer(exigirReporte(id), usuario));
        return salida;
    }

    /**
     * Añade al reporte el historial y las sugerencias visibles según el usuario,
     * además de banderas de permisos para que el frontend sepa qué botones mostrar.
     */
    private Map<String, Object> enriquecer(Map<String, Object> fila, UsuarioSesion usuario) {
        Map<String, Object> r = new LinkedHashMap<>(fila);
        int id = ((Number) r.get("id")).intValue();
        Object respObj = r.get("responsable_id");
        Integer responsableId = respObj == null ? null : ((Number) respObj).intValue();
        String estado = String.valueOf(r.get("estado"));
        boolean finalizado = esFinal(estado);
        boolean esAdmin = AuthService.esAdmin(usuario);
        boolean esResponsable = responsableId != null && responsableId == usuario.id;
        boolean verSugerencias = esAdmin || esResponsable;

        r.put("es_responsable", esResponsable);
        r.put("puede_ver_sugerencias", verSugerencias);
        r.put("puede_asumir", !finalizado && responsableId == null);
        r.put("puede_sugerir", !finalizado && responsableId != null);
        r.put("puede_responder", !finalizado);
        r.put("puede_resolver", !finalizado && (esAdmin || esResponsable));

        List<Map<String, Object>> historial = repo.historial(id);
        if (!verSugerencias) {
            // El texto de las sugerencias solo lo ve el responsable (o un admin):
            // en el historial general queda únicamente el aviso genérico.
            for (Map<String, Object> h : historial) {
                if ("SUGERENCIA".equals(String.valueOf(h.get("accion")))) {
                    h.put("detalle", "Sugerencia añadida.");
                }
            }
        }
        r.put("historial", historial);
        r.put("sugerencias", verSugerencias ? repo.sugerencias(id) : new ArrayList<>());
        return r;
    }

    private static boolean esFinal(String estado) {
        return "RESUELTO".equals(estado) || "DESESTIMADO".equals(estado);
    }

    private static String validarTexto(String texto, int min, int max, String mensaje) {
        String limpio = texto == null ? "" : texto.trim();
        if (limpio.length() < min || limpio.length() > max) {
            throw new ApiException(400, mensaje);
        }
        return limpio;
    }
}
