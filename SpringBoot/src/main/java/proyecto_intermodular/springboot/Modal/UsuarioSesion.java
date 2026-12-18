package proyecto_intermodular.springboot.Modal;

/**
 * Usuario devuelto por la API (nunca incluye la contraseña).
 */
public class UsuarioSesion {
    public int id;
    public String nombre;
    public String email;
    public String rol;
    public String foto;

    public UsuarioSesion() {
    }

    public UsuarioSesion(int id, String nombre, String email, String rol) {
        this(id, nombre, email, rol, null);
    }

    public UsuarioSesion(int id, String nombre, String email, String rol, String foto) {
        this.id = id;
        this.nombre = nombre;
        this.email = email;
        this.rol = rol;
        this.foto = foto;
    }
}
