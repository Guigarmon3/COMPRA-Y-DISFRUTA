package proyecto_intermodular.springboot.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Types;
import java.util.List;
import java.util.Map;

@Repository
public class ReporteRepository {

    private final JdbcTemplate db;

    public ReporteRepository(JdbcTemplate db) {
        this.db = db;
    }

    /**
     * Guarda el mensaje del formulario de contacto y crea además un reporte
     * PENDIENTE con su primera entrada en el historial.
     */
    public void crearDesdeContacto(Integer usuarioId, String nombre, String email, String tipo, String asunto, String mensaje) {
        db.update("INSERT INTO contacto (nombre, email, tipo, asunto, mensaje) VALUES (?, ?, ?, ?, ?)",
                nombre, email, tipo, asunto, mensaje);

        KeyHolder keyHolder = new GeneratedKeyHolder();
        db.update(conexion -> {
            PreparedStatement ps = conexion.prepareStatement(
                    "INSERT INTO reporte (usuario_id, contacto_nombre, contacto_email, tipo, asunto, descripcion, estado) " +
                            "VALUES (?, ?, ?, ?, ?, ?, 'PENDIENTE')",
                    Statement.RETURN_GENERATED_KEYS);
            if (usuarioId == null) ps.setNull(1, Types.INTEGER);
            else ps.setInt(1, usuarioId);
            ps.setString(2, nombre);
            ps.setString(3, email);
            ps.setString(4, tipo);
            ps.setString(5, asunto);
            ps.setString(6, mensaje);
            return ps;
        }, keyHolder);

        Number clave = keyHolder.getKey();
        if (clave != null) {
            db.update("INSERT INTO reporte_historial (reporte_id, usuario_id, accion, detalle) VALUES (?, ?, ?, ?)",
                    clave.longValue(), usuarioId, "CREADO", "Reporte enviado desde el formulario de contacto.");
        }
    }

    public List<Map<String, Object>> listar() {
        return db.queryForList("""
                SELECT r.id, r.usuario_id,
                       COALESCE(u.nombre, r.contacto_nombre, 'Anónimo') AS solicitante_nombre,
                       COALESCE(u.email, r.contacto_email, '') AS solicitante_email,
                       r.contacto_nombre, r.contacto_email,
                       r.tipo, r.asunto, r.descripcion, r.estado,
                       r.responsable_id, resp.nombre AS responsable_nombre,
                       DATE_FORMAT(r.fecha_creacion, '%Y-%m-%dT%H:%i:%s') AS fecha_creacion,
                       DATE_FORMAT(r.fecha_actualizacion, '%Y-%m-%dT%H:%i:%s') AS fecha_actualizacion,
                       CASE WHEN r.estado IN ('RESUELTO', 'DESESTIMADO')
                            THEN DATE_FORMAT(DATE_ADD(r.fecha_actualizacion, INTERVAL 5 DAY), '%Y-%m-%dT%H:%i:%s')
                            ELSE NULL END AS fecha_borrado
                FROM reporte r
                LEFT JOIN usuario u ON u.id = r.usuario_id
                LEFT JOIN usuario resp ON resp.id = r.responsable_id
                ORDER BY FIELD(r.estado, 'PENDIENTE', 'EN_CURSO', 'RESUELTO', 'DESESTIMADO'),
                         r.fecha_creacion DESC, r.id DESC
                """);
    }

    /** Reportes enviados por un usuario concreto (para su perfil). */
    public List<Map<String, Object>> listarPorUsuario(int usuarioId) {
        return db.queryForList("""
                SELECT r.id, r.usuario_id,
                       COALESCE(u.nombre, r.contacto_nombre, 'Anónimo') AS solicitante_nombre,
                       COALESCE(u.email, r.contacto_email, '') AS solicitante_email,
                       r.contacto_nombre, r.contacto_email,
                       r.tipo, r.asunto, r.descripcion, r.estado,
                       r.responsable_id, resp.nombre AS responsable_nombre,
                       DATE_FORMAT(r.fecha_creacion, '%Y-%m-%dT%H:%i:%s') AS fecha_creacion,
                       DATE_FORMAT(r.fecha_actualizacion, '%Y-%m-%dT%H:%i:%s') AS fecha_actualizacion,
                       CASE WHEN r.estado IN ('RESUELTO', 'DESESTIMADO')
                            THEN DATE_FORMAT(DATE_ADD(r.fecha_actualizacion, INTERVAL 5 DAY), '%Y-%m-%dT%H:%i:%s')
                            ELSE NULL END AS fecha_borrado
                FROM reporte r
                LEFT JOIN usuario u ON u.id = r.usuario_id
                LEFT JOIN usuario resp ON resp.id = r.responsable_id
                WHERE r.usuario_id = ?
                ORDER BY r.fecha_creacion DESC, r.id DESC
                """, usuarioId);
    }

    public Map<String, Object> buscarPorId(int id) {
        List<Map<String, Object>> lista = db.queryForList("""
                SELECT r.id, r.usuario_id,
                       COALESCE(u.nombre, r.contacto_nombre, 'Anónimo') AS solicitante_nombre,
                       COALESCE(u.email, r.contacto_email, '') AS solicitante_email,
                       r.contacto_nombre, r.contacto_email,
                       r.tipo, r.asunto, r.descripcion, r.estado,
                       r.responsable_id, resp.nombre AS responsable_nombre,
                       DATE_FORMAT(r.fecha_creacion, '%Y-%m-%dT%H:%i:%s') AS fecha_creacion,
                       DATE_FORMAT(r.fecha_actualizacion, '%Y-%m-%dT%H:%i:%s') AS fecha_actualizacion,
                       CASE WHEN r.estado IN ('RESUELTO', 'DESESTIMADO')
                            THEN DATE_FORMAT(DATE_ADD(r.fecha_actualizacion, INTERVAL 5 DAY), '%Y-%m-%dT%H:%i:%s')
                            ELSE NULL END AS fecha_borrado
                FROM reporte r
                LEFT JOIN usuario u ON u.id = r.usuario_id
                LEFT JOIN usuario resp ON resp.id = r.responsable_id
                WHERE r.id = ?
                """, id);
        return lista.isEmpty() ? null : lista.get(0);
    }

    public List<Map<String, Object>> historial(int reporteId) {
        return db.queryForList("""
                SELECT h.id, h.reporte_id, h.usuario_id, u.nombre AS usuario_nombre,
                       u.rol AS usuario_rol,
                       h.accion, h.detalle,
                       DATE_FORMAT(h.fecha, '%Y-%m-%dT%H:%i:%s') AS fecha
                FROM reporte_historial h
                LEFT JOIN usuario u ON u.id = h.usuario_id
                WHERE h.reporte_id = ?
                ORDER BY h.fecha ASC, h.id ASC
                """, reporteId);
    }

    public List<Map<String, Object>> sugerencias(int reporteId) {
        return db.queryForList("""
                SELECT s.id, s.reporte_id, s.usuario_id, u.nombre AS usuario_nombre,
                       s.texto,
                       DATE_FORMAT(s.fecha, '%Y-%m-%dT%H:%i:%s') AS fecha
                FROM reporte_sugerencia s
                LEFT JOIN usuario u ON u.id = s.usuario_id
                WHERE s.reporte_id = ?
                ORDER BY s.fecha ASC, s.id ASC
                """, reporteId);
    }

    public int asumir(int reporteId, int usuarioId) {
        return db.update("""
                UPDATE reporte
                SET estado = 'EN_CURSO', responsable_id = ?, fecha_actualizacion = CURRENT_TIMESTAMP
                WHERE id = ?
                """, usuarioId, reporteId);
    }

    public int cambiarEstado(int reporteId, String estado) {
        return db.update("""
                UPDATE reporte
                SET estado = ?, fecha_actualizacion = CURRENT_TIMESTAMP
                WHERE id = ?
                """, estado, reporteId);
    }

    public int delegar(int reporteId) {
        return db.update("""
                UPDATE reporte
                SET estado = 'PENDIENTE', responsable_id = NULL, fecha_actualizacion = CURRENT_TIMESTAMP
                WHERE id = ?
                """, reporteId);
    }

    public void insertarSugerencia(int reporteId, int usuarioId, String texto) {
        db.update("INSERT INTO reporte_sugerencia (reporte_id, usuario_id, texto) VALUES (?, ?, ?)",
                reporteId, usuarioId, texto);
        // En el historial general no se guarda el texto: solo lo ve el responsable del reporte
        db.update("INSERT INTO reporte_historial (reporte_id, usuario_id, accion, detalle) VALUES (?, ?, ?, ?)",
                reporteId, usuarioId, "SUGERENCIA", "Sugerencia añadida.");
    }

    public void agregarHistorial(int reporteId, Integer usuarioId, String accion, String detalle) {
        db.update("INSERT INTO reporte_historial (reporte_id, usuario_id, accion, detalle) VALUES (?, ?, ?, ?)",
                reporteId, usuarioId, accion, detalle);
    }

    public int tocar(int reporteId) {
        return db.update("UPDATE reporte SET fecha_actualizacion = CURRENT_TIMESTAMP WHERE id = ?", reporteId);
    }

    /**
     * Borra los reportes cerrados (RESUELTO / DESESTIMADO) que llevan más de
     * los días indicados sin cambios. El historial y las sugerencias se
     * eliminan en cascada por las claves foráneas.
     */
    public int purgarCerrados(int dias) {
        return db.update("""
                DELETE FROM reporte
                WHERE estado IN ('RESUELTO', 'DESESTIMADO')
                  AND fecha_actualizacion < DATE_SUB(NOW(), INTERVAL ? DAY)
                """, dias);
    }

    /** Suma uno al contador de reportes resueltos del miembro del staff. */
    public void incrementarResueltos(int usuarioId) {
        db.update("UPDATE usuario SET resueltos = resueltos + 1 WHERE id = ?", usuarioId);
    }
}
