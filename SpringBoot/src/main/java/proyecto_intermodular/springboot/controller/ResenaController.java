package proyecto_intermodular.springboot.controller;

import org.springframework.web.bind.annotation.*;
import proyecto_intermodular.springboot.service.ResenaService;

import java.util.List;
import java.util.Map;

@RestController
@CrossOrigin
public class ResenaController {

    private final ResenaService resenas;

    public ResenaController(ResenaService resenas) {
        this.resenas = resenas;
    }

    // Listado público de reseñas (autor, texto, puntuación si existe y fecha)
    @GetMapping("/api/resenas")
    public List<Map<String, Object>> listar() {
        return resenas.listar();
    }

    // Reseña del usuario autenticado (para precargar el formulario)
    @GetMapping("/api/resenas/mia")
    public Map<String, Object> mia(@RequestHeader(value = "Authorization", required = false) String auth) {
        return resenas.obtenerMia(auth);
    }

    // Publica una reseña o sustituye la anterior (con confirmación explícita)
    @PostMapping("/api/resenas")
    public Map<String, Object> guardar(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestBody(required = false) Map<String, Object> body) {
        return resenas.guardar(auth, body);
    }
}
