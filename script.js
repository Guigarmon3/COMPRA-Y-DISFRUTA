// ---------- Sesión / API ----------
const API_BASE = "http://localhost:8080";
const CLAVE_TOKEN = "taquik_token";
const CLAVE_USUARIO = "taquik_usuario";

let sesion = false;

function getToken() {
    try { return localStorage.getItem(CLAVE_TOKEN) || ""; } catch (_) { return ""; }
}

function getUsuarioSesion() {
    try {
        const bruto = localStorage.getItem(CLAVE_USUARIO);
        const datos = bruto ? JSON.parse(bruto) : null;
        return datos && typeof datos === "object" ? datos : null;
    } catch (_) {
        return null;
    }
}

function guardarSesion(token, usuario) {
    try {
        localStorage.setItem(CLAVE_TOKEN, token);
        localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
    } catch (_) { /* almacenamiento no disponible */ }
}

function limpiarSesionLocal() {
    try {
        localStorage.removeItem(CLAVE_TOKEN);
        localStorage.removeItem(CLAVE_USUARIO);
    } catch (_) { /* nada que limpiar */ }
}

function cabecerasAuth(extra) {
    const cabeceras = Object.assign({}, extra || {});
    const token = getToken();
    if (token) cabeceras.Authorization = "Bearer " + token;
    return cabeceras;
}

async function apiJson(ruta, opciones) {
    const op = opciones || {};
    const cabeceras = op.auth ? cabecerasAuth(op.headers) : Object.assign({}, op.headers || {});
    const init = { method: op.method || "GET", headers: cabeceras };
    if (op.body !== undefined && op.body !== null) {
        if (typeof op.body === "string") {
            init.body = op.body;
        } else {
            cabeceras["Content-Type"] = cabeceras["Content-Type"] || "application/json";
            init.body = JSON.stringify(op.body);
        }
    }
    const url = ruta.startsWith("http") ? ruta : API_BASE + ruta;
    const respuesta = await fetch(url, init);
    const texto = await respuesta.text();
    let datos = null;
    if (texto) {
        try { datos = JSON.parse(texto); } catch (_) { datos = texto; }
    }
    if (!respuesta.ok) {
        const mensaje = datos && typeof datos === "object" && datos.mensaje
            ? datos.mensaje
            : (typeof datos === "string" && datos.trim() ? datos.trim() : "Error " + respuesta.status);
        const error = new Error(mensaje);
        error.status = respuesta.status;
        error.datos = datos;
        throw error;
    }
    return datos;
}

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

// Panel de adminstrador / moderación (se rellena en aplicarSesionUI)
function cerrarAdmin() {
    document.getElementById("modal-admin").hidden = true;
}

// Ventana de butacas
function cerrarButacas() {
    document.getElementById("modal-butacas").hidden = true;
}

// Ventana de tickets del usuario
async function abrirTickets() {
    const modal = document.getElementById("modal-tickets");
    const lista = document.getElementById("lista-tickets");
    lista.textContent = "";

    if (!getToken()) {
        abrirLogin();
        pushNotifyError("Error", "No has iniciado sesion");
        return;
    }

    try {
        const tickets = await apiJson("/api/tickets/mios", { auth: true });
        if (!Array.isArray(tickets) || tickets.length === 0) {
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
            btn.type = "button";
            btn.textContent = "Devolver entrada";
            btn.addEventListener("click", () => {
                cerrarTickets();
                irAContactoDevolucion(t);
            });

            card.append(img, span, pFecha, pButaca, pSel, btn);
            lista.appendChild(card);
        });
    } catch (e) {
        pushNotifyError("Error", e.message || "No se pudieron cargar los tickets");
    }

    modal.hidden = false;
}

function cerrarTickets() {
    document.getElementById("modal-tickets").hidden = true;
}
async function abrirAdmin() {
    const usuario = getUsuarioSesion();
    const rol = usuario && usuario.rol;
    if (!getToken() || !rol) {
        abrirLogin();
        pushNotifyError("Error", "No has iniciado sesion");
        return;
    }
    if (rol !== "ADMIN" && rol !== "SUPPORTER") {
        pushNotifyError("Error", "No tienes permiso para acceder al panel");
        return;
    }
    document.getElementById("modal-admin").hidden = false;
    prepararPanelStaff(rol);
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

// Funcion para mostrar todas las salas (una tarjeta por tipo)
let salasCache = [];

async function MostrarSalas() {
    const listaSalas = document.querySelector(".lista-salas");
    if (!listaSalas) return;

    let salas;
    try {
        salas = await apiJson("/api/Salas");
    } catch (error) {
        listaSalas.textContent = "";
        const vacio = document.createElement("p");
        vacio.className = "sesiones-vacio";
        vacio.textContent = "No se pudieron cargar las salas.";
        listaSalas.appendChild(vacio);
        return;
    }

    salasCache = Array.isArray(salas) ? salas : [];
    listaSalas.textContent = "";

    // La API devuelve una fila por sala fisica; en la web se agrupan por tipo
    const tipos = new Map();
    salasCache.forEach(sala => {
        const clave = sala.tipo || sala.nombre || "Sala";
        if (!tipos.has(clave)) {
            tipos.set(clave, {
                id: sala.tipo_sala_id != null ? sala.tipo_sala_id : sala.id,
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

    const usuario = getUsuarioSesion();
    const esAdmin = Boolean(usuario && usuario.rol === "ADMIN" && getToken());

    const rejilla = document.createElement("div");
    rejilla.className = "salas-grid";

    [...tipos.values()].forEach((datos, indice) => {
        const tarjeta = document.createElement("article");
        tarjeta.className = "sala-card";
        tarjeta.dataset.acento = String(indice % 6);

        const cabecera = document.createElement("div");
        cabecera.className = "sala-card-cabecera";

        const tituloFila = document.createElement("div");
        tituloFila.className = "sala-titulo-fila";

        const nombre = document.createElement("h3");
        nombre.className = "sala-nombre";
        nombre.textContent = datos.tipo;
        tituloFila.appendChild(nombre);

        // El contador solo aporta informacion cuando hay mas de una sala del tipo
        if (datos.cantidad > 1) {
            const cantidad = document.createElement("span");
            cantidad.className = "sala-cantidad";
            cantidad.textContent = datos.cantidad + " salas";
            tituloFila.appendChild(cantidad);
        }
        cabecera.appendChild(tituloFila);

        // Editar y eliminar solo existen para ADMIN (el servidor tambien lo exige)
        if (esAdmin) {
            const acciones = document.createElement("div");
            acciones.className = "sala-acciones";

            const btnEditar = document.createElement("button");
            btnEditar.type = "button";
            btnEditar.className = "btn-sala-editar";
            btnEditar.textContent = "Editar";
            btnEditar.setAttribute("aria-label", "Editar sala " + datos.tipo);
            btnEditar.addEventListener("click", () => abrirEditarSala(datos.id));

            const btnEliminar = document.createElement("button");
            btnEliminar.type = "button";
            btnEliminar.className = "btn-sala-eliminar";
            btnEliminar.textContent = "Eliminar";
            btnEliminar.setAttribute("aria-label", "Eliminar sala " + datos.tipo);
            btnEliminar.addEventListener("click", () => eliminarSala(datos.id));

            acciones.append(btnEditar, btnEliminar);
            cabecera.appendChild(acciones);
        }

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

        tarjeta.appendChild(cabecera);
        if (datos.descripcion) {
            const descripcion = document.createElement("p");
            descripcion.className = "sala-descripcion";
            descripcion.textContent = datos.descripcion;
            tarjeta.appendChild(descripcion);
        }
        tarjeta.appendChild(tarifas);
        rejilla.appendChild(tarjeta);
    });

    listaSalas.appendChild(rejilla);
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
    tarjeta.setAttribute("role", "button");
    tarjeta.tabIndex = 0;
    tarjeta.title = "Comprar entrada para esta sesión";
    tarjeta.setAttribute("aria-label",
        "Comprar entrada para " + sesion.pelicula + " el " + (sesion.fechaTexto || "") +
        " a las " + sesion.hora + " en " + sesion.sala);

    const comprar = () => {
        if (sesion.libres !== null && sesion.libres <= 0) {
            pushNotifyError("Sin butacas", "No quedan butacas libres para esta sesión");
            return;
        }
        creteTicket(sesion.pelicula, sesion.sesionId);
    };
    tarjeta.addEventListener("click", comprar);
    tarjeta.addEventListener("keydown", evento => {
        if (evento.key === "Enter" || evento.key === " ") {
            evento.preventDefault();
            comprar();
        }
    });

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

            if (sesion.total_butacas !== undefined && sesion.total_butacas !== null) {
                total = Number(sesion.total_butacas);
                reservadas = Number(sesion.butacas_ocupadas || 0);
                libres = total - reservadas;
            } else {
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
            }

            const clave = claveFechaSesion(sesion.fecha);
            return {
                sesionId: sesion.id,
                clave,
                fechaTexto: clave ? formatearDiaCorto(clave) : "",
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

        // La cartelera solo muestra los días de hoy en adelante.
        const hoy = claveFechaSesion(new Date());
        const fechasVisibles = fechas.filter(clave => clave && clave >= hoy);
        if (fechasVisibles.length === 0) {
            const vacio = document.createElement("p");
            vacio.className = "sesiones-vacio";
            vacio.textContent = "No hay sesiones programadas de hoy en adelante.";
            lista.appendChild(vacio);
            return;
        }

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

        guardarCredencialNavegador(email, passwd, nombre);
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
    if (getToken() && getUsuarioSesion()) return true;
    pushNotifyError("Error", "No has iniciado sesion");
    return false;
}

async function getRolLogin() {
    if (!getToken()) {
        cerrarEvento();
        abrirLogin();
        pushNotifyError("Error", "No has iniciado sesion");
        return false;
    }
    const usuario = getUsuarioSesion();
    return usuario ? usuario.rol : false;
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
// ---------- Sesión: login, logout y UI según rol ----------

function aplicarSesionUI() {
    const usuario = getUsuarioSesion();
    const token = getToken();
    const autenticado = Boolean(token && usuario);
    const primeraVez = document.body.dataset.sesionLista !== "1";
    const rolAnterior = document.body.dataset.rolSesion || "";
    document.body.dataset.sesionLista = "1";

    sesion = autenticado;
    const btnAdmin = document.getElementById("admin-pannel");
    const btnSalir = document.getElementById("btn-cerrar-sesion");

    if (autenticado) {
        const nombreVisible = usuario.nombre || usuario.email || "";
        nombre.textContent = nombreVisible;
        nombre.title = nombreVisible;
        nombre.style.display = "inline-block";
        btntickets.style.display = "inline-flex";
        button_loggin.style.display = "none";
        if (btnSalir) btnSalir.hidden = false;
        if (btnAdmin) {
            if (usuario.rol === "ADMIN") {
                btnAdmin.textContent = "Admin Panel";
                btnAdmin.hidden = false;
            } else if (usuario.rol === "SUPPORTER") {
                btnAdmin.textContent = "Work Panel";
                btnAdmin.hidden = false;
            } else {
                btnAdmin.hidden = true;
                btnAdmin.textContent = "Admin";
            }
        }
    } else {
        nombre.textContent = "";
        nombre.title = "";
        nombre.style.display = "none";
        btntickets.style.display = "none";
        button_loggin.style.display = "";
        if (btnSalir) btnSalir.hidden = true;
        if (btnAdmin) {
            btnAdmin.hidden = true;
            btnAdmin.textContent = "Admin";
        }
    }

    const rolActual = autenticado ? (usuario.rol || "") : "";
    document.body.dataset.rolSesion = rolActual;
    if (!primeraVez && rolActual !== rolAnterior) {
        MostrarSalas();
        const modalAdmin = document.getElementById("modal-admin");
        if (modalAdmin && !modalAdmin.hidden) cerrarAdmin();
    }
    actualizarPrefillContacto();
    actualizarUIResenas();
    programarAjusteHeader();
}

// Pide al gestor de contraseñas del navegador que guarde (o actualice) la credencial
function guardarCredencialNavegador(email, passwd, nombre) {
    try {
        if (typeof window.PasswordCredential !== "function" || !navigator.credentials
            || typeof navigator.credentials.store !== "function") {
            return;
        }
        const credencial = new window.PasswordCredential({
            id: email,
            password: passwd,
            name: nombre || email
        });
        const resultado = navigator.credentials.store(credencial);
        if (resultado && typeof resultado.catch === "function") resultado.catch(() => {});
    } catch (_) {
        // Algunos navegadores o contextos no permiten guardar credenciales; no afecta al login
    }
}

async function iniciarSesion() {
    const email = document.getElementById("login-email").value.trim();
    const passwd = document.getElementById("login-passwd").value;
    const caja = document.getElementById("mensaje-login");
    const boton = document.getElementById("btn-login-entrar");
    if (caja) { caja.textContent = ""; caja.classList.remove("ok"); }
    if (!email || !passwd) {
        if (caja) caja.textContent = "Introduce tu email y tu contraseña.";
        return;
    }
    if (boton && boton.disabled) return;
    if (boton) { boton.disabled = true; boton.textContent = "Entrando..."; }
    try {
        const datos = await apiJson("/api/login", { method: "POST", body: { email, passwd } });
        if (!datos || !datos.ok || !datos.token || !datos.usuario) {
            throw new Error("Email o contraseña incorrectos");
        }
        guardarSesion(datos.token, datos.usuario);
        guardarCredencialNavegador(email, passwd, (datos.usuario && datos.usuario.nombre) || email);
        aplicarSesionUI();
        document.getElementById("form-login").reset();
        cerrarLogin();
        PushNotify("Sesión iniciada", "Bienvenido de nuevo, " + (datos.usuario.nombre || datos.usuario.email));
        await cargarResenas();
    } catch (error) {
        if (caja) caja.textContent = error.message || "Email o contraseña incorrectos";
    } finally {
        if (boton) { boton.disabled = false; boton.textContent = "Entrar"; }
    }
}

let confirmandoCierreSesion = false;

async function cerrarSesion() {
    if (confirmandoCierreSesion) return;
    if (!getToken() && !getUsuarioSesion()) return;
    confirmandoCierreSesion = true;
    try {
        const resultado = await Swal.fire({
            title: "¿Cerrar sesión?",
            text: "Tendrás que volver a iniciar sesión para comprar, escribir reseñas o entrar al panel.",
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Sí, cerrar sesión",
            cancelButtonText: "Cancelar",
            background: "#1e293b",
            color: "#cbd5e1",
            confirmButtonColor: "#f97316",
            cancelButtonColor: "#475569"
        });
        if (!resultado || !resultado.isConfirmed) return;
    } finally {
        confirmandoCierreSesion = false;
    }
    try {
        if (getToken()) await apiJson("/api/logout", { method: "POST", auth: true });
    } catch (_) { /* la sesión local se limpia igualmente */ }
    limpiarSesionLocal();
    cerrarAdmin();
    cerrarTickets();
    cerrarEvento();
    cerrarButacas();
    cerrarModalSala();
    const carrito = document.querySelector(".carrito");
    if (carrito && !carrito.hidden) ocultarCarrito();
    borrarCarro();
    aplicarSesionUI();
    PushNotify("Sesión cerrada", "Has cerrado sesión correctamente");
    await cargarResenas();
}

async function comprobarSesionServidor() {
    const token = getToken();
    if (!token) return;
    try {
        const datos = await apiJson("/api/me", { auth: true });
        if (datos && datos.ok && datos.usuario) {
            guardarSesion(token, datos.usuario);
            aplicarSesionUI();
        }
    } catch (error) {
        if (error.status === 401) {
            limpiarSesionLocal();
            aplicarSesionUI();
            await cargarResenas();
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

// El miércoles es el día del espectador: 20% de descuento en todas las entradas
const DESCUENTO_MIERCOLES = 0.2;

function esMiercolesFecha(valor) {
    const fecha = fechaSesion(valor);
    const partes = fecha.split("-");
    if (partes.length !== 3) return false;
    const fechaObj = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]), 12);
    return !Number.isNaN(fechaObj.getTime()) && fechaObj.getDay() === 3;
}

function precioConDescuento(precio, fecha) {
    const numero = Number(precio);
    if (!Number.isFinite(numero)) return NaN;
    const factor = esMiercolesFecha(fecha) ? (1 - DESCUENTO_MIERCOLES) : 1;
    return Math.round(numero * factor * 100) / 100;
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
async function creteTicket(nombre, sesionIdPreferida = null) {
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
                    const PreTicketDescuento = document.createElement("p");
                    PreTicketDescuento.className = "PreTicketDescuento";
                    PreTicketDescuento.textContent = "Miércoles del espectador · -20%";
                    PreTicketDescuento.hidden = true;
                info.append(PreTicketNombre, PreTicketSala, PreTicketDescuento);
                const id = await getIdPeli(nombre);
                const hoyClave = claveFechaSesion(new Date());
                const arraySesiones = ((await getSesionesPeli(id)) || []).filter(s => {
                    const clave = fechaSesion(s.fecha_hora);
                    return clave && clave >= hoyClave;
                });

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
                    if (!opcionHora || !opcionHora.dataset.sesionId) {
                        PreTicketSala.textContent = "Selecciona fecha y hora";
                        PreTicketDescuento.hidden = true;
                        delete PreTicketSala.dataset.sesionId;
                        return;
                    }
                    const partes = [];
                    if (selectSala.selectedOptions[0]) partes.push(selectSala.selectedOptions[0].textContent);
                    if (selectFecha.value) partes.push(formatearFechaSesion(selectFecha.value));
                    partes.push(opcionHora.textContent);
                    PreTicketSala.textContent = partes.join(" · ");
                    PreTicketSala.dataset.sesionId = opcionHora.dataset.sesionId;
                    PreTicketDescuento.hidden = !esMiercolesFecha(selectFecha.value);
                };

                // Cantidad maxima = butacas libres de la sesion seleccionada
                const actualizarMaxCantidad = async () => {
                    const opcionHora = selectHora.selectedOptions[0];
                    if (!opcionHora || !opcionHora.dataset.sesionId) {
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

                const rellenarHoras = (seleccionarPrimera = false) => {
                    const sesiones = selectFecha.value
                        ? arraySesiones.filter(s =>
                            String(s.sala_id) === String(selectSala.value) &&
                            fechaSesion(s.fecha_hora) === selectFecha.value
                        )
                        : [];
                    selectHora.textContent = "";
                    const marcador = document.createElement("option");
                    marcador.value = "";
                    marcador.disabled = true;
                    marcador.selected = true;
                    marcador.textContent = selectFecha.value
                        ? (sesiones.length > 0 ? "Selecciona una hora" : "Sin horas disponibles")
                        : "Selecciona una fecha primero";
                    selectHora.appendChild(marcador);
                    sesiones.forEach(sesion => {
                        const opcion = document.createElement("option");
                        opcion.value = sesion.sesion_id;
                        opcion.textContent = horaSesion(sesion.fecha_hora);
                        opcion.dataset.sesionId = sesion.sesion_id;
                        opcion.dataset.aleatoria = sesion.precio_aleatorio;
                        opcion.dataset.elegida = sesion.precio_elegido;
                        selectHora.appendChild(opcion);
                    });
                    if (seleccionarPrimera && sesiones.length > 0) {
                        selectHora.value = String(sesiones[0].sesion_id);
                    } else {
                        selectHora.value = "";
                    }
                    actualizarResumenSesion();
                };

                const rellenarFechas = (seleccionarPrimera = false) => {
                    const fechaAnterior = selectFecha.value;
                    // Solo fechas futuras que realmente tienen sesión en la sala elegida
                    const fechas = [...new Set(
                        arraySesiones
                            .filter(s => String(s.sala_id) === String(selectSala.value))
                            .map(s => fechaSesion(s.fecha_hora))
                            .filter(Boolean)
                    )].sort();

                    selectFecha.textContent = "";
                    const marcador = document.createElement("option");
                    marcador.value = "";
                    marcador.disabled = true;
                    marcador.selected = true;
                    marcador.textContent = "Selecciona una fecha";
                    selectFecha.appendChild(marcador);
                    fechas.forEach(fecha => {
                        const opcion = document.createElement("option");
                        opcion.value = fecha;
                        opcion.textContent = formatearFechaSesion(fecha);
                        selectFecha.appendChild(opcion);
                    });

                    if (seleccionarPrimera && fechas.length > 0) {
                        // Al cambiar de sala se elige la próxima fecha disponible en esa sala
                        selectFecha.value = fechas[0];
                        rellenarHoras(true);
                    } else if (!seleccionarPrimera && fechaAnterior && fechas.includes(fechaAnterior)) {
                        selectFecha.value = fechaAnterior;
                        rellenarHoras(false);
                    } else {
                        selectFecha.value = "";
                        rellenarHoras(false);
                    }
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
                    invalidarSeleccionButacas();
                    rellenarFechas(true);
                    await actualizarMaxCantidad();
                    actualizarTotal();
                });
                selectFecha.addEventListener("change", async () => {
                    invalidarSeleccionButacas();
                    rellenarHoras(true);
                    await actualizarMaxCantidad();
                    actualizarTotal();
                });
                selectHora.addEventListener("change", async () => {
                    invalidarSeleccionButacas();
                    actualizarResumenSesion();
                    await actualizarMaxCantidad();
                    actualizarTotal();
                });

                rellenarSalas();
                // Si se ha pulsado una sesión concreta, se preselecciona
                if (sesionIdPreferida !== null && sesionIdPreferida !== undefined) {
                    const preferida = arraySesiones.find(s => String(s.sesion_id) === String(sesionIdPreferida));
                    if (preferida) {
                        selectSala.value = String(preferida.sala_id);
                        rellenarFechas();
                        selectFecha.value = fechaSesion(preferida.fecha_hora);
                        rellenarHoras();
                        selectHora.value = String(preferida.sesion_id);
                        actualizarResumenSesion();
                    }
                }
                await actualizarMaxCantidad();
                actualizarTotal();
                const PreTicketInputs = document.createElement("div");
                PreTicketInputs.className = "PreTicketInputs";
                const Mas = document.createElement("button");
                Mas.className="Mas";
                Mas.textContent="+";
                Mas.addEventListener("click", () => {
                    if (numero < maxCantidad) {
                        invalidarSeleccionButacas();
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
                    if (numero <= 0) return;
                    invalidarSeleccionButacas();
                    if (numero - 1 === 0) {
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
                tipoButaca.addEventListener("change", () => {
                    invalidarSeleccionButacas();
                    actualizarTotal();
                });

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
    invalidarSeleccionButacas();
    actualizarTotal();
}

// Suma de todas las entradas del carrito: cantidad x precio (segun sala y tipo de butaca)
function actualizarTotal() {
    let total = 0;
    document.querySelectorAll(".PreTicket").forEach(ticket => {
        const selectHora = ticket.querySelector(".selectHora");
        const selectTipo = ticket.querySelector(".tipoButaca");
        const campoCantidad = ticket.querySelector(".cantidadTicket");
        if (!selectHora || !selectTipo || !campoCantidad) return;
        const sesionElegida = selectHora.selectedOptions[0];
        if (!sesionElegida || !sesionElegida.dataset.sesionId) return;
        const tipo = selectTipo.value;
        const selectFecha = ticket.querySelector(".selectFecha");
        const fecha = selectFecha ? selectFecha.value : "";
        const precio = tipo === "Aleatoria" ? sesionElegida.dataset.aleatoria : sesionElegida.dataset.elegida;
        const precioFinal = precioConDescuento(precio, fecha);
        const cantidad = Number(campoCantidad.textContent);
        if (!Number.isFinite(precioFinal) || !Number.isFinite(cantidad) || precioFinal < 0 || cantidad <= 0) return;
        total += precioFinal * cantidad;
    });
    total = Math.round((Number.isFinite(total) && total >= 0 ? total : 0) * 100) / 100;
    const cajaTotal = document.querySelector(".precioTotalCarrito p");
    if (!cajaTotal) return;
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

// Cualquier cambio en la entrada (sesión, fecha, hora, cantidad o tipo de butaca)
// invalida las butacas elegidas: hay que seleccionarlas de nuevo antes de pagar.
function invalidarSeleccionButacas() {
    asientosSeleccionados.clear();
    pagoPendiente = null;
    const modalButacas = document.getElementById("modal-butacas");
    const cantidadActual = Number(document.querySelector(".PreTicket .cantidadTicket")?.textContent || 0);
    maxAsientosSeleccion = modalButacas && !modalButacas.hidden && cantidadActual > 0 ? cantidadActual : 1;
    const modalPago = document.getElementById("modal-pago");
    if (modalPago && !modalPago.hidden && !pagoEnProceso) modalPago.hidden = true;
    document.querySelectorAll(".lista_butacas [data-seleccionada]").forEach(butaca => {
        butaca.removeAttribute("data-seleccionada");
    });
}

async function abrirButacas() {
    const modalButaca = document.getElementById("modal-butacas");

    document.querySelectorAll(".butaca_linea").forEach(linea => {
        linea.remove();
    });

    invalidarSeleccionButacas();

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

// Datos de la compra en curso mientras se rellena el formulario de pago
let pagoPendiente = null;
let pagoEnProceso = false;

async function procesarPago() {
    const tipoButacaField = document.querySelector(".tipoButaca");
    const sesionField = document.querySelector(".PreTicketSala");
    const cantidadField = document.querySelector(".cantidadTicket");
    if (!tipoButacaField || !sesionField || !cantidadField) return;

    const tipoButaca = tipoButacaField.value;
    const sesionId = sesionField.dataset.sesionId;
    const cantidad = Number(cantidadField.textContent);

    if (!sesionId) {
        pushNotifyError("Sesión incompleta", "Selecciona la fecha y la hora de la entrada");
        return;
    }

    // Validar cantidad <= libres
    const libres = await contarLibres(sesionId);
    if (cantidad > libres) {
        pushNotifyError("Sin butacas", "Solo quedan " + libres + " butacas libres");
        return;
    }

    if (cantidad <= 0) {
        pushNotifyError("Cantidad no válida", "Selecciona al menos una entrada");
        return;
    }

    if (tipoButaca === "Elegida") {
        // Si ya hay butacas confirmadas para esta sesión y cantidad, se pide el pago
        const butacaIds = pagoPendiente && Array.isArray(pagoPendiente.butacaIds)
            ? pagoPendiente.butacaIds
            : [];
        const butacasListas = pagoPendiente &&
            pagoPendiente.tipoButaca === "Elegida" &&
            String(pagoPendiente.sesionId) === String(sesionId) &&
            pagoPendiente.cantidad === cantidad &&
            butacaIds.length === cantidad &&
            new Set(butacaIds).size === cantidad;
        if (butacasListas) {
            abrirModalPago();
        } else {
            // Primero se eligen las butacas; el pago se pide después
            invalidarSeleccionButacas();
            await abrirButacas();
        }
    } else {
        // Aleatoria: se paga y luego se asignan las butacas
        pagoPendiente = { tipoButaca, sesionId, cantidad, butacaIds: [] };
        abrirModalPago();
    }
}

function formatearImportePago() {
    const importe = document.querySelector(".total-importe");
    const totalPago = document.getElementById("pago-total");
    const boton = document.getElementById("btn-pagar");
    const texto = importe ? importe.textContent.trim() : "0,00 €";
    if (totalPago) totalPago.textContent = texto;
    if (boton) boton.textContent = "Pagar " + texto;
}

function abrirModalPago() {
    const modal = document.getElementById("modal-pago");
    const form = document.getElementById("form-pago");
    const mensaje = document.getElementById("pago-mensaje");
    if (!modal) return;

    if (form) form.reset();
    if (mensaje) {
        mensaje.textContent = "";
        mensaje.classList.remove("ok");
    }
    if (modal.classList.contains("pago-procesando")) return;
    formatearImportePago();
    modal.hidden = false;
    const titular = document.getElementById("pago-titular");
    if (titular) titular.focus();
}

function cerrarPago() {
    if (pagoEnProceso) return;
    const modal = document.getElementById("modal-pago");
    if (modal) modal.hidden = true;
    pagoPendiente = null;
}

// Algoritmo de Luhn: comprueba el dígito de control de un número de tarjeta
function validarLuhn(numero) {
    if (!/^\d+$/.test(numero)) return false;
    let suma = 0;
    let duplicar = false;
    for (let i = numero.length - 1; i >= 0; i--) {
        let digito = Number(numero[i]);
        if (duplicar) {
            digito *= 2;
            if (digito > 9) digito -= 9;
        }
        suma += digito;
        duplicar = !duplicar;
    }
    return suma % 10 === 0;
}

function validarCaducidadPago(valor) {
    const coincidencia = /^(\d{2})\/(\d{2})$/.exec(valor);
    if (!coincidencia) return false;
    const mes = Number(coincidencia[1]);
    const anio = 2000 + Number(coincidencia[2]);
    if (mes < 1 || mes > 12) return false;
    const ahora = new Date();
    const finMes = new Date(anio, mes, 0, 23, 59, 59);
    return finMes >= ahora;
}

async function confirmarPago() {
    if (pagoEnProceso) return;
    const titular = document.getElementById("pago-titular");
    const tarjeta = document.getElementById("pago-tarjeta");
    const caducidad = document.getElementById("pago-caducidad");
    const cvv = document.getElementById("pago-cvv");
    const mensaje = document.getElementById("pago-mensaje");
    const boton = document.getElementById("btn-pagar");
    const modal = document.getElementById("modal-pago");
    if (!titular || !tarjeta || !caducidad || !cvv || !mensaje || !boton || !modal || !pagoPendiente) return;

    mensaje.textContent = "";
    const nombreTitular = titular.value.trim();
    const numeroTarjeta = tarjeta.value.replace(/\D/g, "");
    const fechaCaducidad = caducidad.value.trim();
    const codigoCvv = cvv.value.replace(/\D/g, "");

    if (nombreTitular.length < 3) {
        mensaje.textContent = "Escribe el nombre del titular de la tarjeta.";
        titular.focus();
        return;
    }
    if (numeroTarjeta.length !== 16) {
        mensaje.textContent = "El número de tarjeta debe tener 16 dígitos.";
        tarjeta.focus();
        return;
    }
    if (!validarLuhn(numeroTarjeta)) {
        mensaje.textContent = "El número de tarjeta no es válido. Revisa los dígitos.";
        tarjeta.focus();
        return;
    }
    if (!validarCaducidadPago(fechaCaducidad)) {
        mensaje.textContent = "La caducidad debe tener el formato MM/AA y no estar vencida.";
        caducidad.focus();
        return;
    }
    if (codigoCvv.length < 3 || codigoCvv.length > 4) {
        mensaje.textContent = "El CVV debe tener 3 o 4 dígitos.";
        cvv.focus();
        return;
    }

    pagoEnProceso = true;
    modal.classList.add("pago-procesando");
    boton.disabled = true;
    boton.textContent = "Procesando pago...";

    // Simula la respuesta de la pasarela de pago
    await new Promise(resolver => setTimeout(resolver, 900));

    const datosCompra = pagoPendiente;
    pagoEnProceso = false;
    modal.classList.remove("pago-procesando");
    boton.disabled = false;
    modal.hidden = true;
    pagoPendiente = null;

    const compraOk = await comprarEntradas(
        datosCompra.sesionId,
        datosCompra.tipoButaca,
        datosCompra.cantidad,
        datosCompra.butacaIds || []
    );
    if (compraOk && datosCompra.tipoButaca === "Elegida") {
        asientosSeleccionados.clear();
    }
}

// Formato automático de los campos del formulario de pago
const inputPagoTarjeta = document.getElementById("pago-tarjeta");
if (inputPagoTarjeta) {
    inputPagoTarjeta.addEventListener("input", () => {
        const digitos = inputPagoTarjeta.value.replace(/\D/g, "").slice(0, 16);
        inputPagoTarjeta.value = digitos.replace(/(.{4})/g, "$1 ").trim();
    });
}

const inputPagoCaducidad = document.getElementById("pago-caducidad");
if (inputPagoCaducidad) {
    inputPagoCaducidad.addEventListener("input", () => {
        let digitos = inputPagoCaducidad.value.replace(/\D/g, "").slice(0, 4);
        if (digitos.length >= 3) {
            inputPagoCaducidad.value = digitos.slice(0, 2) + "/" + digitos.slice(2);
        } else {
            inputPagoCaducidad.value = digitos;
        }
    });
}

const inputPagoCvv = document.getElementById("pago-cvv");
if (inputPagoCvv) {
    inputPagoCvv.addEventListener("input", () => {
        inputPagoCvv.value = inputPagoCvv.value.replace(/\D/g, "").slice(0, 4);
    });
}

async function confirmarCompraButacas() {
    const sesionId = document.querySelector(".PreTicketSala").dataset.sesionId;
    const cantidad = Number(document.querySelector(".cantidadTicket").textContent);
    const tipoButaca = document.querySelector(".tipoButaca")?.value;
    if (!sesionId || !Number.isFinite(cantidad) || cantidad <= 0) {
        pushNotifyError("Sesión incompleta", "Selecciona la sesión y la cantidad de entradas");
        return;
    }
    if (tipoButaca !== "Elegida") {
        cerrarButacas();
        return;
    }
    if (asientosSeleccionados.size !== cantidad) {
        pushNotifyError("Seleccion incompleta", "Debes seleccionar " + cantidad + " butacas");
        return;
    }
    // Guarda las butacas elegidas, cierra la ventana y deja el carrito visible.
    // El pago se pedirá al pulsar «Realizar pago».
    pagoPendiente = {
        tipoButaca: "Elegida",
        sesionId,
        cantidad,
        butacaIds: Array.from(asientosSeleccionados)
    };
    cerrarButacas();
    PushNotify("Butacas seleccionadas", "Pulsa «Realizar pago» para completar la compra");
}

async function comprarEntradas(sesionId, seleccion, cantidad, butacaIds) {
    const nombre = document.getElementById("user-nombre").textContent;
    try {
        const resp = await fetch("http://localhost:8080/api/comprar", {
            method: "POST",
            headers: cabecerasAuth({ "Content-Type": "application/json" }),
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
    }
};

const AYUDA_CONTACTO_DEFECTO = {
    asunto: "Resumen breve (opcional)",
    mensaje: "Cuéntanos qué necesitas con detalle...",
    ayuda: "Selecciona el tipo de contacto para ver qué información nos ayuda más."
};

let prefillContacto = { activo: false, nombre: "", email: "" };

// Si hay sesión, rellena nombre y email con los originales de la cuenta (se pueden modificar)
function actualizarPrefillContacto() {
    const campoNombre = document.getElementById("contacto-nombre");
    const campoEmail = document.getElementById("contacto-email");
    const aviso = document.getElementById("contacto-prefill");
    if (!campoNombre || !campoEmail) return;
    const usuario = getUsuarioSesion();
    const autenticado = Boolean(getToken() && usuario);
    const nombreCuenta = autenticado ? String(usuario.nombre || "").trim() : "";
    const emailCuenta = autenticado ? String(usuario.email || "").trim() : "";

    if (autenticado && emailCuenta) {
        campoNombre.value = nombreCuenta;
        campoEmail.value = emailCuenta;
        prefillContacto = { activo: true, nombre: nombreCuenta, email: emailCuenta };
        if (aviso) {
            aviso.textContent = "Estos son tu nombre y tu email originales de tu cuenta. Puedes modificarlos antes de enviar.";
            aviso.hidden = false;
        }
        return;
    }

    if (prefillContacto.activo) {
        if (campoNombre.value === prefillContacto.nombre) campoNombre.value = "";
        if (campoEmail.value === prefillContacto.email) campoEmail.value = "";
    }
    prefillContacto = { activo: false, nombre: "", email: "" };
    if (aviso) {
        aviso.hidden = true;
        aviso.textContent = "";
    }
}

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

// Abre Contacto con el tipo «Devolución» y los datos de la entrada ya escritos.
// Las devoluciones las procesa el equipo, no se borran desde la ventana de Tickets.
function irAContactoDevolucion(ticket) {
    const tipo = document.getElementById("contacto-tipo");
    const asunto = document.getElementById("contacto-asunto");
    const mensaje = document.getElementById("contacto-mensaje");
    const caja = document.getElementById("mensaje-contacto");
    const seccion = document.getElementById("contacto");
    if (!tipo || !asunto || !mensaje) return;

    actualizarPrefillContacto();
    tipo.value = "Devolución";
    actualizarAyudaContacto();

    const precio = Number(ticket.precio_total);
    const importe = Number.isFinite(precio)
        ? precio.toFixed(2).replace(".", ",") + " €"
        : String(ticket.precio_total || "");
    asunto.value = "Devolución de mi entrada de " + (ticket.pelicula || "la película");
    mensaje.value =
        "Hola, quiero solicitar la devolución de esta entrada:\n" +
        "- Película: " + (ticket.pelicula || "—") + "\n" +
        "- Sala: " + (ticket.sala || "—") + (ticket.tipo_sala ? " (" + ticket.tipo_sala + ")" : "") + "\n" +
        "- Fecha y hora: " + formatearFechaHoraSesion(ticket.fecha_hora) + "\n" +
        "- Butaca: fila " + (ticket.fila != null ? ticket.fila : "—") +
        ", número " + (ticket.numero_butaca != null ? ticket.numero_butaca : "—") + "\n" +
        "- Tipo: " + (ticket.seleccion || "—") + (importe ? " · " + importe : "") + "\n\n" +
        "Gracias.";
    actualizarContadorContacto();
    if (caja) {
        caja.textContent = "";
        caja.classList.remove("ok");
    }

    if (seccion) {
        seccion.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    setTimeout(() => mensaje.focus({ preventScroll: true }), 350);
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

    const confirmacion = await Swal.fire({
        title: "¿Enviar el mensaje?",
        text: "Lo recibirá el equipo de Taquik y te responderemos en el email indicado.",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Sí, enviar",
        cancelButtonText: "Cancelar",
        background: "#1e293b",
        color: "#cbd5e1",
        confirmButtonColor: "#f97316",
        cancelButtonColor: "#475569"
    });
    if (!confirmacion || !confirmacion.isConfirmed) return;

    boton.disabled = true;
    boton.textContent = "Enviando...";

    try {
        const respuesta = await fetch("http://localhost:8080/api/contacto", {
            method: "POST",
            headers: cabecerasAuth({ "Content-Type": "application/json" }),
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
        actualizarPrefillContacto();
        caja.classList.add("ok");
        caja.textContent = "¡Mensaje enviado! Te contestaremos en el email que nos has dejado.";
    } catch (error) {
        caja.textContent = error.message || "No se ha podido enviar el mensaje. Inténtalo de nuevo.";
    } finally {
        boton.disabled = false;
        boton.textContent = "Enviar mensaje";
    }
}

// ---------- Salas: editar y eliminar (solo ADMIN) ----------

function salaCoincide(sala, id) {
    const clave = sala.tipo_sala_id != null ? sala.tipo_sala_id : sala.id;
    return String(clave) === String(id);
}

function abrirEditarSala(tipoSalaId) {
    const usuario = getUsuarioSesion();
    if (!usuario || usuario.rol !== "ADMIN" || !getToken()) {
        pushNotifyError("Error", "Solo un administrador puede editar salas");
        return;
    }
    const sala = salasCache.find(s => salaCoincide(s, tipoSalaId));
    if (!sala) {
        pushNotifyError("Error", "Sala no encontrada");
        return;
    }
    document.getElementById("sala-id").value = tipoSalaId;
    document.getElementById("sala-nombre").value = sala.tipo || sala.nombre || "";
    const pAle = Number(sala.precio_aleatorio);
    const pEle = Number(sala.precio_elegido);
    document.getElementById("sala-precio-aleatorio").value = Number.isFinite(pAle) ? pAle.toFixed(2) : "";
    document.getElementById("sala-precio-elegido").value = Number.isFinite(pEle) ? pEle.toFixed(2) : "";
    document.getElementById("sala-descripcion").value = sala.descripcion || "";
    const caja = document.getElementById("sala-mensaje");
    caja.textContent = "";
    caja.classList.remove("ok");
    document.getElementById("modal-sala").hidden = false;
    document.getElementById("sala-nombre").focus();
}

function cerrarModalSala() {
    const modal = document.getElementById("modal-sala");
    if (modal) modal.hidden = true;
}

async function guardarSala() {
    const usuario = getUsuarioSesion();
    if (!usuario || usuario.rol !== "ADMIN" || !getToken()) {
        pushNotifyError("Error", "Solo un administrador puede editar salas");
        cerrarModalSala();
        return;
    }
    const id = document.getElementById("sala-id").value;
    const nombre = document.getElementById("sala-nombre").value.trim();
    const valorAleatorio = document.getElementById("sala-precio-aleatorio").value;
    const valorElegido = document.getElementById("sala-precio-elegido").value;
    const descripcion = document.getElementById("sala-descripcion").value.trim();
    const caja = document.getElementById("sala-mensaje");
    const boton = document.getElementById("btn-guardar-sala");

    caja.textContent = "";
    caja.classList.remove("ok");

    if (!nombre) {
        caja.textContent = "El nombre de la sala es obligatorio.";
        return;
    }
    if (nombre.length > 100) {
        caja.textContent = "El nombre de la sala no puede superar los 100 caracteres.";
        return;
    }
    const precioAleatorio = Number(valorAleatorio);
    const precioElegido = Number(valorElegido);
    if (valorAleatorio === "" || !Number.isFinite(precioAleatorio) || precioAleatorio < 0 || precioAleatorio > 999.99) {
        caja.textContent = "El precio aleatorio debe estar entre 0 y 999.99.";
        return;
    }
    if (valorElegido === "" || !Number.isFinite(precioElegido) || precioElegido < 0 || precioElegido > 999.99) {
        caja.textContent = "El precio elegido debe estar entre 0 y 999.99.";
        return;
    }
    if (descripcion.length > 1000) {
        caja.textContent = "La descripción no puede superar los 1000 caracteres.";
        return;
    }
    if (boton && boton.disabled) return;

    if (boton) { boton.disabled = true; boton.textContent = "Guardando..."; }
    try {
        const datos = await apiJson("/api/salas/" + encodeURIComponent(id), {
            method: "PUT",
            auth: true,
            body: {
                nombre: nombre,
                precio_aleatorio: precioAleatorio,
                precio_elegido: precioElegido,
                descripcion: descripcion
            }
        });
        cerrarModalSala();
        PushNotify("Salas", (datos && datos.mensaje) || "Sala actualizada correctamente");
        await MostrarSalas();
        MostrarSesiones();
        if (typeof cargarSelectsCatalogoPanel === "function") cargarSelectsCatalogoPanel();
    } catch (error) {
        caja.textContent = error.message || "No se pudo actualizar la sala.";
    } finally {
        if (boton) { boton.disabled = false; boton.textContent = "Guardar cambios"; }
    }
}

async function eliminarSala(tipoSalaId) {
    const usuario = getUsuarioSesion();
    if (!usuario || usuario.rol !== "ADMIN" || !getToken()) {
        pushNotifyError("Error", "Solo un administrador puede eliminar salas");
        return;
    }
    const sala = salasCache.find(s => salaCoincide(s, tipoSalaId));
    const nombreSala = sala ? (sala.tipo || sala.nombre || "esta sala") : "esta sala";
    const resultado = await Swal.fire({
        title: "¿Eliminar la sala?",
        text: "Se eliminará \"" + nombreSala + "\" y sus butacas. Si tiene sesiones o tickets asociados no se podrá borrar.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Sí, eliminar",
        cancelButtonText: "Cancelar",
        background: "#1e293b",
        color: "#cbd5e1",
        confirmButtonColor: "#dc2626",
        cancelButtonColor: "#475569"
    });
    if (!resultado.isConfirmed) return;

    try {
        const datos = await apiJson("/api/salas/" + encodeURIComponent(tipoSalaId), { method: "DELETE", auth: true });
        PushNotify("Salas", (datos && datos.mensaje) || "Sala eliminada correctamente");
        await MostrarSalas();
        MostrarSesiones();
        if (typeof cargarSelectsCatalogoPanel === "function") cargarSelectsCatalogoPanel();
    } catch (error) {
        pushNotifyError("Error", error.message || "No se pudo eliminar la sala");
    }
}

// ---------- Reseñas ----------

let resenasCargadas = [];
let miResena = null;

function formatearFechaHoraAdmin(valor) {
    if (!valor) return "—";
    const texto = String(valor).replace("T", " ").trim();
    const partes = texto.split(/\s+/);
    const fecha = (partes[0] || "").split("-");
    const hora = (partes[1] || "").slice(0, 5);
    if (fecha.length !== 3) return texto || "—";
    return fecha[2] + "/" + fecha[1] + "/" + fecha[0] + (hora ? " " + hora : "");
}

function formatearFechaResena(valor) {
    if (!valor) return "";
    const texto = String(valor).replace("T", " ").trim();
    const fecha = (texto.split(/\s+/)[0] || "").split("-");
    if (fecha.length !== 3) return texto;
    return fecha[2] + "/" + fecha[1] + "/" + fecha[0];
}

async function cargarResenas() {
    const lista = document.getElementById("lista-resenas");
    const estado = document.getElementById("resenas-estado");
    if (!lista) return;
    try {
        const datos = await apiJson("/api/resenas");
        resenasCargadas = Array.isArray(datos) ? datos : (datos && Array.isArray(datos.resenias) ? datos.resenias : []);
    } catch (error) {
        resenasCargadas = [];
        miResena = null;
        if (estado) estado.textContent = "No se pudieron cargar las reseñas.";
        lista.textContent = "";
        return;
    }
    if (getToken()) {
        try {
            const mia = await apiJson("/api/resenas/mia", { auth: true });
            miResena = mia && mia.resenia ? mia.resenia : null;
        } catch (_) {
            miResena = null;
        }
    } else {
        miResena = null;
    }
    pintarResenas();
    actualizarBotonFormularioResena();
}

function pintarResenas() {
    const lista = document.getElementById("lista-resenas");
    const estado = document.getElementById("resenas-estado");
    if (!lista) return;
    lista.textContent = "";

    if (estado) {
        if (resenasCargadas.length === 0) {
            estado.hidden = false;
            estado.textContent = "Todavía no hay reseñas publicadas.";
        } else {
            estado.hidden = false;
            estado.textContent = resenasCargadas.length === 1
                ? "1 reseña publicada"
                : resenasCargadas.length + " reseñas publicadas";
        }
    }

    if (resenasCargadas.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "resenas-vacio";
        vacio.textContent = "Sé el primero en compartir tu opinión sobre Taquik.";
        lista.appendChild(vacio);
        return;
    }

    const usuario = getUsuarioSesion();
    const fragmento = document.createDocumentFragment();

    resenasCargadas.forEach(r => {
        const tarjeta = document.createElement("article");
        tarjeta.className = "resena-card";
        const propia = Boolean(usuario && r.usuario_id != null && Number(usuario.id) === Number(r.usuario_id));
        if (propia) tarjeta.classList.add("resena-propia");

        const cabecera = document.createElement("div");
        cabecera.className = "resena-card-cabecera";

        const avatar = document.createElement("span");
        avatar.className = "resena-avatar";
        avatar.setAttribute("aria-hidden", "true");
        const nombreAutor = String(r.autor || "Anónimo").trim();
        avatar.textContent = (nombreAutor.charAt(0) || "?").toUpperCase();

        const identidad = document.createElement("div");
        identidad.className = "resena-identidad";

        const autor = document.createElement("span");
        autor.className = "resena-autor";
        autor.textContent = nombreAutor || "Anónimo";
        if (propia) {
            const marca = document.createElement("span");
            marca.className = "resena-propia-etiqueta";
            marca.textContent = "Tu reseña";
            autor.appendChild(marca);
        }

        const fecha = document.createElement("span");
        fecha.className = "resena-fecha";
        fecha.textContent = formatearFechaResena(r.fecha);

        identidad.append(autor, fecha);
        cabecera.append(avatar, identidad);

        const puntos = Number(r.puntuacion);
        if (Number.isInteger(puntos) && puntos >= 1 && puntos <= 5) {
            const estrellas = document.createElement("span");
            estrellas.className = "resena-puntuacion";
            estrellas.setAttribute("role", "img");
            estrellas.setAttribute("aria-label", "Puntuación: " + puntos + " de 5");
            estrellas.title = puntos + " de 5";
            for (let i = 1; i <= 5; i++) {
                const estrella = document.createElement("span");
                estrella.textContent = "★";
                if (i > puntos) estrella.className = "resena-estrella-vacia";
                estrella.setAttribute("aria-hidden", "true");
                estrellas.appendChild(estrella);
            }
            cabecera.appendChild(estrellas);
        }

        const texto = document.createElement("p");
        texto.className = "resena-texto";
        texto.textContent = r.texto || "";

        tarjeta.append(cabecera, texto);
        fragmento.appendChild(tarjeta);
    });

    lista.appendChild(fragmento);
}

function actualizarBotonFormularioResena() {
    const boton = document.getElementById("btn-escribir-resena");
    if (boton) boton.textContent = miResena ? "Editar mi reseña" : "Escribir reseña";
}

function actualizarUIResenas() {
    const boton = document.getElementById("btn-escribir-resena");
    const aviso = document.getElementById("resenas-aviso-sesion");
    const autenticado = Boolean(getToken() && getUsuarioSesion());
    if (boton) boton.hidden = !autenticado;
    if (aviso) aviso.hidden = autenticado;
    if (!autenticado) {
        const form = document.getElementById("form-resena");
        if (form && !form.hidden) {
            form.hidden = true;
            form.reset();
            const caja = document.getElementById("resena-mensaje");
            if (caja) caja.textContent = "";
        }
    }
    actualizarBotonFormularioResena();
}

function actualizarContadorResena() {
    const texto = document.getElementById("resena-texto");
    const contador = document.getElementById("resena-contador");
    if (!texto || !contador) return;
    contador.textContent = texto.value.length + " / " + texto.maxLength;
}

function abrirFormularioResena() {
    if (!getToken() || !getUsuarioSesion()) return;
    const form = document.getElementById("form-resena");
    const texto = document.getElementById("resena-texto");
    const selectPuntuacion = document.getElementById("resena-puntuacion");
    const titulo = document.getElementById("resena-form-titulo");
    const boton = document.getElementById("btn-guardar-resena");
    const caja = document.getElementById("resena-mensaje");
    if (!form) return;
    if (titulo) titulo.textContent = miResena ? "Editar tu reseña" : "Escribir una reseña";
    if (boton) boton.textContent = miResena ? "Guardar cambios" : "Publicar reseña";
    if (caja) { caja.textContent = ""; caja.classList.remove("ok"); }
    if (texto) texto.value = miResena && miResena.texto ? miResena.texto : "";
    if (selectPuntuacion) selectPuntuacion.value = miResena && miResena.puntuacion != null ? String(miResena.puntuacion) : "";
    form.hidden = false;
    actualizarContadorResena();
    if (texto) texto.focus();
}

function cerrarFormularioResena() {
    const form = document.getElementById("form-resena");
    const caja = document.getElementById("resena-mensaje");
    if (form) {
        form.hidden = true;
        form.reset();
    }
    if (caja) { caja.textContent = ""; caja.classList.remove("ok"); }
    actualizarContadorResena();
    actualizarBotonFormularioResena();
}

function alternarFormularioResena() {
    if (!getToken() || !getUsuarioSesion()) {
        pushNotifyError("Error", "Inicia sesión para escribir una reseña");
        abrirLogin();
        return;
    }
    const form = document.getElementById("form-resena");
    if (!form) return;
    if (form.hidden) abrirFormularioResena();
    else cerrarFormularioResena();
}

async function guardarResena() {
    if (!getToken() || !getUsuarioSesion()) {
        pushNotifyError("Error", "Debes iniciar sesión para escribir una reseña");
        abrirLogin();
        return;
    }
    const caja = document.getElementById("resena-mensaje");
    const boton = document.getElementById("btn-guardar-resena");
    const texto = document.getElementById("resena-texto").value.trim();
    const selectPuntuacion = document.getElementById("resena-puntuacion");

    if (caja) { caja.textContent = ""; caja.classList.remove("ok"); }
    if (texto.length < 5) {
        if (caja) caja.textContent = "La reseña debe tener al menos 5 caracteres.";
        return;
    }
    if (texto.length > 1000) {
        if (caja) caja.textContent = "La reseña no puede superar los 1000 caracteres.";
        return;
    }
    let puntuacion = null;
    if (selectPuntuacion && selectPuntuacion.value !== "") {
        puntuacion = Number(selectPuntuacion.value);
        if (!Number.isInteger(puntuacion) || puntuacion < 1 || puntuacion > 5) {
            if (caja) caja.textContent = "La puntuación debe ser un número entero entre 1 y 5.";
            return;
        }
    }
    if (boton && boton.disabled) return;

    const esEdicion = Boolean(miResena);
    const confirmacion = await Swal.fire({
        title: esEdicion ? "¿Guardar los cambios de tu reseña?" : "¿Publicar tu reseña?",
        text: esEdicion
            ? "Tu reseña actual se sustituirá por esta nueva versión."
            : "Tu reseña se publicará en la sección de reseñas de Taquik.",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: esEdicion ? "Sí, guardar cambios" : "Sí, publicar",
        cancelButtonText: "Cancelar",
        background: "#1e293b",
        color: "#cbd5e1",
        confirmButtonColor: "#f97316",
        cancelButtonColor: "#475569"
    });
    if (!confirmacion || !confirmacion.isConfirmed) {
        if (caja) caja.textContent = esEdicion ? "No se han guardado los cambios." : "No se ha publicado la reseña.";
        return;
    }

    if (boton) { boton.disabled = true; boton.textContent = "Guardando..."; }

    try {
        let datos;
        try {
            datos = await apiJson("/api/resenas", {
                method: "POST",
                auth: true,
                body: { texto: texto, puntuacion: puntuacion, confirmar: esEdicion }
            });
        } catch (error) {
            const requiereConfirmacion = error.status === 409 && error.datos && error.datos.requiereConfirmacion;
            if (!requiereConfirmacion) throw error;
            const resultado = await Swal.fire({
                title: "¿Seguro que quieres cambiar tu reseña anterior?",
                text: "Tu reseña actual se sustituirá por la nueva.",
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: "Sí, cambiarla",
                cancelButtonText: "Cancelar",
                background: "#1e293b",
                color: "#cbd5e1",
                confirmButtonColor: "#f97316",
                cancelButtonColor: "#475569"
            });
            if (!resultado.isConfirmed) {
                if (caja) caja.textContent = "No se ha cambiado tu reseña.";
                return;
            }
            datos = await apiJson("/api/resenas", {
                method: "POST",
                auth: true,
                body: { texto: texto, puntuacion: puntuacion, confirmar: true }
            });
        }
        const actualizada = Boolean(datos && datos.actualizada);
        PushNotify("Reseñas", (datos && datos.mensaje) || (actualizada ? "Tu reseña se ha actualizado correctamente" : "Tu reseña se ha publicado correctamente"));
        cerrarFormularioResena();
        await cargarResenas();
    } catch (error) {
        if (caja) caja.textContent = error.message || "No se pudo guardar la reseña.";
    } finally {
        if (boton) {
            boton.disabled = false;
            boton.textContent = miResena ? "Guardar cambios" : "Publicar reseña";
        }
    }
}


// ---------- Panel de staff: Admin Panel / Work Panel ----------

let reportesCache = [];
let resueltosPorPersonaCache = [];
let reporteSeleccionadoId = null;
let filtroReportesActual = "pendientes";
let peticionReportes = 0;
let accionReporteEnCurso = false;
let tabAdminActual = "reportes";

function crearNodo(etiqueta, clase, texto) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto !== undefined && texto !== null) nodo.textContent = texto;
    return nodo;
}

function crearChip(clase, texto) {
    return crearNodo("span", "chip " + (clase || ""), texto);
}

function chipEstadoReporte(estado) {
    const clave = String(estado || "").toUpperCase();
    const mapa = {
        PENDIENTE: ["chip-pendiente", "Pendiente"],
        EN_CURSO: ["chip-curso", "En curso"],
        RESUELTO: ["chip-resuelto", "Resuelto"],
        DESESTIMADO: ["chip-desestimado", "Desestimado"]
    };
    const par = mapa[clave] || ["chip-pendiente", clave || "—"];
    return crearChip(par[0], par[1]);
}

function chipRol(rol) {
    const clave = String(rol || "").toUpperCase();
    if (clave === "ADMIN") return crearChip("chip-admin", "Administrador");
    if (clave === "SUPPORTER") return crearChip("chip-supporter", "Supporter");
    return crearChip("chip-cliente", "Cliente");
}

function prepararPanelStaff(rol) {
    const esAdmin = rol === "ADMIN";
    const titulo = document.getElementById("admin-titulo");
    if (titulo) titulo.textContent = esAdmin ? "Admin Panel" : "Work Panel";
    const nota = document.getElementById("admin-rol-nota");
    if (nota) nota.hidden = esAdmin;
    const tabCatalogo = document.getElementById("admin-tab-catalogo");
    if (tabCatalogo) tabCatalogo.hidden = !esAdmin;
    document.querySelectorAll("#modal-admin [data-solo-admin]").forEach(nodo => { nodo.hidden = !esAdmin; });
    const introUsuarios = document.getElementById("admin-usuarios-intro");
    if (introUsuarios) {
        introUsuarios.textContent = esAdmin
            ? "Consulta los usuarios registrados, cambia su rol entre Cliente y Supporter o elimina cuentas sin registros asociados."
            : "Consulta los usuarios registrados. Solo un administrador puede cambiar roles, crear o eliminar usuarios.";
    }
    reportesCache = [];
    resueltosPorPersonaCache = [];
    ticketsStaffCache = [];
    usuariosAdminCache = [];
    filtroReportesActual = "pendientes";
    ocultarDetalleReporte();
    const aviso = document.getElementById("reportes-aviso");
    if (aviso) { aviso.hidden = true; aviso.textContent = ""; }
    const resueltos = document.getElementById("reportes-resueltos-por-persona");
    if (resueltos) resueltos.textContent = "";
    const resultadoTickets = document.getElementById("tickets-filtro-resultado");
    if (resultadoTickets) resultadoTickets.textContent = "";
    CAMPOS_FILTRO_TICKETS.forEach(idCampo => {
        const campo = document.getElementById(idCampo);
        if (campo) campo.value = "";
    });
    if (esAdmin && typeof crearOpcionesCategoria === "function") crearOpcionesCategoria();
    if (esAdmin && typeof cargarSelectsCatalogoPanel === "function") cargarSelectsCatalogoPanel();
    cambiarTabAdmin("reportes");
}

function cambiarTabAdmin(tab) {
    const usuario = getUsuarioSesion() || {};
    const esAdmin = usuario.rol === "ADMIN";
    if ((tab === "catalogo" || tab === "debug") && !esAdmin) tab = "reportes";
    tabAdminActual = tab;
    document.querySelectorAll("#modal-admin .admin-tab").forEach(boton => {
        const activo = boton.dataset.tab === tab;
        boton.classList.toggle("activo", activo);
        boton.setAttribute("aria-selected", String(activo));
    });
    ["reportes", "tickets", "usuarios", "catalogo", "debug"].forEach(nombre => {
        const panel = document.getElementById("admin-panel-" + nombre);
        if (panel) panel.hidden = nombre !== tab;
    });
    if (tab === "reportes") {
        cargarReportes();
    } else if (tab === "tickets") {
        cargarTicketsStaff();
    } else if (tab === "usuarios") {
        cargarUsuariosAdmin();
    } else if (tab === "catalogo") {
        if (typeof crearOpcionesCategoria === "function") crearOpcionesCategoria();
        if (typeof cargarSelectsCatalogoPanel === "function") cargarSelectsCatalogoPanel();
    } else if (tab === "debug") {
        if (typeof cargarSelectsDebug === "function") cargarSelectsDebug();
    }
}

function cumpleFiltroReporte(r, filtro) {
    const estado = String(r.estado || "").toUpperCase();
    if (filtro === "pendientes") return estado === "PENDIENTE";
    if (filtro === "mios") return estado === "EN_CURSO" && Boolean(r.es_responsable);
    if (filtro === "otros") return estado === "EN_CURSO" && !r.es_responsable;
    if (filtro === "resueltos") return estado === "RESUELTO";
    if (filtro === "desestimados") return estado === "DESESTIMADO";
    return true;
}

async function cargarReportes() {
    const lista = document.getElementById("reportes-lista");
    if (!lista || !getToken()) return;
    const peticion = ++peticionReportes;
    if (reportesCache.length === 0) {
        lista.textContent = "";
        lista.appendChild(crearNodo("p", "admin-vacio", "Cargando reportes..."));
    }
    try {
        const datos = await apiJson("/api/reportes", { auth: true });
        if (peticion !== peticionReportes) return;
        reportesCache = Array.isArray(datos) ? datos : [];
        cargarResueltosPorPersona();
    } catch (error) {
        if (peticion !== peticionReportes) return;
        if (error.status === 401 || error.status === 403) {
            cuentaSesionInvalida(error.message);
            return;
        }
        lista.textContent = "";
        lista.appendChild(crearNodo("p", "admin-vacio", error.message || "No se pudieron cargar los reportes."));
        return;
    }
    if (reporteSeleccionadoId != null) {
        const actual = reportesCache.find(r => r.id === reporteSeleccionadoId);
        if (actual) pintarDetalleReporte(actual);
        else ocultarDetalleReporte();
    }
    pintarListaReportes();
}

function ocultarDetalleReporte() {
    const layout = document.getElementById("reportes-layout");
    const detalle = document.getElementById("reporte-detalle");
    const cuerpo = document.getElementById("reporte-detalle-cuerpo");
    if (layout) layout.classList.remove("reporte-abierto");
    if (detalle) detalle.hidden = true;
    if (cuerpo) cuerpo.textContent = "";
    reporteSeleccionadoId = null;
}

function cerrarDetalleReporte() {
    ocultarDetalleReporte();
    pintarListaReportes();
}

async function cargarResueltosPorPersona() {
    if (!getToken()) return;
    let datos;
    try {
        datos = await apiJson("/api/usuarios", { auth: true });
    } catch (error) {
        if (error.status === 401) { cuentaSesionInvalida(error.message); return; }
        return; // se conserva lo último mostrado
    }
    resueltosPorPersonaCache = Array.isArray(datos) ? datos : [];
    pintarResueltosPorPersona();
}

function pintarResueltosPorPersona() {
    const cont = document.getElementById("reportes-resueltos-por-persona");
    if (!cont) return;
    cont.textContent = "";
    const esStaff = u => {
        const rol = String(u.rol || "").toUpperCase();
        return rol === "ADMIN" || rol === "SUPPORTER";
    };
    const lista = resueltosPorPersonaCache
        .filter(u => Number(u.resueltos || 0) > 0 || esStaff(u))
        .sort((a, b) => Number(b.resueltos || 0) - Number(a.resueltos || 0)
            || String(a.nombre || "").localeCompare(String(b.nombre || ""), "es"));
    if (lista.length === 0) {
        cont.appendChild(crearNodo("p", "reportes-resueltos-vacio", "Todavía no hay reportes resueltos por nadie."));
        return;
    }
    lista.forEach(u => {
        const total = Number(u.resueltos || 0);
        const item = crearNodo("div", "reportes-resuelto-item");
        item.append(
            crearNodo("span", "reportes-resuelto-nombre", u.nombre || u.email || "Usuario"),
            chipRol(u.rol),
            crearNodo("span", "reportes-resuelto-cuenta", total + (total === 1 ? " resuelto" : " resueltos"))
        );
        cont.appendChild(item);
    });
}

function pintarListaReportes() {
    const cont = document.getElementById("reportes-lista");
    if (!cont) return;
    cont.textContent = "";
    ["pendientes", "mios", "otros", "resueltos", "desestimados"].forEach(filtro => {
        const cuenta = reportesCache.filter(r => cumpleFiltroReporte(r, filtro)).length;
        const nodo = document.querySelector('#modal-admin [data-cuenta="' + filtro + '"]');
        if (nodo) nodo.textContent = String(cuenta);
    });
    document.querySelectorAll("#modal-admin .filtro-reporte").forEach(boton => {
        const activo = boton.dataset.filtro === filtroReportesActual;
        boton.classList.toggle("activo", activo);
        boton.setAttribute("aria-pressed", String(activo));
    });

    const aviso = document.getElementById("reportes-aviso");
    if (aviso) {
        if (filtroReportesActual === "resueltos") {
            aviso.textContent = "Aviso: los reportes resueltos se borran automáticamente 5 días después de resolverse. Aquí solo aparecen los que aún no han caducado.";
            aviso.hidden = false;
        } else if (filtroReportesActual === "desestimados") {
            aviso.textContent = "Aviso: los reportes desestimados se borran automáticamente 5 días después de desestimarse. Aquí solo aparecen los que aún no han caducado.";
            aviso.hidden = false;
        } else {
            aviso.hidden = true;
            aviso.textContent = "";
        }
    }

    const visibles = reportesCache.filter(r => cumpleFiltroReporte(r, filtroReportesActual));
    if (visibles.length === 0) {
        const textoVacio = filtroReportesActual === "resueltos"
            ? "No hay reportes resueltos pendientes de borrado."
            : filtroReportesActual === "desestimados"
                ? "No hay reportes desestimados pendientes de borrado."
                : "No hay reportes en esta bandeja.";
        cont.appendChild(crearNodo("p", "admin-vacio", textoVacio));
        return;
    }
    visibles.forEach(r => {
        const item = crearNodo("article", "reporte-item");
        item.tabIndex = 0;
        item.setAttribute("role", "button");
        if (r.id === reporteSeleccionadoId) item.classList.add("activo");

        const top = crearNodo("div", "reporte-item-top");
        top.append(crearNodo("span", "chip chip-tipo", r.tipo || "Consulta"), chipEstadoReporte(r.estado));
        const titulo = crearNodo("h4", null, "#" + r.id + " · " + (r.asunto || r.tipo || "Sin asunto"));
        const desc = crearNodo("p", "reporte-item-desc", r.descripcion || "");
        const pie = crearNodo("div", "reporte-item-pie");
        pie.append(crearNodo("span", null, r.solicitante_nombre || r.contacto_nombre || "Invitado"), crearNodo("span", null, formatearFechaHoraAdmin(r.fecha_creacion)));
        const responsable = crearNodo("p", "reporte-item-responsable", r.responsable_nombre ? "Responsable: " + r.responsable_nombre : "Sin responsable asignado");

        item.append(top, titulo, desc, pie, responsable);
        if (r.fecha_borrado) {
            item.appendChild(crearNodo("p", "reporte-item-borrado", "Se borrará el " + formatearFechaHoraAdmin(r.fecha_borrado)));
        }
        const seleccionar = () => seleccionarReporte(r.id);
        item.addEventListener("click", seleccionar);
        item.addEventListener("keydown", evento => {
            if (evento.key === "Enter" || evento.key === " ") {
                evento.preventDefault();
                seleccionar();
            }
        });
        cont.appendChild(item);
    });
}

function cambiarFiltroReportes(filtro) {
    filtroReportesActual = filtro;
    ocultarDetalleReporte();
    pintarListaReportes();
}

function seleccionarReporte(id) {
    const reporte = reportesCache.find(r => r.id === id);
    if (!reporte) return;
    reporteSeleccionadoId = id;
    pintarDetalleReporte(reporte);
    pintarListaReportes();
}

function datoReporte(etiqueta, valor) {
    const caja = crearNodo("div", "reporte-dato");
    caja.append(crearNodo("span", "reporte-dato-etiqueta", etiqueta), crearNodo("strong", "reporte-dato-valor", valor || "—"));
    return caja;
}

function pintarDetalleReporte(r) {
    const cont = document.getElementById("reporte-detalle-cuerpo");
    const aside = document.getElementById("reporte-detalle");
    const layout = document.getElementById("reportes-layout");
    if (!cont || !aside) return;
    // Conserva lo que el usuario esté escribiendo si se repinta el mismo reporte
    const tarjetaPrevia = cont.querySelector(".reporte-detalle-card");
    const campoComentarioPrevio = document.getElementById("reporte-comentario");
    const campoSugerenciaPrevio = document.getElementById("reporte-sugerencia");
    const borrador = {
        id: tarjetaPrevia ? tarjetaPrevia.dataset.reporteId || null : null,
        comentario: campoComentarioPrevio ? campoComentarioPrevio.value : "",
        sugerencia: campoSugerenciaPrevio ? campoSugerenciaPrevio.value : ""
    };
    cont.textContent = "";
    const tarjeta = crearNodo("div", "reporte-detalle-card");
    tarjeta.dataset.reporteId = String(r.id);

    const top = crearNodo("div", "reporte-detalle-top");
    const titulo = crearNodo("h3", null, "Reporte #" + r.id + (r.asunto ? " · " + r.asunto : ""));
    const chips = crearNodo("div", "reporte-chips");
    chips.append(chipEstadoReporte(r.estado), crearNodo("span", "chip chip-tipo", r.tipo || "Consulta"));
    top.append(titulo, chips);
    tarjeta.appendChild(top);

    const meta = crearNodo("div", "reporte-meta-grid");
    const solicitante = (r.solicitante_nombre || "Invitado") + (r.solicitante_email ? " · " + r.solicitante_email : "");
    const contacto = (r.contacto_nombre || r.solicitante_nombre || "—") + (r.contacto_email ? " · " + r.contacto_email : "");
    meta.append(
        datoReporte("Solicitante", solicitante),
        datoReporte("Contacto", contacto),
        datoReporte("Responsable actual", r.responsable_nombre || "Sin asignar"),
        datoReporte("Tipo", r.tipo || "—"),
        datoReporte("Creado", formatearFechaHoraAdmin(r.fecha_creacion)),
        datoReporte("Última actualización", formatearFechaHoraAdmin(r.fecha_actualizacion))
    );
    tarjeta.appendChild(meta);

    const bloqueDesc = crearNodo("div", "reporte-bloque");
    bloqueDesc.appendChild(crearNodo("h4", null, "Descripción"));
    bloqueDesc.appendChild(crearNodo("p", "reporte-texto", r.descripcion || "Sin descripción."));
    tarjeta.appendChild(bloqueDesc);

    const bloqueSug = crearNodo("div", "reporte-bloque");
    bloqueSug.appendChild(crearNodo("h4", null, "Sugerencias para el responsable"));
    const sugerencias = Array.isArray(r.sugerencias) ? r.sugerencias : [];
    if (r.puede_ver_sugerencias) {
        if (sugerencias.length === 0) {
            bloqueSug.appendChild(crearNodo("p", "reporte-nota", "Todavía no hay sugerencias para este reporte."));
        } else {
            const listaSug = crearNodo("div", "reporte-sugerencias-lista");
            sugerencias.forEach(s => {
                const item = crearNodo("div", "reporte-sugerencia");
                item.appendChild(crearNodo("p", "reporte-sugerencia-texto", s.texto || ""));
                item.appendChild(crearNodo("span", "reporte-sugerencia-meta", (s.usuario_nombre || "Staff") + " · " + formatearFechaHoraAdmin(s.fecha)));
                listaSug.appendChild(item);
            });
            bloqueSug.appendChild(listaSug);
        }
    } else {
        bloqueSug.appendChild(crearNodo("p", "reporte-nota", "Solo el responsable del reporte y administración pueden ver el contenido de las sugerencias."));
    }
    if (r.puede_sugerir) {
        const campo = crearNodo("textarea", "reporte-campo");
        campo.id = "reporte-sugerencia";
        campo.maxLength = 1000;
        campo.rows = 2;
        campo.placeholder = "Escribe una sugerencia para el responsable (3 a 1000 caracteres)...";
        campo.setAttribute("aria-label", "Sugerencia para el responsable");
        const btn = crearNodo("button", "btn-admin-secundario", "Enviar sugerencia");
        btn.type = "button";
        btn.addEventListener("click", () => {
            const texto = campo.value.trim();
            if (texto.length < 3) { pushNotifyError("Sugerencia", "Escribe al menos 3 caracteres en la sugerencia."); campo.focus(); return; }
            if (texto.length > 1000) { pushNotifyError("Sugerencia", "La sugerencia no puede superar los 1000 caracteres."); return; }
            accionReporte(r.id, "sugerir", texto);
        });
        const fila = crearNodo("div", "reporte-sugerencia-envio");
        fila.append(campo, btn);
        bloqueSug.appendChild(fila);
    }
    tarjeta.appendChild(bloqueSug);

    const bloqueAcc = crearNodo("div", "reporte-bloque");
    bloqueAcc.appendChild(crearNodo("h4", null, "Acciones"));
    const finalizado = String(r.estado || "").toUpperCase() === "RESUELTO" || String(r.estado || "").toUpperCase() === "DESESTIMADO";
    if (finalizado) {
        bloqueAcc.appendChild(crearNodo("p", "reporte-nota", "Este reporte está cerrado (" + r.estado + "). No admite más acciones."));
        if (r.fecha_borrado) {
            bloqueAcc.appendChild(crearNodo("p", "reporte-borrado-aviso",
                "Se borrará automáticamente el " + formatearFechaHoraAdmin(r.fecha_borrado) + " (5 días después de cerrarse)."));
        }
    } else {
        const botones = crearNodo("div", "reporte-botones");
        if (r.puede_asumir) {
            const btnAsumir = crearNodo("button", "btn-admin-principal", "Asumir reporte");
            btnAsumir.type = "button";
            btnAsumir.addEventListener("click", () => accionReporte(r.id, "asumir"));
            botones.appendChild(btnAsumir);
        }
        let campoComentario = null;
        if (r.puede_responder) {
            const etiqueta = crearNodo("label", "reporte-campo-etiqueta", "Respuesta o comentario");
            etiqueta.setAttribute("for", "reporte-comentario");
            campoComentario = crearNodo("textarea", "reporte-campo");
            campoComentario.id = "reporte-comentario";
            campoComentario.maxLength = 2000;
            campoComentario.rows = 3;
            campoComentario.placeholder = "Respuesta (obligatoria al responder) o comentario para resolver, desestimar o delegar (opcional)...";
            bloqueAcc.append(etiqueta, campoComentario);
            const btnResponder = crearNodo("button", "btn-admin-principal", "Responder");
            btnResponder.type = "button";
            btnResponder.addEventListener("click", () => {
                const texto = campoComentario.value.trim();
                if (texto.length < 2) { pushNotifyError("Respuesta", "Escribe una respuesta de al menos 2 caracteres."); campoComentario.focus(); return; }
                if (texto.length > 2000) { pushNotifyError("Respuesta", "La respuesta no puede superar los 2000 caracteres."); return; }
                accionReporte(r.id, "responder", texto);
            });
            botones.appendChild(btnResponder);
        }
        if (r.puede_resolver) {
            const leerComentario = () => (campoComentario ? campoComentario.value.trim() : "");
            const btnResolver = crearNodo("button", "btn-admin-exito", "Resolver");
            btnResolver.type = "button";
            btnResolver.addEventListener("click", () => accionReporte(r.id, "resolver", leerComentario()));
            const btnDesestimar = crearNodo("button", "btn-admin-peligro", "Desestimar");
            btnDesestimar.type = "button";
            btnDesestimar.addEventListener("click", () => accionReporte(r.id, "desestimar", leerComentario()));
            botones.append(btnResolver, btnDesestimar);
            if (r.responsable_id != null) {
                const btnDelegar = crearNodo("button", "btn-admin-secundario", "Delegar a Pendientes");
                btnDelegar.type = "button";
                btnDelegar.addEventListener("click", () => accionReporte(r.id, "delegar", leerComentario()));
                botones.appendChild(btnDelegar);
            }
        }
        if (botones.childNodes.length > 0) bloqueAcc.appendChild(botones);
        else bloqueAcc.appendChild(crearNodo("p", "reporte-nota", "No tienes acciones disponibles sobre este reporte."));
        if (!r.puede_resolver && r.puede_responder) {
            bloqueAcc.appendChild(crearNodo("p", "reporte-nota", "Solo el responsable actual o un administrador pueden resolver, desestimar o delegar este reporte."));
        }
    }
    tarjeta.appendChild(bloqueAcc);

    const bloqueHist = crearNodo("div", "reporte-bloque");
    bloqueHist.appendChild(crearNodo("h4", null, "Historial"));
    const historial = Array.isArray(r.historial) ? r.historial : [];
    if (historial.length === 0) {
        bloqueHist.appendChild(crearNodo("p", "reporte-nota", "Sin movimientos registrados."));
    } else {
        const nombresAccion = {
            CREADO: "Reporte creado",
            ASUMIDO: "Asumido",
            SUGERENCIA: "Sugerencia añadida",
            RESPUESTA: "Respuesta",
            RESUELTO: "Resuelto",
            DESESTIMADO: "Desestimado",
            DELEGADO: "Devuelto a Pendientes"
        };
        const listaHist = crearNodo("div", "reporte-historial");
        historial.forEach(h => {
            const item = crearNodo("div", "historial-item");
            const accion = String(h.accion || "").toUpperCase();
            const cabecera = crearNodo("div", "historial-cabecera");
            cabecera.append(crearNodo("strong", null, nombresAccion[accion] || accion || "Movimiento"), crearNodo("span", "historial-fecha", formatearFechaHoraAdmin(h.fecha)));
            item.appendChild(cabecera);
            item.appendChild(crearNodo("span", "historial-usuario", h.usuario_nombre || "Sistema"));
            if (h.detalle) item.appendChild(crearNodo("p", "historial-detalle", h.detalle));
            listaHist.appendChild(item);
        });
        bloqueHist.appendChild(listaHist);
    }
    tarjeta.appendChild(bloqueHist);
    cont.appendChild(tarjeta);
    aside.hidden = false;
    if (layout) layout.classList.add("reporte-abierto");
    if (String(borrador.id) === String(r.id)) {
        const comentario = document.getElementById("reporte-comentario");
        if (comentario && borrador.comentario) comentario.value = borrador.comentario;
        const sugerencia = document.getElementById("reporte-sugerencia");
        if (sugerencia && borrador.sugerencia) sugerencia.value = borrador.sugerencia;
    }
}

async function accionReporte(id, accion, texto) {
    if (accionReporteEnCurso) return;
    if (!getToken()) { pushNotifyError("Error", "Debes iniciar sesión para realizar esta acción"); return; }
    accionReporteEnCurso = true;
    try {
        const opciones = { method: "POST", auth: true };
        if (accion !== "asumir") opciones.body = { texto: texto || "" };
        const datos = await apiJson("/api/reportes/" + id + "/" + accion, opciones);
        PushNotify("Reportes", (datos && datos.mensaje) || "Acción realizada correctamente");
        if (accion === "asumir") filtroReportesActual = "mios";
        else if (accion === "delegar") filtroReportesActual = "pendientes";
        else if (accion === "resolver") filtroReportesActual = "resueltos";
        else if (accion === "desestimar") filtroReportesActual = "desestimados";
        if (datos && datos.reporte) {
            const indice = reportesCache.findIndex(r => r.id === id);
            if (indice >= 0) reportesCache[indice] = datos.reporte;
            reporteSeleccionadoId = id;
            // El campo que se acaba de enviar se vacía; los demás borradores se conservan
            if (accion === "responder") {
                const campo = document.getElementById("reporte-comentario");
                if (campo) campo.value = "";
            } else if (accion === "sugerir") {
                const campo = document.getElementById("reporte-sugerencia");
                if (campo) campo.value = "";
            }
            pintarDetalleReporte(datos.reporte);
            // Refresca contadores y bandeja con la caché ya actualizada, sin otra
            // petición asíncrona que pueda repintar encima mientras se escribe.
            pintarListaReportes();
            if (accion === "resolver") cargarResueltosPorPersona();
        } else {
            await cargarReportes();
            if (accion === "resolver") cargarResueltosPorPersona();
        }
    } catch (error) {
        if (error.status === 401 || error.status === 403 && !String(error.message || "").toLowerCase().includes("responsable")) {
            /* permisos de staff: refrescar sesión si ha caducado */
            if (error.status === 401) cuentaSesionInvalida(error.message);
            else pushNotifyError("Error", error.message || "No se pudo completar la acción");
        } else {
            pushNotifyError("Error", error.message || "No se pudo completar la acción");
        }
    } finally {
        accionReporteEnCurso = false;
    }
}

function cuentaSesionInvalida(mensaje) {
    limpiarSesionLocal();
    aplicarSesionUI();
    cerrarAdmin();
    pushNotifyError("Sesión", mensaje || "Tu sesión ha caducado. Vuelve a iniciar sesión.");
}


// ---------- Tickets (staff) ----------

let ticketsStaffCache = [];

const CAMPOS_FILTRO_TICKETS = [
    "tickets-filtro-nombre",
    "tickets-filtro-email",
    "tickets-filtro-pelicula",
    "tickets-filtro-sala",
    "tickets-filtro-tipo",
    "tickets-filtro-seleccion",
    "tickets-filtro-fecha",
    "tickets-filtro-cuenta"
];

function normalizarTextoTicket(valor) {
    return String(valor || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
}

function leerFiltrosTickets() {
    const valor = id => {
        const campo = document.getElementById(id);
        return campo ? String(campo.value || "").trim() : "";
    };
    return {
        nombre: normalizarTextoTicket(valor("tickets-filtro-nombre")),
        email: normalizarTextoTicket(valor("tickets-filtro-email")),
        pelicula: valor("tickets-filtro-pelicula"),
        sala: valor("tickets-filtro-sala"),
        tipo: valor("tickets-filtro-tipo"),
        seleccion: valor("tickets-filtro-seleccion"),
        fecha: valor("tickets-filtro-fecha"),
        cuenta: valor("tickets-filtro-cuenta")
    };
}

function hayFiltrosTickets(f) {
    return Boolean(f.nombre || f.email || f.pelicula || f.sala || f.tipo || f.seleccion || f.fecha || f.cuenta);
}

function cumpleFiltrosTicket(t, f) {
    if (f.nombre && !normalizarTextoTicket(t.usuario).includes(f.nombre)) return false;
    if (f.email && !normalizarTextoTicket(t.usuario_email).includes(f.email)) return false;
    if (f.pelicula && String(t.pelicula || "") !== f.pelicula) return false;
    if (f.sala && String(t.sala || "") !== f.sala) return false;
    if (f.tipo && String(t.tipo_sala || "") !== f.tipo) return false;
    if (f.seleccion && String(t.seleccion || "") !== f.seleccion) return false;
    if (f.fecha && String(t.fecha_hora || "").slice(0, 10) !== f.fecha) return false;
    if (f.cuenta === "con" && !String(t.usuario_email || "").trim()) return false;
    if (f.cuenta === "invitado" && String(t.usuario_email || "").trim()) return false;
    return true;
}

function actualizarOpcionesFiltroTickets() {
    const poblar = (id, valores, etiquetaVacia) => {
        const select = document.getElementById(id);
        if (!select) return;
        const anterior = select.value;
        select.textContent = "";
        const vacia = document.createElement("option");
        vacia.value = "";
        vacia.textContent = etiquetaVacia;
        select.appendChild(vacia);
        valores.forEach(valor => {
            const opcion = document.createElement("option");
            opcion.value = valor;
            opcion.textContent = valor;
            select.appendChild(opcion);
        });
        select.value = anterior && valores.includes(anterior) ? anterior : "";
    };
    const unicos = campo => [...new Set(
        ticketsStaffCache.map(t => String(t[campo] || "").trim()).filter(Boolean)
    )].sort((a, b) => a.localeCompare(b, "es"));
    poblar("tickets-filtro-pelicula", unicos("pelicula"), "Todas las películas");
    poblar("tickets-filtro-sala", unicos("sala"), "Todas las salas");
    poblar("tickets-filtro-tipo", unicos("tipo_sala"), "Todos los tipos de sala");
}

function inicializarFiltrosTickets() {
    CAMPOS_FILTRO_TICKETS.forEach(id => {
        const campo = document.getElementById(id);
        if (!campo) return;
        campo.addEventListener("input", pintarTicketsStaff);
        campo.addEventListener("change", pintarTicketsStaff);
    });
}

function limpiarFiltrosTickets() {
    CAMPOS_FILTRO_TICKETS.forEach(idCampo => {
        const campo = document.getElementById(idCampo);
        if (campo) campo.value = "";
    });
    pintarTicketsStaff();
}

async function cargarTicketsStaff() {
    const cont = document.getElementById("admin-tickets-lista");
    if (!cont || !getToken()) return;
    cont.textContent = "";
    cont.appendChild(crearNodo("p", "admin-vacio", "Cargando tickets..."));
    try {
        const datos = await apiJson("/api/tickets", { auth: true });
        ticketsStaffCache = Array.isArray(datos) ? datos : [];
        actualizarOpcionesFiltroTickets();
        pintarTicketsStaff();
    } catch (error) {
        if (error.status === 401) { cuentaSesionInvalida(error.message); return; }
        cont.textContent = "";
        cont.appendChild(crearNodo("p", "admin-vacio", error.message || "No se pudieron cargar los tickets."));
    }
}

function formatearPrecio(valor) {
    const numero = Number(valor);
    if (!Number.isFinite(numero)) return "—";
    return numero.toFixed(2).replace(".", ",") + " €";
}

function pintarTicketsStaff() {
    const cont = document.getElementById("admin-tickets-lista");
    if (!cont) return;
    const resultado = document.getElementById("tickets-filtro-resultado");
    const filtros = leerFiltrosTickets();
    const filtrando = hayFiltrosTickets(filtros);
    const visibles = filtrando ? ticketsStaffCache.filter(t => cumpleFiltrosTicket(t, filtros)) : ticketsStaffCache;
    if (resultado) {
        resultado.textContent = ticketsStaffCache.length === 0
            ? ""
            : (filtrando
                ? visibles.length + " de " + ticketsStaffCache.length + " tickets"
                : ticketsStaffCache.length + " tickets");
    }
    cont.textContent = "";
    if (ticketsStaffCache.length === 0) {
        cont.appendChild(crearNodo("p", "admin-vacio", "No hay tickets emitidos."));
        return;
    }
    if (visibles.length === 0) {
        cont.appendChild(crearNodo("p", "admin-vacio", "No hay tickets que coincidan con los filtros."));
        return;
    }
    visibles.forEach(t => {
        const tarjeta = crearNodo("article", "admin-ticket");

        const img = document.createElement("img");
        img.className = "admin-ticket-img";
        img.src = t.imagen || "imagenes/Logo.png";
        img.alt = "Cartel de " + (t.pelicula || "la película");
        img.loading = "lazy";
        img.addEventListener("error", () => { img.src = "imagenes/Logo.png"; }, { once: true });

        const info = crearNodo("div", "admin-ticket-info");
        const titulo = crearNodo("h4", null, (t.pelicula || "Película") + " · " + (t.sala || "Sala") + (t.tipo_sala ? " (" + t.tipo_sala + ")" : ""));
        info.appendChild(titulo);
        info.appendChild(crearNodo("p", "admin-ticket-linea", "Cliente: " + (t.usuario || "—") + (t.usuario_email ? " · " + t.usuario_email : "")));
        info.appendChild(crearNodo("p", "admin-ticket-linea", "Sesión: " + formatearFechaHoraAdmin(t.fecha_hora)));
        info.appendChild(crearNodo("p", "admin-ticket-linea", "Butaca: fila " + (t.fila || "—") + ", nº " + (t.numero_butaca != null ? t.numero_butaca : "—") + " · " + (t.seleccion || "—")));
        info.appendChild(crearNodo("p", "admin-ticket-linea admin-ticket-precio", "Importe: " + formatearPrecio(t.precio_total)));

        const btn = crearNodo("button", "btn-admin-peligro", "Procesar devolución");
        btn.type = "button";
        btn.addEventListener("click", () => procesarDevolucionTicket(t.id, t.pelicula));

        tarjeta.append(img, info, btn);
        cont.appendChild(tarjeta);
    });
}

async function procesarDevolucionTicket(id, pelicula) {
    if (!getToken()) { pushNotifyError("Error", "Debes iniciar sesión para realizar esta acción"); return; }
    const resultado = await Swal.fire({
        title: "¿Procesar la devolución?",
        text: "Se eliminará el ticket" + (pelicula ? " de \"" + pelicula + "\"" : "") + " y la butaca quedará libre de nuevo.",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Sí, procesar",
        cancelButtonText: "Cancelar",
        background: "#1e293b",
        color: "#cbd5e1",
        confirmButtonColor: "#f97316",
        cancelButtonColor: "#475569"
    });
    if (!resultado.isConfirmed) return;
    try {
        const datos = await apiJson("/api/ticket/" + id, { method: "DELETE", auth: true });
        PushNotify("Devolución", (datos && datos.mensaje) || "Ticket eliminado");
        await cargarTicketsStaff();
    } catch (error) {
        if (error.status === 401) { cuentaSesionInvalida(error.message); return; }
        pushNotifyError("Error", error.message || "No se pudo procesar la devolución");
    }
}

// ---------- Usuarios (staff; cambios solo ADMIN) ----------

let usuariosAdminCache = [];

async function cargarUsuariosAdmin() {
    const cont = document.getElementById("admin-usuarios-lista");
    if (!cont || !getToken()) return;
    cont.textContent = "";
    cont.appendChild(crearNodo("p", "admin-vacio", "Cargando usuarios..."));
    try {
        const datos = await apiJson("/api/usuarios", { auth: true });
        usuariosAdminCache = Array.isArray(datos) ? datos : [];
        pintarUsuariosAdmin();
    } catch (error) {
        if (error.status === 401) { cuentaSesionInvalida(error.message); return; }
        cont.textContent = "";
        cont.appendChild(crearNodo("p", "admin-vacio", error.message || "No se pudieron cargar los usuarios."));
    }
}

function pintarUsuariosAdmin() {
    const cont = document.getElementById("admin-usuarios-lista");
    if (!cont) return;
    cont.textContent = "";
    if (usuariosAdminCache.length === 0) {
        cont.appendChild(crearNodo("p", "admin-vacio", "No hay usuarios registrados."));
        return;
    }
    const yo = getUsuarioSesion() || {};
    const esAdmin = yo.rol === "ADMIN";
    usuariosAdminCache.forEach(u => {
        const tarjeta = crearNodo("article", "admin-usuario");

        const info = crearNodo("div", "admin-usuario-info");
        const nombreFila = crearNodo("div", "admin-usuario-nombre");
        nombreFila.append(crearNodo("h4", null, u.nombre || "Sin nombre"), chipRol(u.rol));
        info.appendChild(nombreFila);
        info.appendChild(crearNodo("p", "admin-usuario-email", u.email || "—"));
        info.appendChild(crearNodo("p", "admin-usuario-meta", "Reseñas: " + (u.resenias != null ? u.resenias : 0) + " · Reportes: " + (u.reportes != null ? u.reportes : 0) + " · Resueltos: " + (u.resueltos != null ? u.resueltos : 0)));

        const acciones = crearNodo("div", "admin-usuario-acciones");
        const esAdminObjetivo = String(u.rol || "").toUpperCase() === "ADMIN";
        const esMismoUsuario = yo.id != null && Number(yo.id) === Number(u.id);
        if (esAdmin && !esAdminObjetivo && !esMismoUsuario) {
            const selector = crearNodo("select", "admin-usuario-select");
            selector.setAttribute("aria-label", "Rol de " + (u.nombre || u.email || "usuario"));
            [["CLIENTE", "Cliente"], ["SUPPORTER", "Supporter"]].forEach(([valor, etiqueta]) => {
                const opcion = document.createElement("option");
                opcion.value = valor;
                opcion.textContent = etiqueta;
                if (String(u.rol || "").toUpperCase() === valor) opcion.selected = true;
                selector.appendChild(opcion);
            });
            const btnRol = crearNodo("button", "btn-admin-secundario", "Cambiar rol");
            btnRol.type = "button";
            btnRol.addEventListener("click", () => cambiarRolUsuario(u.id, selector.value));
            const btnEliminar = crearNodo("button", "btn-admin-peligro", "Eliminar");
            btnEliminar.type = "button";
            btnEliminar.addEventListener("click", () => eliminarUsuarioAdmin(u.id, u.nombre || u.email || "este usuario"));
            acciones.append(selector, btnRol, btnEliminar);
        } else {
            let nota = "Solo lectura";
            if (esAdminObjetivo) nota = "Administrador (sin cambios)";
            else if (esMismoUsuario) nota = "Tu cuenta";
            acciones.appendChild(crearNodo("span", "admin-usuario-nota", nota));
        }

        tarjeta.append(info, acciones);
        cont.appendChild(tarjeta);
    });
}

async function cambiarRolUsuario(id, rol) {
    const yo = getUsuarioSesion();
    if (!yo || yo.rol !== "ADMIN") {
        pushNotifyError("Error", "Solo un administrador puede realizar esta acción");
        return;
    }
    try {
        const datos = await apiJson("/api/usuarios/" + id + "/rol", { method: "PUT", auth: true, body: { rol: rol } });
        PushNotify("Usuarios", (datos && datos.mensaje) || "Rol actualizado");
        await cargarUsuariosAdmin();
    } catch (error) {
        if (error.status === 401) { cuentaSesionInvalida(error.message); return; }
        pushNotifyError("Error", error.message || "No se pudo cambiar el rol");
    }
}

async function eliminarUsuarioAdmin(id, nombreUsuario) {
    const yo = getUsuarioSesion();
    if (!yo || yo.rol !== "ADMIN") {
        pushNotifyError("Error", "Solo un administrador puede realizar esta acción");
        return;
    }
    const resultado = await Swal.fire({
        title: "¿Eliminar el usuario?",
        text: "Se eliminará la cuenta de \"" + nombreUsuario + "\". Esta acción no se puede deshacer.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Sí, eliminar",
        cancelButtonText: "Cancelar",
        background: "#1e293b",
        color: "#cbd5e1",
        confirmButtonColor: "#dc2626",
        cancelButtonColor: "#475569"
    });
    if (!resultado.isConfirmed) return;
    try {
        const datos = await apiJson("/api/usuario/" + id, { method: "DELETE", auth: true });
        PushNotify("Usuarios", (datos && datos.mensaje) || "Usuario eliminado");
        await cargarUsuariosAdmin();
    } catch (error) {
        if (error.status === 401) { cuentaSesionInvalida(error.message); return; }
        pushNotifyError("Error", error.message || "No se pudo eliminar el usuario");
    }
}

// ---------- Arranque ----------

const enlacePanelCompleto = document.getElementById("abrir-panel-completo");
if (enlacePanelCompleto) enlacePanelCompleto.href = API_BASE + "/panel/";

const campoTextoResena = document.getElementById("resena-texto");
if (campoTextoResena) campoTextoResena.addEventListener("input", actualizarContadorResena);
inicializarFiltrosTickets();

aplicarSesionUI();
MostrarEventos();
MostrarSalas();
MostrarSesiones();
cargarResenas();
comprobarSesionServidor();
