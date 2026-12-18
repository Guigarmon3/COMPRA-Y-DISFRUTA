package proyecto_intermodular.springboot.repository;

import org.jspecify.annotations.Nullable;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import proyecto_intermodular.springboot.Modal.ROL;
import proyecto_intermodular.springboot.Modal.Sesion;
import proyecto_intermodular.springboot.Modal.Usuario;

import java.util.List;
import java.util.Map;

@Repository
public class ConsultaRepository {

    private final JdbcTemplate comando;

    public ConsultaRepository(JdbcTemplate comando) {
        this.comando = comando;
    }

    public List<Map<String, Object>> ObtenerPeliculas() {
        return comando.queryForList("select * from pelicula order by id");
    }

    public List<Map<String, Object>> ObtenerSalas() {
        return comando.queryForList("""
                SELECT s.id, s.nombre, ts.id AS tipo_sala_id, ts.nombre AS tipo,
                       ts.precio_aleatorio, ts.precio_elegido, ts.descripcion
                FROM sala s JOIN tipo_sala ts ON s.tipo_sala_id = ts.id
                ORDER BY s.id
                """);
    }

    public Map<String, Object> obtenerCategoriaDePelicula(int id) {
        return comando.queryForMap(
                "select * from genero where id = (select genero_id from pelicula where id = ?)", id);
    }

    public boolean emailExists(String email) {
        Integer total = comando.queryForObject(
                "select count(*) from usuario where email = ?", Integer.class, email);
        return total != null && total > 0;
    }

    public void CrearUsuario(Usuario usuario) {
        ROL rol = usuario.rol == null ? ROL.CLIENTE : usuario.rol;
        comando.update(
                "insert into usuario(nombre,email,passwd,rol) values (?,?,?,?)",
                usuario.nombre, usuario.email, usuario.passwd, rol.name()
        );
    }

    public boolean login(String email, String passwd) {
        try {
            comando.queryForMap("select email, passwd from usuario where email = ? and passwd = ?", email, passwd);
            return true;
        } catch (EmptyResultDataAccessException e) {
            return false;
        }
    }

    public String getName(String email) {
        try {
            return String.valueOf(comando.queryForObject("select nombre from usuario where email = ?", String.class, email));
        } catch (Error e) {
            return "Error";
        }
    }

    public ROL getRol(String email) {
        return comando.queryForObject("select rol from usuario where email = ?", ROL.class, email);
    }

    public ROL getRolAdmin(String nombre) {
        return comando.queryForObject("select rol from usuario where nombre = ?", ROL.class, nombre);
    }

    public int contUser(String nombre, String email) {
        try {
            return comando.queryForObject("select count(*) from usuario where nombre = ? and email = ?", int.class, nombre, email);
        } catch (Exception e) {
            return 0;
        }
    }

    public String getImage(String nombre) {
        return comando.queryForObject("select imagen from pelicula where nombre = ?", String.class, nombre);
    }

    public int getIdPelia(String nombre) {
        return comando.queryForObject("select id from pelicula where nombre = ?", int.class, nombre);
    }

    public List<Map<String, Object>> getSesiones(int id) {
        return comando.queryForList("""
                SELECT s.id AS sesion_id, s.fecha_hora, sa.id AS sala_id, sa.nombre AS sala,
                       ts.nombre AS tipo, ts.precio_aleatorio, ts.precio_elegido
                FROM pelicula p
                INNER JOIN sesion s ON s.pelicula_id = p.id
                INNER JOIN sala sa ON s.sala_id = sa.id
                INNER JOIN tipo_sala ts ON sa.tipo_sala_id = ts.id
                WHERE s.pelicula_id = ?
                ORDER BY s.fecha_hora
                """, id);
    }

    public List<Map<String, Object>> getButacasFromSesion(int sesionId) {
        return comando.queryForList("""
                SELECT b.id, b.fila, b.numero_butaca, b.sala_id,
                       IF(t.butaca_id IS NULL, 'LIBRE', 'OCUPADA') AS estado
                FROM butaca b
                LEFT JOIN ticket t ON t.butaca_id = b.id AND t.sesion_id = ?
                WHERE b.sala_id = (SELECT sala_id FROM sesion WHERE id = ?)
                ORDER BY b.fila, b.numero_butaca
                """, sesionId, sesionId);
    }

    public boolean estaRegistrado(String nombre) {
        return comando.queryForObject("select count(*) from usuario where nombre = ?", int.class, nombre) > 0;
    }

    public List<Map<String, Object>> getIdSesion(String nombrePelicula) {
        return comando.queryForList("""
                SELECT s.id AS sesion_id, s.sala_id, sa.nombre AS sala, ts.nombre AS tipo
                FROM sesion s
                INNER JOIN sala sa ON s.sala_id = sa.id
                INNER JOIN tipo_sala ts ON sa.tipo_sala_id = ts.id
                WHERE s.pelicula_id = (SELECT id FROM pelicula WHERE nombre = ?)
                ORDER BY s.fecha_hora
                """, nombrePelicula);
    }

    public int getUserIdByNombre(String nombre) {
        try {
            return comando.queryForObject("SELECT id FROM usuario WHERE nombre = ?", int.class, nombre);
        } catch (Exception e) {
            throw new RuntimeException("Usuario no encontrado");
        }
    }

    public int getSalaIdBySesion(int sesionId) {
        return comando.queryForObject("SELECT sala_id FROM sesion WHERE id = ?", int.class, sesionId);
    }

    public java.sql.Timestamp getFechaHoraSesion(int sesionId) {
        return comando.queryForObject("SELECT fecha_hora FROM sesion WHERE id = ?",
                java.sql.Timestamp.class, sesionId);
    }

    public List<Integer> lockButacasBySala(int salaId) {
        return comando.queryForList("SELECT id FROM butaca WHERE sala_id = ? FOR UPDATE", int.class, salaId);
    }

    public java.util.Set<Integer> getOccupiedButacaIds(int sesionId) {
        List<Integer> ids = comando.queryForList("SELECT butaca_id FROM ticket WHERE sesion_id = ?", int.class, sesionId);
        return new java.util.HashSet<>(ids);
    }

    public List<Integer> getButacaIdsSortedBySala(int salaId) {
        return comando.queryForList("SELECT id FROM butaca WHERE sala_id = ? ORDER BY fila, numero_butaca", int.class, salaId);
    }

    public Map<String, Object> getPreciosBySesion(int sesionId) {
        return comando.queryForMap("""
                SELECT ts.precio_aleatorio, ts.precio_elegido
                FROM sesion s JOIN sala sa ON s.sala_id = sa.id JOIN tipo_sala ts ON sa.tipo_sala_id = ts.id
                WHERE s.id = ?
                """, sesionId);
    }

    public void insertTicket(int usuarioId, int sesionId, int butacaId, String seleccion, double precio) {
        comando.update(
                "INSERT INTO ticket(usuario_id, sesion_id, butaca_id, seleccion, precio_total) VALUES (?,?,?,?,?)",
                usuarioId, sesionId, butacaId, seleccion, precio
        );
    }


    public void deleteTicket(int id) {
        comando.update("DELETE FROM ticket WHERE id = ?", id);
    }

    public void deleteUser(int id) {
        comando.update("DELETE FROM usuario WHERE id = ?", id);
    }

    public List<Map<String, Object>> getTicketsByUsuario(String nombre) {
        return comando.queryForList("""
                SELECT t.id, p.nombre AS pelicula, p.imagen, sa.nombre AS sala, ts.nombre AS tipo_sala,
                       s.fecha_hora, b.fila, b.numero_butaca, t.seleccion, t.precio_total
                FROM ticket t
                JOIN usuario u ON t.usuario_id = u.id
                JOIN sesion s ON t.sesion_id = s.id
                JOIN pelicula p ON s.pelicula_id = p.id
                JOIN sala sa ON s.sala_id = sa.id
                JOIN tipo_sala ts ON sa.tipo_sala_id = ts.id
                JOIN butaca b ON t.butaca_id = b.id
                WHERE u.nombre = ?
                ORDER BY s.fecha_hora, b.fila, b.numero_butaca
                """, nombre);
    }

    public List<Map<String, Object>> getAllCategorias() {
        return comando.queryForList("SELECT id, nombre FROM genero order by id");
    }

    public void  crearEvento(String nombre, int genero_id, String resumen, String imagen, int dureacion_min) {comando.update("insert into pelicula(nombre, genero_id, resumen, imagen, duracion_min) values(?,?,?,?,?)",nombre, genero_id, resumen, imagen, dureacion_min);}

    public void crearSala(String nombre, double precio_aleatorio, double precio_elegido, String descripcion) {comando.update("insert into tipo_sala(nombre, precio_aleatorio, precio_elegido, descripcion) values(?,?,?,?)", nombre, precio_aleatorio, precio_elegido, descripcion);}

    public List<Map<String, Object>> getSesiones() {
        return comando.queryForList("""
                SELECT s.id, DATE(s.fecha_hora) AS fecha, TIME(s.fecha_hora) AS hora,
                       p.nombre AS nombre_pelicula, ts.nombre AS tipo_sala,
                       (SELECT COUNT(*) FROM butaca b WHERE b.sala_id = s.sala_id) AS total_butacas,
                       (SELECT COUNT(*) FROM ticket t WHERE t.sesion_id = s.id) AS butacas_ocupadas
                FROM sesion s
                INNER JOIN pelicula p ON p.id = s.pelicula_id
                INNER JOIN sala sa ON s.sala_id = sa.id
                INNER JOIN tipo_sala ts ON sa.tipo_sala_id = ts.id
                ORDER BY s.fecha_hora
                """);
    }

    public void crearSesion(String fecha, String hora, int pelicula_id, int sala_id) {
        comando.update(
                "INSERT INTO sesion (fecha_hora, pelicula_id, sala_id) " +
                        "VALUES (STR_TO_DATE(CONCAT(?, ' ', ?), '%d-%m-%Y %H:%i:%s'), ?, ?)",
                fecha, hora, pelicula_id, sala_id
        );
    }

    // Cuenta sesiones que se solapan con [inicio, inicio + duracion)
    public int buscarSesiones(String fecha, String hora, int sala_id, int duracion_minutos) {
        return comando.queryForObject(
                "SELECT COUNT(*) FROM sesion s JOIN pelicula p ON p.id = s.pelicula_id " +
                        "WHERE s.sala_id = ? " +
                        "AND s.fecha_hora < DATE_ADD(STR_TO_DATE(CONCAT(?, ' ', ?), '%d-%m-%Y %H:%i:%s'), INTERVAL ? MINUTE) " +
                        "AND DATE_ADD(s.fecha_hora, INTERVAL p.duracion_min MINUTE) > STR_TO_DATE(CONCAT(?, ' ', ?), '%d-%m-%Y %H:%i:%s')",
                Integer.class,
                sala_id, fecha, hora, duracion_minutos, fecha, hora
        );
    }

    public Integer getDuracion(int pelicula_id) { return comando.queryForObject("select duracion_min from pelicula where id = ?;", Integer.class, pelicula_id);}

    public void guardarMensajeContacto(String nombre, String email, String tipo, String asunto, String mensaje) {
        comando.execute("""
                CREATE TABLE IF NOT EXISTS contacto (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    nombre VARCHAR(100) NOT NULL,
                    email VARCHAR(150) NOT NULL,
                    tipo VARCHAR(30) NOT NULL DEFAULT 'General',
                    asunto VARCHAR(150) NOT NULL DEFAULT '',
                    mensaje TEXT NOT NULL,
                    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
                """);
        // Migración suave para bases de datos creadas antes de añadir tipo/asunto
        try {
            comando.execute("ALTER TABLE contacto ADD COLUMN tipo VARCHAR(30) NOT NULL DEFAULT 'General'");
        } catch (Exception ignored) { }
        try {
            comando.execute("ALTER TABLE contacto ADD COLUMN asunto VARCHAR(150) NOT NULL DEFAULT ''");
        } catch (Exception ignored) { }
        comando.update(
                "INSERT INTO contacto (nombre, email, tipo, asunto, mensaje) VALUES (?, ?, ?, ?, ?)",
                nombre, email, tipo, asunto, mensaje
        );
    }

    // ---------- Salas (editar / borrar el tipo de sala de cada tarjeta) ----------

    public boolean existeTipoSala(int id) {
        Integer total = comando.queryForObject(
                "SELECT COUNT(*) FROM tipo_sala WHERE id = ?", Integer.class, id);
        return total != null && total > 0;
    }

    public void actualizarTipoSala(int id, String nombre, double precioAleatorio, double precioElegido, String descripcion) {
        comando.update(
                "UPDATE tipo_sala SET nombre = ?, precio_aleatorio = ?, precio_elegido = ?, descripcion = ? WHERE id = ?",
                nombre, precioAleatorio, precioElegido, descripcion, id
        );
    }

    public void borrarTipoSala(int id) {
        comando.update("DELETE FROM tipo_sala WHERE id = ?", id);
    }

    // ---------- Tickets (staff y propias) ----------

    public Map<String, Object> getTicketById(int id) {
        List<Map<String, Object>> lista = comando.queryForList(
                "SELECT id, usuario_id, sesion_id, butaca_id FROM ticket WHERE id = ?", id);
        return lista.isEmpty() ? null : lista.get(0);
    }

    public Integer getTicketOwnerId(int id) {
        List<Integer> lista = comando.queryForList(
                "SELECT usuario_id FROM ticket WHERE id = ?", Integer.class, id);
        return lista.isEmpty() ? null : lista.get(0);
    }

    public List<Map<String, Object>> getAllTickets() {
        return comando.queryForList("""
                SELECT t.id, u.nombre AS usuario, u.email AS usuario_email,
                       p.nombre AS pelicula, p.imagen, sa.nombre AS sala, ts.nombre AS tipo_sala,
                       s.fecha_hora, b.fila, b.numero_butaca, t.seleccion, t.precio_total
                FROM ticket t
                JOIN usuario u ON t.usuario_id = u.id
                JOIN sesion s ON t.sesion_id = s.id
                JOIN pelicula p ON s.pelicula_id = p.id
                JOIN sala sa ON s.sala_id = sa.id
                JOIN tipo_sala ts ON sa.tipo_sala_id = ts.id
                JOIN butaca b ON t.butaca_id = b.id
                ORDER BY s.fecha_hora DESC, b.fila, b.numero_butaca
                """);
    }

    public List<Map<String, Object>> getTicketsByUsuarioId(int usuarioId) {
        return comando.queryForList("""
                SELECT t.id, p.nombre AS pelicula, p.imagen, sa.nombre AS sala, ts.nombre AS tipo_sala,
                       s.fecha_hora, b.fila, b.numero_butaca, t.seleccion, t.precio_total
                FROM ticket t
                JOIN sesion s ON t.sesion_id = s.id
                JOIN pelicula p ON s.pelicula_id = p.id
                JOIN sala sa ON s.sala_id = sa.id
                JOIN tipo_sala ts ON sa.tipo_sala_id = ts.id
                JOIN butaca b ON t.butaca_id = b.id
                WHERE t.usuario_id = ?
                ORDER BY s.fecha_hora, b.fila, b.numero_butaca
                """, usuarioId);
    }

    public ROL getRolUsuarioById(int id) {
        try {
            return comando.queryForObject("SELECT rol FROM usuario WHERE id = ?", ROL.class, id);
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }
}
