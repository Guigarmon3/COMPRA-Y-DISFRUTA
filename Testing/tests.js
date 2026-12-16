// ---------------------------------------------------------------------------
// Testing / catálogo (se cargan también desde el panel de administración)
// Todas las llamadas usan API_BASE, apiJson y el token de la sesión actual
// (definidos en script.js, que se carga antes que este archivo).
// ---------------------------------------------------------------------------

async function GetCategoriatests() {
    console.clear();
    const id = document.getElementById("getcatest").value;
    if (!id) {
        pushNotifyError("Error", "Indica el ID de la categoría");
        return;
    }
    try {
        const categoria = await apiJson("/api/getcat/" + encodeURIComponent(id));
        console.log(categoria && categoria.nombre);
        return categoria ? categoria.nombre : undefined;
    } catch (error) {
        pushNotifyError("Error", error.message || "No se pudo obtener la categoría");
    }
}

async function MostrarEventosTest() {
    console.clear();
    try {
        const eventos = await apiJson("/api/Peliculas");
        for (const element of eventos) {
            console.log(element);
        }
        return eventos;
    } catch (error) {
        pushNotifyError("Error", error.message || "No se pudieron obtener las películas");
    }
}

async function MostrarSalasTest() {
    console.clear();
    try {
        const salas = await apiJson("/api/Salas");
        for (const sala of salas) {
            console.log(sala);
        }
        return salas;
    } catch (error) {
        pushNotifyError("Error", error.message || "No se pudieron obtener las salas");
    }
}

async function crearUsuarioTest() {
    console.clear();
    const nombre = document.getElementById("admin-register-nombre").value.trim();
    const email = document.getElementById("admin-register-email").value.trim();
    const passwd = document.getElementById("admin-register-passwd").value;
    if (!nombre || !email || !passwd) {
        pushNotifyError("Error", "Por favor, complete todos los campos");
        return false;
    }

    try {
        const datos = await apiJson("/api/crearUsuario", {
            method: "POST",
            body: { nombre: nombre, email: email, passwd: passwd }
        });
        if (datos && datos.ok === false) {
            throw new Error(datos.mensaje || "No se pudo crear el usuario");
        }
        PushNotify("Usuarios", "Usuario creado correctamente");
        document.getElementById("admin-register-nombre").value = "";
        document.getElementById("admin-register-email").value = "";
        document.getElementById("admin-register-passwd").value = "";
        if (typeof cargarUsuariosAdmin === "function") cargarUsuariosAdmin();
        return true;
    } catch (error) {
        pushNotifyError("Error", error.message || "No se pudo crear el usuario");
        return false;
    }
}

async function getNombreTest() {
    console.clear();
    const email = document.getElementById("admin-getNombre-email").value.trim();
    if (!email) {
        pushNotifyError("Error", "Indica el email del usuario");
        return;
    }
    try {
        const nombre = await apiJson("/api/getnombre/" + encodeURIComponent(email));
        console.log(nombre);
        PushNotify("Nombre", String(nombre || "Sin nombre"));
        return nombre;
    } catch (error) {
        pushNotifyError("Error", error.message || "No se pudo obtener el nombre del usuario");
    }
}

async function getRolTest() {
    console.clear();
    const email = document.getElementById("admin-getRol-email").value.trim();
    if (!email) {
        pushNotifyError("Error", "Indica el email del usuario");
        return;
    }
    try {
        const rol = await apiJson("/api/getrol/" + encodeURIComponent(email));
        console.log(rol);
        PushNotify("Rol", String(rol || "Sin rol"));
        return rol;
    } catch (error) {
        pushNotifyError("Error", error.message || "No se pudo obtener el rol del usuario");
    }
}

async function verificarUsuarioTest() {
    console.clear();
    const email = document.getElementById("admin-verificar-email").value.trim();
    const nombre = document.getElementById("admin-verificar-nombre").value.trim();
    if (!email || !nombre) {
        pushNotifyError("Error", "Por favor, complete todos los campos");
        return;
    }
    try {
        const url = "/api/contuser/" + encodeURIComponent(nombre) + "/" + encodeURIComponent(email);
        const existe = String(await apiJson(url)).trim();
        console.log("Lo que devuelve la API de verificación:", JSON.stringify(existe));

        // Aceptamos tanto "1" como 1 por seguridad
        if (existe === "1") {
            PushNotify("Existe", "El usuario " + nombre + " existe");
        } else {
            pushNotifyError("Error", nombre + " no existe");
        }
    } catch (error) {
        pushNotifyError("Error", error.message || "No se pudo verificar el usuario");
    }
}

async function getCategorias() {
    try {
        const categorias = await apiJson("/api/categorias/all");
        return Array.isArray(categorias) ? categorias : [];
    } catch (error) {
        console.error("No se pudieron cargar las categorías:", error);
        return [];
    }
}

async function crearOpcionesCategoria() {
    const select = document.getElementById("CreEventoCategoria");
    if (!select) return;
    const anterior = select.value;
    const categorias = await getCategorias();

    select.textContent = "";
    if (categorias.length === 0) {
        const opcion = document.createElement("option");
        opcion.value = "";
        opcion.disabled = true;
        opcion.selected = true;
        opcion.textContent = "Sin categorías";
        select.appendChild(opcion);
        return;
    }

    const vistos = new Set();
    categorias.forEach(categoria => {
        const valor = String(categoria.id);
        if (vistos.has(valor)) return;
        vistos.add(valor);
        const option = document.createElement("option");
        option.value = valor;
        option.textContent = categoria.nombre;
        select.appendChild(option);
    });

    if (anterior && vistos.has(String(anterior))) {
        select.value = anterior;
    }
}

// Rellena los desplegables de "Crear Sesión" con películas y tipos de sala
async function cargarSelectsCatalogoPanel() {
    const selectPelicula = document.getElementById("CreSesionPelicula");
    const selectSala = document.getElementById("CreSesionSala");
    if (!selectPelicula && !selectSala) return;

    const [peliculas, salas] = await Promise.all([
        apiJson("/api/Peliculas").catch(error => {
            console.error("No se pudieron cargar las películas:", error);
            return [];
        }),
        apiJson("/api/Salas").catch(error => {
            console.error("No se pudieron cargar las salas:", error);
            return [];
        })
    ]);

    if (selectPelicula) {
        const anterior = selectPelicula.value;
        selectPelicula.textContent = "";
        const lista = Array.isArray(peliculas) ? peliculas : [];
        if (lista.length === 0) {
            const vacio = document.createElement("option");
            vacio.value = "";
            vacio.disabled = true;
            vacio.selected = true;
            vacio.textContent = "Sin películas";
            selectPelicula.appendChild(vacio);
        } else {
            lista.forEach(p => {
                const option = document.createElement("option");
                option.value = String(p.id);
                option.textContent = p.nombre;
                selectPelicula.appendChild(option);
            });
            if (anterior && lista.some(p => String(p.id) === String(anterior))) {
                selectPelicula.value = anterior;
            }
        }
    }

    if (selectSala) {
        const anterior = selectSala.value;
        selectSala.textContent = "";
        const tipos = new Map();
        (Array.isArray(salas) ? salas : []).forEach(sala => {
            const clave = String(sala.tipo_sala_id != null ? sala.tipo_sala_id : sala.id);
            if (!tipos.has(clave)) {
                tipos.set(clave, { id: clave, tipo: sala.tipo || sala.nombre || "Sala", cantidad: 0 });
            }
            tipos.get(clave).cantidad++;
        });
        const lista = [...tipos.values()];
        if (lista.length === 0) {
            const vacio = document.createElement("option");
            vacio.value = "";
            vacio.disabled = true;
            vacio.selected = true;
            vacio.textContent = "Sin salas";
            selectSala.appendChild(vacio);
        } else {
            lista.forEach(tipo => {
                const option = document.createElement("option");
                option.value = tipo.id;
                option.textContent = tipo.cantidad > 1
                    ? tipo.tipo + " · " + tipo.cantidad + " salas"
                    : tipo.tipo;
                selectSala.appendChild(option);
            });
            if (anterior && lista.some(t => String(t.id) === String(anterior))) {
                selectSala.value = anterior;
            }
        }
    }
}

async function CrearEvento() {
    const nombre = document.getElementById("CreEventoNombre").value.trim();
    const genero = document.getElementById("CreEventoCategoria").value;
    const imagen = document.getElementById("CreEventoImagen").value.trim();
    const duracion = document.getElementById("CreEventoDuracion").value;
    const resumen = document.getElementById("CreEventoResumen").value.trim();

    if (!nombre || !genero || !imagen || !duracion || !resumen) {
        pushNotifyError("Error", "Completa todos los campos de la película");
        return false;
    }
    if (!Number.isInteger(Number(duracion)) || Number(duracion) <= 0) {
        pushNotifyError("Error", "La duración debe ser un número entero de minutos mayor que 0");
        return false;
    }

    const objeto = new URLSearchParams({
        nombre: nombre,
        genero_id: genero,
        resumen: resumen,
        imagen: imagen,
        duracion_min: duracion
    });

    try {
        const texto = await apiJson("/api/eventos/crear?" + objeto.toString(), { auth: true });
        console.log(texto);
        PushNotify("Catálogo", typeof texto === "string" && texto.trim() ? texto : "Evento creado");
        ["CreEventoNombre", "CreEventoImagen", "CreEventoDuracion", "CreEventoResumen"].forEach(id => {
            const campo = document.getElementById(id);
            if (campo) campo.value = "";
        });
        if (typeof MostrarEventos === "function") await MostrarEventos();
        await cargarSelectsCatalogoPanel();
        return true;
    } catch (error) {
        pushNotifyError("Error", error.message || "No se pudo crear el evento");
        return false;
    }
}

async function CrearSala() {
    const nombre = document.getElementById("CreSalaNombre").value.trim();
    const valorAleatorio = document.getElementById("CreSalaPreAleatorio").value;
    const valorElegido = document.getElementById("CreSalaPreElegida").value;
    const descripcion = document.getElementById("CreSalaResumen").value.trim();

    if (!nombre || valorAleatorio === "" || valorElegido === "" || !descripcion) {
        pushNotifyError("Error", "Completa todos los campos de la sala");
        return false;
    }
    const precioAleatorio = Number(valorAleatorio);
    const precioElegido = Number(valorElegido);
    if (!Number.isFinite(precioAleatorio) || precioAleatorio < 0 || precioAleatorio > 999.99) {
        pushNotifyError("Error", "El precio aleatorio debe estar entre 0 y 999.99");
        return false;
    }
    if (!Number.isFinite(precioElegido) || precioElegido < 0 || precioElegido > 999.99) {
        pushNotifyError("Error", "El precio elegido debe estar entre 0 y 999.99");
        return false;
    }

    const objeto = new URLSearchParams({
        nombre: nombre,
        precio_aleatorio: String(precioAleatorio),
        precio_elegido: String(precioElegido),
        descripcion: descripcion
    });

    try {
        const texto = await apiJson("/api/salas/crear?" + objeto.toString(), { auth: true });
        console.log(texto);
        PushNotify("Salas", typeof texto === "string" && texto.trim() ? texto : "Sala creada");
        ["CreSalaNombre", "CreSalaPreAleatorio", "CreSalaPreElegida", "CreSalaResumen"].forEach(id => {
            const campo = document.getElementById(id);
            if (campo) campo.value = "";
        });
        if (typeof MostrarSalas === "function") await MostrarSalas();
        await cargarSelectsCatalogoPanel();
        return true;
    } catch (error) {
        pushNotifyError("Error", error.message || "No se pudo crear la sala");
        return false;
    }
}

// Mostrar todas las sesiones que hay con todas sus cositas
async function getSesiones() {
    try {
        const sesiones = await apiJson("/api/sesiones/");
        console.log(sesiones);
        return sesiones;
    } catch (error) {
        console.error("No se pudieron cargar las sesiones:", error);
        return [];
    }
}

// Get de la duración del evento
async function getDuracion(pelicula_id) {
    const duracion = await apiJson("/api/eventos/getDuracion/" + encodeURIComponent(pelicula_id));
    return parseInt(duracion, 10);
}

// true = sala libre, false = hay solapamiento
async function countSesiones(fecha, hora, sala_id, pelicula_id) {
    const duracion = await getDuracion(pelicula_id);
    if (!Number.isFinite(duracion)) throw new Error("No se pudo obtener la duración");

    const url = "/api/sesiones/buscar/" + encodeURIComponent(fecha) + "/" + encodeURIComponent(hora)
        + "/" + encodeURIComponent(sala_id) + "/" + encodeURIComponent(duracion);
    const numero = parseInt(await apiJson(url), 10);
    return numero === 0;
}

async function crearSesion(fecha, hora, pelicula_id, sala_id) {
    const usuario = getUsuarioSesion();
    if (!getToken() || !usuario) {
        pushNotifyError("Error", "Debes iniciar sesión para crear sesiones");
        return false;
    }
    if (usuario.rol !== "ADMIN") {
        pushNotifyError("Error", "Solo un administrador puede crear sesiones");
        return false;
    }

    try {
        const libre = await countSesiones(fecha, hora, sala_id, pelicula_id);

        if (!libre) {
            pushNotifyError("Error", "No se ha podido crear la sesión, ya existe otra en ese lapso");
            return false;
        }

        const url = "/api/sesiones/crear/" + encodeURIComponent(fecha) + "/" + encodeURIComponent(hora)
            + "/" + encodeURIComponent(pelicula_id) + "/" + encodeURIComponent(sala_id);
        await apiJson(url, { method: "POST", auth: true });

        PushNotify("Verificado", "Se ha creado la sesión correctamente");
        return true;
    } catch (e) {
        console.error(e);
        pushNotifyError("Error", e.message || "No se pudo crear la sesión");
        return false;
    }
}

// Crea una sesión desde los campos del panel (fecha ISO → dd-mm-yyyy, hora → HH:mm:ss)
let creandoSesionPanel = false;

async function CrearSesionPanel() {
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
        pushNotifyError("Error", "Elige película, sala, fecha y hora para crear la sesión");
        return false;
    }

    const partesFecha = fechaIso.split("-");
    if (partesFecha.length !== 3 || partesFecha.some(p => !p)) {
        pushNotifyError("Error", "Fecha de sesión no válida");
        return false;
    }
    const fecha = partesFecha[2] + "-" + partesFecha[1] + "-" + partesFecha[0]; // dd-mm-yyyy
    const hora = horaLocal.length === 5 ? horaLocal + ":00" : horaLocal.slice(0, 8); // HH:mm:ss

    creandoSesionPanel = true;
    try {
        const creada = await crearSesion(fecha, hora, Number(peliculaId), Number(salaId));
        if (creada) {
            if (typeof MostrarSesiones === "function") MostrarSesiones();
            return true;
        }
        return false;
    } finally {
        creandoSesionPanel = false;
    }
}
