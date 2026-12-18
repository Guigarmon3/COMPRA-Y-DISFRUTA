package proyecto_intermodular.springboot.repository;

import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import proyecto_intermodular.springboot.Modal.UsuarioSesion;

import java.util.List;
import java.util.Map;

@Repository
public class AuthRepository {

    private final JdbcTemplate db;

    public AuthRepository(JdbcTemplate db) {
        this.db = db;
    }

    public UsuarioSesion buscarPorCredenciales(String email, String passwd) {
        try {
            return db.queryForObject(
                    "SELECT id, nombre, email, rol, foto FROM usuario WHERE email = ? AND passwd = ?",
                    (rs, fila) -> new UsuarioSesion(
                            rs.getInt("id"),
                            rs.getString("nombre"),
                            rs.getString("email"),
                            rs.getString("rol"),
                            rs.getString("foto")
                    ),
                    email, passwd
            );
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    public UsuarioSesion buscarPorEmail(String email) {
        try {
            return db.queryForObject(
                    "SELECT id, nombre, email, rol, foto FROM usuario WHERE email = ?",
                    (rs, fila) -> new UsuarioSesion(
                            rs.getInt("id"),
                            rs.getString("nombre"),
                            rs.getString("email"),
                            rs.getString("rol"),
                            rs.getString("foto")
                    ),
                    email
            );
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    public void crearToken(String token, int usuarioId) {
        db.update("INSERT INTO sesion_token (token, usuario_id) VALUES (?, ?)", token, usuarioId);
    }

    public void borrarToken(String token) {
        db.update("DELETE FROM sesion_token WHERE token = ?", token);
    }

    public UsuarioSesion buscarPorToken(String token) {
        try {
            return db.queryForObject("""
                    SELECT u.id, u.nombre, u.email, u.rol, u.foto
                    FROM sesion_token st
                    JOIN usuario u ON u.id = st.usuario_id
                    WHERE st.token = ?
                    """,
                    (rs, fila) -> new UsuarioSesion(
                            rs.getInt("id"),
                            rs.getString("nombre"),
                            rs.getString("email"),
                            rs.getString("rol"),
                            rs.getString("foto")
                    ),
                    token
            );
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    /** Perfil completo con contadores públicos del usuario (nunca incluye la contraseña). */
    public Map<String, Object> perfilPorId(int id) {
        List<Map<String, Object>> lista = db.queryForList("""
                SELECT u.id, u.nombre, u.email, u.rol, u.foto, u.resueltos,
                       (SELECT COUNT(*) FROM reporte r WHERE r.usuario_id = u.id) AS reportes,
                       (SELECT COUNT(*) FROM ticket t WHERE t.usuario_id = u.id) AS tickets,
                       (SELECT COUNT(*) FROM resenia re WHERE re.usuario_id = u.id) AS resenas
                FROM usuario u
                WHERE u.id = ?
                """, id);
        return lista.isEmpty() ? null : lista.get(0);
    }

    /** Datos internos necesarios para validar un cambio de contraseña o conservar la foto. */
    public Map<String, Object> credencialesPorId(int id) {
        List<Map<String, Object>> lista = db.queryForList(
                "SELECT passwd, foto FROM usuario WHERE id = ?", id);
        return lista.isEmpty() ? null : lista.get(0);
    }

    public boolean emailEnUso(String email, int exceptoId) {
        Integer total = db.queryForObject(
                "SELECT COUNT(*) FROM usuario WHERE email = ? AND id <> ?",
                Integer.class, email, exceptoId);
        return total != null && total > 0;
    }

    public int actualizarPerfil(int id, String nombre, String email, String foto) {
        return db.update("UPDATE usuario SET nombre = ?, email = ?, foto = ? WHERE id = ?",
                nombre, email, foto, id);
    }

    public int actualizarPerfilConPassword(int id, String nombre, String email, String foto, String passwd) {
        return db.update("UPDATE usuario SET nombre = ?, email = ?, foto = ?, passwd = ? WHERE id = ?",
                nombre, email, foto, passwd, id);
    }

    public List<Map<String, Object>> listarUsuarios() {
        return db.queryForList("""
                SELECT u.id, u.nombre, u.email, u.rol, u.resueltos,
                       (SELECT COUNT(*) FROM resenia r WHERE r.usuario_id = u.id) AS resenias,
                       (SELECT COUNT(*) FROM reporte rep WHERE rep.usuario_id = u.id) AS reportes
                FROM usuario u
                ORDER BY u.id
                """);
    }

    public Map<String, Object> buscarUsuarioPorId(int id) {
        List<Map<String, Object>> lista = db.queryForList(
                "SELECT id, nombre, email, rol FROM usuario WHERE id = ?", id);
        return lista.isEmpty() ? null : lista.get(0);
    }

    public int actualizarRol(int id, String rol) {
        return db.update("UPDATE usuario SET rol = ? WHERE id = ?", rol, id);
    }
}
