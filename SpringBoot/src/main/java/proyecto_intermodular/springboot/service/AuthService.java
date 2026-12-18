package proyecto_intermodular.springboot.service;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import proyecto_intermodular.springboot.Modal.UsuarioSesion;
import proyecto_intermodular.springboot.error.ApiException;
import proyecto_intermodular.springboot.repository.AuthRepository;

import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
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

    // ---------- Perfil del usuario autenticado ----------

    public Map<String, Object> perfil(String authHeader) {
        UsuarioSesion usuario = requerirUsuario(authHeader);
        Map<String, Object> perfil = repo.perfilPorId(usuario.id);
        if (perfil == null) {
            throw new ApiException(404, "Usuario no encontrado");
        }
        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("ok", true);
        respuesta.put("usuario", perfil);
        return respuesta;
    }

    public Map<String, Object> actualizarPerfil(String authHeader, Map<String, Object> body) {
        UsuarioSesion usuario = requerirUsuario(authHeader);
        if (body == null || body.isEmpty()) {
            throw new ApiException(400, "No se han enviado datos para actualizar el perfil");
        }
        Map<String, Object> interno = repo.credencialesPorId(usuario.id);
        Map<String, Object> actual = repo.perfilPorId(usuario.id);
        if (interno == null || actual == null) {
            throw new ApiException(404, "Usuario no encontrado");
        }

        String nombreActual = texto(actual.get("nombre")).trim();
        String emailActual = texto(actual.get("email")).trim();
        String nombre = body.containsKey("nombre") ? texto(body.get("nombre")).trim() : nombreActual;
        String email = body.containsKey("email") ? texto(body.get("email")).trim() : emailActual;

        if (nombre.isEmpty() || email.isEmpty()) {
            throw new ApiException(400, "El nombre y el email son obligatorios");
        }
        if (nombre.length() > 100 || email.length() > 100) {
            throw new ApiException(400, "El nombre y el email no pueden superar los 100 caracteres");
        }
        if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new ApiException(400, "El email no tiene un formato válido");
        }
        if (repo.emailEnUso(email, usuario.id)) {
            throw new ApiException(409, "Ya existe una cuenta con ese email");
        }

        String foto;
        if (body.containsKey("foto")) {
            foto = normalizarFoto(body.get("foto"));
        } else {
            Object fotoActual = interno.get("foto");
            foto = fotoActual == null ? null : String.valueOf(fotoActual);
        }

        String nuevaPass = null;
        if (body.containsKey("passwd") || body.containsKey("password")) {
            Object valorPass = body.containsKey("passwd") ? body.get("passwd") : body.get("password");
            String candidata = texto(valorPass);
            if (!candidata.isEmpty()) {
                String passActual = texto(body.get("passwd_actual"));
                if (passActual.isEmpty()) {
                    throw new ApiException(400, "Indica tu contraseña actual para cambiarla");
                }
                String guardada = texto(interno.get("passwd"));
                if (!guardada.equals(passActual)) {
                    throw new ApiException(400, "La contraseña actual no es correcta");
                }
                if (candidata.length() < 6 || candidata.length() > 100) {
                    throw new ApiException(400, "La nueva contraseña debe tener entre 6 y 100 caracteres");
                }
                nuevaPass = candidata;
            }
        }

        try {
            if (nuevaPass == null) {
                repo.actualizarPerfil(usuario.id, nombre, email, foto);
            } else {
                repo.actualizarPerfilConPassword(usuario.id, nombre, email, foto, nuevaPass);
            }
        } catch (DuplicateKeyException e) {
            throw new ApiException(409, "Ya existe una cuenta con ese email");
        }

        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("ok", true);
        respuesta.put("mensaje", "Perfil actualizado correctamente");
        respuesta.put("usuario", repo.perfilPorId(usuario.id));
        return respuesta;
    }

    private static final int MAX_FOTO_BYTES = 2 * 1024 * 1024;
    private static final String[] PREFIJOS_FOTO = {
            "data:image/jpeg;base64,",
            "data:image/jpg;base64,",
            "data:image/png;base64,",
            "data:image/webp;base64,",
            "data:image/gif;base64,"
    };

    private static String normalizarFoto(Object valor) {
        if (valor == null) return null;
        String texto = String.valueOf(valor).trim();
        if (texto.isEmpty()) return null;
        String minusculas = texto.toLowerCase(Locale.ROOT);
        String prefijo = null;
        for (String candidato : PREFIJOS_FOTO) {
            if (minusculas.startsWith(candidato)) {
                prefijo = candidato;
                break;
            }
        }
        if (prefijo == null) {
            throw new ApiException(400, "La foto de perfil debe ser una imagen válida (JPG, PNG, WEBP o GIF)");
        }
        String base64 = texto.substring(prefijo.length()).replaceAll("\\s+", "");
        if (base64.isEmpty()) {
            throw new ApiException(400, "La foto de perfil está vacía");
        }
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(base64);
        } catch (IllegalArgumentException e) {
            throw new ApiException(400, "La foto de perfil no se pudo leer");
        }
        if (bytes.length == 0) {
            throw new ApiException(400, "La foto de perfil está vacía");
        }
        if (bytes.length > MAX_FOTO_BYTES) {
            throw new ApiException(400, "La foto de perfil no puede superar los 2 MB");
        }
        return texto;
    }

    private static String texto(Object dato) {
        return dato == null ? "" : String.valueOf(dato);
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
