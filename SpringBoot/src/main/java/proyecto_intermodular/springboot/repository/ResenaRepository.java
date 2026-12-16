package proyecto_intermodular.springboot.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Types;
import java.util.List;
import java.util.Map;

@Repository
public class ResenaRepository {

    private final JdbcTemplate db;

    public ResenaRepository(JdbcTemplate db) {
        this.db = db;
    }

    public List<Map<String, Object>> listar() {
        return db.queryForList("""
                SELECT r.id, r.usuario_id, u.nombre AS autor, r.puntuacion, r.texto,
                       DATE_FORMAT(r.fecha, '%Y-%m-%dT%H:%i:%s') AS fecha
                FROM resenia r
                JOIN usuario u ON u.id = r.usuario_id
                ORDER BY r.fecha DESC, r.id DESC
                """);
    }

    public Map<String, Object> buscarPorUsuario(int usuarioId) {
        List<Map<String, Object>> lista = db.queryForList("""
                SELECT r.id, r.usuario_id, u.nombre AS autor, r.puntuacion, r.texto,
                       DATE_FORMAT(r.fecha, '%Y-%m-%dT%H:%i:%s') AS fecha
                FROM resenia r
                JOIN usuario u ON u.id = r.usuario_id
                WHERE r.usuario_id = ?
                """, usuarioId);
        return lista.isEmpty() ? null : lista.get(0);
    }

    public void insertar(int usuarioId, Integer puntuacion, String texto) {
        db.update("INSERT INTO resenia (usuario_id, puntuacion, texto) VALUES (?, ?, ?)", ps -> {
            ps.setInt(1, usuarioId);
            if (puntuacion == null) ps.setNull(2, Types.TINYINT);
            else ps.setInt(2, puntuacion);
            ps.setString(3, texto);
        });
    }

    public void actualizar(int usuarioId, Integer puntuacion, String texto) {
        db.update("UPDATE resenia SET puntuacion = ?, texto = ?, fecha = CURRENT_TIMESTAMP WHERE usuario_id = ?", ps -> {
            if (puntuacion == null) ps.setNull(1, Types.TINYINT);
            else ps.setInt(1, puntuacion);
            ps.setString(2, texto);
            ps.setInt(3, usuarioId);
        });
    }
}
