package proyecto_intermodular.springboot;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

/**
 * Localiza la carpeta raíz del frontend (donde viven index.html, panel/,
 * styles.css, imagenes/, etc.) para servirla desde el backend.
 *
 * Funciona tanto si la aplicación se arranca desde la raíz del repositorio
 * como desde la carpeta SpringBoot/ (por ejemplo, desde IntelliJ).
 */
public final class FrontendLocator {

    private static final Path RAIZ = buscarRaiz();

    private FrontendLocator() {
    }

    public static Path raiz() {
        return RAIZ;
    }

    private static Path buscarRaiz() {
        String userDir = System.getProperty("user.dir", ".");
        Path inicio = Paths.get(userDir).toAbsolutePath().normalize();

        for (Path actual = inicio; actual != null; actual = actual.getParent()) {
            if (esRaizFrontend(actual)) {
                return actual;
            }
            Path subcarpeta = actual.resolve("COMPRA-Y-DISFRUTA");
            if (esRaizFrontend(subcarpeta)) {
                return subcarpeta;
            }
        }
        return inicio;
    }

    private static boolean esRaizFrontend(Path directorio) {
        return Files.isRegularFile(directorio.resolve("panel").resolve("index.html"))
                && Files.isRegularFile(directorio.resolve("styles.css"));
    }
}
