package proyecto_intermodular.springboot.error;

import java.util.Map;

/**
 * Error de negocio o de permisos que se devuelve como JSON
 * { "ok": false, "mensaje": "..." } con el código HTTP indicado.
 */
public class ApiException extends RuntimeException {

    private final int status;
    private final Map<String, Object> extra;

    public ApiException(int status, String mensaje) {
        this(status, mensaje, null);
    }

    public ApiException(int status, String mensaje, Map<String, Object> extra) {
        super(mensaje);
        this.status = status;
        this.extra = extra;
    }

    public int getStatus() {
        return status;
    }

    public Map<String, Object> getExtra() {
        return extra;
    }
}
