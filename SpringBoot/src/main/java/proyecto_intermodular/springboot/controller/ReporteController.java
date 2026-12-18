package proyecto_intermodular.springboot.controller;

import org.springframework.web.bind.annotation.*;
import proyecto_intermodular.springboot.service.ReporteService;

import java.util.List;
import java.util.Map;

@RestController
@CrossOrigin
public class ReporteController {

    private final ReporteService reportes;

    public ReporteController(ReporteService reportes) {
        this.reportes = reportes;
    }

    // Reportes del propio usuario autenticado (con hilo de respuestas del staff)
    @GetMapping("/api/mis-reportes")
    public List<Map<String, Object>> misReportes(
            @RequestHeader(value = "Authorization", required = false) String auth) {
        return reportes.listarMios(auth);
    }

    // El autor puede añadir más mensajes a su reporte mientras siga abierto
    @PostMapping("/api/mis-reportes/{id}/mensajes")
    public Map<String, Object> mensajeUsuario(
            @PathVariable int id,
            @RequestBody(required = false) Map<String, Object> body,
            @RequestHeader(value = "Authorization", required = false) String auth) {
        return reportes.agregarMensajeUsuario(auth, id, texto(body));
    }

    // Listado y detalle visibles para todo el staff (ADMIN y SUPPORTER)
    @GetMapping("/api/reportes")
    public List<Map<String, Object>> listar(
            @RequestHeader(value = "Authorization", required = false) String auth) {
        return reportes.listar(auth);
    }

    @GetMapping("/api/reportes/{id}")
    public Map<String, Object> obtener(
            @PathVariable int id,
            @RequestHeader(value = "Authorization", required = false) String auth) {
        return reportes.obtener(auth, id);
    }

    // Cualquier miembro del staff puede asumir un reporte pendiente sin responsable
    @PostMapping("/api/reportes/{id}/asumir")
    public Map<String, Object> asumir(
            @PathVariable int id,
            @RequestHeader(value = "Authorization", required = false) String auth) {
        return reportes.asumir(auth, id);
    }

    // Sugerencias: solo cuando ya hay responsable; las ve el responsable (y ADMIN)
    @PostMapping("/api/reportes/{id}/sugerir")
    public Map<String, Object> sugerir(
            @PathVariable int id,
            @RequestBody(required = false) Map<String, Object> body,
            @RequestHeader(value = "Authorization", required = false) String auth) {
        return reportes.sugerir(auth, id, texto(body));
    }

    // Respuesta pública en el historial: la puede escribir cualquier miembro del staff
    @PostMapping("/api/reportes/{id}/responder")
    public Map<String, Object> responder(
            @PathVariable int id,
            @RequestBody(required = false) Map<String, Object> body,
            @RequestHeader(value = "Authorization", required = false) String auth) {
        return reportes.responder(auth, id, texto(body));
    }

    // Resolver y desestimar: solo el responsable o un administrador
    @PostMapping("/api/reportes/{id}/resolver")
    public Map<String, Object> resolver(
            @PathVariable int id,
            @RequestBody(required = false) Map<String, Object> body,
            @RequestHeader(value = "Authorization", required = false) String auth) {
        return reportes.resolver(auth, id, texto(body), false);
    }

    @PostMapping("/api/reportes/{id}/desestimar")
    public Map<String, Object> desestimar(
            @PathVariable int id,
            @RequestBody(required = false) Map<String, Object> body,
            @RequestHeader(value = "Authorization", required = false) String auth) {
        return reportes.resolver(auth, id, texto(body), true);
    }

    // Delegar: vuelve a Pendientes y quita el responsable
    @PostMapping("/api/reportes/{id}/delegar")
    public Map<String, Object> delegar(
            @PathVariable int id,
            @RequestBody(required = false) Map<String, Object> body,
            @RequestHeader(value = "Authorization", required = false) String auth) {
        return reportes.delegar(auth, id, texto(body));
    }

    private static String texto(Map<String, Object> body) {
        if (body == null) return null;
        Object valor = body.containsKey("texto") ? body.get("texto") : body.get("mensaje");
        return valor == null ? null : String.valueOf(valor);
    }
}
