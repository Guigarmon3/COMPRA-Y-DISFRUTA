package proyecto_intermodular.springboot.service;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import proyecto_intermodular.springboot.Modal.UsuarioSesion;
import proyecto_intermodular.springboot.error.ApiException;
import proyecto_intermodular.springboot.repository.ResenaRepository;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ResenaService {

    private static final String MENSAJE_CONFIRMACION = "¿Seguro que quieres cambiar tu reseña anterior?";

    private final ResenaRepository repo;
    private final AuthService auth;

    public ResenaService(ResenaRepository repo, AuthService auth) {
        this.repo = repo;
        this.auth = auth;
    }

    public List<Map<String, Object>> listar() {
        return repo.listar();
    }

    public Map<String, Object> obtenerMia(String authHeader) {
        UsuarioSesion usuario = auth.requerirUsuario(authHeader);
        Map<String, Object> resenia = repo.buscarPorUsuario(usuario.id);
        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("ok", true);
        respuesta.put("resenia", resenia);
        return respuesta;
    }

    @Transactional
    public Map<String, Object> guardar(String authHeader, Map<String, Object> body) {
        UsuarioSesion usuario = auth.requerirUsuario(authHeader);
        if (body == null) {
            throw new ApiException(400, "Los datos de la reseña no son válidos");
        }

        String texto = body.get("texto") == null ? "" : String.valueOf(body.get("texto")).trim();
        if (texto.length() < 5) {
            throw new ApiException(400, "La reseña debe tener al menos 5 caracteres");
        }
        if (texto.length() > 1000) {
            throw new ApiException(400, "La reseña no puede superar los 1000 caracteres");
        }

        Integer puntuacion = parsearPuntuacion(body.get("puntuacion"));
        boolean confirmar = esVerdadero(body.get("confirmar"));

        Map<String, Object> existente = repo.buscarPorUsuario(usuario.id);
        if (existente != null && !confirmar) {
            Map<String, Object> extra = new LinkedHashMap<>();
            extra.put("requiereConfirmacion", true);
            throw new ApiException(409, MENSAJE_CONFIRMACION, extra);
        }

        boolean actualizada = existente != null;
        if (actualizada) {
            repo.actualizar(usuario.id, puntuacion, texto);
        } else {
            try {
                repo.insertar(usuario.id, puntuacion, texto);
            } catch (DuplicateKeyException e) {
                // Restricción única usuario_id: si otra petición se adelantó, se actualiza
                repo.actualizar(usuario.id, puntuacion, texto);
                actualizada = true;
            }
        }

        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("ok", true);
        respuesta.put("mensaje", actualizada
                ? "Tu reseña se ha actualizado correctamente"
                : "Tu reseña se ha publicado correctamente");
        respuesta.put("actualizada", actualizada);
        respuesta.put("resenia", repo.buscarPorUsuario(usuario.id));
        return respuesta;
    }

    private static Integer parsearPuntuacion(Object valor) {
        if (valor == null) return null;
        String texto = String.valueOf(valor).trim();
        if (texto.isEmpty()) return null;
        int numero;
        try {
            numero = (int) Double.parseDouble(texto);
        } catch (NumberFormatException e) {
            throw new ApiException(400, "La puntuación debe ser un número entero entre 1 y 5");
        }
        if (numero < 1 || numero > 5) {
            throw new ApiException(400, "La puntuación debe estar entre 1 y 5");
        }
        return numero;
    }

    private static boolean esVerdadero(Object valor) {
        if (valor == null) return false;
        if (valor instanceof Boolean b) return b;
        return "true".equalsIgnoreCase(String.valueOf(valor).trim()) || "1".equals(String.valueOf(valor).trim());
    }
}
