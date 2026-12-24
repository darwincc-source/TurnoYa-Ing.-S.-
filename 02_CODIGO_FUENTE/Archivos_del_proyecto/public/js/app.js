/**
 * TurnoYa · Controlador de interfaz (Cliente, Barbero, Dueño).
 * Utiliza TurnoYaLogica (reglas compartidas) y TurnoYaAPI (backend + SSE).
 */
(function () {
  "use strict";

  const L = window.TurnoYaLogica;
  const API = window.TurnoYaAPI;

  const CLAVE_MI_TURNO = "turnoya-mi-turno-v2";
  const CLAVE_BARBERO_VISTA = "turnoya-barbero-vista-v2";
  const CLAVE_ROL_UNLOCK = "turnoya-rol-unlock-v2";

  const estado = {
    local: null,
    servicios: [],
    barberos: [],
    turnos: [],
    llamados: [],
    miTurno: leerNumeroGuardado(CLAVE_MI_TURNO),
    barberoVista: localStorage.getItem(CLAVE_BARBERO_VISTA) || "juan",
    pagoTurnoNumero: null,
    servicioSeleccionado: null,
    tarifaEnEdicion: false,
    rolesDesbloqueados: leerRolesDesbloqueados()
  };

  function $(id) {
    return document.getElementById(id);
  }

  function esc(texto) {
    return String(texto == null ? "" : texto)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function leerNumeroGuardado(clave) {
    try {
      const val = localStorage.getItem(clave);
      const n = val ? Number(val) : null;
      return Number.isFinite(n) && n > 0 ? n : null;
    } catch {
      return null;
    }
  }

  function guardarMiTurno(numero) {
    estado.miTurno = numero;
    try {
      if (numero === null) {
        localStorage.removeItem(CLAVE_MI_TURNO);
      } else {
        localStorage.setItem(CLAVE_MI_TURNO, String(numero));
      }
    } catch {
      // ignorar si almacenamiento no está disponible
    }
  }

  function leerRolesDesbloqueados() {
    try {
      const raw = sessionStorage.getItem(CLAVE_ROL_UNLOCK);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function guardarRolDesbloqueado(rol) {
    estado.rolesDesbloqueados[rol] = true;
    try {
      sessionStorage.setItem(CLAVE_ROL_UNLOCK, JSON.stringify(estado.rolesDesbloqueados));
    } catch {
      // ignorar
    }
  }

  function buscarServicio(id) {
    return estado.servicios.find(function (s) {
      return s.id === id;
    });
  }

  function buscarBarbero(id) {
    return estado.barberos.find(function (b) {
      return b.id === id;
    });
  }

  function buscarTurno(numero) {
    return estado.turnos.find(function (t) {
      return t.numero === numero;
    });
  }

  function setConexion(online) {
    const el = $("estado-conexion");
    if (!el) return;
    if (online) {
      el.textContent = "En línea · Tiempo real";
      el.classList.remove("offline");
    } else {
      el.textContent = "Reconectando…";
      el.classList.add("offline");
    }
  }

  // ---------------------------------------------------
  // SINCRONIZACIÓN CON BACKEND
  // ---------------------------------------------------
  let cargaEnCurso = null;
  let recargaPendiente = false;

  // Si llega un aviso mientras se está cargando, se anota y se vuelve a cargar al terminar.
  // Así ningún cambio se pierde y quien espera (await) recibe siempre el dato más nuevo.
  function recargarEstado() {
    if (cargaEnCurso) {
      recargaPendiente = true;
      return cargaEnCurso;
    }
    cargaEnCurso = (async function () {
      do {
        recargaPendiente = false;
        await cargarEstado();
      } while (recargaPendiente);
      cargaEnCurso = null;
    })();
    return cargaEnCurso;
  }

  async function cargarEstado() {
    try {
      const data = await API.obtenerEstado();
      estado.local = data.local;
      estado.servicios = data.servicios || [];
      estado.barberos = data.barberos || [];
      estado.turnos = data.turnos || [];
      estado.llamados = data.llamados || [];

      if (estado.local) {
        $("local-nombre").textContent = estado.local.nombre + " · " + estado.local.direccion;
      }

      if (estado.miTurno !== null && !buscarTurno(estado.miTurno)) {
        guardarMiTurno(null);
      }

      const barberoExiste = estado.barberos.some(function (b) {
        return b.id === estado.barberoVista;
      });
      if (!barberoExiste && estado.barberos.length > 0) {
        estado.barberoVista = estado.barberos[0].id;
      }

      llenarSelects();
      revisarSugerencia();
      pintarTodo();
      setConexion(true);
    } catch {
      setConexion(false);
    }
  }

  // ---------------------------------------------------
  // VISTA CLIENTE
  // ---------------------------------------------------
  function pintarListaEspera() {
    const activos = estado.barberos.filter(function (b) {
      return b.activo;
    });

    if (activos.length === 0) {
      $("lista-espera").innerHTML = '<li class="vacio">No hay barberos disponibles en este momento.</li>';
      return;
    }

    const html = activos.map(function (b) {
      const espera = L.esperaDeBarbero(b.id, estado.turnos, estado.servicios);
      const enCola = L.turnosDe(estado.turnos, b.id, "pendiente").length;

      const ocupado = L.turnosDe(estado.turnos, b.id, "proceso").length > 0;

      let textoEstado = "Libre ahora · " + esc(b.especialidad);
      if (espera > 0) {
        textoEstado = enCola + " en cola · " + esc(b.especialidad);
      } else if (ocupado) {
        textoEstado = "Terminando un servicio · " + esc(b.especialidad);
      }

      const minutosHtml =
        espera === 0 && !ocupado
          ? '<span class="minutos libre">0<small>min</small></span>'
          : '<span class="minutos">' + espera + "<small>min</small></span>";

      return (
        "<li>" +
        '<span class="avatar">' + esc(b.nombre.charAt(0)) + "</span>" +
        "<div>" +
        '<div class="nombre-barbero">' + esc(b.nombre) + "</div>" +
        '<div class="estado-barbero">' + textoEstado + "</div>" +
        "</div>" +
        minutosHtml +
        "</li>"
      );
    });

    $("lista-espera").innerHTML = html.join("");
  }

  function pintarServicios() {
    const html = estado.servicios.map(function (s) {
      const sel = estado.servicioSeleccionado === s.id ? " seleccionado" : "";
      return (
        '<article class="servicio' + sel + '" data-servicio-id="' + esc(s.id) + '" tabindex="0" role="button">' +
        '<img src="' + esc(s.imagen) + '" alt="" loading="lazy">' +
        "<h3>" + esc(s.nombre) + "</h3>" +
        "<p>" + esc(s.descripcion) + "</p>" +
        '<div class="servicio-pie">' +
        '<span class="precio">' + L.soles(s.precio) + "</span>" +
        '<span class="duracion">' + s.minutosPromedio + " min</span>" +
        "</div>" +
        "</article>"
      );
    });

    $("grilla-servicios").innerHTML = html.join("");
  }

  function llenarSelects() {
    const prevServ = $("f-servicio").value;
    const prevBarb = $("f-barbero").value;
    const prevServPresencial = $("p-servicio").value;
    const prevBarbPresencial = $("p-barbero").value;

    const opcionesServicio = estado.servicios.map(function (s) {
      return '<option value="' + esc(s.id) + '">' + esc(s.nombre) + " · " + L.soles(s.precio) + "</option>";
    });
    $("f-servicio").innerHTML = opcionesServicio.join("");
    $("p-servicio").innerHTML = opcionesServicio.join("");

    if (estado.servicioSeleccionado) {
      $("f-servicio").value = estado.servicioSeleccionado;
    } else if (prevServ && buscarServicio(prevServ)) {
      $("f-servicio").value = prevServ;
    }

    const barberosActivos = estado.barberos.filter(function (b) {
      return b.activo;
    });
    const opcionesActivos = barberosActivos.map(function (b) {
      return '<option value="' + esc(b.id) + '">' + esc(b.nombre) + "</option>";
    });
    $("f-barbero").innerHTML = opcionesActivos.join("");
    $("p-barbero").innerHTML = opcionesActivos.join("");

    if (prevBarb && barberosActivos.some(function (b) { return b.id === prevBarb; })) {
      $("f-barbero").value = prevBarb;
    }

    // El modal presencial también conserva lo que el barbero ya eligió
    if (prevServPresencial && buscarServicio(prevServPresencial)) {
      $("p-servicio").value = prevServPresencial;
    }
    if (prevBarbPresencial && barberosActivos.some(function (b) { return b.id === prevBarbPresencial; })) {
      $("p-barbero").value = prevBarbPresencial;
    }

    const opcionesTodos = estado.barberos.map(function (b) {
      const etiqueta = b.activo ? b.nombre : b.nombre + " (En descanso)";
      return '<option value="' + esc(b.id) + '">' + esc(etiqueta) + "</option>";
    });
    $("sel-barbero").innerHTML = opcionesTodos.join("");
    $("sel-barbero").value = estado.barberoVista;
  }

  function revisarSugerencia() {
    const elegido = $("f-barbero").value;
    const caja = $("sugerencia");
    if (!elegido) {
      caja.hidden = true;
      return;
    }

    const sug = L.sugerirMejorBarbero(elegido, estado.barberos, estado.turnos, estado.servicios);
    if (!sug) {
      caja.hidden = true;
      return;
    }

    const nombreElegido = buscarBarbero(elegido) ? buscarBarbero(elegido).nombre : elegido;
    caja.innerHTML =
      "Con " + esc(nombreElegido) + " esperarías unos " + sug.esperaElegido + " min. " +
      esc(sug.mejorBarbero.nombre) + " te atiende en " + sug.mejorBarbero.espera + " min." +
      '<button type="button" id="cambiar-barbero" data-id="' + esc(sug.mejorBarbero.id) + '">Cambiar a ' +
      esc(sug.mejorBarbero.nombre) + "</button>";
    caja.hidden = false;
  }

  async function separarTurno(evento) {
    evento.preventDefault();
    const errBox = $("form-error");
    errBox.hidden = true;

    const payload = {
      cliente: $("f-nombre").value,
      celular: $("f-celular").value,
      servicio: $("f-servicio").value,
      barbero: $("f-barbero").value,
      origen: "qr"
    };

    const val = L.validarTurnoInput(payload, estado.servicios, estado.barberos);
    if (!val.ok) {
      errBox.textContent = val.error;
      errBox.hidden = false;
      return;
    }

    try {
      const res = await API.crearTurno(val.datos);
      guardarMiTurno(res.turno.numero);
      $("form-turno").reset();
      $("sugerencia").hidden = true;
      $("t-aviso").textContent = "Turno confirmado y guardado.";
      await recargarEstado();
      $("mi-turno").scrollIntoView({ behavior: "smooth" });
    } catch (err) {
      errBox.textContent = err.message;
      errBox.hidden = false;
    }
  }

  async function buscarMiTurno(evento) {
    evento.preventDefault();
    const errBox = $("buscar-error");
    errBox.hidden = true;
    const q = $("q-turno").value.trim();

    if (!q) {
      errBox.textContent = "Ingresa tu código (ej. A-11) o tu celular.";
      errBox.hidden = false;
      return;
    }

    try {
      const res = await API.buscarTurno(q);
      if (!res.resultados || res.resultados.length === 0) {
        errBox.textContent = "No encontramos ningún turno con ese código o celular.";
        errBox.hidden = false;
        return;
      }
      guardarMiTurno(res.resultados[0].numero);
      $("t-aviso").textContent = "";
      pintarTicket();
      $("mi-turno").scrollIntoView({ behavior: "smooth" });
    } catch (err) {
      errBox.textContent = err.message;
      errBox.hidden = false;
    }
  }

  function pintarTicket() {
    const seccion = $("mi-turno");
    if (estado.miTurno === null) {
      seccion.hidden = true;
      return;
    }

    const turno = buscarTurno(estado.miTurno);
    if (!turno) {
      seccion.hidden = true;
      return;
    }

    const servicio = buscarServicio(turno.servicio);
    const barbero = buscarBarbero(turno.barbero);
    const situacion = L.situacionDeTurno(turno, estado.turnos, estado.servicios);

    const nombresEstado = {
      pendiente: "En cola",
      proceso: "¡Te toca!",
      listo: "Atendido",
      cancelado: "Cancelado"
    };

    seccion.hidden = false;
    $("t-numero").textContent = turno.codigo || L.codigoTurno(turno.numero);
    $("t-detalle").textContent =
      turno.cliente + " · " + (servicio ? servicio.nombre : turno.servicio) + " con " + (barbero ? barbero.nombre : turno.barbero);

    if (turno.estado === "pendiente") {
      $("t-posicion").textContent = situacion.personas;
      $("t-espera").textContent = situacion.minutos + " min";
    } else {
      $("t-posicion").textContent = "0";
      $("t-espera").textContent = "—";
    }

    $("t-estado").textContent = nombresEstado[turno.estado] || turno.estado;

    const btnPagar = $("btn-pagar");
    const btnLlamar = $("btn-llamar");
    const btnCancelar = $("btn-cancelar-turno");
    const btnNuevo = $("btn-nuevo-turno");

    if (turno.estado === "cancelado") {
      btnPagar.hidden = true;
      btnLlamar.hidden = true;
      btnCancelar.hidden = true;
      btnNuevo.hidden = false;
    } else {
      btnPagar.hidden = false;
      btnLlamar.hidden = turno.estado === "listo";
      btnCancelar.hidden = turno.estado !== "pendiente";
      btnNuevo.hidden = turno.estado !== "listo";

      if (turno.pagado) {
        btnPagar.textContent = "Pagado con " + turno.metodoPago;
        btnPagar.disabled = true;
      } else {
        btnPagar.textContent = "Quiero pagar";
        btnPagar.disabled = false;
      }
    }
  }

  async function llamarPersonal() {
    if (!estado.miTurno) return;
    try {
      await API.llamarPersonal(estado.miTurno, "Cliente solicita atención desde su ticket.");
      $("t-aviso").textContent = "Aviso enviado al barbero y al encargado. Ya se acercan.";
      await recargarEstado();
    } catch (err) {
      $("t-aviso").textContent = err.message;
    }
  }

  async function cancelarMiTurno() {
    if (!estado.miTurno) return;
    if (!window.confirm("¿Seguro que deseas cancelar tu turno?")) return;
    try {
      await API.cancelarTurno(estado.miTurno, "Cancelado por el cliente");
      $("t-aviso").textContent = "Tu turno fue cancelado.";
      await recargarEstado();
    } catch (err) {
      $("t-aviso").textContent = err.message;
    }
  }

  // ---------------------------------------------------
  // MODAL DE PAGO
  // ---------------------------------------------------
  function abrirPagoPara(numero) {
    const turno = buscarTurno(numero);
    if (!turno) return;
    const servicio = buscarServicio(turno.servicio);
    estado.pagoTurnoNumero = numero;

    $("m-detalle").textContent = (turno.codigo || L.codigoTurno(turno.numero)) + " · " + turno.cliente + " · " + (servicio ? servicio.nombre : "");
    $("m-monto").textContent = L.soles(servicio ? servicio.precio : 0);
    $("modal-pago").hidden = false;
  }

  function cerrarPago() {
    estado.pagoTurnoNumero = null;
    $("modal-pago").hidden = true;
  }

  async function pagarCon(metodo) {
    if (!estado.pagoTurnoNumero) return;
    const numero = estado.pagoTurnoNumero;
    try {
      await API.pagarTurno(numero, metodo);
      cerrarPago();
      if (estado.miTurno === numero) {
        $("t-aviso").textContent = "Pago registrado con " + metodo + ". ¡Gracias!";
      }
      await recargarEstado();
    } catch (err) {
      cerrarPago();
      window.alert(err.message);
    }
  }

  // ---------------------------------------------------
  // VISTA BARBERO
  // ---------------------------------------------------
  function pintarLlamadosBarbero() {
    const caja = $("llamados-barbero");
    const lista = $("lista-llamados-barbero");
    const relevantes = estado.llamados.filter(function (l) {
      return l.barbero === estado.barberoVista || !l.barbero;
    });

    if (relevantes.length === 0) {
      caja.hidden = true;
      return;
    }

    caja.hidden = false;
    lista.innerHTML = relevantes
      .map(function (l) {
        return (
          "<li>" +
          "<span><strong>" + esc(l.codigo) + " · " + esc(l.cliente) + "</strong>: " + esc(l.mensaje) + " (" + L.minutosDesde(l.creadoEn) + " min)</span>" +
          '<button type="button" class="btn btn-chico btn-verde" data-atender-llamado="' + l.id + '">Atendido</button>' +
          "</li>"
        );
      })
      .join("");
  }

  function tarjetaTurno(turno, hayUnoEnProceso) {
    const servicio = buscarServicio(turno.servicio);
    const demora = L.estaDemorado(turno, estado.servicios);
    const precio = servicio ? servicio.precio : 0;
    const nombreServ = servicio ? servicio.nombre : turno.servicio;
    const promServ = servicio ? servicio.minutosPromedio : 20;

    let clases = "tarjeta";
    let info = "";
    let acciones = "";

    if (turno.estado === "pendiente") {
      info = "<p>Esperando hace " + L.minutosDesde(turno.horaLlegada) + " min · " + esc(turno.origen.toUpperCase()) + "</p>";
      const disabled = hayUnoEnProceso ? " disabled" : "";
      acciones =
        '<div class="tarjeta-acciones">' +
        '<button class="btn btn-oscuro" data-accion="avanzar" data-numero="' + turno.numero + '"' + disabled + ">Empezar</button>" +
        '<button class="btn btn-peligro" data-accion="nollego" data-numero="' + turno.numero + '">No llegó</button>' +
        "</div>";
    }

    if (turno.estado === "proceso") {
      const transcurrido = L.minutosDesde(turno.horaInicio);
      info = "<p>Lleva " + transcurrido + " de " + promServ + " min</p>";
      if (demora) {
        clases += " demora";
        info += '<p class="alerta-texto">Excedió el tiempo promedio</p>';
      }
      const btnCobro = !turno.pagado
        ? '<button class="btn" data-accion="cobrar" data-numero="' + turno.numero + '">Cobrar</button>'
        : "";
      acciones =
        '<div class="tarjeta-acciones">' +
        '<button class="btn btn-verde" data-accion="avanzar" data-numero="' + turno.numero + '">Marcar listo</button>' +
        btnCobro +
        "</div>";
    }

    if (turno.estado === "listo") {
      clases += " hecha";
      const duracion = turno.horaFin && turno.horaInicio ? Math.round((turno.horaFin - turno.horaInicio) / L.MINUTO) : 0;
      const pago = turno.pagado ? "Pagado (" + esc(turno.metodoPago) + ")" : "Falta pagar";
      info = "<p>Duró " + duracion + " min · " + pago + "</p>";

      if (!turno.pagado) {
        acciones =
          '<div class="tarjeta-acciones">' +
          '<button class="btn btn-oscuro" data-accion="cobrar" data-numero="' + turno.numero + '">Registrar cobro</button>' +
          "</div>";
      }
    }

    return (
      '<article class="' + clases + '">' +
      '<div class="tarjeta-top"><span>' + esc(turno.codigo || L.codigoTurno(turno.numero)) + "</span><span>" + L.soles(precio) + "</span></div>" +
      "<h3>" + esc(turno.cliente) + "</h3>" +
      "<p>" + esc(nombreServ) + "</p>" +
      info +
      acciones +
      "</article>"
    );
  }

  function pintarColumna(idColumna, idContador, turnos, hayUnoEnProceso) {
    $(idContador).textContent = turnos.length;

    if (turnos.length === 0) {
      $(idColumna).innerHTML = '<p class="vacio">Nada por aquí</p>';
      return;
    }

    $(idColumna).innerHTML = turnos
      .map(function (t) {
        return tarjetaTurno(t, hayUnoEnProceso);
      })
      .join("");
  }

  function pintarTablero() {
    const id = estado.barberoVista;
    $("sel-barbero").value = id;

    const pendientes = L.turnosDe(estado.turnos, id, "pendiente");
    const enProceso = L.turnosDe(estado.turnos, id, "proceso");
    const listos = L.turnosDe(estado.turnos, id, "listo").slice().reverse();
    const hayUnoEnProceso = enProceso.length > 0;

    pintarLlamadosBarbero();
    pintarColumna("col-pendiente", "c-pendiente", pendientes, hayUnoEnProceso);
    pintarColumna("col-proceso", "c-proceso", enProceso, hayUnoEnProceso);
    pintarColumna("col-listo", "c-listo", listos, hayUnoEnProceso);
  }

  // ---------------------------------------------------
  // VISTA DUEÑO
  // ---------------------------------------------------
  function pintarBarras(idContenedor, filas, sufijo) {
    let maximo = 1;
    filas.forEach(function (f) {
      if (f.valor > maximo) maximo = f.valor;
    });

    $(idContenedor).innerHTML = filas
      .map(function (f) {
        const ancho = Math.round((f.valor / maximo) * 100);
        return (
          '<div class="fila-barra">' +
          "<span>" + esc(f.nombre) + "</span>" +
          '<div class="pista"><div class="relleno" style="width:' + ancho + '%"></div></div>' +
          "<b>" + f.valor + sufijo + "</b>" +
          "</div>"
        );
      })
      .join("");
  }

  function pintarGestionLocal() {
    $("gestion-barberos").innerHTML = estado.barberos
      .map(function (b) {
        const estadoTxt = b.activo ? "Disponible" : "En descanso";
        const btnTxt = b.activo ? "Pausar" : "Activar";
        const btnClase = b.activo ? "btn btn-chico" : "btn btn-chico btn-verde";
        return (
          '<div class="item-gestion">' +
          "<div><strong>" + esc(b.nombre) + "</strong><div class=\"nota\">" + esc(b.especialidad) + " · " + estadoTxt + "</div></div>" +
          '<button type="button" class="' + btnClase + '" data-toggle-barbero="' + esc(b.id) + '" data-activo="' + (b.activo ? "1" : "0") + '">' + btnTxt + "</button>" +
          "</div>"
        );
      })
      .join("");

    // Mientras el dueño escribe una tarifa no se redibuja la lista, para no borrarle el dato
    if (estado.tarifaEnEdicion) return;

    $("gestion-servicios").innerHTML = estado.servicios
      .map(function (s) {
        return (
          '<div class="item-gestion">' +
          "<strong>" + esc(s.nombre) + "</strong>" +
          '<div class="item-gestion-inputs">' +
          '<label>S/ <input type="number" min="1" step="1" value="' + s.precio + '" data-serv-precio="' + esc(s.id) + '"></label>' +
          '<label>min <input type="number" min="5" step="1" value="' + s.minutosPromedio + '" data-serv-min="' + esc(s.id) + '"></label>' +
          '<button type="button" class="btn btn-chico btn-oscuro" data-guardar-servicio="' + esc(s.id) + '">Guardar</button>' +
          "</div>" +
          "</div>"
        );
      })
      .join("");
  }

  function pintarHistorialTurnos() {
    const estadoFiltro = $("filtro-estado").value;
    const textoFiltro = $("filtro-texto").value.trim().toLowerCase();

    const filtrados = estado.turnos
      .slice()
      .reverse()
      .filter(function (t) {
        if (estadoFiltro !== "todos" && t.estado !== estadoFiltro) return false;
        if (textoFiltro) {
          const cod = (t.codigo || L.codigoTurno(t.numero)).toLowerCase();
          const cli = t.cliente.toLowerCase();
          if (!cod.includes(textoFiltro) && !cli.includes(textoFiltro) && !t.celular.includes(textoFiltro)) {
            return false;
          }
        }
        return true;
      });

    if (filtrados.length === 0) {
      $("tbody-historial").innerHTML = '<tr><td colspan="7" class="vacio">No hay turnos que coincidan con el filtro.</td></tr>';
      return;
    }

    $("tbody-historial").innerHTML = filtrados
      .map(function (t) {
        const s = buscarServicio(t.servicio);
        const b = buscarBarbero(t.barbero);
        const pagoTxt = t.pagado ? L.soles(s ? s.precio : 0) + " · " + esc(t.metodoPago) : "Pendiente";
        return (
          "<tr>" +
          "<td><strong>" + esc(t.codigo || L.codigoTurno(t.numero)) + "</strong></td>" +
          "<td>" + esc(t.cliente) + "</td>" +
          "<td>" + esc(s ? s.nombre : t.servicio) + "</td>" +
          "<td>" + esc(b ? b.nombre : t.barbero) + "</td>" +
          "<td>" + esc(t.origen.toUpperCase()) + "</td>" +
          '<td><span class="badge badge-' + esc(t.estado) + '">' + esc(t.estado) + "</span></td>" +
          "<td>" + pagoTxt + "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function pintarPanel() {
    const m = L.calcularMetricasPanel(estado.turnos, estado.servicios, estado.barberos);
    const topServicio = m.conteoServicios[0] || { nombre: "—", valor: 0 };

    const desglose = Object.keys(m.porMetodo)
      .filter(function (k) {
        return m.porMetodo[k] > 0;
      })
      .map(function (k) {
        return k + ": " + L.soles(m.porMetodo[k]);
      })
      .join(" · ");

    const kpis = [
      {
        titulo: "Clientes atendidos",
        valor: m.atendidosCount,
        extra: m.enColaCount + " en cola · " + m.canceladosCount + " cancelados"
      },
      {
        titulo: "Ventas del día",
        valor: L.soles(m.ventas),
        extra: desglose || "Sin pagos registrados aún"
      },
      {
        titulo: "Espera promedio",
        valor: m.esperaPromedio + " min",
        extra: "Desde llegada hasta inicio de corte"
      },
      {
        titulo: "Lo más pedido",
        valor: topServicio.nombre,
        extra: topServicio.valor + " solicitudes hoy"
      }
    ];

    $("kpis").innerHTML = kpis
      .map(function (k) {
        return (
          '<div class="kpi">' +
          "<span>" + esc(k.titulo) + "</span>" +
          "<strong>" + esc(k.valor) + "</strong>" +
          "<small>" + esc(k.extra) + "</small>" +
          "</div>"
        );
      })
      .join("");

    pintarBarras("barras-servicios", m.conteoServicios, "");
    pintarBarras("ranking", m.rankingBarberos, " min");

    // Alertas combinadas: demoras + llamados de clientes
    const alertasHtml = [];

    m.demorados.forEach(function (t) {
      const servicio = buscarServicio(t.servicio);
      const barbero = buscarBarbero(t.barbero);
      alertasHtml.push(
        "<li><span><strong>Demora · " +
          esc(t.codigo || L.codigoTurno(t.numero)) +
          "</strong> · " +
          esc(barbero ? barbero.nombre : t.barbero) +
          " lleva " +
          L.minutosDesde(t.horaInicio) +
          " min en " +
          esc(servicio ? servicio.nombre : t.servicio).toLowerCase() +
          " (promedio: " +
          (servicio ? servicio.minutosPromedio : 20) +
          " min)</span></li>"
      );
    });

    estado.llamados.forEach(function (l) {
      alertasHtml.push(
        '<li class="alerta-llamado"><span><strong>Llamado cliente · ' +
          esc(l.codigo) +
          " (" +
          esc(l.cliente) +
          ")</strong>: " +
          esc(l.mensaje) +
          "</span>" +
          '<button type="button" class="btn btn-chico btn-verde" data-atender-llamado="' +
          l.id +
          '">Marcar atendido</button></li>'
      );
    });

    if (alertasHtml.length === 0) {
      $("alertas").innerHTML = '<li class="sin-alertas">Todo en orden, ningún corte demorado ni llamados pendientes.</li>';
    } else {
      $("alertas").innerHTML = alertasHtml.join("");
    }

    pintarGestionLocal();
    pintarHistorialTurnos();
  }

  // ---------------------------------------------------
  // NAVEGACIÓN Y CONTROL DE ACCESO POR ROL
  // ---------------------------------------------------
  const VISTAS = ["cliente", "barbero", "dueno"];

  function actualizarGates() {
    const unlockedBarbero = Boolean(estado.rolesDesbloqueados.barbero);
    $("gate-barbero").hidden = unlockedBarbero;
    $("panel-barbero").hidden = !unlockedBarbero;

    const unlockedDueno = Boolean(estado.rolesDesbloqueados.dueno);
    $("gate-dueno").hidden = unlockedDueno;
    $("panel-dueno").hidden = !unlockedDueno;
  }

  function mostrarVista() {
    // Al cambiar de vista se descarta una tarifa que quedó sin guardar
    estado.tarifaEnEdicion = false;

    let nombre = location.hash.replace("#", "");
    if (!VISTAS.includes(nombre)) {
      nombre = "cliente";
    }

    VISTAS.forEach(function (v) {
      $("vista-" + v).hidden = v !== nombre;
    });

    document.querySelectorAll(".roles a").forEach(function (a) {
      a.classList.toggle("activo", a.dataset.vista === nombre);
    });

    actualizarGates();
  }

  function pintarTodo() {
    pintarListaEspera();
    pintarServicios();
    pintarTicket();
    pintarTablero();
    pintarPanel();
  }

  // ---------------------------------------------------
  // EVENTOS
  // ---------------------------------------------------
  function conectarEventos() {
    // Selección interactiva de servicio
    $("grilla-servicios").addEventListener("click", function (e) {
      const card = e.target.closest("[data-servicio-id]");
      if (!card) return;
      estado.servicioSeleccionado = card.dataset.servicioId;
      $("f-servicio").value = estado.servicioSeleccionado;
      pintarServicios();
      $("separar").scrollIntoView({ behavior: "smooth" });
    });

    $("form-turno").addEventListener("submit", separarTurno);
    $("f-barbero").addEventListener("change", revisarSugerencia);
    $("f-servicio").addEventListener("change", function () {
      estado.servicioSeleccionado = $("f-servicio").value;
      pintarServicios();
    });

    $("sugerencia").addEventListener("click", function (e) {
      if (e.target.id === "cambiar-barbero") {
        $("f-barbero").value = e.target.dataset.id;
        revisarSugerencia();
      }
    });

    $("form-buscar-turno").addEventListener("submit", buscarMiTurno);
    $("btn-llamar").addEventListener("click", llamarPersonal);
    $("btn-pagar").addEventListener("click", function () {
      if (estado.miTurno) abrirPagoPara(estado.miTurno);
    });
    $("btn-cancelar-turno").addEventListener("click", cancelarMiTurno);
    $("btn-nuevo-turno").addEventListener("click", function () {
      guardarMiTurno(null);
      pintarTicket();
      $("separar").scrollIntoView({ behavior: "smooth" });
    });

    // Modal de pago
    $("m-cerrar").addEventListener("click", cerrarPago);
    document.querySelectorAll(".metodo").forEach(function (boton) {
      boton.addEventListener("click", function () {
        pagarCon(boton.dataset.metodo);
      });
    });

    // Gates de PIN
    async function manejarPin(rol, inputId, errorId) {
      const errEl = $(errorId);
      errEl.hidden = true;
      const pin = $(inputId).value.trim();
      try {
        await API.verificarPin(rol, pin);
        guardarRolDesbloqueado(rol);
        $(inputId).value = "";
        actualizarGates();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.hidden = false;
      }
    }

    $("form-pin-barbero").addEventListener("submit", function (e) {
      e.preventDefault();
      manejarPin("barbero", "pin-barbero", "err-pin-barbero");
    });

    $("form-pin-dueno").addEventListener("submit", function (e) {
      e.preventDefault();
      manejarPin("dueno", "pin-dueno", "err-pin-dueno");
    });

    document.querySelectorAll("[data-demo-pin]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const rol = btn.dataset.demoPin;
        const pin = btn.dataset.pin;
        const inputId = rol === "barbero" ? "pin-barbero" : "pin-dueno";
        const errId = rol === "barbero" ? "err-pin-barbero" : "err-pin-dueno";
        $(inputId).value = pin;
        manejarPin(rol, inputId, errId);
      });
    });

    // Vista barbero
    $("sel-barbero").addEventListener("change", function () {
      estado.barberoVista = $("sel-barbero").value;
      try {
        localStorage.setItem(CLAVE_BARBERO_VISTA, estado.barberoVista);
      } catch {
        // ignorar
      }
      pintarTablero();
    });

    document.querySelector(".tablero").addEventListener("click", async function (e) {
      const btn = e.target.closest("[data-accion]");
      if (!btn) return;
      const accion = btn.dataset.accion;
      const numero = Number(btn.dataset.numero);

      try {
        if (accion === "avanzar") {
          await API.avanzarTurno(numero);
          await recargarEstado();
        } else if (accion === "nollego") {
          if (window.confirm("¿Marcar este turno como cancelado / no llegó?")) {
            await API.cancelarTurno(numero, "No se presentó");
            await recargarEstado();
          }
        } else if (accion === "cobrar") {
          abrirPagoPara(numero);
        }
      } catch (err) {
        window.alert(err.message);
      }
    });

    // Turno presencial (barbero)
    $("btn-abrir-presencial").addEventListener("click", function () {
      $("p-error").hidden = true;
      $("p-barbero").value = estado.barberoVista;
      $("modal-presencial").hidden = false;
    });
    $("mp-cerrar").addEventListener("click", function () {
      $("modal-presencial").hidden = true;
    });
    $("form-presencial").addEventListener("submit", async function (e) {
      e.preventDefault();
      const errEl = $("p-error");
      errEl.hidden = true;
      const datos = {
        cliente: $("p-nombre").value,
        celular: $("p-celular").value,
        servicio: $("p-servicio").value,
        barbero: $("p-barbero").value,
        origen: "presencial"
      };
      const val = L.validarTurnoInput(datos, estado.servicios, estado.barberos);
      if (!val.ok) {
        errEl.textContent = val.error;
        errEl.hidden = false;
        return;
      }
      try {
        await API.crearTurno(val.datos);
        $("form-presencial").reset();
        $("modal-presencial").hidden = true;
        await recargarEstado();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.hidden = false;
      }
    });

    // Atender llamados (Barbero o Dueño)
    document.addEventListener("click", async function (e) {
      const btn = e.target.closest("[data-atender-llamado]");
      if (!btn) return;
      try {
        await API.atenderLlamado(Number(btn.dataset.atenderLlamado));
        await recargarEstado();
      } catch (err) {
        window.alert(err.message);
      }
    });

    // Vista dueño: gestión barberos y servicios
    $("gestion-barberos").addEventListener("click", async function (e) {
      const btn = e.target.closest("[data-toggle-barbero]");
      if (!btn) return;
      const id = btn.dataset.toggleBarbero;
      const actualmenteActivo = btn.dataset.activo === "1";
      try {
        await API.actualizarBarbero(id, { activo: !actualmenteActivo });
        await recargarEstado();
      } catch (err) {
        window.alert(err.message);
      }
    });

    $("gestion-servicios").addEventListener("input", function () {
      estado.tarifaEnEdicion = true;
    });

    $("gestion-servicios").addEventListener("click", async function (e) {
      const btn = e.target.closest("[data-guardar-servicio]");
      if (!btn) return;
      const id = btn.dataset.guardarServicio;
      const precioInput = document.querySelector('[data-serv-precio="' + id + '"]');
      const minInput = document.querySelector('[data-serv-min="' + id + '"]');
      try {
        await API.actualizarServicio(id, {
          precio: Number(precioInput.value),
          minutosPromedio: Number(minInput.value)
        });
        estado.tarifaEnEdicion = false;
        await recargarEstado();
      } catch (err) {
        window.alert(err.message);
      }
    });

    // Filtros historial
    $("filtro-estado").addEventListener("change", pintarHistorialTurnos);
    $("filtro-texto").addEventListener("input", pintarHistorialTurnos);

    // QR del local y reiniciar demo
    $("btn-ver-qr").addEventListener("click", function () {
      const urlCliente = window.location.origin + "/#cliente";
      $("qr-url").textContent = urlCliente;
      $("qr-aviso").textContent = "";
      $("modal-qr").hidden = false;
    });
    $("mqr-cerrar").addEventListener("click", function () {
      $("modal-qr").hidden = true;
    });
    $("btn-copiar-qr").addEventListener("click", async function () {
      try {
        await navigator.clipboard.writeText($("qr-url").textContent);
        $("qr-aviso").textContent = "Enlace copiado al portapapeles.";
      } catch {
        $("qr-aviso").textContent = "Copia manualmente la URL mostrada arriba.";
      }
    });

    $("btn-reset-demo").addEventListener("click", async function () {
      if (!window.confirm("¿Reiniciar la base de datos con los datos iniciales de demostración?")) return;
      try {
        await API.reiniciarDemo();
        guardarMiTurno(null);
        await recargarEstado();
      } catch (err) {
        window.alert(err.message);
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        cerrarPago();
        $("modal-presencial").hidden = true;
        $("modal-qr").hidden = true;
      }
    });

    window.addEventListener("hashchange", mostrarVista);
  }

  // ---------------------------------------------------
  // ARRANQUE
  // ---------------------------------------------------
  async function iniciar() {
    conectarEventos();
    mostrarVista();
    await recargarEstado();

    API.conectarEventos(recargarEstado, setConexion);
    setInterval(pintarTodo, 30 * 1000);
  }

  iniciar();
})();
