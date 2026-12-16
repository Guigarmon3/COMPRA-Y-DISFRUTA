package proyecto_intermodular.springboot.service;

import org.springframework.stereotype.Service;
import proyecto_intermodular.springboot.Modal.UsuarioSesion;
import proyecto_intermodular.springboot.error.ApiException;
import proyecto_intermodular.springboot.repository.AuthRepository;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AuthService {

    public static final String MENSAJE_SESION = "Debes iniciar sesión para realizar esta acción";
    public static final String MENSAJE_STAFF = "No tienes permisos para realizar esta acción: se requiere el rol Supporter (Work Panel) o administrador";
    public static final String MENSAJE_ADMIN = "Solo un administrador puede realizar esta acción";

    private final AuthRepository repo;

    public AuthService(AuthRepository repo) {
        this.repo = repo;
    }

    public Map<String, Object> login(String email, String passwd) {
        if (email == null || email.trim().isEmpty() || passwd == null || passwd.isEmpty()) {
            throw new ApiException(400, "Introduce tu email y tu contraseña");
        }
        UsuarioSesion usuario = repo.buscarPorCredenciales(email.trim(), passwd);
        if (usuario == null) {
            throw new ApiException(401, "Email o contraseña incorrectos");
        }
        String token = UUID.randomUUID().toString();
        repo.crearToken(token, usuario.id);

        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("ok", true);
        respuesta.put("token", token);
        respuesta.put("usuario", usuario);
        return respuesta;
    }

    public void logout(String authHeader) {
        String token = extraerToken(authHeader);
        if (token != null) {
            repo.borrarToken(token);
        }
    }

    public UsuarioSesion usuarioOpcional(String authHeader) {
        String token = extraerToken(authHeader);
        if (token == null) return null;
        return repo.buscarPorToken(token);
    }

    public UsuarioSesion requerirUsuario(String authHeader) {
        UsuarioSesion u = usuarioOpcional(authHeader);
        if (u == null) {
            throw new ApiException(401, MENSAJE_SESION);
        }
        return u;
    }

    public UsuarioSesion requerirStaff(String authHeader) {
        UsuarioSesion u = requerirUsuario(authHeader);
        if (!esStaff(u)) {
            throw new ApiException(403, MENSAJE_STAFF);
        }
        return u;
    }

    public UsuarioSesion requerirAdmin(String authHeader) {
        UsuarioSesion u = requerirUsuario(authHeader);
        if (!esAdmin(u)) {
            throw new ApiException(403, MENSAJE_ADMIN);
        }
        return u;
    }

    public static boolean esAdmin(UsuarioSesion u) {
        return u != null && "ADMIN".equals(u.rol);
    }

    public static boolean esStaff(UsuarioSesion u) {
        return u != null && ("ADMIN".equals(u.rol) || "SUPPORTER".equals(u.rol));
    }

    public List<Map<String, Object>> listarUsuarios(String authHeader) {
        requerirStaff(authHeader);
        return repo.listarUsuarios();
    }

    public Map<String, Object> cambiarRol(String authHeader, int id, String rol) {
        UsuarioSesion admin = requerirAdmin(authHeader);
        if (rol == null || rol.trim().isEmpty()) {
            throw new ApiException(400, "Indica el rol que quieres asignar");
        }
        String rolLimpio = rol.trim().toUpperCase();
        if (!rolLimpio.equals("SUPPORTER") && !rolLimpio.equals("CLIENTE")) {
            throw new ApiException(400, "Rol no válido: solo se puede asignar SUPPORTER o CLIENTE");
        }
        Map<String, Object> objetivo = repo.buscarUsuarioPorId(id);
        if (objetivo == null) {
            throw new ApiException(404, "Usuario no encontrado");
        }
        if ("ADMIN".equals(String.valueOf(objetivo.get("rol")))) {
            throw new ApiException(400, "No se puede cambiar el rol de un administrador");
        }
        if (id == admin.id) {
            throw new ApiException(400, "No puedes cambiar tu propio rol");
        }
        repo.actualizarRol(id, rolLimpio);
        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("ok", true);
        respuesta.put("mensaje", rolLimpio.equals("SUPPORTER")
                ? "Rol actualizado: ahora es Supporter (Work Panel)"
                : "Rol actualizado: ahora es Cliente");
        return respuesta;
    }

    private static String extraerToken(String authHeader) {
        if (authHeader == null) return null;
        String valor = authHeader.trim();
        if (valor.isEmpty()) return null;
        if (valor.regionMatches(true, 0, "Bearer ", 0, 7)) {
            valor = valor.substring(7).trim();
        }
        return valor.isEmpty() ? null : valor;
    }
}
