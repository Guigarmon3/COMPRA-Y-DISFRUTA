// ----------Inicio-----------
const button_loggin = document.querySelector(".btn-login");
const nombre = document.getElementById("user-nombre");
nombre.style.display = "none"

const btntickets = document.querySelector(".btn-tickets");
btntickets.style.display = "none";

// ---------- Login ----------
function abrirLogin() {
    mostrarLogin();
    document.getElementById("modal-login").hidden = false;
}

function cerrarLogin() {
    document.getElementById("modal-login").hidden = true;
}

// Pestaña "Entrar"
function mostrarLogin() {
    document.getElementById("form-login").hidden = false;
    document.getElementById("form-registro").hidden = true;
    document.getElementById("tab-login").classList.add("activa");
    document.getElementById("tab-registro").classList.remove("activa");
}

// Pestaña "Crear cuenta"
function mostrarRegistro() {
    document.getElementById("form-login").hidden = true;
    document.getElementById("form-registro").hidden = false;
    document.getElementById("tab-login").classList.remove("activa");
    document.getElementById("tab-registro").classList.add("activa");
}

// Mostrar u ocultar la contraseña
function verPassword(idInput, boton) {
    let input = document.getElementById(idInput);

    if (input.type == "password") {
        input.type = "text";
        boton.textContent = "Ocultar";
    } else {
        input.type = "password";
        boton.textContent = "Ver";
    }
}

// ---------- Evento ----------



// Convierte minutos en un texto legible: 148 -> "2 h 28 min", 120 -> "2 h", 45 -> "45 min"
function formatearDuracion(minutos) {
    const total = parseInt(minutos, 10);
    if (isNaN(total) || total <= 0) {
        return "";
    }
    const horas = Math.floor(total / 60);
    const mins = total % 60;
    if (horas === 0) {
        return mins + " min";
    }
    return mins === 0 ? horas + " h" : horas + " h " + mins + " min";
}

function abrirEvento(cartel) {
    // Los datos están en los atributos data-* del cartel
    document.getElementById("evento-img").src = cartel.getAttribute("data-imagen");
    document.getElementById("evento-nombre").textContent = cartel.getAttribute("data-nombre");
    document.getElementById("evento-categoria").textContent = cartel.getAttribute("data-categoria");
    document.getElementById("evento-duracion").textContent = cartel.getAttribute("data-duracion");
    document.getElementById("evento-resumen").textContent = cartel.getAttribute("data-resumen");
    document.getElementById("modal-evento").hidden = false;
}

function cerrarEvento() {
    document.getElementById("modal-evento").hidden = true;
}

// Funcion para cambiar el header de completo a desplazado
function comprobarScroll() {
    let header = document.querySelector("header");
    if (!header) return;

    // Solo se toca la clase cuando de verdad cambia el estado: si no,
    // cada evento de scroll invalidaba estilos de la cabecera para nada.
    const compacto = window.scrollY >= 150;
    if (compacto === header.classList.contains("scrolled")) return;

    header.classList.toggle("scrolled", compacto);
}

// Calcula la altura real de la cabecera (sin el modo compacto) y reserva
// ese espacio en el body para que el contenido nunca quede tapado.
function ajustarAlturaHeader() {
    const header = document.querySelector("header");
    if (!header) return;

    const estabaScrolled = header.classList.contains("scrolled");
    const transicion = header.style.transition;

    header.style.transition = "none";
    if (estabaScrolled) header.classList.remove("scrolled");
    const altura = header.getBoundingClientRect().height;
    if (estabaScrolled) header.classList.add("scrolled");
    header.style.transition = transicion;

    document.documentElement.style.setProperty("--header-offset", Math.ceil(altura + 8) + "px");
}

let frameAlturaHeader = null;
function programarAjusteHeader() {
    if (frameAlturaHeader !== null) cancelAnimationFrame(frameAlturaHeader);
    frameAlturaHeader = requestAnimationFrame(() => {
        frameAlturaHeader = null;
        ajustarAlturaHeader();
    });
}

window.addEventListener("scroll", comprobarScroll, { passive: true });
window.addEventListener("resize", programarAjusteHeader);
window.addEventListener("load", programarAjusteHeader);
if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(programarAjusteHeader);
}

comprobarScroll();
ajustarAlturaHeader();

// Marca el body con "modal-abierto" mientras haya una ventana abierta, para
// que la página de detrás no haga scroll. Se hace desde aquí en vez de con
// :has() en el CSS porque :has() revalida el documento entero en cada cambio
// de estilo y eso resta fluidez al mover el ratón por la página.
const ventanasModales = document.querySelectorAll(".modal");

function actualizarVentanasAbiertas() {
    const hayVentanaAbierta = Array.from(ventanasModales).some(ventana => !ventana.hidden);
    document.body.classList.toggle("modal-abierto", hayVentanaAbierta);
}

if (ventanasModales.length > 0) {
    const observadorVentanas = new MutationObserver(actualizarVentanasAbiertas);
    ventanasModales.forEach(ventana => {
        observadorVentanas.observe(ventana, { attributes: true, attributeFilter: ["hidden"] });
    });
    actualizarVentanasAbiertas();
}

// Subraya en el menú la sección que el usuario está viendo.
// IntersectionObserver no cuesta nada en el hilo principal: no escucha el scroll.
const enlacesNav = document.querySelectorAll(".nav-link");
const seccionesNav = document.querySelectorAll("main section[id]");

if (enlacesNav.length > 0 && seccionesNav.length > 0 && "IntersectionObserver" in window) {
    const observadorSecciones = new IntersectionObserver(entradas => {
        entradas.forEach(entrada => {
            if (!entrada.isIntersecting) return;
            const destino = "#" + entrada.target.id;
            enlacesNav.forEach(enlace => {
                enlace.classList.toggle("activo", enlace.getAttribute("href") === destino);
            });
        });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });

    seccionesNav.forEach(seccion => observadorSecciones.observe(seccion));
}

// Mostrar todos los eventos
MostrarEventos();

// Panel de adminstrador
function cerrarAdmin() {
    document.getElementById("modal-admin").hidden = true;
}

// Ventana de butacas
function cerrarButacas() {
    document.getElementById("modal-butacas").hidden = true;
}

// Ventana de tickets
async function abrirTickets() {
    const modal = document.getElementById("modal-tickets");
    const lista = document.getElementById("lista-tickets");
    lista.textContent = "";

    const login = await getLogin();
    if (!login) return;

    const nombre = document.getElementById("user-nombre").textContent;
    try {
        const resp = await fetch("http://localhost:8080/api/tickets/" + encodeURIComponent(nombre));
        if (!resp.ok) throw new Error("Error " + resp.status);
        const tickets = await resp.json();

        if (tickets.length === 0) {
            const p = document.createElement("p");
            p.textContent = "No tienes tickets comprados.";
            lista.appendChild(p);
            modal.hidden = false;
            return;
        }

        tickets.forEach(t => {
            const card = document.createElement("div");
            card.className = "ticket";

            const img = document.createElement("img");
            img.src = t.imagen;
            img.alt = "Imagen Pelicula";
            img.className = "img-ticket";

            const span = document.createElement("span");
            const h1 = document.createElement("h1");
            h1.textContent = t.pelicula;
            const h2 = document.createElement("h2");
            h2.textContent = t.sala + " (" + t.tipo_sala + ")";
            span.append(h1, h2);

            const pFecha = document.createElement("p");
            pFecha.textContent = "Fecha: " + formatearFechaHoraSesion(t.fecha_hora);
            const pButaca = document.createElement("p");
            pButaca.textContent = "Butaca - Fila: " + t.fila + ", Número: " + t.numero_butaca;
            const pSel = document.createElement("p");
            pSel.textContent = "Tipo: " + t.seleccion + " - " + Number(t.precio_total).toFixed(2).replace(".", ",") + " €";

            const btn = document.createElement("button");
            btn.textContent = "Devolver entrada";
            btn.addEventListener("click", async () => {
                const r = await fetch("http://localhost:8080/api/ticket/" + t.id, { method: "DELETE" });
                if (r.ok) {
                    PushNotify("Devolución", "Entrada devuelta correctamente");
                    abrirTickets();
                } else {
                    pushNotifyError("Error", "No se pudo devolver la entrada");
                }
            });

            card.append(img, span, pFecha, pButaca, pSel, btn);
            lista.appendChild(card);
        });
    } catch (e) {
        pushNotifyError("Error", "No se pudieron cargar los tickets");
    }

    modal.hidden = false;
}

function cerrarTickets() {
    document.getElementById("modal-tickets").hidden = true;
}
async function abrirAdmin() {
    if (await getLogin() === true) {
        if (await getRolLogin() === "ADMIN") {
            document.getElementById("modal-admin").hidden = false;
            crearOpcionesCategoria()
        } else {
        pushNotifyError("Error", "No eres administrador, no tienes acceso a esto");
        }
    }
}
// Carrito
async function cerrarCarrito() {
    const resultado = await Swal.fire({
        title: "¿Cerrar la compra?",
        text: "Se borrarán todas las entradas de tu carrito.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Sí, borrar",
        cancelButtonText: "Cancelar",
        background: "#1e293b",
        color: "#cbd5e1",
        confirmButtonColor: "#f97316",
        cancelButtonColor: "#475569"
    });
    if (resultado.isConfirmed) {
        ocultarCarrito();
        borrarCarro()
    }   
}


// Minimizar / restaurar el carrito (solo queda visible la cabecera)
function minimizarCarrito() {
    const carrito = document.querySelector(".carrito");
    const boton = document.getElementById("btn-minimizar");
    const minimizado = carrito.classList.toggle("minimizado");
    boton.setAttribute("aria-expanded", String(!minimizado));
    boton.setAttribute("aria-label", minimizado ? "Restaurar carrito" : "Minimizar carrito");
    boton.title = minimizado ? "Restaurar" : "Minimizar";
}

function abrirCarrito() {
    document.querySelector(".carrito").hidden = false;
    // Desplaza el contenido principal a la izquierda para dejar sitio al carrito
    document.body.classList.add("carrito-abierto");
}

// Deja el contenido exactamente como estaba al cargar la página
function restaurarPosicionPrincipal() {
    document.body.classList.remove("carrito-abierto");
    ["eventos", "salas", "informacion", "contacto"].forEach(id => {
        const seccion = document.getElementById(id);
        if (seccion) seccion.style.paddingRight = "";
    });
}

function ocultarCarrito() {
    document.querySelector(".carrito").hidden = true;
    restaurarPosicionPrincipal();
}

// Si el carrito se oculta por cualquier motivo, se restaura la posición original
const carritoPrincipal = document.querySelector(".carrito");
if (carritoPrincipal) {
    new MutationObserver(() => {
        if (carritoPrincipal.hidden) {
            restaurarPosicionPrincipal();
        }
    }).observe(carritoPrincipal, { attributes: true, attributeFilter: ["hidden"] });
}
/*

███████╗██████╗ ██████╗ ██╗███╗   ██╗ ██████╗       ██████╗  ██████╗  ██████╗ ████████╗   
██╔════╝██╔══██╗██╔══██╗██║████╗  ██║██╔════╝       ██╔══██╗██╔═══██╗██╔═══██╗╚══██╔══╝
███████╗██████╔╝██████╔╝██║██╔██╗ ██║██║  ███╗█████╗██████╔╝██║   ██║██║   ██║   ██║  
╚════██║██╔═══╝ ██╔══██╗██║██║╚██╗██║██║   ██║╚════╝██╔══██╗██║   ██║██║   ██║   ██║
███████║██║     ██║  ██║██║██║ ╚████║╚██████╔╝      ██████╔╝╚██████╔╝╚██████╔╝   ██║  
╚══════╝╚═╝     ╚═╝  ╚═╝╚═╝╚═╝  ╚═══╝ ╚═════╝       ╚═════╝  ╚═════╝  ╚═════╝    ╚═╝  

██╗███╗   ██╗████████╗███████╗ ██████╗ ██████╗  █████╗ ████████╗██╗ ██████╗ ███╗   ██╗
██║████╗  ██║╚══██╔══╝██╔════╝██╔════╝ ██╔══██╗██╔══██╗╚══██╔══╝██║██╔═══██╗████╗  ██║ 
██║██╔██╗ ██║   ██║   █████╗  ██║  ███╗██████╔╝███████║   ██║   ██║██║   ██║██╔██╗ ██║
██║██║╚██╗██║   ██║   ██╔══╝  ██║   ██║██╔══██╗██╔══██║   ██║   ██║██║   ██║██║╚██╗██║
██║██║ ╚████║   ██║   ███████╗╚██████╔╝██║  ██║██║  ██║   ██║   ██║╚██████╔╝██║ ╚████║
╚═╝╚═╝  ╚═══╝   ╚═╝   ╚══════╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝   ╚═╝   ╚═╝ ╚═════╝ ╚═╝  ╚═══╝
*/


// Esta funcion obtiene el objeto de categoria de la pelicula con el id enviado
async function GetCategoria(id) {
    const respuesta = await fetch("http://localhost:8080/api/getcat/" + id);
    if (!respuesta.ok) {
        throw new Error("Error " + respuesta.status);
    }
    const categoria = await respuesta.json();
    return categoria.nombre;
}

// Esta funcion obtiene todas las peliculas y las muestra en la cartelera
async function MostrarEventos() {
    const div = document.getElementById("cartelera");

    div.textContent = "";

    const respuesta = await fetch("http://localhost:8080/api/Peliculas");
    if (!respuesta.ok) {
        throw new Error("Error " + respuesta.status);
    }
    const eventos = await respuesta.json();

    // Las categorías se piden todas a la vez. Antes se hacía un await dentro
    // del bucle, así que la cartelera esperaba 12 viajes al servidor seguidos.
    const categorias = await Promise.all(eventos.map(element => GetCategoria(element.id)));

    const fragmento = document.createDocumentFragment();

    eventos.forEach((element, indice) => {
        const pelicula = document.createElement("div");
        pelicula.className = "cartel";

        const portada = document.createElement("img");
        portada.src = element.imagen;
        portada.decoding = "async";
        portada.loading = "lazy";
        pelicula.append(portada);

        const nombre = document.createElement("p");
        nombre.className = "cartel-titulo";
        nombre.textContent = element.nombre;

        const duracion = formatearDuracion(element.duracion_min);
        const duracionTexto = document.createElement("span");
        duracionTexto.className = "cartel-duracion";
        duracionTexto.textContent = duracion;

        const cat = categorias[indice];

        const meta = document.createElement("div");
        meta.className = "cartel-meta";

        if (cat) {
            const etiquetaCat = document.createElement("span");
            etiquetaCat.className = "cartel-categoria";
            etiquetaCat.textContent = cat;
            meta.append(etiquetaCat);
        }
        meta.append(duracionTexto);

        const info = document.createElement("div");
        info.className = "cartel-info";
        info.append(nombre, meta);

        pelicula.append(info);

        pelicula.setAttribute("data-imagen", element.imagen);
        pelicula.setAttribute("data-nombre", element.nombre);
        pelicula.setAttribute("data-categoria", cat);
        pelicula.setAttribute("data-duracion", duracion);
        pelicula.setAttribute("data-resumen", element.resumen);

        // También se puede abrir con el teclado
        pelicula.setAttribute("role", "button");
        pelicula.setAttribute("tabindex", "0");
        pelicula.setAttribute("aria-label", element.nombre + ", ver detalles y comprar entradas");

        pelicula.addEventListener("click", () => abrirEvento(pelicula));
        pelicula.addEventListener("keydown", evento => {
            if (evento.key === "Enter" || evento.key === " ") {
                evento.preventDefault();
                abrirEvento(pelicula);
            }
        });

        fragmento.appendChild(pelicula);
    });

    // Un solo append al documento en vez de uno por cartel
    div.appendChild(fragmento);
}

// Funcion para mostrar todas las salas (una por cada tipo)
async function MostrarSalas() {
    const respuesta = await fetch("http://localhost:8080/api/Salas");
    if (!respuesta.ok) {
        throw new Error("Error " + respuesta.status);
    }

    const salas = await respuesta.json();
    const listaSalas = document.querySelector(".lista-salas");
    if (!listaSalas) return;

    // La API devuelve una fila por sala física; en la web se agrupan por tipo
    const tipos = new Map();
    salas.forEach(sala => {
        const clave = sala.tipo || sala.nombre || "Sala";
        if (!tipos.has(clave)) {
            tipos.set(clave, {
                tipo: clave,
                descripcion: sala.descripcion || "",
                precioAleatorio: sala.precio_aleatorio,
                precioElegido: sala.precio_elegido,
                cantidad: 0
            });
        }
        tipos.get(clave).cantidad++;
    });

    if (tipos.size === 0) {
        const vacio = document.createElement("p");
        vacio.className = "sesiones-vacio";
        vacio.textContent = "Todavía no hay salas registradas.";
        listaSalas.appendChild(vacio);
        return;
    }

    const precio = valor => {
        const numero = Number(valor);
        if (!Number.isFinite(numero)) return "—";
        return numero.toFixed(2).replace(".", ",") + " €";
    };

    const panel = document.createElement("div");
    panel.className = "salas-panel";

    [...tipos.values()].forEach(datos => {
        const fila = document.createElement("article");
        fila.className = "sala-fila";

        const identidad = document.createElement("div");
        identidad.className = "sala-identidad";

        const nombre = document.createElement("h3");
        nombre.className = "sala-nombre";
        nombre.textContent = datos.tipo;

        // El contador solo aporta información cuando hay más de una sala del tipo
        if (datos.cantidad > 1) {
            const cantidad = document.createElement("span");
            cantidad.className = "sala-cantidad";
            cantidad.textContent = datos.cantidad + " salas";
            nombre.appendChild(cantidad);
        }

        const descripcion = document.createElement("p");
        descripcion.className = "sala-descripcion";
        descripcion.textContent = datos.descripcion;

        identidad.append(nombre, descripcion);

        const tarifas = document.createElement("div");
        tarifas.className = "sala-tarifas";

        [
            ["Butaca aleatoria", datos.precioAleatorio],
            ["Butaca elegida", datos.precioElegido]
        ].forEach(([etiqueta, valor]) => {
            const tarifa = document.createElement("div");
            tarifa.className = "sala-tarifa";

            const etiquetaCampo = document.createElement("span");
            etiquetaCampo.className = "sala-tarifa-etiqueta";
            etiquetaCampo.textContent = etiqueta;

            const importe = document.createElement("strong");
            importe.className = "sala-precio";
            importe.textContent = precio(valor);

            tarifa.append(etiquetaCampo, importe);
            tarifas.appendChild(tarifa);
        });

        fila.append(identidad, tarifas);
        panel.appendChild(fila);
    });

    listaSalas.appendChild(panel);
}

// ---------- Sesiones ----------

const ZONA_HORARIA_CINE = "Europe/Madrid";
const formatoClaveFecha = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA_HORARIA_CINE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
});
const formatoDiaSesion = new Intl.DateTimeFormat("es-ES", {
    timeZone: ZONA_HORARIA_CINE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});

// Convierte las fechas del backend (fecha suelta o ISO con zona horaria) en un Date.
function parsearFechaSesion(valor) {
    if (valor === null || valor === undefined || valor === "") return null;

    const texto = String(valor);
    if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
        const [anio, mes, dia] = texto.split("-").map(Number);
        return new Date(Date.UTC(anio, mes - 1, dia, 12));
    }

    const fecha = new Date(texto);
    return Number.isNaN(fecha.getTime()) ? null : fecha;
}

// Clave estable YYYY-MM-DD en la zona horaria del cine.
function claveFechaSesion(valor) {
    const fecha = parsearFechaSesion(valor);
    if (!fecha) return "";

    const partes = formatoClaveFecha.formatToParts(fecha);
    const parte = tipo => (partes.find(p => p.type === tipo) || {}).value || "";
    return `${parte("year")}-${parte("month")}-${parte("day")}`;
}

function formatearDiaSesion(clave) {
    const fecha = parsearFechaSesion(clave);
    if (!fecha) return "Fecha por confirmar";

    const texto = formatoDiaSesion.format(fecha);
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}

const formatoDiaCorto = new Intl.DateTimeFormat("es-ES", {
    timeZone: ZONA_HORARIA_CINE,
    weekday: "short",
    day: "numeric",
    month: "short"
});

// "Mié 16 dic" para las pestañas de día
function formatearDiaCorto(clave) {
    const fecha = parsearFechaSesion(clave);
    if (!fecha) return "Sin fecha";

    const texto = formatoDiaCorto.format(fecha).replace(/\./g, "");
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function formatearHoraSesion(valor) {
    if (!valor) return "--:--";

    const coincidencia = String(valor).match(/(\d{1,2}):(\d{2})/);
    if (!coincidencia) return String(valor);
    return coincidencia[1].padStart(2, "0") + ":" + coincidencia[2];
}

// Texto sin mayúsculas ni tildes para que "tiburon" encuentre "Tiburón".
function normalizarBusqueda(texto) {
    return String(texto)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

// Tarjeta compacta de una sesión: cartel, hora, sala, duración y aforo
function crearTarjetaSesion(sesion) {
    const tarjeta = document.createElement("article");
    tarjeta.className = "sesion-card";

    const imagen = document.createElement("img");
    imagen.className = "sesion-img";
    imagen.src = sesion.imagen || "imagenes/Logo.png";
    imagen.alt = "Cartel de " + sesion.pelicula;
    imagen.loading = "lazy";
    imagen.decoding = "async";
    imagen.addEventListener("error", () => {
        imagen.src = "imagenes/Logo.png";
    }, { once: true });

    const info = document.createElement("div");
    info.className = "sesion-info";

    const fila = document.createElement("div");
    fila.className = "sesion-fila";

    const hora = document.createElement("span");
    hora.className = "sesion-hora";
    hora.textContent = sesion.hora;

    const sala = document.createElement("span");
    sala.className = "sesion-sala";
    sala.textContent = sesion.sala;

    fila.append(hora, sala);

    const pelicula = document.createElement("h3");
    pelicula.className = "sesion-pelicula";
    pelicula.textContent = sesion.pelicula;

    const detalle = document.createElement("div");
    detalle.className = "sesion-detalle";

    if (sesion.duracion) {
        const duracion = document.createElement("span");
        duracion.className = "sesion-duracion";
        duracion.textContent = sesion.duracion;
        detalle.appendChild(duracion);
    }

    const plazas = document.createElement("span");
    if (sesion.total !== null) {
        plazas.className = "sesion-plazas " + (sesion.libres <= 10 ? "reservadas" : "libres");
        plazas.textContent = sesion.libres + " libres";
    } else {
        plazas.className = "sesion-plazas";
        plazas.textContent = "Aforo no disponible";
    }
    detalle.appendChild(plazas);

    info.append(fila, pelicula, detalle);

    if (sesion.total !== null) {
        const barra = document.createElement("div");
        barra.className = "sesion-barra";
        const relleno = document.createElement("span");
        const porcentaje = sesion.total > 0 ? (sesion.reservadas / sesion.total) * 100 : 0;
        relleno.style.width = porcentaje + "%";
        barra.appendChild(relleno);
        info.appendChild(barra);
    }

    tarjeta.append(imagen, info);
    return tarjeta;
}

// Muestra todas las sesiones agrupadas por día con cartel, hora, sala y aforo.
async function MostrarSesiones() {
    const lista = document.getElementById("lista-sesiones");
    if (!lista) return;

    lista.textContent = "";

    try {
        const respuesta = await fetch("http://localhost:8080/api/sesiones/");
        if (!respuesta.ok) throw new Error("Error " + respuesta.status);

        const sesiones = await respuesta.json();
        if (!Array.isArray(sesiones) || sesiones.length === 0) {
            const vacio = document.createElement("p");
            vacio.className = "sesiones-vacio";
            vacio.textContent = "No hay sesiones programadas por ahora.";
            lista.appendChild(vacio);
            return;
        }

        // Carteles y duración de cada película
        let peliculas = [];
        try {
            const respuestaPeliculas = await fetch("http://localhost:8080/api/Peliculas");
            if (respuestaPeliculas.ok) peliculas = await respuestaPeliculas.json();
        } catch (_) {
            // Si falla, el listado se muestra igualmente sin cartel
        }

        const peliculasPorNombre = new Map(
            (Array.isArray(peliculas) ? peliculas : []).map(p => [p.nombre, p])
        );

        // Aforo de cada sesión: butacas totales, reservadas y libres
        const sesionesConDetalle = await Promise.all(sesiones.map(async sesion => {
            const pelicula = peliculasPorNombre.get(sesion.nombre_pelicula) || {};
            let total = null;
            let reservadas = null;
            let libres = null;

            try {
                const respButacas = await fetch("http://localhost:8080/api/getButacasFromSesion/" + sesion.id);
                if (respButacas.ok) {
                    const butacas = await respButacas.json();
                    if (Array.isArray(butacas)) {
                        total = butacas.length;
                        reservadas = butacas.filter(b => String(b.estado).toUpperCase() === "OCUPADA").length;
                        libres = total - reservadas;
                    }
                }
            } catch (_) {
                // La sesión se muestra sin datos de aforo
            }

            return {
                clave: claveFechaSesion(sesion.fecha),
                hora: formatearHoraSesion(sesion.hora),
                pelicula: sesion.nombre_pelicula || "Película",
                sala: sesion.tipo_sala || "Sala",
                imagen: pelicula.imagen || "",
                duracion: formatearDuracion(pelicula.duracion_min),
                total,
                reservadas,
                libres
            };
        }));

        const grupos = new Map();
        sesionesConDetalle.forEach(sesion => {
            if (!grupos.has(sesion.clave)) grupos.set(sesion.clave, []);
            grupos.get(sesion.clave).push(sesion);
        });

        const fechas = [...grupos.keys()].sort((a, b) => {
            if (!a) return 1;
            if (!b) return -1;
            return a.localeCompare(b);
        });

        // La cartelera solo muestra los días de hoy en adelante. Si la base de
        // datos no tiene sesiones futuras, se enseña el histórico completo para
        // que la sección no aparezca vacía.
        const hoy = claveFechaSesion(new Date());
        const fechasFuturas = fechas.filter(clave => clave && clave >= hoy);
        const fechasVisibles = fechasFuturas.length > 0 ? fechasFuturas : fechas;

        // ---- Barra de días, buscador y rejilla compacta ----
        const tarjetasPorDia = new Map();
        const barraDias = document.createElement("div");
        barraDias.className = "sesiones-dias";
        barraDias.setAttribute("role", "tablist");
        barraDias.setAttribute("aria-label", "Días con sesiones");

        const barraInfo = document.createElement("div");
        barraInfo.className = "sesiones-barra";

        const fechaActiva = document.createElement("p");
        fechaActiva.className = "sesiones-dia-activo";

        const buscador = document.createElement("input");
        buscador.type = "search";
        buscador.className = "sesiones-buscar";
        buscador.placeholder = "Buscar película o sala...";
        buscador.setAttribute("aria-label", "Buscar sesiones del día seleccionado");

        const buscadorCaja = document.createElement("div");
        buscadorCaja.className = "sesiones-buscador";
        buscadorCaja.appendChild(buscador);
        barraInfo.append(fechaActiva, buscadorCaja);

        const rejilla = document.createElement("div");
        rejilla.className = "sesiones-grid";
        rejilla.setAttribute("role", "tabpanel");

        const sinResultados = document.createElement("p");
        sinResultados.className = "sesiones-sin-resultados";
        sinResultados.textContent = "No hay sesiones que coincidan con la búsqueda.";
        sinResultados.hidden = true;

        // Una tarjeta por sesión: se construye una sola vez y se reutiliza
        fechasVisibles.forEach(clave => {
            const ordenadas = grupos.get(clave).sort((a, b) => a.hora.localeCompare(b.hora));
            tarjetasPorDia.set(clave, ordenadas.map(crearTarjetaSesion));
        });

        let diaActual = null;

        function aplicarFiltro() {
            const termino = normalizarBusqueda(buscador.value);
            let visibles = 0;

            (tarjetasPorDia.get(diaActual) || []).forEach(tarjeta => {
                const coincide = !termino || normalizarBusqueda(tarjeta.textContent).includes(termino);
                tarjeta.hidden = !coincide;
                if (coincide) visibles++;
            });

            sinResultados.hidden = visibles > 0;
        }

        const pestanas = fechasVisibles.map(clave => {
            const boton = document.createElement("button");
            boton.type = "button";
            boton.className = "dia-tab";
            boton.setAttribute("role", "tab");
            boton.dataset.clave = clave;

            const texto = document.createElement("span");
            texto.textContent = !clave ? "Sin fecha"
                : (clave === claveFechaSesion(new Date()) ? "Hoy" : formatearDiaCorto(clave));

            const cuenta = document.createElement("span");
            cuenta.className = "dia-tab-cantidad";
            cuenta.textContent = String((tarjetasPorDia.get(clave) || []).length);

            boton.append(texto, cuenta);
            boton.addEventListener("click", () => seleccionarDia(clave));
            barraDias.appendChild(boton);
            return boton;
        });

        function seleccionarDia(clave) {
            diaActual = clave;

            pestanas.forEach(boton => {
                const activo = boton.dataset.clave === clave;
                boton.setAttribute("aria-selected", String(activo));
                boton.tabIndex = activo ? 0 : -1;
            });

            // Centra la pestaña activa dentro de la tira de días, sin mover la página
            const activa = pestanas.find(boton => boton.dataset.clave === clave);
            if (activa) {
                barraDias.scrollLeft =
                    activa.offsetLeft - (barraDias.clientWidth - activa.offsetWidth) / 2;
            }

            fechaActiva.textContent = clave ? formatearDiaSesion(clave) : "Fecha por confirmar";
            rejilla.textContent = "";
            rejilla.append(...(tarjetasPorDia.get(clave) || []));
            buscador.value = "";
            aplicarFiltro();
        }

        buscador.addEventListener("input", aplicarFiltro);

        // Flechas izquierda/derecha para cambiar de día con el teclado
        barraDias.addEventListener("keydown", evento => {
            if (evento.key !== "ArrowRight" && evento.key !== "ArrowLeft") return;

            const indice = pestanas.indexOf(document.activeElement);
            if (indice === -1) return;

            evento.preventDefault();
            const paso = evento.key === "ArrowRight" ? 1 : -1;
            const siguiente = pestanas[(indice + paso + pestanas.length) % pestanas.length];
            siguiente.focus();
            seleccionarDia(siguiente.dataset.clave);
        });

        lista.append(barraDias, barraInfo, rejilla, sinResultados);

        // Si hoy tiene sesiones se abre ese día; si no, el siguiente con cartelera
        const diaInicial = fechasVisibles.includes(hoy)
            ? hoy
            : (fechasVisibles.find(clave => clave && clave >= hoy) ?? fechasVisibles[0]);
        seleccionarDia(diaInicial ?? null);
    } catch (error) {
        const vacio = document.createElement("p");
        vacio.className = "sesiones-vacio";
        vacio.textContent = "No se pudieron cargar las sesiones. Comprueba que el servidor esté arrancado.";
        lista.appendChild(vacio);
    }
}

MostrarSalas();
MostrarSesiones();
// Devuelve un motivo claro cuando el registro falla
function motivoErrorCrearUsuario(respuesta, datos) {
    const mensajeBackend = datos && (datos.mensaje || datos.message || datos.error);
    if (mensajeBackend && mensajeBackend !== "Internal Server Error") {
        return mensajeBackend;
    }

    switch (respuesta.status) {
        case 400:
            return "Los datos del registro no son válidos. Revisa el nombre, el email y la contraseña.";
        case 404:
            return "El servidor no tiene disponible el servicio de registro de usuarios.";
        case 409:
            return "Ese email ya está registrado o los datos entran en conflicto con otro usuario.";
        case 500:
            return "El servidor no pudo guardar el usuario. Puede que el email ya esté registrado.";
        default:
            return "No se pudo crear el usuario (error " + respuesta.status + ").";
    }
}

// Funcion para crear los usuarios en la bdd
async function crearUsuario() {
    const boton = document.getElementById("btn-crear-cuenta");
    // Evita enviar dos registros si se hace doble clic o se pulsa Enter varias veces
    if (boton && boton.disabled) return;

    const nombre = document.getElementById("reg-nombre").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const passwd = document.getElementById("reg-passwd").value;

    if (!nombre || !email || !passwd) {
        pushNotifyError("Error", "Por favor, complete todos los campos");
        return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        pushNotifyError("Error", "El email no tiene un formato válido");
        return;
    }
    if (passwd.length < 6) {
        pushNotifyError("Error", "La contraseña debe tener al menos 6 caracteres");
        return;
    }

    const usuario = { nombre, email, passwd };

    if (boton) {
        boton.disabled = true;
        boton.textContent = "Creando cuenta...";
    }

    try {
        const respuesta = await fetch("http://localhost:8080/api/crearUsuario", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(usuario)
        });

        let datos = null;
        try {
            datos = await respuesta.json();
        } catch (_) {
            // La respuesta no trae JSON; se usa el mensaje genérico
        }

        if (!respuesta.ok) {
            throw new Error(motivoErrorCrearUsuario(respuesta, datos));
        }

        PushNotify("Creación de Usuario", "Usuario creado correctamente");

        document.getElementById("form-registro").reset();
        document.getElementById("login-email").value = email;
        mostrarLogin();
    } catch (error) {
        const mensaje = error instanceof TypeError
            ? "No se pudo conectar con el servidor. Comprueba que el backend esté arrancado."
            : (error.message || "No se pudo crear el usuario.");
        pushNotifyError("Error al crear el usuario", mensaje);
    } finally {
        if (boton) {
            boton.disabled = false;
            boton.textContent = "Crear cuenta";
        }
    }
}

// Funcion para obtener el nombre del usuario en el que inicias sesión
async function getNombre(email) {
    const respuesta = await fetch("http://localhost:8080/api/getnombre/"+email);
    if (!respuesta.ok) {
        throw new Error("Error " + respuesta.status);
    } else {
        const nombre = await respuesta.text();
        return nombre;
    }   
}

// Funcion para obtener el rol de un usuario
async function getRolEmail(email) {
    const respuesta = await fetch("http://localhost:8080/api/getrol/"+email);
    if (!respuesta.ok) {
        throw new Error("Error " + respuesta.status);
    } else {
        try {
        const nombre = await respuesta.json();
        return nombre;
        } catch (error) {
            console.log(error);
        }
    }   
}

async function getLogin() {
    const nombre = document.getElementById("user-nombre").textContent
    if (nombre !== "") {
        const respuesta = await fetch("http://localhost:8080/api/getrol2/"+nombre);
        if (!respuesta.ok) {
            throw new Error("Error " + respuesta.status);
        } else {
            try {
            const nombre = await respuesta.json();
                return true;
            } catch (error) {
                console.log(error);
            }
        }   
    } else {
        pushNotifyError("Error", "No has iniciado sesion")
        return false;
    }
}
async function getRolLogin() {
    const nombre = document.getElementById("user-nombre").textContent
    if (nombre !== "") {
        const respuesta = await fetch("http://localhost:8080/api/getrol2/"+nombre);
        if (!respuesta.ok) {
            throw new Error("Error " + respuesta.status);
        } else {
            try {
                const rol = await respuesta.json();
                return rol;
            } catch (error) {
                console.log(error);
            }
        }   
    } else {
        cerrarEvento();
        abrirLogin();
        pushNotifyError("Error", "No has iniciado sesion")
        return false;
    }
}


// Funcion para verificar si el usuario ha sido creado
async function verificarUsuario(nombre, email) {
    const url = `http://localhost:8080/api/contuser/${nombre}/${email}`;
    const respuesta = await fetch(url);
    
    if (!respuesta.ok) {
        throw new Error("Error " + respuesta.status);
    }
    
    const textoBruto = await respuesta.text();
    // Limpiamos espacios o saltos de línea por si acaso
    const existe = textoBruto.trim(); 

    // Aceptamos tanto "1" como 1 por seguridad
    return existe === "1" || existe === 1;
}
// Funcion para iniciar sesión
let sesion = false;
async function iniciarSesion() {
    const email = document.getElementById("login-email").value;
    const passwd = document.getElementById("login-passwd").value;
    const respuesta = await fetch("http://localhost:8080/api/login/"+email+"/"+passwd)
    if (!respuesta.ok) {
        throw new Error("Error " + respuesta.status);
    } else {
        if(await respuesta.json()) {
            const rol = await getRolEmail(email)
            if (rol == "ADMIN") {
                document.getElementById("admin-pannel").removeAttribute("hidden");
                sesion = true;
            } else {
                document.getElementById("modal-admin").remove();
                sesion = true;
            }
            nombre.style.display = "inline-block";
            btntickets.style.display = "inline-flex";
            const nombreUsuario = (await getNombre(email)) + "";
            nombre.textContent = nombreUsuario;
            nombre.title = nombreUsuario;
            button_loggin.style.display = "none";
            cerrarLogin();
            ajustarAlturaHeader();
        } else {
            pushNotifyError("Error", "No existe ningun usuario con esas credenciales")
        }
    }
}

async function getImagen(nombre) {
    const url = `http://localhost:8080/api/getImage/${nombre}`;
    const respuesta = await fetch(url);
    if (!respuesta.ok) {
        throw new Error("Error " + respuesta.status);
    }
    try {
        const imagen = await respuesta.text();
        return imagen;
    } catch (error) {
        console.log("error");
    }
}

// Muestra una fecha/hora de sesión en formato dd/mm/aaaa hh:mm
function fechaSesion(valor) {
    if (!valor) return "";
    return String(valor).replace("T", " ").trim().split(/\s+/)[0] || "";
}

function horaSesion(valor) {
    if (!valor) return "";
    const partes = String(valor).replace("T", " ").trim().split(/\s+/);
    return (partes[1] || "").slice(0, 5);
}

function formatearFechaSesion(valor) {
    const fecha = fechaSesion(valor);
    const partes = fecha.split("-");
    if (partes.length !== 3) return fecha;
    const [anio, mes, dia] = partes;
    return `${dia}/${mes}/${anio}`;
}

function formatearFechaHoraSesion(valor) {
    const fecha = formatearFechaSesion(valor);
    const hora = horaSesion(valor);
    return `${fecha}${hora ? " " + hora : ""}`;
}

function etiquetaSesion(sesion) {
    return `${formatearFechaHoraSesion(sesion.fecha_hora)} · ${sesion.tipo}`;
}

// Funcion para crear cada ticket de compra
async function creteTicket(nombre) {
    if (sesion) {
        // Solo se puede comprar para una pelicula a la vez
        const peliEnCarrito = document.querySelector(".PreTicketNombre");
        if (peliEnCarrito && peliEnCarrito.textContent !== nombre) {
            const resultado = await Swal.fire({
                title: "Ya tienes otra película",
                text: "Tu carrito tiene entradas de \"" + peliEnCarrito.textContent + "\". ¿Quieres borrarlas y comprar para \"" + nombre + "\"?",
                icon: "question",
                showCancelButton: true,
                confirmButtonText: "Sí, cambiar",
                cancelButtonText: "No, mantener",
                background: "#1e293b",
                color: "#cbd5e1",
                confirmButtonColor: "#f97316",
                cancelButtonColor: "#475569"
            });
            if (!resultado.isConfirmed) {
                return;
            }
            borrarCarro();
        }

        // La ventana de la pelicula se cierra al comprar
        cerrarEvento();

        if (document.querySelector(".carrito").hidden === true) {
            abrirCarrito();
        } 

        const PreTicket = document.createElement("div");
        PreTicket.className = "PreTicket";
            const Objeto = document.createElement("div");
            Objeto.className = "Object";
                const img = document.createElement("img");
                img.src = await getImagen(nombre);
                img.className="imgPreTicket";
                const info = document.createElement("div");
                info.className="info";
                    const PreTicketNombre = document.createElement("p");
                    PreTicketNombre.className = "PreTicketNombre";
                    PreTicketNombre.textContent=nombre;
                    const PreTicketSala = document.createElement("p");
                    PreTicketSala.className = "PreTicketSala";
                info.append(PreTicketNombre, PreTicketSala);
                const id = await getIdPeli(nombre);
                const arraySesiones = (await getSesionesPeli(id)) || [];

                if (arraySesiones.length === 0) {
                    pushNotifyError("Sin sesiones", "No hay sesiones disponibles para esta película");
                    PreTicket.remove();
                    if (document.querySelectorAll(".PreTicket").length === 0) {
                        ocultarCarrito();
                    }
                    return;
                }

                // Ordena las sesiones por fecha y hora
                arraySesiones.sort((a, b) => String(a.fecha_hora).localeCompare(String(b.fecha_hora)));

                const sesionSelectores = document.createElement("div");
                sesionSelectores.className = "sesionSelectores";

                const crearCampoSeleccion = (texto, clase) => {
                    const campo = document.createElement("div");
                    campo.className = "campoSeleccion";
                    const label = document.createElement("label");
                    label.textContent = texto;
                    const selector = document.createElement("select");
                    selector.className = "selectSesion " + clase;
                    selector.setAttribute("aria-label", texto);
                    campo.append(label, selector);
                    sesionSelectores.appendChild(campo);
                    return selector;
                };

                const selectSala = crearCampoSeleccion("Sala", "selectSala");
                const selectFecha = crearCampoSeleccion("Fecha", "selectFecha");
                const selectHora = crearCampoSeleccion("Hora", "selectHora");

                const cantidadTicket = document.createElement("p");
                cantidadTicket.className="cantidadTicket";
                let numero = 1;
                cantidadTicket.textContent=numero;

                let maxCantidad = 170;
                let peticionMaxCantidad = 0;

                const actualizarResumenSesion = () => {
                    const opcionHora = selectHora.selectedOptions[0];
                    if (!opcionHora) {
                        PreTicketSala.textContent = "Sin sesiones disponibles";
                        delete PreTicketSala.dataset.sesionId;
                        return;
                    }
                    const partes = [];
                    if (selectSala.selectedOptions[0]) partes.push(selectSala.selectedOptions[0].textContent);
                    if (selectFecha.selectedOptions[0]) partes.push(selectFecha.selectedOptions[0].textContent);
                    partes.push(opcionHora.textContent);
                    PreTicketSala.textContent = partes.join(" · ");
                    PreTicketSala.dataset.sesionId = opcionHora.dataset.sesionId;
                };

                // Cantidad maxima = butacas libres de la sesion seleccionada
                const actualizarMaxCantidad = async () => {
                    const opcionHora = selectHora.selectedOptions[0];
                    if (!opcionHora) {
                        maxCantidad = 1;
                        numero = 1;
                        cantidadTicket.textContent = numero;
                        return;
                    }
                    const peticion = ++peticionMaxCantidad;
                    const libres = await contarLibres(opcionHora.dataset.sesionId);
                    // Ignora respuestas antiguas si el usuario cambió rápido de sesión
                    if (peticion !== peticionMaxCantidad) return;
                    maxCantidad = libres > 0 ? libres : 1;
                    if (numero > maxCantidad) {
                        numero = maxCantidad;
                        cantidadTicket.textContent = numero;
                    }
                };

                const rellenarHoras = () => {
                    const sesiones = arraySesiones.filter(s =>
                        String(s.sala_id) === String(selectSala.value) &&
                        fechaSesion(s.fecha_hora) === selectFecha.value
                    );
                    selectHora.textContent = "";
                    sesiones.forEach(sesion => {
                        const opcion = document.createElement("option");
                        opcion.value = sesion.sesion_id;
                        opcion.textContent = horaSesion(sesion.fecha_hora);
                        opcion.dataset.sesionId = sesion.sesion_id;
                        opcion.dataset.aleatoria = sesion.precio_aleatorio;
                        opcion.dataset.elegida = sesion.precio_elegido;
                        selectHora.appendChild(opcion);
                    });
                    actualizarResumenSesion();
                };

                const rellenarFechas = () => {
                    const fechaAnterior = selectFecha.value;
                    const fechas = [...new Set(
                        arraySesiones
                            .filter(s => String(s.sala_id) === String(selectSala.value))
                            .map(s => fechaSesion(s.fecha_hora))
                    )].sort();

                    selectFecha.textContent = "";
                    fechas.forEach(fecha => {
                        const opcion = document.createElement("option");
                        opcion.value = fecha;
                        opcion.textContent = formatearFechaSesion(fecha);
                        selectFecha.appendChild(opcion);
                    });
                    if (fechas.includes(fechaAnterior)) selectFecha.value = fechaAnterior;
                    rellenarHoras();
                };

                const rellenarSalas = () => {
                    const salas = [];
                    const vistas = new Set();
                    arraySesiones.forEach(sesion => {
                        const salaId = String(sesion.sala_id);
                        if (!vistas.has(salaId)) {
                            vistas.add(salaId);
                            salas.push(sesion);
                        }
                    });
                    salas.sort((a, b) => Number(a.sala_id) - Number(b.sala_id));

                    const salaAnterior = selectSala.value;
                    selectSala.textContent = "";
                    salas.forEach(sesion => {
                        const opcion = document.createElement("option");
                        opcion.value = sesion.sala_id;
                        opcion.textContent = `${sesion.sala || "Sala " + sesion.sala_id} · ${sesion.tipo}`;
                        selectSala.appendChild(opcion);
                    });
                    if (salas.some(s => String(s.sala_id) === String(salaAnterior))) {
                        selectSala.value = salaAnterior;
                    }
                    rellenarFechas();
                };

                selectSala.addEventListener("change", async () => {
                    rellenarFechas();
                    await actualizarMaxCantidad();
                    actualizarTotal();
                });
                selectFecha.addEventListener("change", async () => {
                    rellenarHoras();
                    await actualizarMaxCantidad();
                    actualizarTotal();
                });
                selectHora.addEventListener("change", async () => {
                    actualizarResumenSesion();
                    await actualizarMaxCantidad();
                    actualizarTotal();
                });

                rellenarSalas();
                await actualizarMaxCantidad();
                const PreTicketInputs = document.createElement("div");
                PreTicketInputs.className = "PreTicketInputs";
                const Mas = document.createElement("button");
                Mas.className="Mas";
                Mas.textContent="+";
                Mas.addEventListener("click", () => {
                    if (numero < maxCantidad) {
                        numero++;
                        cantidadTicket.textContent = numero;
                        actualizarTotal();
                    } else {
                        numero = maxCantidad;
                        cantidadTicket.textContent = numero;
                        pushNotifyError("Limite alcanzado", "No puedes reservar mas butacas que las que quedan libres en la sala")
                    }
                });
                const Menos = document.createElement("button");
                Menos.className="Menos";
                Menos.textContent="-"


                Menos.addEventListener("click", () => {
                    if (numero-1 == 0) {
                        PreTicket.remove();
                        // Si era la ultima entrada, se cierra el carrito
                        if (document.querySelectorAll(".PreTicket").length === 0) {
                            ocultarCarrito();
                        }
                    }
                    if (numero > 0) {
                        numero--;
                        cantidadTicket.textContent = numero;
                    }
                    actualizarTotal();
                });

                // Selector de tipo de butaca (los valores coinciden con el enum de la tabla ticket)
                const tipoButaca = document.createElement("select");
                tipoButaca.className = "tipoButaca";
                ["Aleatoria", "Elegida"].forEach(valor => {
                    const opcion = document.createElement("option");
                    opcion.value = valor;
                    opcion.textContent = valor;
                    tipoButaca.appendChild(opcion);
                });
                tipoButaca.addEventListener("change", actualizarTotal);

                PreTicketInputs.append(Menos, cantidadTicket, Mas, tipoButaca);
            Objeto.append(img, info, sesionSelectores, PreTicketInputs)
        PreTicket.appendChild(Objeto)
        const lista = document.querySelector(".carrito-lista");
        lista.appendChild(PreTicket);
        actualizarTotal();
    } else {
        cerrarEvento();
        abrirLogin();
        pushNotifyError("Error", "No has iniciado sesión");
    }

}

async function getIdPeli(nombre) {
    const respuesta = await fetch("http://localhost:8080/api/getidpeli/"+nombre);
    if (!respuesta.ok) {
        console.log(new Error("Error: " + respuesta.status));
    }
    try {
        return await respuesta.text();
    } catch (error) {
        console.log(error)
    }
}

async function getSesionesPeli(id) {
    const respuesta = await fetch("http://localhost:8080/api/getsesiones/"+id);
    if (!respuesta.ok) {
        return console.log("Error: " + respuesta.status)
    }
    try {
        return await respuesta.json()
    } catch (error) {
        console.log(error)
    }
}

function borrarCarro() {
    document.querySelectorAll(".PreTicket").forEach(e => e.remove());
    actualizarTotal();
}

// Suma de todas las entradas del carrito: cantidad x precio (segun sala y tipo de butaca)
function actualizarTotal() {
    let total = 0;
    document.querySelectorAll(".PreTicket").forEach(ticket => {
        const sesionElegida = ticket.querySelector(".selectHora").selectedOptions[0];
        if (!sesionElegida) return;
        const tipo = ticket.querySelector(".tipoButaca").value;
        const precio = tipo === "Aleatoria" ? sesionElegida.dataset.aleatoria : sesionElegida.dataset.elegida;
        const cantidad = Number(ticket.querySelector(".cantidadTicket").textContent);
        total += Number(precio) * cantidad;
    });
    const cajaTotal = document.querySelector(".precioTotalCarrito p");
    cajaTotal.textContent = "";
    const etiquetaTotal = document.createElement("span");
    etiquetaTotal.textContent = "Total";
    const importeTotal = document.createElement("span");
    importeTotal.className = "total-importe";
    importeTotal.textContent = total.toFixed(2).replace(".", ",") + " €";
    cajaTotal.append(etiquetaTotal, importeTotal);
}

async function crearLineasButacas(sesionId) {
    const butacas_lista = document.querySelector(".lista_butacas");
    butacas_lista.textContent = "";

    const respuesta = await fetch("http://localhost:8080/api/getButacasFromSesion/" + sesionId);
    if (!respuesta.ok) {
        throw new Error("Error " + respuesta.status);
    }
    const butacas = await respuesta.json();

    // Agrupar por fila
    const porFila = {};
    for (let i = 1; i <= 12; i++) porFila[i] = [];
    butacas.forEach(b => {
        if (!porFila[b.fila]) porFila[b.fila] = [];
        porFila[b.fila].push(b);
    });

    for (let i = 1; i <= 12; i++) {
        const linea = document.createElement("div");
        linea.className = "butaca_linea";

        porFila[i].sort((a,b) => a.numero_butaca - b.numero_butaca).forEach(butca => {
            const butaca = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            butaca.setAttribute("width", "22");
            butaca.setAttribute("height", "22");
            butaca.setAttribute("viewBox", "0 0 22 22");
            butaca.dataset.id = butca.id;

            for (let k = 1; k <= 5; k++) {
                const rectangulo = document.createElementNS("http://www.w3.org/2000/svg", "rect");
                if (k === 1) {
                    rectangulo.setAttribute("x", "3"); rectangulo.setAttribute("y", "1");
                    rectangulo.setAttribute("width", "16"); rectangulo.setAttribute("height", "12");
                    rectangulo.setAttribute("rx", "4"); rectangulo.setAttribute("fill", "#cbd5e1");
                    rectangulo.setAttribute("stroke", "#475569"); rectangulo.setAttribute("stroke-width", "1");
                }
                if (k === 2) {
                    rectangulo.setAttribute("x", "6"); rectangulo.setAttribute("y", "3");
                    rectangulo.setAttribute("width", "10"); rectangulo.setAttribute("height", "6");
                    rectangulo.setAttribute("rx", "2"); rectangulo.setAttribute("fill", "#e2e8f0");
                }
                if (k === 3) {
                    rectangulo.setAttribute("x", "4"); rectangulo.setAttribute("y", "12");
                    rectangulo.setAttribute("width", "14"); rectangulo.setAttribute("height", "8");
                    rectangulo.setAttribute("rx", "3"); rectangulo.setAttribute("fill", "#94a3b8");
                    rectangulo.setAttribute("stroke", "#475569"); rectangulo.setAttribute("stroke-width", "1");
                }
                if (k === 4) {
                    rectangulo.setAttribute("x", "1"); rectangulo.setAttribute("y", "9");
                    rectangulo.setAttribute("width", "4"); rectangulo.setAttribute("height", "11");
                    rectangulo.setAttribute("rx", "2"); rectangulo.setAttribute("fill", "#64748b");
                    rectangulo.setAttribute("stroke", "#334155"); rectangulo.setAttribute("stroke-width", "1");
                }
                if (k === 5) {
                    rectangulo.setAttribute("x", "17"); rectangulo.setAttribute("y", "9");
                    rectangulo.setAttribute("width", "4"); rectangulo.setAttribute("height", "11");
                    rectangulo.setAttribute("rx", "2"); rectangulo.setAttribute("fill", "#64748b");
                    rectangulo.setAttribute("stroke", "#334155"); rectangulo.setAttribute("stroke-width", "1");
                }
                butaca.appendChild(rectangulo);
            }

            if (butca.estado === "OCUPADA") {
                butaca.setAttribute("data-nodisponible", "true");
                // marcar en rojo
                butaca.querySelectorAll("rect").forEach(r => r.setAttribute("fill", "#ef4444"));
            } else {
                butaca.style.cursor = "pointer";
                butaca.addEventListener("click", () => {
                    const id = Number(butca.id);
                    if (asientosSeleccionados.has(id)) {
                        asientosSeleccionados.delete(id);
                        // El color lo controla el CSS a partir de este atributo:
                        // al quitarlo, la butaca recupera exactamente sus colores originales.
                        butaca.removeAttribute("data-seleccionada");
                    } else {
                        if (asientosSeleccionados.size >= maxAsientosSeleccion) {
                            pushNotifyError("Limite", "Ya has seleccionado " + maxAsientosSeleccion + " butacas");
                            return;
                        }
                        asientosSeleccionados.add(id);
                        butaca.setAttribute("data-seleccionada", "true");
                    }
                });
            }
            linea.appendChild(butaca);
        });

        butacas_lista.appendChild(linea);
    }
}

// Variables globales de seleccion de butacas
const asientosSeleccionados = new Set();
let maxAsientosSeleccion = 1;

async function abrirButacas() {
    const modalButaca = document.getElementById("modal-butacas");

    document.querySelectorAll(".butaca_linea").forEach(linea => {
        linea.remove();
    });

    asientosSeleccionados.clear();

    const login = await getLogin();
    if (login) {
        const sesionId = document.querySelector(".PreTicketSala").dataset.sesionId;
        const cantidad = Number(document.querySelector(".cantidadTicket").textContent);
        maxAsientosSeleccion = cantidad > 0 ? cantidad : 1;
        await crearLineasButacas(sesionId);
        modalButaca.hidden = false;
    }
}

// Obtiene la id y tipo de las salas en las que se reproduce la pelicula
async function getIdAndTipoSala() {
    const nombrePeli = document.querySelector(".PreTicketNombre").textContent;
    const respuesta = await fetch("http://localhost:8080/api/getIdSesion/" + encodeURIComponent(nombrePeli));
    if (!respuesta.ok) {
        throw new Error("Error " + respuesta.status);
    }
    const datos = await respuesta.json();
    return datos;
}

async function getidSala() {
    const array = await getIdAndTipoSala();
    const sesionId = document.querySelector(".PreTicketSala").dataset.sesionId;

    const sala = array.find(s => String(s.sesion_id) === String(sesionId));
    if (!sala) {
        console.warn("No se encontró la sesión:", sesionId);
        return null;
    }
    console.log("Encontrado, la sala es: " + sala.sala_id + " | " + sala.tipo);
    return sala.sala_id;
}

async function contarLibres(sesionId) {
    const resp = await fetch("http://localhost:8080/api/getButacasFromSesion/" + sesionId);
    if (!resp.ok) return 0;
    const butacas = await resp.json();
    return butacas.filter(b => b.estado === "LIBRE").length;
}

async function procesarPago() {
    const tipoButaca = document.querySelector(".tipoButaca").value;
    const sesionId = document.querySelector(".PreTicketSala").dataset.sesionId;
    const cantidad = Number(document.querySelector(".cantidadTicket").textContent);

    // Validar cantidad <= libres
    const libres = await contarLibres(sesionId);
    if (cantidad > libres) {
        pushNotifyError("Sin butacas", "Solo quedan " + libres + " butacas libres");
        return;
    }

    if (tipoButaca === "Elegida") {
        abrirButacas();
    } else {
        // Aleatoria: compra directa
        await comprarEntradas(sesionId, "Aleatoria", cantidad, []);
    }
}

async function confirmarCompraButacas() {
    const sesionId = document.querySelector(".PreTicketSala").dataset.sesionId;
    const cantidad = Number(document.querySelector(".cantidadTicket").textContent);
    if (asientosSeleccionados.size !== cantidad) {
        pushNotifyError("Seleccion incompleta", "Debes seleccionar " + cantidad + " butacas");
        return;
    }
    const ok = await comprarEntradas(sesionId, "Elegida", cantidad, Array.from(asientosSeleccionados));
    if (ok) {
        asientosSeleccionados.clear();
    }
}

async function comprarEntradas(sesionId, seleccion, cantidad, butacaIds) {
    const nombre = document.getElementById("user-nombre").textContent;
    try {
        const resp = await fetch("http://localhost:8080/api/comprar", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                usuario: nombre,
                sesion_id: Number(sesionId),
                seleccion: seleccion,
                cantidad: cantidad,
                butaca_ids: butacaIds
            })
        });
        const data = await resp.json().catch(() => ({}));
        if (resp.ok && data.ok) {
            PushNotify("Compra realizada", "Tus entradas se han comprado correctamente");
            borrarCarro();
            cerrarButacas();
            // Si ya no quedan entradas en el carrito, se cierra
            if (document.querySelectorAll(".PreTicket").length === 0) {
                ocultarCarrito();
            }
            return true;
        } else {
            pushNotifyError("Error", data.mensaje || "No se pudo completar la compra");
            return false;
        }
    } catch (e) {
        pushNotifyError("Error", "No se pudo completar la compra");
        return false;
    }
}



// ---------- Contacto ----------

// Textos de ayuda según el tipo de consulta elegido
const AYUDAS_CONTACTO = {
    "Problema": {
        asunto: "Ej.: No puedo acceder a mi sesión",
        mensaje: "Cuéntanos qué problema has tenido (película, sala, fecha, hora)...",
        ayuda: "Indica la película, sala, fecha y hora de la sesión, y qué ha ocurrido."
    },
    "Bug": {
        asunto: "Ej.: Error al cargar el mapa de butacas",
        mensaje: "Describe qué estabas haciendo, qué esperabas que pasara y qué ha pasado...",
        ayuda: "Cuéntanos en qué pantalla ocurre, qué pasos seguiste y, si puedes, qué navegador usas."
    },
    "Devolución": {
        asunto: "Ej.: Devolución de mi entrada de Cars",
        mensaje: "Indica película, fecha, hora, sala y butaca de la entrada que quieres devolver...",
        ayuda: "Incluye película, fecha, hora, sala y butaca; si tienes el número de ticket, mejor."
    },
    "Sugerencia": {
        asunto: "Ej.: Añadir filtros por género",
        mensaje: "Cuéntanos tu idea para mejorar Taquik y cómo te gustaría que funcionara...",
        ayuda: "Dinos qué mejorarías y cómo lo usarías; todas las ideas suman."
    },
    "Reseña": {
        asunto: "Ej.: Reseña de La Bola Negra",
        mensaje: "Escribe tu reseña o cuéntanos cómo fue tu experiencia en el cine...",
        ayuda: "Dinos qué película o sala valoras y comparte tu opinión con libertad."
    }
};

const AYUDA_CONTACTO_DEFECTO = {
    asunto: "Resumen breve (opcional)",
    mensaje: "Cuéntanos qué necesitas con detalle...",
    ayuda: "Selecciona el tipo de contacto para ver qué información nos ayuda más."
};

function actualizarAyudaContacto() {
    const tipo = document.getElementById("contacto-tipo");
    const asunto = document.getElementById("contacto-asunto");
    const mensaje = document.getElementById("contacto-mensaje");
    const ayuda = document.getElementById("contacto-ayuda");
    if (!tipo || !asunto || !mensaje || !ayuda) return;

    const datos = AYUDAS_CONTACTO[tipo.value] || AYUDA_CONTACTO_DEFECTO;
    asunto.placeholder = datos.asunto;
    mensaje.placeholder = datos.mensaje;
    ayuda.textContent = datos.ayuda;
}

function actualizarContadorContacto() {
    const mensaje = document.getElementById("contacto-mensaje");
    const contador = document.getElementById("contacto-contador");
    if (!mensaje || !contador) return;
    contador.textContent = mensaje.value.length + " / " + mensaje.maxLength;
}

const tipoContacto = document.getElementById("contacto-tipo");
if (tipoContacto) {
    tipoContacto.addEventListener("change", actualizarAyudaContacto);
    const mensajeContacto = document.getElementById("contacto-mensaje");
    if (mensajeContacto) mensajeContacto.addEventListener("input", actualizarContadorContacto);
    actualizarAyudaContacto();
    actualizarContadorContacto();
}

// Envía el mensaje al backend (POST /api/contacto) y muestra la respuesta en
// la propia tarjeta, sin abrir el cliente de correo del usuario.
async function enviarContacto() {
    const nombre = document.getElementById("contacto-nombre");
    const email = document.getElementById("contacto-email");
    const tipo = document.getElementById("contacto-tipo");
    const asunto = document.getElementById("contacto-asunto");
    const mensaje = document.getElementById("contacto-mensaje");
    const caja = document.getElementById("mensaje-contacto");
    const boton = document.getElementById("btn-contacto");
    const formulario = document.getElementById("form-contacto");

    if (!nombre || !email || !tipo || !asunto || !mensaje || !caja || !boton || !formulario) return;
    if (boton.disabled) return;

    caja.classList.remove("ok");
    caja.textContent = "";

    if (!nombre.value.trim() || !email.value.trim() || !tipo.value || !mensaje.value.trim()) {
        caja.textContent = "Completa todos los campos obligatorios.";
        return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
        caja.textContent = "Escribe un email válido.";
        email.focus();
        return;
    }

    if (mensaje.value.trim().length < 10) {
        caja.textContent = "Cuéntanos un poco más (mínimo 10 caracteres).";
        mensaje.focus();
        return;
    }

    boton.disabled = true;
    boton.textContent = "Enviando...";

    try {
        const respuesta = await fetch("http://localhost:8080/api/contacto", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                nombre: nombre.value.trim(),
                email: email.value.trim(),
                tipo: tipo.value,
                asunto: asunto.value.trim(),
                mensaje: mensaje.value.trim()
            })
        });

        const datos = await respuesta.json().catch(() => ({}));
        if (!respuesta.ok || datos.ok === false) {
            throw new Error(datos.mensaje || "No se ha podido enviar el mensaje.");
        }

        formulario.reset();
        actualizarAyudaContacto();
        actualizarContadorContacto();
        caja.classList.add("ok");
        caja.textContent = "¡Mensaje enviado! Te contestaremos en el email que nos has dejado.";
    } catch (error) {
        caja.textContent = error.message || "No se ha podido enviar el mensaje. Inténtalo de nuevo.";
    } finally {
        boton.disabled = false;
        boton.textContent = "Enviar mensaje";
    }
}
