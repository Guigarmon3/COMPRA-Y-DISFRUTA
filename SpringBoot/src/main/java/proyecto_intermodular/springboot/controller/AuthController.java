package proyecto_intermodular.springboot.controller;

import org.springframework.web.bind.annotation.*;
import proyecto_intermodular.springboot.Modal.UsuarioSesion;
import proyecto_intermodular.springboot.service.AuthService;

import java.util.List;
import java.util.Map;

@RestController
@CrossOrigin
public class AuthController {

    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    // Inicio de sesión: devuelve un token Bearer y los datos públicos del usuario
    @PostMapping("/api/login")
    public Map<String, Object> login(@RequestBody(required = false) Map<String, Object> body) {
        String email = body == null ? null : valor(body.get("email"));
        String passwd = body == null ? null : valor(body.get("passwd"));
        if (passwd == null && body != null) passwd = valor(body.get("password"));
        return auth.login(email, passwd);
    }

    @PostMapping("/api/logout")
    public Map<String, Object> logout(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        auth.logout(authHeader);
        return Map.of("ok", true);
    }

    @GetMapping("/api/me")
    public Map<String, Object> me(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        UsuarioSesion usuario = auth.requerirUsuario(authHeader);
        return Map.of("ok", true, "usuario", usuario);
    }

    // Perfil del usuario autenticado: datos, contadores y edición (nombre, email, foto y contraseña)
    @GetMapping("/api/perfil")
    public Map<String, Object> perfil(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        return auth.perfil(authHeader);
    }

    @PutMapping("/api/perfil")
    public Map<String, Object> actualizarPerfil(
            @RequestBody(required = false) Map<String, Object> body,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        return auth.actualizarPerfil(authHeader, body);
    }

    // Listado de usuarios para el staff (Supporter en solo lectura, Admin puede cambiar roles)
    @GetMapping("/api/usuarios")
    public List<Map<String, Object>> usuarios(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        return auth.listarUsuarios(authHeader);
    }

    // Solo un administrador puede asignar o quitar el rol SUPPORTER
    @PutMapping("/api/usuarios/{id}/rol")
    public Map<String, Object> cambiarRol(
            @PathVariable int id,
            @RequestBody(required = false) Map<String, Object> body,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        String rol = body == null ? null : valor(body.get("rol"));
        return auth.cambiarRol(authHeader, id, rol);
    }

    private static String valor(Object dato) {
        return dato == null ? null : String.valueOf(dato);
    }
}
