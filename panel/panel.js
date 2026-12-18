// ============================================================================
// TAQUIK - Panel de gestión completo (/panel)
// Página independiente para personal ADMIN y SUPPORTER. Exige siempre un login
// manual con email y contraseña: no reutiliza sesiones ni cuentas guardadas.
// ============================================================================

const API_BASE = /^https?:$/.test(location.protocol) && location.port === "8080"
    ? location.origin
    : "http://localhost:8080";
const CLAVE_TOKEN = "taquik_token";
const CLAVE_USUARIO = "taquik_usuario";
const LOGO_PANEL = "../imagenes/Logo.png";

let usuarioActual = null;
let eventosInicializados = false;
let eventosLoginInicializados = false;
let camposLoginTocados = false;
let temporizadorLimpiezaLogin = null;

// ---------- Almacenamiento local y API ----------

function getToken() {
    try { return localStorage.getItem(CLAVE_TOKEN) || ""; } catch (_) { return ""; }
}

function getUsuarioLocal() {
    try {
        const bruto = localStorage.getItem(CLAVE_USUARIO);
        const datos = bruto ? JSON.parse(bruto) : null;
        return datos && typeof datos === "object" ? datos : null;
    } catch (_) {
        return null;
    }
}

function guardarSesionLocal(token, usuario) {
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

async function apiJson(ruta, opciones) {
    const op = opciones || {};
    const cabeceras = Object.assign({}, op.headers || {});
    if (op.auth) {
        const token = getToken();
        if (token) cabeceras.Authorization = "Bearer " + token;
    }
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

// ---------- Notificaciones y confirmaciones ----------

function notificar(titulo, texto) {
    if (typeof PushNotify === "function") PushNotify(titulo, texto);
    else console.log(titulo + ": " + texto);
}

function notificarError(titulo, texto) {
    if (typeof pushNotifyError === "function") pushNotifyError(titulo, texto);
    else console.error(titulo + ": " + texto);
}

async function confirmarAccion(titulo, texto, opciones) {
    const op = opciones || {};
    if (typeof Swal === "function") {
        const resultado = await Swal.fire({
            title: titulo,
            text: texto,
            icon: op.icono || "question",
            showCancelButton: true,
            confirmButtonText: op.confirmar || "Sí, continuar",
            cancelButtonText: "Cancelar",
            background: "#1e293b",
            color: "#cbd5e1",
            confirmButtonColor: op.peligro ? "#dc2626" : "#f97316",
            cancelButtonColor: "#475569"
        });
        return Boolean(resultado && resultado.isConfirmed);
    }
    return window.confirm(titulo + "\n\n" + texto);
}

// ---------- Utilidades de UI ----------

function crearNodo(etiqueta, clase, texto) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto !== undefined && texto !== null) nodo.textContent = texto;
    return nodo;
}

function crearChip(clase, texto) {
    return crearNodo("span", "chip " + (clase || ""), texto);
}

function esAdmin() {
    return Boolean(usuarioActual && usuarioActual.rol === "ADMIN");
}

function esStaff(rol) {
    return rol === "ADMIN" || rol === "SUPPORTER";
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

function formatearFechaHoraAdmin(valor) {
    if (!valor) return "—";
    const texto = String(valor).replace("T", " ").trim();
    const partes = texto.split(/\s+/);
    const fecha = (partes[0] || "").split("-");
    const hora = (partes[1] || "").slice(0, 5);
    if (fecha.length !== 3) return texto || "—";
    return fecha[2] + "/" + fecha[1] + "/" + fecha[0] + (hora ? " " + hora : "");
}

function formatearPrecio(valor) {
    const numero = Number(valor);
    if (!Number.isFinite(numero)) return "—";
    return numero.toFixed(2).replace(".", ",") + " €";
}

function formatearDuracion(minutos) {
    const total = parseInt(minutos, 10);
    if (isNaN(total) || total <= 0) return "—";
    const horas = Math.floor(total / 60);
    const mins = total % 60;
    if (horas === 0) return mins + " min";
    return mins === 0 ? horas + " h" : horas + " h " + mins + " min";
}

function urlImagenPanel(valor) {
    const texto = String(valor || "").trim();
    if (!texto) return LOGO_PANEL;
    if (/^(https?:)?\/\//i.test(texto) || texto.startsWith("data:") || texto.startsWith("blob:")) return texto;
    if (texto.startsWith("../")) return texto;
    if (texto.startsWith("/")) return ".." + texto;
    return "../" + texto.replace(/^\.\//, "");
}

// ============================================================================
// ACCESO Y SESIÓN
// ============================================================================

function mostrarCargando(mostrar) {
    const nodo = document.getElementById("panel-cargando");
    if (nodo) nodo.hidden = !mostrar;
}

function prepararFormularioLogin() {
    camposLoginTocados = false;
    const form = document.getElementById("form-login-panel");
    if (form) form.reset();
    const campos = [
        document.getElementById("panel-login-email"),
        document.getElementById("panel-login-passwd")
    ];
    campos.forEach(campo => {
        if (!campo) return;
        campo.value = "";
        campo.setAttribute("readonly", "");
        campo.setAttribute("autocomplete", campo.id === "panel-login-passwd" ? "new-password" : "off");
    });
    const boton = document.getElementById("btn-panel-login");
    if (boton) {
        boton.disabled = false;
        boton.textContent = "Entrar al panel";
    }
}

function detenerLimpiezaAutocompletado() {
    if (temporizadorLimpiezaLogin) {
        clearInterval(temporizadorLimpiezaLogin);
        temporizadorLimpiezaLogin = null;
    }
}

function limpiarCamposLoginSiIntactos() {
    if (camposLoginTocados) return;
    const auth = document.getElementById("panel-auth");
    if (!auth || auth.hidden) return;
    ["panel-login-email", "panel-login-passwd"].forEach(id => {
        const campo = document.getElementById(id);
        if (campo && campo.value) campo.value = "";
    });
}

function programarLimpiezaAutocompletado() {
    // Algunos navegadores rellenan credenciales guardadas después de cargar.
    // Mientras el usuario no haya tocado el formulario, se vacían los campos.
    detenerLimpiezaAutocompletado();
    limpiarCamposLoginSiIntactos();
    temporizadorLimpiezaLogin = setInterval(() => {
        const auth = document.getElementById("panel-auth");
        if (!auth || auth.hidden || camposLoginTocados) {
            detenerLimpiezaAutocompletado();
            return;
        }
        limpiarCamposLoginSiIntactos();
    }, 250);
}

function inicializarEventosLogin() {
    if (eventosLoginInicializados) return;
    eventosLoginInicializados = true;
    ["panel-login-email", "panel-login-passwd"].forEach(id => {
        const campo = document.getElementById(id);
        if (!campo) return;
        const desbloquear = () => campo.removeAttribute("readonly");
        const marcarInteraccion = () => {
            camposLoginTocados = true;
            detenerLimpiezaAutocompletado();
            desbloquear();
        };
        campo.addEventListener("focus", desbloquear);
        campo.addEventListener("pointerdown", desbloquear);
        campo.addEventListener("touchstart", desbloquear, { passive: true });
        campo.addEventListener("beforeinput", marcarInteraccion);
        campo.addEventListener("paste", marcarInteraccion);
        campo.addEventListener("keydown", evento => {
            if (evento.key && (evento.key.length === 1 || evento.key === "Backspace" || evento.key === "Delete")) {
                marcarInteraccion();
            }
        });
    });
}

function mostrarAuth(aviso) {
    mostrarCargando(false);
    inicializarEventosLogin();
    const app = document.getElementById("panel-app");
    const auth = document.getElementById("panel-auth");
    if (app) app.hidden = true;
    if (auth) auth.hidden = false;

    const cajaAviso = document.getElementById("panel-auth-aviso");
    if (cajaAviso) {
        if (aviso) {
            cajaAviso.textContent = aviso;
            cajaAviso.hidden = false;
        } else {
            cajaAviso.textContent = "";
            cajaAviso.hidden = true;
        }
    }
    prepararFormularioLogin();
    const mensaje = document.getElementById("panel-login-mensaje");
    if (mensaje) mensaje.textContent = "";
    const email = document.getElementById("panel-login-email");
    if (email) email.focus();
    programarLimpiezaAutocompletado();
}

function abrirApp(usuario) {
    usuarioActual = usuario;
    mostrarCargando(false);
    document.getElementById("panel-auth").hidden = true;
    document.getElementById("panel-app").hidden = false;

    const admin = usuario.rol === "ADMIN";
    const titulo = document.getElementById("panel-titulo");
    if (titulo) titulo.textContent = admin ? "Admin Panel" : "Work Panel";
    const subtituloMarca = document.getElementById("panel-brand-sub");
    if (subtituloMarca) subtituloMarca.textContent = admin ? "Panel de administración" : "Panel de soporte";

    const nombre = usuario.nombre || usuario.email || "Usuario";
    const nodoNombre = document.getElementById("panel-user-nombre");
    if (nodoNombre) nodoNombre.textContent = nombre;
    const nodoEmail = document.getElementById("panel-user-email");
    if (nodoEmail) nodoEmail.textContent = usuario.email || "";
    const avatar = document.getElementById("panel-user-avatar");
    if (avatar) avatar.textContent = nombre.trim().charAt(0).toUpperCase() || "T";

    const chipUsuario = document.getElementById("panel-user-rol");
    if (chipUsuario) {
        chipUsuario.className = "chip " + (admin ? "chip-admin" : "chip-supporter");
        chipUsuario.textContent = admin ? "Administrador" : "Supporter";
    }

    const notaRol = document.getElementById("panel-rol-nota");
    if (notaRol) notaRol.hidden = admin;

    document.querySelectorAll("#panel-app [data-solo-admin]").forEach(nodo => {
        nodo.hidden = !admin;
    });

    const introUsuarios = document.getElementById("admin-usuarios-intro");
    if (introUsuarios) {
        introUsuarios.textContent = admin
            ? "Consulta los usuarios registrados, cambia su rol entre Cliente y Supporter, crea cuentas o elimina cuentas sin registros asociados."
            : "Consulta los usuarios registrados. Solo un administrador puede cambiar roles, crear o eliminar usuarios.";
    }

    inicializarEventosApp();

    resetEstadoPanel();
    const desdeHash = (location.hash || "").replace("#", "");
    let destino = ["reportes", "tickets", "usuarios", "catalogo", "debug"].includes(desdeHash)
        ? desdeHash
        : "reportes";
    if (!admin && (destino === "catalogo" || destino === "debug")) destino = "reportes";
    cambiarTab(destino);
}

function resetEstadoPanel() {
    reportesCache = [];
    resueltosPorPersonaCache = [];
    reporteSeleccionadoId = null;
    filtroReportesActual = "pendientes";
    peticionReportes = 0;
    accionReporteEnCurso = false;
    ticketsStaffCache = [];
    usuariosAdminCache = [];
    salasCache = [];
    peliculasCache = [];
    categoriasCache = [];
    salasTiposCache = [];

    const aviso = document.getElementById("reportes-aviso");
    if (aviso) { aviso.hidden = true; aviso.textContent = ""; }
    const listaReportes = document.getElementById("reportes-lista");
    if (listaReportes) listaReportes.textContent = "";
    const detalleCuerpo = document.getElementById("reporte-detalle-cuerpo");
    if (detalleCuerpo) detalleCuerpo.textContent = "";
    const resueltos = document.getElementById("reportes-resueltos-por-persona");
    if (resueltos) resueltos.textContent = "";
    ocultarDetalleReporte();
    CAMPOS_FILTRO_TICKETS.forEach(idCampo => {
        const campo = document.getElementById(idCampo);
        if (campo) campo.value = "";
    });
    const resultadoTickets = document.getElementById("tickets-filtro-resultado");
    if (resultadoTickets) resultadoTickets.textContent = "";
    document.querySelectorAll("#panel-app [data-filtro]").forEach(boton => {
        boton.classList.remove("activo");
        boton.setAttribute("aria-pressed", "false");
    });
}

function sesionInvalida(mensaje) {
    limpiarSesionLocal();
    usuarioActual = null;
    cerrarModalSalaPanel();
    const app = document.getElementById("panel-app");
    if (app) app.hidden = true;
    mostrarAuth(mensaje || "Tu sesión ha caducado. Vuelve a iniciar sesión.");
    notificarError("Sesión", mensaje || "Tu sesión ha caducado. Vuelve a iniciar sesión.");
}

function iniciarPanel() {
    // El panel nunca entra con una sesión guardada: se descarta lo que hubiera
    // en localStorage y se pide siempre email y contraseña de nuevo.
    const tokenAnterior = getToken();
    limpiarSesionLocal();
    usuarioActual = null;
    if (tokenAnterior) {
        fetch(API_BASE + "/api/logout", {
            method: "POST",
            headers: { Authorization: "Bearer " + tokenAnterior }
        }).catch(() => { /* la sesión local ya está borrada */ });
    }
    mostrarAuth();
}

window.addEventListener("pageshow", evento => {
    if (!evento.persisted) return;
    limpiarSesionLocal();
    usuarioActual = null;
    cerrarModalSalaPanel();
    document.getElementById("panel-app").hidden = true;
    mostrarAuth();
});

async function iniciarSesionPanel(evento) {
    if (evento) evento.preventDefault();
    const campoEmail = document.getElementById("panel-login-email");
    const campoPasswd = document.getElementById("panel-login-passwd");
    const cajaMensaje = document.getElementById("panel-login-mensaje");
    const boton = document.getElementById("btn-panel-login");

    const email = campoEmail ? campoEmail.value.trim() : "";
    const passwd = campoPasswd ? campoPasswd.value : "";
    if (cajaMensaje) cajaMensaje.textContent = "";
    if (!email || !passwd) {
        if (cajaMensaje) cajaMensaje.textContent = "Introduce tu email y tu contraseña.";
        return;
    }
    if (boton && boton.disabled) return;
    if (boton) { boton.disabled = true; boton.textContent = "Entrando..."; }

    try {
        const datos = await apiJson("/api/login", { method: "POST", body: { email, passwd } });
        if (!datos || !datos.ok || !datos.token || !datos.usuario) {
            throw new Error("Email o contraseña incorrectos");
        }
        const usuario = datos.usuario;
        if (!esStaff(usuario.rol)) {
            try {
                await apiJson("/api/logout", {
                    method: "POST",
                    headers: { Authorization: "Bearer " + datos.token }
                });
            } catch (_) { /* la sesión no se guarda igualmente */ }
            limpiarSesionLocal();
            if (cajaMensaje) {
                cajaMensaje.textContent = "Esta cuenta es de Cliente y no tiene acceso al panel. Usa una cuenta Admin o Supporter.";
            }
            return;
        }

        guardarSesionLocal(datos.token, usuario);
        detenerLimpiezaAutocompletado();
        prepararFormularioLogin();
        const form = document.getElementById("form-login-panel");
        if (form) form.reset();
        const aviso = document.getElementById("panel-auth-aviso");
        if (aviso) { aviso.hidden = true; aviso.textContent = ""; }
        abrirApp(usuario);
        notificar("Sesión iniciada", "Bienvenido, " + (usuario.nombre || usuario.email));
    } catch (error) {
        if (cajaMensaje) {
            cajaMensaje.textContent = error instanceof TypeError
                ? "No se pudo conectar con el servidor. Comprueba que el backend esté arrancado."
                : (error.message || "Email o contraseña incorrectos");
        }
    } finally {
        if (boton) { boton.disabled = false; boton.textContent = "Entrar al panel"; }
    }
}

async function cerrarSesionPanel() {
    const confirmado = await confirmarAccion(
        "¿Cerrar sesión?",
        "Tendrás que volver a iniciar sesión para entrar al panel o comprar entradas en la web.",
        { confirmar: "Sí, cerrar sesión" }
    );
    if (!confirmado) return;
    try {
        if (getToken()) await apiJson("/api/logout", { method: "POST", auth: true });
    } catch (_) { /* la sesión local se limpia igualmente */ }
    limpiarSesionLocal();
    usuarioActual = null;
    cerrarModalSalaPanel();
    document.getElementById("panel-app").hidden = true;
    mostrarAuth();
    notificar("Sesión cerrada", "Has cerrado sesión correctamente");
}

// ============================================================================
// PESTAÑAS
// ============================================================================

function cambiarTab(tab) {
    if (!usuarioActual) return;
    if (!esAdmin() && (tab === "catalogo" || tab === "debug")) tab = "reportes";
    tabActual = tab;

    try {
        history.replaceState(null, "", location.pathname + location.search + "#" + tab);
    } catch (_) { /* navegador sin history API */ }

    document.querySelectorAll("#panel-app [data-tab]").forEach(boton => {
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
        if (esAdmin()) cargarCatalogoPanel();
    } else if (tab === "debug") {
        if (esAdmin()) cargarSelectsDebug();
    }
}

// ============================================================================
// REPORTES
// ============================================================================

let reportesCache = [];
let resueltosPorPersonaCache = [];
let reporteSeleccionadoId = null;
let filtroReportesActual = "pendientes";
let peticionReportes = 0;
let accionReporteEnCurso = false;
let tabActual = "reportes";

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
            sesionInvalida(error.message);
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
        if (error.status === 401) { sesionInvalida(error.message); return; }
        return;
    }
    resueltosPorPersonaCache = Array.isArray(datos) ? datos : [];
    pintarResueltosPorPersona();
    if (tabActual === "usuarios") pintarUsuariosAdmin();
}

function pintarResueltosPorPersona() {
    const cont = document.getElementById("reportes-resueltos-por-persona");
    if (!cont) return;
    cont.textContent = "";
    const esStaffUsuario = u => {
        const rol = String(u.rol || "").toUpperCase();
        return rol === "ADMIN" || rol === "SUPPORTER";
    };
    const lista = resueltosPorPersonaCache
        .filter(u => Number(u.resueltos || 0) > 0 || esStaffUsuario(u))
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
        const nodo = document.querySelector('#panel-app [data-cuenta="' + filtro + '"]');
        if (nodo) nodo.textContent = String(cuenta);
    });
    document.querySelectorAll("#panel-app .filtro-reporte").forEach(boton => {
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
        pie.append(
            crearNodo("span", null, r.solicitante_nombre || r.contacto_nombre || "Invitado"),
            crearNodo("span", null, formatearFechaHoraAdmin(r.fecha_creacion))
        );
        const responsable = crearNodo("p", "reporte-item-responsable",
            r.responsable_nombre ? "Responsable: " + r.responsable_nombre : "Sin responsable asignado");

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
    caja.append(
        crearNodo("span", "reporte-dato-etiqueta", etiqueta),
        crearNodo("strong", "reporte-dato-valor", valor || "—")
    );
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
                item.appendChild(crearNodo("span", "reporte-sugerencia-meta",
                    (s.usuario_nombre || "Staff") + " · " + formatearFechaHoraAdmin(s.fecha)));
                listaSug.appendChild(item);
            });
            bloqueSug.appendChild(listaSug);
        }
    } else {
        bloqueSug.appendChild(crearNodo("p", "reporte-nota",
            "Solo el responsable del reporte y administración pueden ver el contenido de las sugerencias."));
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
            if (texto.length < 3) {
                notificarError("Sugerencia", "Escribe al menos 3 caracteres en la sugerencia.");
                campo.focus();
                return;
            }
            if (texto.length > 1000) {
                notificarError("Sugerencia", "La sugerencia no puede superar los 1000 caracteres.");
                return;
            }
            accionReporte(r.id, "sugerir", texto);
        });
        const fila = crearNodo("div", "reporte-sugerencia-envio");
        fila.append(campo, btn);
        bloqueSug.appendChild(fila);
    }
    tarjeta.appendChild(bloqueSug);

    const bloqueAcc = crearNodo("div", "reporte-bloque");
    bloqueAcc.appendChild(crearNodo("h4", null, "Acciones"));
    const estado = String(r.estado || "").toUpperCase();
    const finalizado = estado === "RESUELTO" || estado === "DESESTIMADO";
    if (finalizado) {
        bloqueAcc.appendChild(crearNodo("p", "reporte-nota",
            "Este reporte está cerrado (" + r.estado + "). No admite más acciones."));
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
                if (texto.length < 2) {
                    notificarError("Respuesta", "Escribe una respuesta de al menos 2 caracteres.");
                    campoComentario.focus();
                    return;
                }
                if (texto.length > 2000) {
                    notificarError("Respuesta", "La respuesta no puede superar los 2000 caracteres.");
                    return;
                }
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
            bloqueAcc.appendChild(crearNodo("p", "reporte-nota",
                "Solo el responsable actual o un administrador pueden resolver, desestimar o delegar este reporte."));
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
            cabecera.append(
                crearNodo("strong", null, nombresAccion[accion] || accion || "Movimiento"),
                crearNodo("span", "historial-fecha", formatearFechaHoraAdmin(h.fecha))
            );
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
    if (!getToken()) {
        notificarError("Error", "Debes iniciar sesión para realizar esta acción");
        return;
    }
    accionReporteEnCurso = true;
    try {
        const opciones = { method: "POST", auth: true };
        if (accion !== "asumir") opciones.body = { texto: texto || "" };
        const datos = await apiJson("/api/reportes/" + id + "/" + accion, opciones);
        notificar("Reportes", (datos && datos.mensaje) || "Acción realizada correctamente");
        if (accion === "asumir") filtroReportesActual = "mios";
        else if (accion === "delegar") filtroReportesActual = "pendientes";
        else if (accion === "resolver") filtroReportesActual = "resueltos";
        else if (accion === "desestimar") filtroReportesActual = "desestimados";
        if (datos && datos.reporte) {
            const indice = reportesCache.findIndex(r => r.id === id);
            if (indice >= 0) reportesCache[indice] = datos.reporte;
            reporteSeleccionadoId = id;
            if (accion === "responder") {
                const campo = document.getElementById("reporte-comentario");
                if (campo) campo.value = "";
            } else if (accion === "sugerir") {
                const campo = document.getElementById("reporte-sugerencia");
                if (campo) campo.value = "";
            }
            pintarDetalleReporte(datos.reporte);
            pintarListaReportes();
            if (accion === "resolver") cargarResueltosPorPersona();
        } else {
            await cargarReportes();
            if (accion === "resolver") cargarResueltosPorPersona();
        }
    } catch (error) {
        if (error.status === 401) {
            sesionInvalida(error.message);
        } else {
            notificarError("Error", error.message || "No se pudo completar la acción");
        }
    } finally {
        accionReporteEnCurso = false;
    }
}

// ============================================================================
// TICKETS (STAFF)
// ============================================================================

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
        if (error.status === 401 || error.status === 403) {
            sesionInvalida(error.message);
            return;
        }
        cont.textContent = "";
        cont.appendChild(crearNodo("p", "admin-vacio", error.message || "No se pudieron cargar los tickets."));
    }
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
        img.src = urlImagenPanel(t.imagen);
        img.alt = "Cartel de " + (t.pelicula || "la película");
        img.loading = "lazy";
        img.addEventListener("error", () => { img.src = LOGO_PANEL; }, { once: true });

        const info = crearNodo("div", "admin-ticket-info");
        const titulo = crearNodo("h4", null,
            (t.pelicula || "Película") + " · " + (t.sala || "Sala")
            + (t.tipo_sala ? " (" + t.tipo_sala + ")" : ""));
        info.appendChild(titulo);
        info.appendChild(crearNodo("p", "admin-ticket-linea",
            "Cliente: " + (t.usuario || "—") + (t.usuario_email ? " · " + t.usuario_email : "")));
        info.appendChild(crearNodo("p", "admin-ticket-linea",
            "Sesión: " + formatearFechaHoraAdmin(t.fecha_hora)));
        info.appendChild(crearNodo("p", "admin-ticket-linea",
            "Butaca: fila " + (t.fila || "—") + ", nº " + (t.numero_butaca != null ? t.numero_butaca : "—")
            + " · " + (t.seleccion || "—")));
        info.appendChild(crearNodo("p", "admin-ticket-linea admin-ticket-precio",
            "Importe: " + formatearPrecio(t.precio_total)));

        const btn = crearNodo("button", "btn-admin-peligro", "Procesar devolución");
        btn.type = "button";
        btn.addEventListener("click", () => procesarDevolucionTicket(t.id, t.pelicula));

        tarjeta.append(img, info, btn);
        cont.appendChild(tarjeta);
    });
}

async function procesarDevolucionTicket(id, pelicula) {
    if (!getToken()) {
        notificarError("Error", "Debes iniciar sesión para realizar esta acción");
        return;
    }
    const confirmado = await confirmarAccion(
        "¿Procesar la devolución?",
        "Se eliminará el ticket" + (pelicula ? " de \"" + pelicula + "\"" : "")
            + " y la butaca quedará libre de nuevo.",
        { confirmar: "Sí, procesar" }
    );
    if (!confirmado) return;
    try {
        const datos = await apiJson("/api/ticket/" + id, { method: "DELETE", auth: true });
        notificar("Devolución", (datos && datos.mensaje) || "Ticket eliminado");
        await cargarTicketsStaff();
    } catch (error) {
        if (error.status === 401) {
            sesionInvalida(error.message);
            return;
        }
        notificarError("Error", error.message || "No se pudo procesar la devolución");
    }
}

// ============================================================================
// USUARIOS (STAFF; CAMBIOS SOLO ADMIN)
// ============================================================================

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
        if (error.status === 401 || error.status === 403) {
            sesionInvalida(error.message);
            return;
        }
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
    const yo = usuarioActual || {};
    const admin = yo.rol === "ADMIN";
    usuariosAdminCache.forEach(u => {
        const tarjeta = crearNodo("article", "admin-usuario");

        const info = crearNodo("div", "admin-usuario-info");
        const nombreFila = crearNodo("div", "admin-usuario-nombre");
        nombreFila.append(crearNodo("h4", null, u.nombre || "Sin nombre"), chipRol(u.rol));
        info.appendChild(nombreFila);
        info.appendChild(crearNodo("p", "admin-usuario-email", u.email || "—"));
        info.appendChild(crearNodo("p", "admin-usuario-meta",
            "Reseñas: " + (u.resenias != null ? u.resenias : 0)
            + " · Reportes: " + (u.reportes != null ? u.reportes : 0)
            + " · Resueltos: " + (u.resueltos != null ? u.resueltos : 0)));

        const acciones = crearNodo("div", "admin-usuario-acciones");
        const esAdminObjetivo = String(u.rol || "").toUpperCase() === "ADMIN";
        const esMismoUsuario = yo.id != null && Number(yo.id) === Number(u.id);
        if (admin && !esAdminObjetivo && !esMismoUsuario) {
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

async function crearUsuarioPanel() {
    if (!esAdmin()) {
        notificarError("Error", "Solo un administrador puede crear usuarios");
        return;
    }
    const campoNombre = document.getElementById("admin-register-nombre");
    const campoEmail = document.getElementById("admin-register-email");
    const campoPasswd = document.getElementById("admin-register-passwd");
    const selectRol = document.getElementById("admin-register-rol");
    const nombre = campoNombre ? campoNombre.value.trim() : "";
    const email = campoEmail ? campoEmail.value.trim() : "";
    const passwd = campoPasswd ? campoPasswd.value : "";
    const rol = selectRol ? selectRol.value : "CLIENTE";

    if (!nombre || !email || !passwd) {
        notificarError("Error", "Por favor, completa todos los campos");
        return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        notificarError("Error", "El email no tiene un formato válido");
        return;
    }
    if (passwd.length < 6) {
        notificarError("Error", "La contraseña debe tener al menos 6 caracteres");
        return;
    }

    try {
        const datos = await apiJson("/api/crearUsuario", {
            method: "POST",
            auth: true,
            body: { nombre, email, passwd, rol }
        });
        if (datos && datos.ok === false) {
            throw new Error(datos.mensaje || "No se pudo crear el usuario");
        }
        const etiquetaRol = rol === "ADMIN" ? "administrador" : (rol === "SUPPORTER" ? "supporter" : "cliente");
        notificar("Usuarios", "Usuario creado correctamente como " + etiquetaRol);
        if (campoNombre) campoNombre.value = "";
        if (campoEmail) campoEmail.value = "";
        if (campoPasswd) campoPasswd.value = "";
        if (selectRol) selectRol.value = "CLIENTE";
        await cargarUsuariosAdmin();
    } catch (error) {
        if (error.status === 401) {
            sesionInvalida(error.message);
            return;
        }
        notificarError("Error", error.message || "No se pudo crear el usuario");
    }
}

async function cambiarRolUsuario(id, rol) {
    if (!esAdmin()) {
        notificarError("Error", "Solo un administrador puede realizar esta acción");
        return;
    }
    try {
        const datos = await apiJson("/api/usuarios/" + id + "/rol", {
            method: "PUT",
            auth: true,
            body: { rol }
        });
        notificar("Usuarios", (datos && datos.mensaje) || "Rol actualizado");
        await cargarUsuariosAdmin();
    } catch (error) {
        if (error.status === 401) {
            sesionInvalida(error.message);
            return;
        }
        notificarError("Error", error.message || "No se pudo cambiar el rol");
    }
}

async function eliminarUsuarioAdmin(id, nombreUsuario) {
    if (!esAdmin()) {
        notificarError("Error", "Solo un administrador puede realizar esta acción");
        return;
    }
    const confirmado = await confirmarAccion(
        "¿Eliminar el usuario?",
        "Se eliminará la cuenta de \"" + nombreUsuario + "\". Esta acción no se puede deshacer.",
        { confirmar: "Sí, eliminar", icono: "warning", peligro: true }
    );
    if (!confirmado) return;
    try {
        const datos = await apiJson("/api/usuario/" + id, { method: "DELETE", auth: true });
        notificar("Usuarios", (datos && datos.mensaje) || "Usuario eliminado");
        await cargarUsuariosAdmin();
    } catch (error) {
        if (error.status === 401) {
            sesionInvalida(error.message);
            return;
        }
        notificarError("Error", error.message || "No se pudo eliminar el usuario");
    }
}

// ============================================================================
// CATÁLOGO, SALAS Y SESIONES (SOLO ADMIN)
// ============================================================================

let salasCache = [];
let peliculasCache = [];
let categoriasCache = [];
let salasTiposCache = [];
let creandoSesionPanel = false;

function normalizarFechaHoraSesion(fechaIso, horaLocal) {
    const partes = String(fechaIso || "").split("-");
    if (partes.length !== 3 || partes.some(p => !p)) return null;
    const fecha = partes[2] + "-" + partes[1] + "-" + partes[0]; // dd-mm-yyyy
    const horaTexto = String(horaLocal || "");
    const hora = horaTexto.length === 5 ? horaTexto + ":00" : horaTexto.slice(0, 8);
    if (!hora || hora.length < 5) return null;
    return { fecha, hora };
}

async function cargarCatalogoPanel() {
    if (!esAdmin()) return;
    const [categorias, peliculas, salas] = await Promise.all([
        apiJson("/api/categorias/all").catch(() => []),
        apiJson("/api/Peliculas").catch(() => []),
        apiJson("/api/Salas").catch(() => [])
    ]);
    categoriasCache = Array.isArray(categorias) ? categorias : [];
    peliculasCache = Array.isArray(peliculas) ? peliculas : [];
    salasCache = Array.isArray(salas) ? salas : [];

    poblarCategoriasCatalogo();
    poblarSelectsCatalogo();
    pintarSalasCatalogo();
    pintarPeliculasCatalogo();
}

function poblarCategoriasCatalogo() {
    const select = document.getElementById("CreEventoCategoria");
    if (!select) return;
    const anterior = select.value;
    select.textContent = "";
    if (categoriasCache.length === 0) {
        const opcion = document.createElement("option");
        opcion.value = "";
        opcion.disabled = true;
        opcion.selected = true;
        opcion.textContent = "Sin categorías";
        select.appendChild(opcion);
        return;
    }
    const vistos = new Set();
    categoriasCache.forEach(categoria => {
        const valor = String(categoria.id);
        if (vistos.has(valor)) return;
        vistos.add(valor);
        const opcion = document.createElement("option");
        opcion.value = valor;
        opcion.textContent = categoria.nombre;
        select.appendChild(opcion);
    });
    if (anterior && vistos.has(String(anterior))) select.value = anterior;
}

function poblarSelectsCatalogo() {
    const selectPelicula = document.getElementById("CreSesionPelicula");
    if (selectPelicula) {
        const anterior = selectPelicula.value;
        selectPelicula.textContent = "";
        if (peliculasCache.length === 0) {
            const vacia = document.createElement("option");
            vacia.value = "";
            vacia.disabled = true;
            vacia.selected = true;
            vacia.textContent = "Sin películas";
            selectPelicula.appendChild(vacia);
        } else {
            peliculasCache.forEach(p => {
                const opcion = document.createElement("option");
                opcion.value = String(p.id);
                opcion.textContent = p.nombre;
                selectPelicula.appendChild(opcion);
            });
            if (anterior && peliculasCache.some(p => String(p.id) === String(anterior))) {
                selectPelicula.value = anterior;
            }
        }
    }

    const selectSala = document.getElementById("CreSesionSala");
    if (selectSala) {
        const anterior = selectSala.value;
        selectSala.textContent = "";
        const tipos = new Map();
        salasCache.forEach(sala => {
            const clave = String(sala.tipo_sala_id != null ? sala.tipo_sala_id : sala.id);
            if (!tipos.has(clave)) {
                tipos.set(clave, { id: clave, tipo: sala.tipo || sala.nombre || "Sala", cantidad: 0 });
            }
            tipos.get(clave).cantidad++;
        });
        const lista = [...tipos.values()];
        if (lista.length === 0) {
            const vacia = document.createElement("option");
            vacia.value = "";
            vacia.disabled = true;
            vacia.selected = true;
            vacia.textContent = "Sin salas";
            selectSala.appendChild(vacia);
        } else {
            lista.forEach(tipo => {
                const opcion = document.createElement("option");
                opcion.value = String(tipo.id);
                opcion.textContent = tipo.cantidad > 1
                    ? tipo.tipo + " · " + tipo.cantidad + " salas"
                    : tipo.tipo;
                selectSala.appendChild(opcion);
            });
            if (anterior && lista.some(t => String(t.id) === String(anterior))) {
                selectSala.value = anterior;
            }
        }
    }
}

function pintarSalasCatalogo() {
    const cont = document.getElementById("panel-salas-lista");
    if (!cont) return;
    cont.textContent = "";

    const tipos = new Map();
    salasCache.forEach(sala => {
        const clave = String(sala.tipo_sala_id != null ? sala.tipo_sala_id : sala.id);
        if (!tipos.has(clave)) {
            tipos.set(clave, {
                id: sala.tipo_sala_id != null ? sala.tipo_sala_id : sala.id,
                tipo: sala.tipo || sala.nombre || "Sala",
                precio_aleatorio: sala.precio_aleatorio,
                precio_elegido: sala.precio_elegido,
                descripcion: sala.descripcion || "",
                cantidad: 0
            });
        }
        tipos.get(clave).cantidad++;
    });
    salasTiposCache = [...tipos.values()];

    if (salasTiposCache.length === 0) {
        cont.appendChild(crearNodo("p", "admin-vacio", "No hay salas registradas."));
        return;
    }

    salasTiposCache.forEach(sala => {
        const fila = crearNodo("div", "panel-sala-fila");
        const info = crearNodo("div", "panel-sala-info");
        const nombre = crearNodo("strong", null,
            sala.tipo + (sala.cantidad > 1 ? " · " + sala.cantidad + " salas" : ""));
        const precios = crearNodo("span", "panel-sala-precios",
            "Aleatoria " + formatearPrecio(sala.precio_aleatorio)
            + " · Elegida " + formatearPrecio(sala.precio_elegido));
        const descripcion = crearNodo("span", null, sala.descripcion || "Sin descripción");
        info.append(nombre, precios, descripcion);

        const acciones = crearNodo("div", "panel-sala-acciones");
        const btnEditar = crearNodo("button", "btn-admin-secundario", "Editar");
        btnEditar.type = "button";
        btnEditar.addEventListener("click", () => abrirEditarSalaPanel(sala.id));
        const btnEliminar = crearNodo("button", "btn-admin-peligro", "Eliminar");
        btnEliminar.type = "button";
        btnEliminar.addEventListener("click", () => eliminarSalaPanel(sala.id));
        acciones.append(btnEditar, btnEliminar);

        fila.append(info, acciones);
        cont.appendChild(fila);
    });
}

function pintarPeliculasCatalogo() {
    const cont = document.getElementById("panel-peliculas-lista");
    if (!cont) return;
    cont.textContent = "";
    if (peliculasCache.length === 0) {
        cont.appendChild(crearNodo("p", "admin-vacio", "No hay películas en cartelera."));
        return;
    }
    const generos = new Map(categoriasCache.map(c => [Number(c.id), c.nombre]));
    peliculasCache.forEach(p => {
        const fila = crearNodo("div", "panel-pelicula-fila");
        const img = document.createElement("img");
        img.src = urlImagenPanel(p.imagen);
        img.alt = "Cartel de " + (p.nombre || "la película");
        img.loading = "lazy";
        img.addEventListener("error", () => { img.src = LOGO_PANEL; }, { once: true });
        const info = crearNodo("div", "panel-pelicula-info");
        info.appendChild(crearNodo("strong", null, p.nombre || "Sin título"));
        const genero = generos.get(Number(p.genero_id)) || "Sin género";
        info.appendChild(crearNodo("span", null, genero + " · " + formatearDuracion(p.duracion_min)));
        fila.append(img, info);
        cont.appendChild(fila);
    });
}

async function crearEventoPanel() {
    if (!esAdmin()) {
        notificarError("Error", "Solo un administrador puede crear películas");
        return false;
    }
    const nombre = document.getElementById("CreEventoNombre").value.trim();
    const genero = document.getElementById("CreEventoCategoria").value;
    const imagen = document.getElementById("CreEventoImagen").value.trim();
    const duracion = document.getElementById("CreEventoDuracion").value;
    const resumen = document.getElementById("CreEventoResumen").value.trim();

    if (!nombre || !genero || !imagen || !duracion || !resumen) {
        notificarError("Error", "Completa todos los campos de la película");
        return false;
    }
    if (!Number.isInteger(Number(duracion)) || Number(duracion) <= 0) {
        notificarError("Error", "La duración debe ser un número entero de minutos mayor que 0");
        return false;
    }

    const parametros = new URLSearchParams({
        nombre,
        genero_id: genero,
        resumen,
        imagen,
        duracion_min: duracion
    });

    try {
        const texto = await apiJson("/api/eventos/crear?" + parametros.toString(), { auth: true });
        notificar("Catálogo", typeof texto === "string" && texto.trim() ? texto : "Película creada");
        ["CreEventoNombre", "CreEventoImagen", "CreEventoDuracion", "CreEventoResumen"].forEach(id => {
            const campo = document.getElementById(id);
            if (campo) campo.value = "";
        });
        await cargarCatalogoPanel();
        return true;
    } catch (error) {
        if (error.status === 401) {
            sesionInvalida(error.message);
            return false;
        }
        notificarError("Error", error.message || "No se pudo crear la película");
        return false;
    }
}

async function crearSalaPanel() {
    if (!esAdmin()) {
        notificarError("Error", "Solo un administrador puede crear salas");
        return false;
    }
    const nombre = document.getElementById("CreSalaNombre").value.trim();
    const valorAleatorio = document.getElementById("CreSalaPreAleatorio").value;
    const valorElegido = document.getElementById("CreSalaPreElegida").value;
    const descripcion = document.getElementById("CreSalaResumen").value.trim();

    if (!nombre || valorAleatorio === "" || valorElegido === "" || !descripcion) {
        notificarError("Error", "Completa todos los campos de la sala");
        return false;
    }
    const precioAleatorio = Number(valorAleatorio);
    const precioElegido = Number(valorElegido);
    if (!Number.isFinite(precioAleatorio) || precioAleatorio < 0 || precioAleatorio > 999.99) {
        notificarError("Error", "El precio aleatorio debe estar entre 0 y 999.99");
        return false;
    }
    if (!Number.isFinite(precioElegido) || precioElegido < 0 || precioElegido > 999.99) {
        notificarError("Error", "El precio elegido debe estar entre 0 y 999.99");
        return false;
    }

    const parametros = new URLSearchParams({
        nombre,
        precio_aleatorio: String(precioAleatorio),
        precio_elegido: String(precioElegido),
        descripcion
    });

    try {
        const texto = await apiJson("/api/salas/crear?" + parametros.toString(), { auth: true });
        notificar("Salas", typeof texto === "string" && texto.trim() ? texto : "Sala creada");
        ["CreSalaNombre", "CreSalaPreAleatorio", "CreSalaPreElegida", "CreSalaResumen"].forEach(id => {
            const campo = document.getElementById(id);
            if (campo) campo.value = "";
        });
        await cargarCatalogoPanel();
        return true;
    } catch (error) {
        if (error.status === 401) {
            sesionInvalida(error.message);
            return false;
        }
        notificarError("Error", error.message || "No se pudo crear la sala");
        return false;
    }
}

async function getDuracionPelicula(peliculaId) {
    const duracion = await apiJson("/api/eventos/getDuracion/" + encodeURIComponent(peliculaId));
    const numero = parseInt(duracion, 10);
    if (!Number.isFinite(numero)) throw new Error("No se pudo obtener la duración");
    return numero;
}

async function sesionLibre(fecha, hora, salaId, peliculaId) {
    const duracion = await getDuracionPelicula(peliculaId);
    const url = "/api/sesiones/buscar/" + encodeURIComponent(fecha) + "/" + encodeURIComponent(hora)
        + "/" + encodeURIComponent(salaId) + "/" + encodeURIComponent(duracion);
    const numero = parseInt(await apiJson(url), 10);
    return numero === 0;
}

async function crearSesionPanel() {
    if (!esAdmin()) {
        notificarError("Error", "Solo un administrador puede crear sesiones");
        return false;
    }
    if (creandoSesionPanel) return false;
    const selectPelicula = document.getElementById("CreSesionPelicula");
    const selectSala = document.getElementById("CreSesionSala");
    const campoFecha = document.getElementById("CreSesionFecha");
    const campoHora = document.getElementById("CreSesionHora");

    const peliculaId = selectPelicula ? selectPelicula.value : "";
    const salaId = selectSala ? selectSala.value : "";
    const fechaIso = campoFecha ? campoFecha.value : "";
    const horaLocal = campoHora ? campoHora.value : "";

    if (!peliculaId || !salaId || !fechaIso || !horaLocal) {
        notificarError("Error", "Elige película, sala, fecha y hora para crear la sesión");
        return false;
    }
    const formato = normalizarFechaHoraSesion(fechaIso, horaLocal);
    if (!formato) {
        notificarError("Error", "Fecha de sesión no válida");
        return false;
    }

    creandoSesionPanel = true;
    try {
        const libre = await sesionLibre(formato.fecha, formato.hora, salaId, peliculaId);
        if (!libre) {
            notificarError("Error", "No se ha podido crear la sesión: ya hay otra sesión que se solapa en esa sala y hora");
            return false;
        }
        const url = "/api/sesiones/crear/" + encodeURIComponent(formato.fecha) + "/"
            + encodeURIComponent(formato.hora) + "/" + encodeURIComponent(peliculaId) + "/"
            + encodeURIComponent(salaId);
        await apiJson(url, { method: "POST", auth: true });
        notificar("Sesiones", "Se ha creado la sesión correctamente");
        if (campoFecha) campoFecha.value = "";
        if (campoHora) campoHora.value = "";
        return true;
    } catch (error) {
        if (error.status === 401) {
            sesionInvalida(error.message);
            return false;
        }
        notificarError("Error", error.message || "No se pudo crear la sesión");
        return false;
    } finally {
        creandoSesionPanel = false;
    }
}

// Editar y eliminar sala (tipo de sala)

function abrirEditarSalaPanel(tipoSalaId) {
    if (!esAdmin()) {
        notificarError("Error", "Solo un administrador puede editar salas");
        return;
    }
    const sala = salasTiposCache.find(s => String(s.id) === String(tipoSalaId));
    if (!sala) {
        notificarError("Error", "Sala no encontrada");
        return;
    }
    document.getElementById("sala-id").value = sala.id;
    document.getElementById("sala-nombre").value = sala.tipo || "";
    const pAle = Number(sala.precio_aleatorio);
    const pEle = Number(sala.precio_elegido);
    document.getElementById("sala-precio-aleatorio").value = Number.isFinite(pAle) ? pAle.toFixed(2) : "";
    document.getElementById("sala-precio-elegido").value = Number.isFinite(pEle) ? pEle.toFixed(2) : "";
    document.getElementById("sala-descripcion").value = sala.descripcion || "";
    const caja = document.getElementById("sala-mensaje");
    if (caja) { caja.textContent = ""; caja.classList.remove("ok"); }
    const modal = document.getElementById("modal-sala");
    if (modal) modal.hidden = false;
    document.body.classList.add("modal-abierto");
    document.getElementById("sala-nombre").focus();
}

function cerrarModalSalaPanel() {
    const modal = document.getElementById("modal-sala");
    if (modal) modal.hidden = true;
    document.body.classList.remove("modal-abierto");
}

async function guardarSalaPanel(evento) {
    if (evento) evento.preventDefault();
    if (!esAdmin()) {
        notificarError("Error", "Solo un administrador puede editar salas");
        cerrarModalSalaPanel();
        return;
    }
    const id = document.getElementById("sala-id").value;
    const nombre = document.getElementById("sala-nombre").value.trim();
    const valorAleatorio = document.getElementById("sala-precio-aleatorio").value;
    const valorElegido = document.getElementById("sala-precio-elegido").value;
    const descripcion = document.getElementById("sala-descripcion").value.trim();
    const caja = document.getElementById("sala-mensaje");
    const boton = document.getElementById("btn-guardar-sala");

    if (caja) { caja.textContent = ""; caja.classList.remove("ok"); }

    if (!nombre) {
        if (caja) caja.textContent = "El nombre de la sala es obligatorio.";
        return;
    }
    if (nombre.length > 100) {
        if (caja) caja.textContent = "El nombre de la sala no puede superar los 100 caracteres.";
        return;
    }
    const precioAleatorio = Number(valorAleatorio);
    const precioElegido = Number(valorElegido);
    if (valorAleatorio === "" || !Number.isFinite(precioAleatorio) || precioAleatorio < 0 || precioAleatorio > 999.99) {
        if (caja) caja.textContent = "El precio aleatorio debe estar entre 0 y 999.99.";
        return;
    }
    if (valorElegido === "" || !Number.isFinite(precioElegido) || precioElegido < 0 || precioElegido > 999.99) {
        if (caja) caja.textContent = "El precio elegido debe estar entre 0 y 999.99.";
        return;
    }
    if (descripcion.length > 1000) {
        if (caja) caja.textContent = "La descripción no puede superar los 1000 caracteres.";
        return;
    }
    if (boton && boton.disabled) return;
    if (boton) { boton.disabled = true; boton.textContent = "Guardando..."; }
    try {
        const datos = await apiJson("/api/salas/" + encodeURIComponent(id), {
            method: "PUT",
            auth: true,
            body: {
                nombre,
                precio_aleatorio: precioAleatorio,
                precio_elegido: precioElegido,
                descripcion
            }
        });
        cerrarModalSalaPanel();
        notificar("Salas", (datos && datos.mensaje) || "Sala actualizada correctamente");
        await cargarCatalogoPanel();
    } catch (error) {
        if (error.status === 401) {
            sesionInvalida(error.message);
            return;
        }
        if (caja) caja.textContent = error.message || "No se pudo actualizar la sala.";
    } finally {
        if (boton) { boton.disabled = false; boton.textContent = "Guardar cambios"; }
    }
}

async function eliminarSalaPanel(tipoSalaId) {
    if (!esAdmin()) {
        notificarError("Error", "Solo un administrador puede eliminar salas");
        return;
    }
    const sala = salasTiposCache.find(s => String(s.id) === String(tipoSalaId));
    const nombreSala = sala ? (sala.tipo || "esta sala") : "esta sala";
    const confirmado = await confirmarAccion(
        "¿Eliminar la sala?",
        "Se eliminará \"" + nombreSala + "\" y sus butacas. Si tiene sesiones o tickets asociados no se podrá borrar.",
        { confirmar: "Sí, eliminar", icono: "warning", peligro: true }
    );
    if (!confirmado) return;
    try {
        const datos = await apiJson("/api/salas/" + encodeURIComponent(tipoSalaId), { method: "DELETE", auth: true });
        notificar("Salas", (datos && datos.mensaje) || "Sala eliminada correctamente");
        await cargarCatalogoPanel();
    } catch (error) {
        if (error.status === 401) {
            sesionInvalida(error.message);
            return;
        }
        notificarError("Error", error.message || "No se pudo eliminar la sala");
    }
}

// ============================================================================
// DEBUG (SOLO ADMIN)
// ============================================================================

function textoOpcionDebug(valor, respaldo) {
    return valor === undefined || valor === null || String(valor).trim() === "" ? respaldo : String(valor);
}

let cargandoSelectsDebug = false;

async function cargarSelectsDebug() {
    if (!esAdmin() || cargandoSelectsDebug) return;
    cargandoSelectsDebug = true;
    try {
        const [peliculas, salas, sesiones] = await Promise.all([
            apiJson("/api/Peliculas").catch(() => []),
            apiJson("/api/Salas").catch(() => []),
            apiJson("/api/sesiones/").catch(() => [])
        ]);

        const poblar = (id, opciones, textoVacio) => {
            const select = document.getElementById(id);
            if (!select) return;
            const anterior = select.value;
            select.textContent = "";
            if (opciones.length === 0) {
                const vacia = document.createElement("option");
                vacia.value = "";
                vacia.disabled = true;
                vacia.selected = true;
                vacia.textContent = textoVacio;
                select.appendChild(vacia);
                return;
            }
            opciones.forEach(([valor, texto]) => {
                const opcion = document.createElement("option");
                opcion.value = String(valor);
                opcion.textContent = texto;
                select.appendChild(opcion);
            });
            select.value = anterior && opciones.some(([valor]) => String(valor) === String(anterior))
                ? anterior
                : String(opciones[0][0]);
        };

        poblar(
            "debug-pelicula",
            (Array.isArray(peliculas) ? peliculas : []).map(p => [p.id, textoOpcionDebug(p.nombre, "Película " + p.id)]),
            "Sin películas"
        );
        poblar(
            "debug-sala",
            (Array.isArray(salas) ? salas : []).map(s => [
                s.id,
                textoOpcionDebug(s.nombre, "Sala " + s.id) + (s.tipo ? " (" + s.tipo + ")" : "")
            ]),
            "Sin salas"
        );
        poblar(
            "debug-sesion",
            (Array.isArray(sesiones) ? sesiones : []).map(s => {
                const fecha = String(s.fecha || "").slice(0, 10);
                const partes = fecha.split("-");
                const fechaBonita = partes.length === 3 ? partes[2] + "/" + partes[1] + "/" + partes[0] : fecha;
                const hora = String(s.hora || "").slice(0, 5);
                return [
                    s.id,
                    "#" + s.id + " · " + textoOpcionDebug(s.nombre_pelicula, "Película")
                        + " · " + fechaBonita + " " + hora + (s.tipo_sala ? " · " + s.tipo_sala : "")
                ];
            }),
            "Sin sesiones"
        );
    } finally {
        cargandoSelectsDebug = false;
    }
}

async function GetCategoriatests() {
    console.clear();
    const id = document.getElementById("getcatest").value;
    if (!id) {
        notificarError("Error", "Indica el ID de la categoría");
        return;
    }
    try {
        const categoria = await apiJson("/api/getcat/" + encodeURIComponent(id));
        console.log(categoria && categoria.nombre);
        return categoria ? categoria.nombre : undefined;
    } catch (error) {
        notificarError("Error", error.message || "No se pudo obtener la categoría");
    }
}

async function MostrarEventosTest() {
    console.clear();
    try {
        const eventos = await apiJson("/api/Peliculas");
        for (const element of eventos) console.log(element);
        return eventos;
    } catch (error) {
        notificarError("Error", error.message || "No se pudieron obtener las películas");
    }
}

async function MostrarSalasTest() {
    console.clear();
    try {
        const salas = await apiJson("/api/Salas");
        for (const sala of salas) console.log(sala);
        return salas;
    } catch (error) {
        notificarError("Error", error.message || "No se pudieron obtener las salas");
    }
}

async function getNombreTest() {
    console.clear();
    const email = document.getElementById("admin-getNombre-email").value.trim();
    if (!email) {
        notificarError("Error", "Indica el email del usuario");
        return;
    }
    try {
        const nombre = await apiJson("/api/getnombre/" + encodeURIComponent(email));
        console.log(nombre);
        notificar("Nombre", String(nombre || "Sin nombre"));
        return nombre;
    } catch (error) {
        notificarError("Error", error.message || "No se pudo obtener el nombre del usuario");
    }
}

async function getRolTest() {
    console.clear();
    const email = document.getElementById("admin-getRol-email").value.trim();
    if (!email) {
        notificarError("Error", "Indica el email del usuario");
        return;
    }
    try {
        const rol = await apiJson("/api/getrol/" + encodeURIComponent(email));
        console.log(rol);
        notificar("Rol", String(rol || "Sin rol"));
        return rol;
    } catch (error) {
        notificarError("Error", error.message || "No se pudo obtener el rol del usuario");
    }
}

async function verificarUsuarioTest() {
    console.clear();
    const email = document.getElementById("admin-verificar-email").value.trim();
    const nombre = document.getElementById("admin-verificar-nombre").value.trim();
    if (!email || !nombre) {
        notificarError("Error", "Por favor, completa todos los campos");
        return;
    }
    try {
        const url = "/api/contuser/" + encodeURIComponent(nombre) + "/" + encodeURIComponent(email);
        const existe = String(await apiJson(url)).trim();
        console.log("Lo que devuelve la API de verificación:", JSON.stringify(existe));
        if (existe === "1") notificar("Existe", "El usuario " + nombre + " existe");
        else notificarError("Error", nombre + " no existe");
    } catch (error) {
        notificarError("Error", error.message || "No se pudo verificar el usuario");
    }
}

async function contarCategoriasTest() {
    console.clear();
    try {
        const categorias = await apiJson("/api/categorias/all");
        const lista = Array.isArray(categorias) ? categorias : [];
        console.log("Categorías:", lista);
        const nombres = lista.map(c => c.nombre).filter(Boolean).join(", ");
        notificar("Categorías", "Hay " + lista.length + " categorías" + (nombres ? ": " + nombres : ""));
        return lista.length;
    } catch (error) {
        notificarError("Error", error.message || "No se pudieron contar las categorías");
    }
}

async function mostrarDuracionesTest() {
    console.clear();
    try {
        const peliculas = await apiJson("/api/Peliculas");
        const lista = Array.isArray(peliculas) ? peliculas : [];
        const filas = lista.map(p => ({
            id: p.id,
            pelicula: p.nombre,
            duracion_min: p.duracion_min
        }));
        if (typeof console.table === "function") console.table(filas);
        filas.forEach(f => console.log(f.pelicula + ": " + (f.duracion_min != null ? f.duracion_min + " min" : "sin duración")));
        notificar("Duraciones", filas.length === 0
            ? "No hay películas"
            : "Consultadas " + filas.length + " películas (detalle en la consola)");
        return filas;
    } catch (error) {
        notificarError("Error", error.message || "No se pudieron obtener las duraciones");
    }
}

async function contarTicketsTest() {
    console.clear();
    if (!getToken()) {
        notificarError("Error", "Debes iniciar sesión para contar los tickets");
        return;
    }
    try {
        const tickets = await apiJson("/api/tickets", { auth: true });
        const lista = Array.isArray(tickets) ? tickets : [];
        const conCuenta = lista.filter(t => String(t.usuario_email || "").trim()).length;
        const importe = lista.reduce((total, t) => total + (Number(t.precio_total) || 0), 0);
        console.log("Tickets:", { total: lista.length, conCuenta, invitado: lista.length - conCuenta, importe: importe.toFixed(2) });
        notificar("Tickets", lista.length + " tickets en total · " + conCuenta + " con cuenta · "
            + (lista.length - conCuenta) + " de invitado · " + importe.toFixed(2).replace(".", ",") + " €");
        return lista.length;
    } catch (error) {
        notificarError("Error", error.message || "No se pudieron contar los tickets");
    }
}

async function contarButacasTest() {
    console.clear();
    const select = document.getElementById("debug-sesion");
    const id = select ? select.value : "";
    if (!id) {
        notificarError("Error", "Elige una sesión para contar sus butacas");
        return;
    }
    try {
        const butacas = await apiJson("/api/getButacasFromSesion/" + encodeURIComponent(id));
        const lista = Array.isArray(butacas) ? butacas : [];
        const libres = lista.filter(b => String(b.estado || "").toUpperCase() === "LIBRE").length;
        const ocupadas = lista.filter(b => String(b.estado || "").toUpperCase() === "OCUPADA").length;
        console.log("Sesión #" + id + ":", { total: lista.length, libres, ocupadas, butacas: lista });
        notificar("Butacas", "Sesión #" + id + ": " + libres + " libres y " + ocupadas + " ocupadas de " + lista.length);
        return { total: lista.length, libres, ocupadas };
    } catch (error) {
        notificarError("Error", error.message || "No se pudieron contar las butacas");
    }
}

let comprobandoSolapeDebug = false;

async function comprobarSolapeTest() {
    if (comprobandoSolapeDebug) return;
    console.clear();
    const valorDe = id => {
        const campo = document.getElementById(id);
        return campo ? campo.value : "";
    };
    const peliculaId = valorDe("debug-pelicula");
    const salaId = valorDe("debug-sala");
    const fechaIso = valorDe("debug-fecha");
    const horaLocal = valorDe("debug-hora");
    if (!peliculaId || !salaId || !fechaIso || !horaLocal) {
        notificarError("Error", "Elige película, sala, fecha y hora para comprobar el solape");
        return;
    }
    const formato = normalizarFechaHoraSesion(fechaIso, horaLocal);
    if (!formato) {
        notificarError("Error", "Fecha no válida");
        return;
    }
    comprobandoSolapeDebug = true;
    try {
        const libre = await sesionLibre(formato.fecha, formato.hora, Number(salaId), Number(peliculaId));
        console.log("Comprobación de solape:", { ...formato, salaId: Number(salaId), peliculaId: Number(peliculaId), libre });
        if (libre) notificar("Solape", "Libre: no hay ninguna sesión que se solape en esa sala, fecha y hora");
        else notificarError("Solape", "Ocupado: ya hay una sesión que se solapa en ese lapso");
        return libre;
    } catch (error) {
        notificarError("Error", error.message || "No se pudo comprobar el solape");
    } finally {
        comprobandoSolapeDebug = false;
    }
}

async function probarMeTest() {
    console.clear();
    if (!getToken()) {
        notificarError("Error", "Debes iniciar sesión para probar /api/me");
        return;
    }
    try {
        const inicio = performance.now();
        const datos = await apiJson("/api/me", { auth: true });
        const ms = Math.round(performance.now() - inicio);
        const usuario = datos && datos.usuario ? datos.usuario : null;
        console.log("/api/me →", datos, "(" + ms + " ms)");
        notificar("API /api/me", "OK en " + ms + " ms"
            + (usuario ? " · " + usuario.nombre + " (" + usuario.rol + ")" : ""));
        return datos;
    } catch (error) {
        notificarError("Error", "/api/me falló" + (error.status ? " (" + error.status + ")" : "") + ": " + (error.message || ""));
    }
}

async function probarLoginIncorrectoTest() {
    console.clear();
    const email = "debug-" + Date.now() + "@cine.com";
    try {
        const datos = await apiJson("/api/login", {
            method: "POST",
            body: { email, passwd: "contrasena-incorrecta" }
        });
        console.log("Login incorrecto → respuesta inesperada:", datos);
        notificarError("Prueba 401", "El login incorrecto no devolvió 401: " + JSON.stringify(datos));
    } catch (error) {
        if (error.status === 401) {
            console.log("Login incorrecto → 401 correcto:", error.datos);
            notificar("Prueba 401", "Correcto: el login incorrecto devuelve 401 · " + (error.message || ""));
        } else {
            console.log("Login incorrecto → estado inesperado:", error.status, error.datos);
            notificarError("Prueba 401", "Estado inesperado " + (error.status || "?") + ": " + (error.message || ""));
        }
    }
}

async function probarSinTokenTest() {
    console.clear();
    try {
        const datos = await apiJson("/api/me");
        console.log("Sin token → respuesta inesperada:", datos);
        notificarError("Prueba 401", "La petición sin token no devolvió 401");
    } catch (error) {
        if (error.status === 401) {
            console.log("Sin token → 401 correcto:", error.datos);
            notificar("Prueba 401", "Correcto: /api/me sin token devuelve 401 · " + (error.message || ""));
        } else {
            console.log("Sin token → estado inesperado:", error.status, error.datos);
            notificarError("Prueba 401", "Estado inesperado " + (error.status || "?") + ": " + (error.message || ""));
        }
    }
}

async function probar404Test() {
    console.clear();
    try {
        const datos = await apiJson("/api/ruta-inexistente-" + Date.now());
        console.log("Ruta inexistente → respuesta inesperada:", datos);
        notificarError("Prueba 404", "La ruta inexistente no devolvió 404");
    } catch (error) {
        if (error.status === 404) {
            console.log("Ruta inexistente → 404 correcto:", error.datos);
            notificar("Prueba 404", "Correcto: una ruta inexistente devuelve 404");
        } else {
            console.log("Ruta inexistente → estado inesperado:", error.status, error.datos);
            notificarError("Prueba 404", "Estado inesperado " + (error.status || "?") + ": " + (error.message || ""));
        }
    }
}

async function probarSaludTest() {
    console.clear();
    try {
        const inicio = performance.now();
        const peliculas = await apiJson("/api/Peliculas");
        const ms = Math.round(performance.now() - inicio);
        const lista = Array.isArray(peliculas) ? peliculas : [];
        console.log("Salud del backend → OK (" + ms + " ms), " + lista.length + " películas");
        notificar("Salud del backend", "Backend operativo (" + ms + " ms) · " + lista.length + " películas en catálogo");
        return { ok: true, ms, peliculas: lista.length };
    } catch (error) {
        console.log("Salud del backend → fallo:", error);
        notificarError("Salud del backend", "El backend no responde: " + (error.message || "error de red"));
        return { ok: false, error: error.message };
    }
}

// ============================================================================
// EVENTOS E INICIALIZACIÓN
// ============================================================================

const ACCIONES_PANEL = {
    "actualizar-reportes": () => cargarReportes(),
    "actualizar-tickets": () => cargarTicketsStaff(),
    "actualizar-usuarios": () => cargarUsuariosAdmin(),
    "actualizar-catalogo": () => cargarCatalogoPanel(),
    "limpiar-filtros-tickets": () => limpiarFiltrosTickets(),
    "cerrar-detalle-reporte": () => cerrarDetalleReporte(),
    "crear-usuario": () => crearUsuarioPanel(),
    "crear-evento": () => crearEventoPanel(),
    "crear-sala": () => crearSalaPanel(),
    "crear-sesion": () => crearSesionPanel(),
    "recargar-debug": () => cargarSelectsDebug(),
    "test-cat": () => GetCategoriatests(),
    "test-eventos": () => MostrarEventosTest(),
    "test-salas": () => MostrarSalasTest(),
    "test-nombre": () => getNombreTest(),
    "test-rol": () => getRolTest(),
    "test-verificar": () => verificarUsuarioTest(),
    "test-contar-categorias": () => contarCategoriasTest(),
    "test-duraciones": () => mostrarDuracionesTest(),
    "test-tickets": () => contarTicketsTest(),
    "test-butacas": () => contarButacasTest(),
    "test-solape": () => comprobarSolapeTest(),
    "test-me": () => probarMeTest(),
    "test-401-login": () => probarLoginIncorrectoTest(),
    "test-401-token": () => probarSinTokenTest(),
    "test-404": () => probar404Test(),
    "test-salud": () => probarSaludTest()
};

function inicializarEventosApp() {
    if (eventosInicializados) return;
    eventosInicializados = true;

    const formLogin = document.getElementById("form-login-panel");
    if (formLogin) formLogin.addEventListener("submit", iniciarSesionPanel);

    const btnSalir = document.getElementById("btn-panel-salir");
    if (btnSalir) btnSalir.addEventListener("click", cerrarSesionPanel);

    document.querySelectorAll("#panel-app [data-tab]").forEach(boton => {
        boton.addEventListener("click", () => cambiarTab(boton.dataset.tab));
    });

    document.querySelectorAll("#panel-app .filtro-reporte").forEach(boton => {
        boton.addEventListener("click", () => cambiarFiltroReportes(boton.dataset.filtro));
    });

    document.querySelectorAll("#panel-app [data-accion]").forEach(boton => {
        boton.addEventListener("click", () => {
            const accion = ACCIONES_PANEL[boton.dataset.accion];
            if (typeof accion === "function") accion();
        });
    });

    inicializarFiltrosTickets();

    const formSala = document.getElementById("form-sala");
    if (formSala) formSala.addEventListener("submit", guardarSalaPanel);
    const btnCerrarSala = document.getElementById("btn-cerrar-modal-sala");
    if (btnCerrarSala) btnCerrarSala.addEventListener("click", cerrarModalSalaPanel);
    const btnCancelarSala = document.getElementById("btn-cancelar-modal-sala");
    if (btnCancelarSala) btnCancelarSala.addEventListener("click", cerrarModalSalaPanel);
    const modalSala = document.getElementById("modal-sala");
    if (modalSala) {
        modalSala.addEventListener("click", evento => {
            if (evento.target === modalSala) cerrarModalSalaPanel();
        });
    }
    document.addEventListener("keydown", evento => {
        if (evento.key === "Escape") {
            const modal = document.getElementById("modal-sala");
            if (modal && !modal.hidden) cerrarModalSalaPanel();
        }
    });

    window.addEventListener("hashchange", () => {
        if (!usuarioActual) return;
        const destino = (location.hash || "").replace("#", "");
        if (destino && destino !== tabActual && ["reportes", "tickets", "usuarios", "catalogo", "debug"].includes(destino)) {
            cambiarTab(destino);
        }
    });
}

// Arranque
inicializarEventosLogin();
inicializarEventosApp();
iniciarPanel();
