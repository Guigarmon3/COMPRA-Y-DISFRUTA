package proyecto_intermodular.springboot;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;

/**
 * Sirve los recursos estáticos del frontend (panel independiente en /panel/
 * y web principal en /) desde la carpeta raíz del repositorio.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        Path raiz = FrontendLocator.raiz();

        registry.addResourceHandler("/panel/**")
                .addResourceLocations(ubicacion(raiz.resolve("panel")));
        registry.addResourceHandler("/imagenes/**")
                .addResourceLocations(ubicacion(raiz.resolve("imagenes")));
        registry.addResourceHandler("/Testing/**")
                .addResourceLocations(ubicacion(raiz.resolve("Testing")));
        registry.addResourceHandler("/Librerias/**")
                .addResourceLocations(ubicacion(raiz.resolve("Librerias")));
        registry.addResourceHandler("/styles.css", "/script.js", "/index.html")
                .addResourceLocations(ubicacion(raiz));
    }

    private static String ubicacion(Path directorio) {
        String uri = directorio.toUri().toString();
        return uri.endsWith("/") ? uri : uri + "/";
    }
}
