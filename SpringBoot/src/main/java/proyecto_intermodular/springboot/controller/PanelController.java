package proyecto_intermodular.springboot.controller;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import proyecto_intermodular.springboot.FrontendLocator;

import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Rutas HTML del frontend:
 *   /panel  -> redirige a /panel/ para que funcionen los recursos relativos
 *   /panel/ -> panel independiente de administración y soporte
 *   /       -> web principal
 */
@Controller
public class PanelController {

    @GetMapping("/panel")
    public ResponseEntity<Void> redirigirPanel() {
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create("/panel/"))
                .build();
    }

    @GetMapping("/panel/")
    public ResponseEntity<Resource> panel() {
        return archivo("panel/index.html");
    }

    @GetMapping("/")
    public ResponseEntity<Resource> inicio() {
        return archivo("index.html");
    }

    private ResponseEntity<Resource> archivo(String rutaRelativa) {
        Path raiz = FrontendLocator.raiz().normalize();
        Path archivo = raiz.resolve(rutaRelativa).normalize();
        if (!archivo.startsWith(raiz) || !Files.isRegularFile(archivo)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok()
                .contentType(MediaType.TEXT_HTML)
                .body(new FileSystemResource(archivo));
    }
}
