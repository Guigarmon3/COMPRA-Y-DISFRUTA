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

    if (window.scrollY >= 150) {
        header.classList.add("scrolled");
    } else {
        header.classList.remove("scrolled");
    }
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

window.addEventListener("scroll", comprobarScroll);
window.addEventListener("resize", programarAjusteHeader);
window.addEventListener("load", programarAjusteHeader);
if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(programarAjusteHeader);
}

comprobarScroll();
ajustarAlturaHeader();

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


// Guardar el carrito: oculta el panel sin borrar las entradas. Se reabre
// desde el botón de carrito de la cabecera.
function guardarCarrito() {
    ocultarCarrito();
}

// Botón de la cabecera: abre el carrito o lo guarda si ya está abierto.
function alternarCarrito() {
    const carrito = document.querySelector(".carrito");
    if (!carrito) return;
    if (carrito.hidden) {
        abrirCarrito();
    } else {
        guardarCarrito();
    }
}

function abrirCarrito() {
    document.querySelector(".carrito").hidden = false;
    // Desplaza el contenido principal a la izquierda para dejar sitio al carrito
    document.body.classList.add("carrito-abierto");
    actualizarBotonCarrito();
}

// Deja el contenido exactamente como estaba al cargar la página
function restaurarPosicionPrincipal() {
    document.body.classList.remove("carrito-abierto");
    ["eventos", "salas", "informacion"].forEach(id => {
        const seccion = document.getElementById(id);
        if (seccion) seccion.style.paddingRight = "";
    });
}

function ocultarCarrito() {
    document.querySelector(".carrito").hidden = true;
    restaurarPosicionPrincipal();
    actualizarBotonCarrito();
}

// Sincroniza el botón de la cabecera: naranja cerrado, gris abierto y
// contador de entradas.
function actualizarBotonCarrito() {
    const carrito = document.querySelector(".carrito");
    const boton = document.getElementById("btn-carrito");
    if (!carrito || !boton) return;

    const abierto = !carrito.hidden;
    boton.setAttribute("aria-expanded", abierto ? "true" : "false");

    let entradas = 0;
    document.querySelectorAll(".PreTicket .cantidadTicket").forEach(function (cantidad) {
        entradas += Number(cantidad.textContent) || 0;
    });

    const contador = document.getElementById("btn-carrito-contador");
    if (contador) {
        contador.textContent = entradas > 99 ? "99+" : String(entradas);
        contador.hidden = entradas === 0;
    }

    let etiqueta = abierto ? "Cerrar carrito" : "Abrir carrito";
    if (entradas) {
        etiqueta += ", " + entradas + (entradas === 1 ? " entrada" : " entradas");
    }
    boton.setAttribute("aria-label", etiqueta);
}

// Si el carrito se oculta por cualquier motivo, se restaura la posición original
const carritoPrincipal = document.querySelector(".carrito");
if (carritoPrincipal) {
    new MutationObserver(() => {
        if (carritoPrincipal.hidden) {
            restaurarPosicionPrincipal();
        }
        actualizarBotonCarrito();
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

    for (const element of eventos) {
        const pelicula = document.createElement("div");
        pelicula.className = "cartel";

        const portada = document.createElement("img");
        portada.src = element.imagen;
        pelicula.append(portada);

        const nombre = document.createElement("p");
        nombre.textContent = element.nombre;

        const duracion = formatearDuracion(element.duracion_min);
        const duracionTexto = document.createElement("span");
        duracionTexto.className = "cartel-duracion";
        duracionTexto.textContent = duracion;
        nombre.append(duracionTexto);
        pelicula.append(nombre);

        const cat = await GetCategoria(element.id);

        pelicula.setAttribute("data-imagen", element.imagen);
        pelicula.setAttribute("data-nombre", element.nombre);
        pelicula.setAttribute("data-categoria", cat);
        pelicula.setAttribute("data-duracion", duracion);
        pelicula.setAttribute("data-resumen", element.resumen);

        div.appendChild(pelicula);

        pelicula.addEventListener("click", () => abrirEvento(pelicula));
    }
}

// Funcion para mostrar todas las salas (una por cada tipo)
async function MostrarSalas() {
    const resepuesta = await fetch("http://localhost:8080/api/Salas");
    if (!resepuesta.ok) {
        throw new Error("Error " + resepuesta.status);
    }
    const salas = await resepuesta.json();
    const listaSalas = document.querySelector(".lista-salas"); 

    for (const sala of salas) {
        const tipo = document.createElement("article");
        tipo.className = "sala";    
        const nombre = document.createElement("h3");
        nombre.textContent = sala.tipo;
        const descripcion = document.createElement("p");
        descripcion.textContent = sala.descripcion;
        const listado = document.createElement("ul");
        const butacaAleatoria = document.createElement("li");
        butacaAleatoria.textContent = "Butaca aleatoria: " + sala.precio_aleatorio + " €";
        const butacaElegida = document.createElement("li");
        butacaElegida.textContent = "Butaca elegida: " + sala.precio_elegido + " €";

        listado.appendChild(butacaAleatoria);
        listado.appendChild(butacaElegida);
        tipo.appendChild(nombre);
        tipo.appendChild(descripcion);
        tipo.appendChild(listado);
        listaSalas.append(tipo);
    }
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

        fechas.forEach(clave => {
            const sesionesDia = grupos.get(clave).sort((a, b) => a.hora.localeCompare(b.hora));

            const bloque = document.createElement("article");
            bloque.className = "sesiones-dia plegado";

            const cabecera = document.createElement("h2");
            cabecera.className = "sesiones-fecha";

            const textoDia = clave ? formatearDiaSesion(clave) : "Fecha por confirmar";

            const toggle = document.createElement("button");
            toggle.type = "button";
            toggle.className = "sesiones-toggle";
            toggle.setAttribute("aria-expanded", "false");

            const dia = document.createElement("span");
            dia.className = "sesiones-dia-texto";
            dia.textContent = textoDia;

            const cantidad = document.createElement("span");
            cantidad.className = "sesiones-cantidad";
            cantidad.textContent = sesionesDia.length === 1 ? "1 sesión" : sesionesDia.length + " sesiones";

            const flecha = document.createElement("span");
            flecha.className = "sesiones-flecha";
            flecha.setAttribute("aria-hidden", "true");

            toggle.append(dia, cantidad, flecha);
            cabecera.appendChild(toggle);

            const cuerpo = document.createElement("div");
            cuerpo.className = "sesiones-cuerpo";
            cuerpo.hidden = true;

            const buscadorCaja = document.createElement("div");
            buscadorCaja.className = "sesiones-buscador";

            const buscador = document.createElement("input");
            buscador.type = "search";
            buscador.className = "sesiones-buscar";
            buscador.placeholder = "Buscar película o sala en este día...";
            buscador.setAttribute("aria-label", "Buscar sesiones del " + textoDia.toLowerCase());

            const sinResultados = document.createElement("p");
            sinResultados.className = "sesiones-sin-resultados";
            sinResultados.textContent = "No hay sesiones que coincidan con la búsqueda.";
            sinResultados.hidden = true;

            buscadorCaja.append(buscador, sinResultados);

            const listaDia = document.createElement("ul");
            listaDia.className = "sesiones-lista";
            const filas = [];

            sesionesDia.forEach(sesion => {
                const item = document.createElement("li");
                item.className = "sesion";

                const imagen = document.createElement("img");
                imagen.className = "sesion-img";
                imagen.src = sesion.imagen || "imagenes/Logo.png";
                imagen.alt = "Cartel de " + sesion.pelicula;
                imagen.loading = "lazy";
                imagen.addEventListener("error", () => {
                    imagen.src = "imagenes/Logo.png";
                }, { once: true });

                const hora = document.createElement("span");
                hora.className = "sesion-hora";
                hora.textContent = sesion.hora;

                const info = document.createElement("div");
                info.className = "sesion-info";

                const pelicula = document.createElement("h3");
                pelicula.className = "sesion-pelicula";
                pelicula.textContent = sesion.pelicula;

                const meta = document.createElement("div");
                meta.className = "sesion-meta";

                const sala = document.createElement("span");
                sala.className = "sesion-sala";
                sala.textContent = sesion.sala;
                meta.appendChild(sala);

                if (sesion.duracion) {
                    const duracion = document.createElement("span");
                    duracion.className = "sesion-duracion";
                    duracion.textContent = sesion.duracion;
                    meta.appendChild(duracion);
                }

                const aforo = document.createElement("div");
                aforo.className = "sesion-aforo";

                if (sesion.total !== null) {
                    const datosAforo = document.createElement("div");
                    datosAforo.className = "sesion-aforo-datos";

                    const libres = document.createElement("span");
                    libres.className = "sesion-plazas libres";
                    libres.textContent = sesion.libres + " libres";

                    const reservadas = document.createElement("span");
                    reservadas.className = "sesion-plazas reservadas";
                    reservadas.textContent = sesion.reservadas + " reservadas";

                    const total = document.createElement("span");
                    total.className = "sesion-aforo-total";
                    total.textContent = sesion.total + " butacas";

                    const barra = document.createElement("div");
                    barra.className = "sesion-barra";
                    const relleno = document.createElement("span");
                    const porcentaje = sesion.total > 0 ? (sesion.reservadas / sesion.total) * 100 : 0;
                    relleno.style.width = porcentaje + "%";
                    barra.appendChild(relleno);

                    datosAforo.append(libres, reservadas, total);
                    aforo.append(datosAforo, barra);
                } else {
                    const sinAforo = document.createElement("span");
                    sinAforo.className = "sesion-aforo-total";
                    sinAforo.textContent = "Aforo no disponible";
                    aforo.appendChild(sinAforo);
                }

                info.append(pelicula, meta, aforo);
                item.append(imagen, hora, info);
                listaDia.appendChild(item);
                filas.push(item);
            });

            // Desplegar o compactar el día.
            toggle.addEventListener("click", () => {
                const plegado = bloque.classList.toggle("plegado");
                cuerpo.hidden = plegado;
                toggle.setAttribute("aria-expanded", String(!plegado));
                if (!plegado) buscador.focus({ preventScroll: true });
            });

            // Buscador propio de cada día: filtra sus sesiones al escribir.
            buscador.addEventListener("input", () => {
                const termino = normalizarBusqueda(buscador.value);

                let visibles = 0;
                filas.forEach(fila => {
                    const coincide = !termino || normalizarBusqueda(fila.textContent).includes(termino);
                    fila.classList.toggle("oculta", !coincide);
                    if (coincide) visibles++;
                });

                sinResultados.hidden = visibles > 0;
            });

            cuerpo.append(buscadorCaja, listaDia);
            bloque.append(cabecera, cuerpo);
            lista.appendChild(bloque);
        });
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
            nombre.style.display = "block";
            btntickets.style.display = "block";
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

// Evita que un doble clic cree dos tickets de la misma película.
let ticketEnProceso = false;

async function creteTicket(nombre) {
    if (ticketEnProceso) return;
    ticketEnProceso = true;
    try {
        return await crearTicketInterno(nombre);
    } finally {
        ticketEnProceso = false;
    }
}

// Funcion para crear cada ticket de compra
async function crearTicketInterno(nombre) {
    if (sesion) {
        // Solo puede haber un ticket por película. Si ya está en el carrito,
        // no se crea otra línea: se abre el carrito y se resalta su ticket
        // para que la cantidad se cambie con + y −.
        const peliEnCarrito = document.querySelector(".PreTicketNombre");
        if (peliEnCarrito && peliEnCarrito.textContent.trim() === String(nombre).trim()) {
            cerrarEvento();
            if (document.querySelector(".carrito").hidden === true) {
                abrirCarrito();
            }

            const ticketExistente = peliEnCarrito.closest(".PreTicket");
            if (ticketExistente) {
                ticketExistente.scrollIntoView({ behavior: "smooth", block: "nearest" });
                clearTimeout(ticketExistente.tqAvisoTimer);
                ticketExistente.classList.remove("tq-ticket-aviso");
                void ticketExistente.offsetWidth;
                ticketExistente.classList.add("tq-ticket-aviso");
                ticketExistente.tqAvisoTimer = setTimeout(function () {
                    ticketExistente.classList.remove("tq-ticket-aviso");
                }, 2200);
            }

            pushNotifyError(
                "Ya está en tu carrito",
                "Solo puedes tener un ticket por película. Cambia la cantidad con + y −."
            );
            return;
        }

        // Solo se puede comprar para una pelicula a la vez
        if (peliEnCarrito && peliEnCarrito.textContent.trim() !== String(nombre).trim()) {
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
    document.querySelector(".precioTotalCarrito p").textContent = "Total: " + total.toFixed(2).replace(".", ",") + "€";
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
                        butaca.querySelectorAll("rect").forEach((r, idx) => {
                            // restaurar colores originales aproximados
                        });
                        butaca.removeAttribute("data-seleccionada");
                        // revertir fills
                        const rects = butaca.querySelectorAll("rect");
                        rects[0].setAttribute("fill", "#cbd5e1");
                        rects[2].setAttribute("fill", "#94a3b8");
                        rects[3].setAttribute("fill", "#64748b");
                        rects[4].setAttribute("fill", "#64748b");
                    } else {
                        if (asientosSeleccionados.size >= maxAsientosSeleccion) {
                            pushNotifyError("Limite", "Ya has seleccionado " + maxAsientosSeleccion + " butacas");
                            return;
                        }
                        asientosSeleccionados.add(id);
                        butaca.setAttribute("data-seleccionada", "true");
                        butaca.querySelectorAll("rect").forEach(r => r.setAttribute("fill", "#f97316"));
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

/* ==========================================================================
   CARRITO · SELECTOR VISUAL DE SESIONES
   Mejora progresiva: los <select> originales siguen siendo la fuente de
   verdad para script.js; encima se pinta un selector grande y accesible.
   ========================================================================== */

(function () {
    "use strict";

    var DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
    var MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

    function claveLocal(fecha) {
        var anio = fecha.getFullYear();
        var mes = String(fecha.getMonth() + 1).padStart(2, "0");
        var dia = String(fecha.getDate()).padStart(2, "0");
        return anio + "-" + mes + "-" + dia;
    }

    var TQ_HOY = claveLocal(new Date());
    var fechaManana = new Date();
    fechaManana.setDate(fechaManana.getDate() + 1);
    var TQ_MANANA = claveLocal(fechaManana);

    function claveDeSesion(valor) {
        return String(valor || "").slice(0, 10);
    }

    function horaDeSesion(valor) {
        return String(valor || "").slice(11, 16);
    }

    function etiquetaDia(clave) {
        var fecha = new Date(clave + "T00:00:00");
        if (isNaN(fecha.getTime())) return clave;
        var texto = DIAS_CORTOS[fecha.getDay()] + " " + fecha.getDate() + " " + MESES_CORTOS[fecha.getMonth()];
        if (clave === TQ_HOY) return "Hoy · " + texto;
        if (clave === TQ_MANANA) return "Mañana · " + texto;
        return texto.charAt(0).toUpperCase() + texto.slice(1);
    }

    function formatearPrecio(valor) {
        var numero = Number(valor);
        if (!isFinite(numero)) numero = 0;
        return numero.toFixed(2).replace(".", ",") + " €";
    }

    function textoTotalCarrito() {
        var totalP = document.querySelector(".precioTotalCarrito p");
        if (!totalP) return "0,00 €";
        var texto = totalP.textContent.replace(/^Total:\s*/, "").trim();
        // script.js pinta "7,00€"; aquí se añade el espacio que falta.
        if (texto.indexOf("€") !== -1 && texto.indexOf(" €") === -1) {
            texto = texto.replace("€", " €");
        }
        return texto || "0,00 €";
    }

    function actualizarResumenPago() {
        var entradas = 0;
        var tipos = {};
        Array.prototype.forEach.call(document.querySelectorAll(".PreTicket"), function (ticket) {
            var cantidad = ticket.querySelector(".cantidadTicket");
            entradas += Number(cantidad ? cantidad.textContent : 0) || 0;
            var tipo = ticket.querySelector(".tipoButaca");
            if (tipo) tipos[tipo.value] = true;
        });

        var textoEntradas = entradas + (entradas === 1 ? " entrada" : " entradas");

        var resumen = document.querySelector(".tq-resumen-pago");
        if (resumen) {
            if (!entradas) {
                resumen.textContent = "Tu carrito está vacío";
            } else {
                var texto = textoEntradas;
                var claves = Object.keys(tipos);
                if (claves.length === 1) {
                    texto += " · Butaca " + claves[0].toLowerCase();
                }
                resumen.textContent = texto;
            }
        }

        // Resumen de la barra guardada: "N entradas · total".
        var compacto = document.querySelector(".tq-carrito-resumen");
        if (compacto) {
            compacto.textContent = entradas
                ? textoEntradas + " · " + textoTotalCarrito()
                : "0 entradas · 0,00 €";
        }

        // El contador del botón de la cabecera sigue el mismo recuento.
        actualizarBotonCarrito();
    }

    function actualizarLinea(ticket) {
        var selectHora = ticket.querySelector(".selectHora");
        var tipoButaca = ticket.querySelector(".tipoButaca");
        var cantidadTicket = ticket.querySelector(".cantidadTicket");
        var salida = ticket.querySelector(".tq-linea-precio");
        if (!selectHora || !tipoButaca || !cantidadTicket || !salida) return;

        var opcion = selectHora.selectedOptions[0];
        if (!opcion) {
            salida.textContent = "Sin sesión";
            actualizarResumenPago();
            return;
        }

        var precio = Number(tipoButaca.value === "Elegida" ? opcion.dataset.elegida : opcion.dataset.aleatoria);
        if (!isFinite(precio)) precio = 0;
        var cantidad = Number(cantidadTicket.textContent) || 0;
        salida.textContent = cantidad + " × " + formatearPrecio(precio) + " = " + formatearPrecio(precio * cantidad);
        actualizarResumenPago();
    }

    function marcarSesionActiva(ticket) {
        var activa = ticket.dataset.tqSesion || "";
        Array.prototype.forEach.call(ticket.querySelectorAll(".tq-sesion"), function (tarjeta) {
            var esActiva = tarjeta.dataset.sesionId === activa;
            tarjeta.classList.toggle("activa", esActiva);
            tarjeta.setAttribute("aria-pressed", esActiva ? "true" : "false");
        });
    }

    function actualizarPreciosTarjetas(ticket) {
        var tipoButaca = ticket.querySelector(".tipoButaca");
        var tipo = tipoButaca ? tipoButaca.value : "Aleatoria";
        Array.prototype.forEach.call(ticket.querySelectorAll(".tq-sesion"), function (tarjeta) {
            var precio = tarjeta.querySelector(".tq-sesion-precio");
            if (!precio) return;
            var valor = tipo === "Elegida" ? tarjeta.dataset.elegida : tarjeta.dataset.aleatoria;
            precio.textContent = formatearPrecio(valor);
        });
    }

    function actualizarControlButaca(ticket) {
        var tipoButaca = ticket.querySelector(".tipoButaca");
        if (!tipoButaca) return;
        var selectHora = ticket.querySelector(".selectHora");
        var opcion = selectHora ? selectHora.selectedOptions[0] : null;
        var aleatoria = opcion ? opcion.dataset.aleatoria : "";
        var elegida = opcion ? opcion.dataset.elegida : "";

        Array.prototype.forEach.call(ticket.querySelectorAll(".tq-butaca-opcion"), function (boton) {
            var activo = boton.dataset.tipo === tipoButaca.value;
            boton.classList.toggle("activa", activo);
            boton.setAttribute("aria-pressed", activo ? "true" : "false");
            var precio = boton.querySelector(".tq-butaca-precio");
            if (precio) {
                precio.textContent = formatearPrecio(boton.dataset.tipo === "Elegida" ? elegida : aleatoria);
            }
        });
    }

    function sincronizarSesion(ticket, sesion) {
        var selectSala = ticket.querySelector(".selectSala");
        var selectFecha = ticket.querySelector(".selectFecha");
        var selectHora = ticket.querySelector(".selectHora");
        if (!selectSala || !selectFecha || !selectHora) return;

        // Los desplegables originales siguen siendo la fuente de verdad:
        // se actualizan y se avisa a la lógica de script.js con change.
        selectSala.value = String(sesion.sala_id);
        selectSala.dispatchEvent(new Event("change", { bubbles: true }));

        selectFecha.value = claveDeSesion(sesion.fecha_hora);
        selectFecha.dispatchEvent(new Event("change", { bubbles: true }));

        selectHora.value = String(sesion.sesion_id);
        selectHora.dispatchEvent(new Event("change", { bubbles: true }));

        ticket.dataset.tqSesion = String(sesion.sesion_id);
        marcarSesionActiva(ticket);
        actualizarControlButaca(ticket);
        actualizarPreciosTarjetas(ticket);
        actualizarLinea(ticket);
    }

    function crearTarjetaSesion(ticket, sesion) {
        var boton = document.createElement("button");
        boton.type = "button";
        boton.className = "tq-sesion";
        boton.dataset.sesionId = String(sesion.sesion_id);
        boton.dataset.aleatoria = sesion.precio_aleatorio;
        boton.dataset.elegida = sesion.precio_elegido;
        boton.setAttribute("aria-pressed", "false");

        var fecha = document.createElement("span");
        fecha.className = "tq-sesion-fecha";
        fecha.textContent = etiquetaDia(claveDeSesion(sesion.fecha_hora));

        var hora = document.createElement("span");
        hora.className = "tq-sesion-hora";
        hora.textContent = horaDeSesion(sesion.fecha_hora);

        var sala = document.createElement("span");
        sala.className = "tq-sesion-sala";
        sala.textContent = (sesion.sala || "Sala " + sesion.sala_id) + " · " + (sesion.tipo || "Sesión");

        var precio = document.createElement("span");
        precio.className = "tq-sesion-precio";
        precio.textContent = formatearPrecio(sesion.precio_aleatorio);

        boton.append(fecha, hora, sala, precio);
        boton.setAttribute(
            "aria-label",
            fecha.textContent + " a las " + hora.textContent + ", " + sala.textContent + ", " + precio.textContent
        );

        boton.addEventListener("click", function () {
            sincronizarSesion(ticket, sesion);
        });

        return boton;
    }

    function pintarSesiones(ticket, sesiones) {
        var contenedor = ticket.querySelector(".tq-sesiones");
        if (!contenedor) return;

        contenedor.textContent = "";

        var cabecera = document.createElement("div");
        cabecera.className = "tq-sesiones-cabecera";

        var titulo = document.createElement("p");
        titulo.className = "tq-sesiones-titulo";
        titulo.textContent = "Elige tu sesión";

        var cuenta = document.createElement("span");
        cuenta.className = "tq-sesiones-cuenta";
        cuenta.textContent = sesiones.length + (sesiones.length === 1 ? " sesión" : " sesiones");

        cabecera.append(titulo, cuenta);

        var grid = document.createElement("div");
        grid.className = "tq-sesiones-grid";
        sesiones.forEach(function (sesion) {
            grid.appendChild(crearTarjetaSesion(ticket, sesion));
        });

        contenedor.append(cabecera, grid);

        if (sesiones.length) {
            // La primera sesión disponible queda seleccionada por defecto.
            sincronizarSesion(ticket, sesiones[0]);
        } else {
            var aviso = document.createElement("p");
            aviso.className = "tq-sesiones-aviso";
            aviso.textContent = "No hay sesiones disponibles para esta película.";
            contenedor.appendChild(aviso);
        }
    }

    async function cargarSesionesTicket(ticket) {
        var contenedor = ticket.querySelector(".tq-sesiones");
        var nombre = ticket.querySelector(".PreTicketNombre");
        if (!contenedor || !nombre) return;

        try {
            var respId = await fetch("http://localhost:8080/api/getidpeli/" + encodeURIComponent(nombre.textContent.trim()));
            if (!respId.ok) throw new Error("id " + respId.status);
            var id = (await respId.text()).trim();

            var respSesiones = await fetch("http://localhost:8080/api/getsesiones/" + encodeURIComponent(id));
            if (!respSesiones.ok) throw new Error("sesiones " + respSesiones.status);
            var sesiones = await respSesiones.json();
            if (!Array.isArray(sesiones)) sesiones = [];

            var ahora = Date.now();
            var disponibles = sesiones.filter(function (sesion) {
                var momento = new Date(sesion.fecha_hora).getTime();
                return isNaN(momento) || momento >= ahora;
            });

            // Si no queda ninguna futura, se muestran todas para no dejar la compra sin opciones.
            if (!disponibles.length) disponibles = sesiones;

            disponibles.sort(function (a, b) {
                return String(a.fecha_hora).localeCompare(String(b.fecha_hora));
            });

            pintarSesiones(ticket, disponibles);
        } catch (error) {
            var nativos = ticket.querySelector(".sesionSelectores");
            if (nativos) nativos.hidden = false;
            contenedor.textContent = "";
            var aviso = document.createElement("p");
            aviso.className = "tq-sesiones-aviso";
            aviso.textContent = "No se pudieron cargar todas las sesiones. Usa los desplegables de sala, fecha y hora.";
            contenedor.appendChild(aviso);
        }
    }

    function crearControlButaca(ticket) {
        var tipoButaca = ticket.querySelector(".tipoButaca");
        if (!tipoButaca) return null;

        tipoButaca.hidden = true;

        var contenedor = document.createElement("div");
        contenedor.className = "tq-butaca";

        var titulo = document.createElement("p");
        titulo.className = "tq-butaca-titulo";
        titulo.textContent = "Tipo de butaca";

        var grupo = document.createElement("div");
        grupo.className = "tq-butaca-opciones";
        grupo.setAttribute("role", "group");
        grupo.setAttribute("aria-label", "Tipo de butaca");

        ["Aleatoria", "Elegida"].forEach(function (tipo) {
            var boton = document.createElement("button");
            boton.type = "button";
            boton.className = "tq-butaca-opcion";
            boton.dataset.tipo = tipo;
            boton.setAttribute("aria-pressed", tipoButaca.value === tipo ? "true" : "false");
            boton.classList.toggle("activa", tipoButaca.value === tipo);

            var nombre = document.createElement("span");
            nombre.className = "tq-butaca-nombre";
            nombre.textContent = tipo;

            var precio = document.createElement("span");
            precio.className = "tq-butaca-precio";
            precio.textContent = "";

            boton.append(nombre, precio);
            boton.addEventListener("click", function () {
                if (tipoButaca.value === tipo) return;
                tipoButaca.value = tipo;
                tipoButaca.dispatchEvent(new Event("change", { bubbles: true }));
                actualizarControlButaca(ticket);
                actualizarPreciosTarjetas(ticket);
                actualizarLinea(ticket);
            });

            grupo.appendChild(boton);
        });

        var ayuda = document.createElement("p");
        ayuda.className = "tq-butaca-ayuda";
        ayuda.textContent = "Aleatoria: te asignamos la butaca. Elegida: tú eliges el asiento.";

        contenedor.append(titulo, grupo, ayuda);
        return contenedor;
    }

    function crearLineaPrecio(ticket) {
        var linea = document.createElement("div");
        linea.className = "tq-linea";

        var precio = document.createElement("p");
        precio.className = "tq-linea-precio";
        precio.textContent = "0,00 €";

        var quitar = document.createElement("button");
        quitar.type = "button";
        quitar.className = "tq-quitar";
        quitar.textContent = "Quitar";
        quitar.setAttribute("aria-label", "Quitar esta entrada del carrito");

        quitar.addEventListener("click", function () {
            ticket.remove();
            if (!document.querySelector(".PreTicket")) {
                if (typeof window.ocultarCarrito === "function") window.ocultarCarrito();
            } else if (typeof window.actualizarTotal === "function") {
                window.actualizarTotal();
            }
            actualizarResumenPago();
        });

        linea.append(precio, quitar);
        return linea;
    }

    function prepararTicket(ticket) {
        if (!ticket || ticket.dataset.tqCarrito === "true") return;
        ticket.dataset.tqCarrito = "true";

        var sesionSelectores = ticket.querySelector(".sesionSelectores");
        if (sesionSelectores) sesionSelectores.hidden = true;

        var objeto = ticket.querySelector(".Object");
        var inputs = ticket.querySelector(".PreTicketInputs");

        // El título de la película ya está al lado: el póster es decorativo.
        var poster = ticket.querySelector(".imgPreTicket");
        if (poster) {
            poster.alt = "";
            poster.decoding = "async";
        }

        // Selector visual con todas las sesiones de la película
        var contenedorSesiones = document.createElement("div");
        contenedorSesiones.className = "tq-sesiones";
        var cargando = document.createElement("p");
        cargando.className = "tq-sesiones-cargando";
        cargando.setAttribute("role", "status");
        cargando.textContent = "Cargando sesiones…";
        contenedorSesiones.appendChild(cargando);
        ticket.appendChild(contenedorSesiones);

        // Tipo de butaca con dos botones grandes
        var controlButaca = crearControlButaca(ticket);
        if (controlButaca) ticket.appendChild(controlButaca);

        // La cantidad pasa a ocupar todo el ancho del ticket
        if (objeto && inputs) {
            ticket.appendChild(inputs);
        }

        if (inputs) {
            var menos = inputs.querySelector(".Menos");
            var mas = inputs.querySelector(".Mas");
            var cantidad = inputs.querySelector(".cantidadTicket");

            if (menos) {
                menos.setAttribute("aria-label", "Quitar una entrada");
                if (!inputs.querySelector(".tq-cantidad-label")) {
                    var etiqueta = document.createElement("span");
                    etiqueta.className = "tq-cantidad-label";
                    etiqueta.textContent = "Entradas";
                    inputs.insertBefore(etiqueta, menos);
                }
                menos.addEventListener("click", function () {
                    actualizarLinea(ticket);
                });
            }

            if (mas) {
                mas.setAttribute("aria-label", "Añadir una entrada");
                mas.addEventListener("click", function () {
                    actualizarLinea(ticket);
                });
            }

            if (cantidad) {
                cantidad.setAttribute("aria-live", "polite");
                new MutationObserver(function () {
                    actualizarLinea(ticket);
                }).observe(cantidad, { childList: true, characterData: true, subtree: true });
            }
        }

        ticket.appendChild(crearLineaPrecio(ticket));

        var selectHora = ticket.querySelector(".selectHora");
        if (selectHora) {
            selectHora.addEventListener("change", function () {
                ticket.dataset.tqSesion = selectHora.value;
                marcarSesionActiva(ticket);
                actualizarControlButaca(ticket);
                actualizarPreciosTarjetas(ticket);
                actualizarLinea(ticket);
            });
        }

        var tipoButaca = ticket.querySelector(".tipoButaca");
        if (tipoButaca) {
            tipoButaca.addEventListener("change", function () {
                actualizarControlButaca(ticket);
                actualizarPreciosTarjetas(ticket);
                actualizarLinea(ticket);
            });
        }

        actualizarControlButaca(ticket);
        actualizarLinea(ticket);
        cargarSesionesTicket(ticket);
    }

    function prepararPago() {
        var pie = document.querySelector(".precioTotalCarrito");
        if (!pie) return;

        if (!pie.querySelector(".tq-resumen-pago")) {
            var resumen = document.createElement("div");
            resumen.className = "tq-resumen-pago";
            var total = pie.querySelector("p");
            if (total) {
                pie.insertBefore(resumen, total);
            } else {
                pie.insertBefore(resumen, pie.firstChild);
            }
        }

        var cabecera = document.querySelector(".carrito-cabecera > div");
        if (cabecera && !cabecera.querySelector(".tq-carrito-resumen")) {
            var compacto = document.createElement("span");
            compacto.className = "tq-carrito-resumen";
            compacto.setAttribute("aria-live", "polite");
            var sub = cabecera.querySelector(".carrito-sub");
            if (sub) {
                cabecera.insertBefore(compacto, sub.nextSibling);
            } else {
                cabecera.appendChild(compacto);
            }
        }

        if (!pie.querySelector(".tq-pago-nota")) {
            var nota = document.createElement("div");
            nota.className = "tq-pago-nota";
            nota.textContent = "Pago seguro · Recibirás tus entradas por email";
            pie.appendChild(nota);
        }

        var totalP = pie.querySelector("p");
        var boton = pie.querySelector(".comprarCarrito");
        if (totalP && boton && !boton.dataset.tqPago) {
            boton.dataset.tqPago = "true";
            totalP.setAttribute("aria-live", "polite");
            totalP.setAttribute("aria-atomic", "true");
            var actualizarBoton = function () {
                var texto = totalP.textContent;
                // script.js pinta "7,00€"; aquí se añade el espacio que falta.
                if (texto.indexOf("€") !== -1 && texto.indexOf(" €") === -1) {
                    totalP.textContent = texto.replace("€", " €");
                    return;
                }
                var limpio = texto.replace(/^Total:\s*/, "").trim();
                boton.textContent = limpio ? "Pagar " + limpio : "Realizar pago";
            };
            new MutationObserver(function () {
                actualizarBoton();
                actualizarResumenPago();
            }).observe(totalP, {
                childList: true,
                characterData: true,
                subtree: true
            });
            actualizarBoton();
        }

        // El total también cambia al tocar + / −; este observador mantiene
        // sincronizado el resumen de la barra guardada.
        if (totalP && !totalP.dataset.tqResumenObservado) {
            totalP.dataset.tqResumenObservado = "true";
            new MutationObserver(actualizarResumenPago).observe(totalP, {
                childList: true,
                characterData: true,
                subtree: true
            });
        }
    }

    function observarCarrito() {
        var lista = document.querySelector(".carrito-lista");
        if (!lista) return;

        prepararPago();

        new MutationObserver(function (mutaciones) {
            Array.prototype.forEach.call(mutaciones, function (mutacion) {
                Array.prototype.forEach.call(mutacion.addedNodes, function (nodo) {
                    if (nodo.nodeType === 1 && nodo.classList.contains("PreTicket")) {
                        prepararTicket(nodo);
                    }
                });
            });
            actualizarResumenPago();
        }).observe(lista, { childList: true, subtree: true, characterData: true });

        Array.prototype.forEach.call(lista.querySelectorAll(".PreTicket"), prepararTicket);
        actualizarResumenPago();
    }

    /* ---------- Animación de apertura ---------- */

    // Reinicia la animación de apertura aunque se abra varias veces seguidas.
    function animarApertura(carrito) {
        if (!carrito) return;
        carrito.classList.remove("tq-abriendo");
        void carrito.offsetWidth;
        carrito.classList.add("tq-abriendo");
    }

    // La lógica del carrito conserva sus funciones; solo se añade la
    // animación de bajada cada vez que el panel pasa de oculto a visible.
    function envolverCarrito() {
        if (typeof window.abrirCarrito === "function") {
            var abrirOriginal = window.abrirCarrito;
            window.abrirCarrito = function () {
                var carrito = document.querySelector(".carrito");
                var estabaOculto = carrito && carrito.hidden;
                abrirOriginal();
                if (carrito && estabaOculto) animarApertura(carrito);
            };
        }
    }

    envolverCarrito();
    actualizarBotonCarrito();
    observarCarrito();

    // Quita la clase al terminar para no dejar la animación colgada.
    var carritoAnimado = document.querySelector(".carrito");
    if (carritoAnimado) {
        carritoAnimado.addEventListener("animationend", function (evento) {
            if (evento.animationName === "tq-drop-down") {
                carritoAnimado.classList.remove("tq-abriendo");
            }
        });
    }
})();

/* ==========================================================================
   VISTAS V3 · UNA SECCIÓN A LA VEZ + DETALLES DE SESIONES Y SALAS
   Portado de la maqueta aprobada. No toca la lógica de compra: solo
   navegación por hash, estado del menú y pequeños detalles visuales.
   ========================================================================== */
(function () {
    "use strict";

    var VISTAS = ["eventos", "sesiones", "salas", "informacion"];

    var TITULOS = {
        eventos: "Cartelera",
        sesiones: "Sesiones",
        salas: "Salas",
        informacion: "Información"
    };

    var TITULO_BASE = "Taquik - Tu página de tickets favorita";

    /* ---------- Fechas ---------- */

    var MESES = {
        enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6,
        julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10,
        noviembre: 11, diciembre: 12
    };

    function dosDigitos(n) {
        return String(n).padStart(2, "0");
    }

    function claveHoy() {
        try {
            return new Intl.DateTimeFormat("en-CA", {
                timeZone: "Europe/Madrid",
                year: "numeric",
                month: "2-digit",
                day: "2-digit"
            }).format(new Date());
        } catch (_) {
            var hoy = new Date();
            return hoy.getFullYear() + "-" + dosDigitos(hoy.getMonth() + 1) + "-" + dosDigitos(hoy.getDate());
        }
    }

    function claveDesdeTexto(texto) {
        var coincidencia = String(texto || "").match(/(\d{1,2})\s+de\s+([a-záéíóúü]+)\s+de\s+(\d{4})/i);
        if (!coincidencia) return "";
        var mes = MESES[coincidencia[2].toLowerCase()];
        if (!mes) return "";
        return coincidencia[3] + "-" + dosDigitos(mes) + "-" + dosDigitos(Number(coincidencia[1]));
    }

    var HOY = claveHoy();

    /* ---------- Router de vistas ---------- */

    var vistaActual = null;

    function vistaDesdeHash() {
        var id = String(location.hash || "").replace("#", "");
        return VISTAS.indexOf(id) !== -1 ? id : "eventos";
    }

    function enfocarTitulo(seccion) {
        var titulo = seccion.querySelector("h1");
        if (!titulo) return;
        if (!titulo.hasAttribute("tabindex")) {
            titulo.setAttribute("tabindex", "-1");
        }
        try {
            titulo.focus({ preventScroll: true });
        } catch (_) {
            titulo.focus();
        }
    }

    function mostrarVista(id, opciones) {
        var destino = document.getElementById(id);
        if (!destino) return;

        VISTAS.forEach(function (vista) {
            var seccion = document.getElementById(vista);
            if (seccion) seccion.hidden = vista !== id;
        });

        Array.prototype.forEach.call(
            document.querySelectorAll(".nav-menu .nav-link"),
            function (enlace) {
                if (enlace.getAttribute("href") === "#" + id) {
                    enlace.setAttribute("aria-current", "page");
                } else {
                    enlace.removeAttribute("aria-current");
                }
            }
        );

        document.title = id === "eventos" ? TITULO_BASE : TITULOS[id] + " - Taquik";

        if (vistaActual !== id) {
            window.scrollTo(0, 0);
        }
        vistaActual = id;

        if (opciones && opciones.foco) {
            enfocarTitulo(destino);
        }
    }

    function aplicarHash() {
        mostrarVista(vistaDesdeHash(), { foco: true });
    }

    function crearBotonesVolver() {
        VISTAS.forEach(function (id) {
            if (id === "eventos") return;

            var seccion = document.getElementById(id);
            if (!seccion || seccion.querySelector(".vista-volver")) return;

            var barra = document.createElement("div");
            barra.className = "vista-volver";

            var enlace = document.createElement("a");
            enlace.href = "#eventos";
            enlace.innerHTML = '<span aria-hidden="true">&larr;</span> Volver a la cartelera';

            barra.appendChild(enlace);
            seccion.insertBefore(barra, seccion.firstChild);
        });
    }

    /* ---------- Sesiones ---------- */

    var sesionesListas = false;
    var autoAbierto = false;

    function abrirBloque(bloque) {
        if (!bloque) return;
        bloque.classList.remove("plegado");
        var cuerpo = bloque.querySelector(".sesiones-cuerpo");
        var toggle = bloque.querySelector(".sesiones-toggle");
        if (cuerpo) cuerpo.hidden = false;
        if (toggle) toggle.setAttribute("aria-expanded", "true");
    }

    function prepararSesiones() {
        var lista = document.getElementById("lista-sesiones");
        if (!lista) return;

        var bloques = Array.prototype.slice.call(lista.querySelectorAll(".sesiones-dia"));
        if (!bloques.length) return;

        var claves = bloques.map(function (bloque) {
            var dia = bloque.querySelector(".sesiones-dia-texto");
            return claveDesdeTexto(dia ? dia.textContent : "");
        });

        var hayFuturo = claves.some(function (clave) {
            return clave && clave >= HOY;
        });

        bloques.forEach(function (bloque, indice) {
            var clave = claves[indice];

            // Fuera las fechas que ya han pasado: la sección muestra lo que
            // todavía se puede comprar. Si no queda nada futuro, se deja todo.
            if (hayFuturo && clave && clave < HOY) {
                bloque.hidden = true;
                return;
            }

            if (!bloque.dataset.tqPreparado) {
                bloque.dataset.tqPreparado = "true";

                if (clave === HOY) {
                    bloque.dataset.hoy = "true";
                    var toggle = bloque.querySelector(".sesiones-toggle");
                    var dia = bloque.querySelector(".sesiones-dia-texto");
                    if (toggle && dia && !bloque.querySelector(".sesiones-hoy")) {
                        var etiqueta = document.createElement("span");
                        etiqueta.className = "sesiones-hoy";
                        etiqueta.textContent = "Hoy";
                        toggle.insertBefore(etiqueta, dia);
                    }
                }

                Array.prototype.forEach.call(bloque.querySelectorAll(".sesion"), function (fila) {
                    if (fila.querySelector(".sesion-cta")) return;
                    var boton = document.createElement("button");
                    boton.type = "button";
                    boton.className = "sesion-cta";
                    var pelicula = fila.querySelector(".sesion-pelicula");
                    boton.setAttribute("aria-label", "Ver ficha de " + (pelicula ? pelicula.textContent : "la película"));
                    boton.textContent = "→";
                    fila.appendChild(boton);
                });
            }
        });

        if (!autoAbierto) {
            var hoy = bloques.find(function (bloque) {
                return bloque.dataset.hoy === "true";
            });
            var primero = hoy || bloques.find(function (bloque) {
                return !bloque.hidden;
            });
            if (primero) {
                abrirBloque(primero);
                autoAbierto = true;
            }
        }

        sesionesListas = true;
    }

    function abrirPeliculaDeSesion(nombre) {
        if (!nombre || typeof window.abrirEvento !== "function") return;
        var carteles = document.querySelectorAll("#cartelera .cartel");
        for (var i = 0; i < carteles.length; i++) {
            if (carteles[i].getAttribute("data-nombre") === nombre) {
                window.abrirEvento(carteles[i]);
                return;
            }
        }
    }

    /* ---------- Salas ---------- */

    function prepararSalas() {
        var salas = document.querySelectorAll(".lista-salas .sala");
        if (!salas.length) return;

        Array.prototype.forEach.call(salas, function (sala) {
            if (sala.dataset.tqPreparado) return;
            sala.dataset.tqPreparado = "true";

            Array.prototype.forEach.call(sala.querySelectorAll("li"), function (item) {
                var texto = item.textContent || "";
                var corte = texto.indexOf(":");
                if (corte < 1) return;

                var tipo = texto.slice(0, corte).trim();
                var precio = texto.slice(corte + 1).trim();

                var etiqueta = document.createElement("span");
                etiqueta.className = "sala-precio-tipo";
                etiqueta.textContent = tipo;

                var valor = document.createElement("span");
                valor.className = "sala-precio-valor";
                valor.textContent = precio;

                item.textContent = "";
                item.appendChild(etiqueta);
                item.appendChild(valor);
            });

            if (!sala.querySelector(".sala-pie")) {
                var pie = document.createElement("div");
                pie.className = "sala-pie";
                var filas = document.createElement("span");
                filas.textContent = "12 filas";
                var butacas = document.createElement("span");
                butacas.textContent = "168 butacas";
                pie.appendChild(filas);
                pie.appendChild(butacas);
                sala.appendChild(pie);
            }
        });
    }

    /* ---------- Clic en una fila de sesión ---------- */

    document.addEventListener("click", function (evento) {
        var fila = evento.target.closest ? evento.target.closest(".sesion") : null;
        if (!fila) return;
        var pelicula = fila.querySelector(".sesion-pelicula");
        abrirPeliculaDeSesion(pelicula ? pelicula.textContent.trim() : "");
    });

    /* ---------- Arranque ---------- */

    function iniciar() {
        crearBotonesVolver();
        mostrarVista(vistaDesdeHash(), { foco: false });

        prepararSesiones();
        prepararSalas();

        var listaSesiones = document.getElementById("lista-sesiones");
        if (listaSesiones && !sesionesListas) {
            new MutationObserver(prepararSesiones).observe(listaSesiones, { childList: true });
        }

        var listaSalas = document.querySelector(".lista-salas");
        if (listaSalas) {
            new MutationObserver(prepararSalas).observe(listaSalas, { childList: true });
        }

        window.addEventListener("hashchange", aplicarHash);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", iniciar);
    } else {
        iniciar();
    }
})();


