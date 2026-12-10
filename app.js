(function () {
  "use strict";

  const corpus = globalThis.corpusNormativo;
  const motor = globalThis.motorNormativo;
  const modelo = motor.preparar(corpus);
  const $ = (id) => document.getElementById(id);
  const storageKey = "auditoria-cr:" + corpus.id + ":revisiones";
  const fechaCorta = new Intl.DateTimeFormat("es-CR", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC"
  });
  const vista = {
    metodologia: ["Cómo funciona la auditoría", "Una ley puede citar a otra. El prototipo sigue esa cita, comprueba el estado del destino en una fecha y muestra la evidencia para revisarla."],
    auditoria: ["Auditoría de remisiones", "Elige una fecha y abre una cita para verificar qué dice el texto y de dónde sale el resultado."],
    simulacion: ["Simular una derogación", "Compara las remisiones de la fecha de consulta con un escenario en el que se retira su destino."],
    glosario: ["Glosario y significados", "Consulta qué quieren decir los términos y cómo interpretar las etiquetas de la interfaz."],
    fuentes: ["Fuentes y alcance", "Consulte las versiones, las fuentes oficiales y los criterios que sostienen el cálculo."]
  };
  const etiquetas = {
    vigente: "Destino vigente",
    derogado: "Destino derogado",
    "sin-vigencia": "Aún sin vigencia",
    "sin-cobertura": "Sin cobertura",
    excepcion: "Vigencia específica",
    reconducida: "Supletoriedad reconducida",
    impacto: "Destino retirado",
    revisar: "Revisar fecha"
  };
  const diagnosticos = {
    vigente: "La muestra documenta la existencia y vigencia del destino en la fecha seleccionada.",
    derogado: "La muestra registra la derogatoria del destino a esa fecha. Corresponde revisar si existe una salvedad aplicable.",
    "sin-vigencia": "La entrada en vigor registrada para el destino es posterior a la fecha seleccionada.",
    "sin-cobertura": "La muestra carece de datos de vigencia para este destino.",
    excepcion: "La fuente registra una vigencia específica para esta remisión.",
    reconducida: "La cita conserva el número de la ley derogada."
  };
  const metricas = [
    ["todas", "Remisiones detectadas"],
    ["vigente", "Destinos vigentes"],
    ["revisar", "Para revisión"],
    ["sin-cobertura", "Sin cobertura"]
  ];
  const modo = { numerica: "Cita con número de ley", interna: "Remisión interna explícita", denominacion: "Denominación identificada" };
  const prioridad = { revisar: 0, vigente: 1, "sin-cobertura": 2 };
  const remisionEjemplo = "ley-8660:22>ley-7494:27";
  const objetivoEjemplo = "ley-9986:1";
  const state = {
    fecha: corpus.cutoff, pagina: "metodologia", filtro: "todas", elegida: null,
    objetivo: objetivoEjemplo, resultados: [], revisadas: cargarRevisiones(),
    fechaEjemplo: "2024-08-07", escenarioEjemplo: "documentado"
  };

  function cargarRevisiones() {
    try {
      const guardadas = JSON.parse(localStorage.getItem(storageKey) || "[]");
      return new Set(Array.isArray(guardadas) ? guardadas : []);
    } catch {
      return new Set();
    }
  }

  function html(valor) {
    const entidades = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(valor ?? "").replace(/[&<>"']/g, (c) => entidades[c]);
  }

  function fechaLegible(iso) {
    return fechaCorta.format(new Date(iso + "T00:00:00Z"));
  }

  function enlace(titulo, url) {
    return '<a href="' + html(url) + '" target="_blank" rel="noopener noreferrer">' + html(titulo) +
      ' <span aria-hidden="true">↗</span></a>';
  }

  function estadoChip(codigo, etiqueta = etiquetas[codigo]) {
    return '<span class="estado estado-' + codigo + '">' + html(etiqueta) + "</span>";
  }

  function aplanar(texto) {
    return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function claveRevision(fila) {
    return state.fecha + "/" + fila.id;
  }

  function etiquetaFila(fila) {
    return fila.resultado === "vigente" && motor.grupo(fila) === "revisar" ? "revisar" : fila.resultado;
  }

  function botones(padre, atributo, valor) {
    for (const boton of padre.querySelectorAll("button[" + atributo + "]")) {
      boton.setAttribute("aria-pressed", String(boton.getAttribute(atributo) === valor));
    }
  }

  function nodoEjemplo(rol, nombre, codigo) {
    return '<div class="nodo-ejemplo">' + (rol ? '<span>' + html(rol) + '</span>' : '') +
      '<strong>' + html(nombre) + '</strong>' + (codigo ? estadoChip(codigo) : '') + '</div>';
  }

  function flechaEjemplo(rotulo) {
    return '<div class="flecha-ejemplo">' + html(rotulo) + '<span aria-hidden="true">→</span></div>';
  }

  function renderEjemploFecha() {
    const fila = motor.auditar(modelo, state.fechaEjemplo).find((f) => f.id === remisionEjemplo);
    botones($("fechas-ejemplo"), "data-ejemplo-fecha", state.fechaEjemplo);
    $("diagrama-fecha").innerHTML = nodoEjemplo("Origen", fila.origen.label) + flechaEjemplo("Cita") +
      nodoEjemplo("Destino citado", fila.targetLabel, fila.resultado);
    $("lectura-fecha").textContent = fila.contexto?.note ??
      "La Ley 9986 dispuso la derogatoria general de la Ley 7494. Consulta el siguiente hito para ver la excepción que documentó la Sala.";
  }

  function renderEjemploImpacto() {
    const { objetivo, impactadas } = motor.simular(modelo, corpus.cutoff, objetivoEjemplo);
    const origenes = [...new Set(impactadas.map((f) => f.origen.label))];
    const hipotetico = state.escenarioEjemplo === "hipotetico";
    botones($("estados-ejemplo"), "data-ejemplo-escenario", state.escenarioEjemplo);
    $("diagrama-impacto").innerHTML = '<ul class="origenes-ejemplo" aria-label="Artículos que citan">' +
      origenes.map((nombre) => '<li>' + nodoEjemplo("", nombre) + '</li>').join("") + '</ul>' +
      flechaEjemplo("Citan") + nodoEjemplo("Destino", objetivo.label, hipotetico ? "impacto" : "vigente");
    $("lectura-impacto").textContent = hipotetico
      ? "En este supuesto, quedarían para revisión " + impactadas.length + " remisiones de artículos que seguirían vigentes."
      : "El destino figura vigente en el corte del " + fechaLegible(corpus.cutoff) + ".";
  }

  function renderGuia() {
    const casos = [
      ["sin-datos", "ninguno", "Sin datos", "Sin contexto registrado"],
      ["derogado", "ninguno", "Derogado", "Sin salvedad registrada"],
      ["derogado", "excepcion", "Derogado", "Excepción para la cita"],
      ["derogado", "reconduccion", "Derogado", "Supletoriedad hacia otra norma"]
    ];
    $("tabla-regla").innerHTML = casos.map(([estado, contexto, nombreEstado, nombreContexto]) =>
      '<tr><td>' + html(nombreEstado) + '</td><td>' + html(nombreContexto) + '</td><td>' +
      estadoChip(motor.clasificar(estado, contexto)) + '</td></tr>').join("");
    const significados = {
      vigente: "La muestra documenta que el destino existe y está vigente en la fecha consultada.",
      derogado: "La fuente registra una derogatoria. Para interpretar sus efectos, corresponde revisar el contexto del caso.",
      "sin-vigencia": "La entrada en vigor registrada para el destino es posterior a la fecha de consulta.",
      excepcion: "Una fuente documenta la vigencia del destino para esa remisión concreta.",
      reconducida: "El texto cita una norma derogada y una fuente indica hacia dónde se dirige la aplicación supletoria.",
      "sin-cobertura": "Faltan datos en la muestra para comprobar el estado del destino.",
      revisar: "La fecha citada es imposible o difiere de las fechas oficiales con las que se pudo cotejar.",
      impacto: "La cita apunta al destino que la simulación supone derogado. Si la cita aplica como supletoria, aparece como «Destino supletorio retirado»."
    };
    $("significados").innerHTML = Object.entries(significados).map(([codigo, significado]) =>
      '<div><dt>' + estadoChip(codigo) + '</dt><dd>' + html(significado) + '</dd></div>').join("") +
      '<div><dt>Otra fecha oficial citada</dt><dd>La cita usa la fecha oficial de publicación o entrada en vigor, distinta de la fecha que identifica a la norma en su ficha.</dd></div>';
    renderEjemploFecha();
    renderEjemploImpacto();
  }

  function renderMetricas() {
    const cifras = { todas: state.resultados.length, vigente: 0, revisar: 0, "sin-cobertura": 0 };
    for (const fila of state.resultados) cifras[motor.grupo(fila)]++;
    for (const boton of $("metricas").querySelectorAll("button")) {
      boton.querySelector("strong").textContent = cifras[boton.dataset.filter];
    }
    botones($("metricas"), "data-filter", state.filtro);
  }

  function fragmento(m) {
    const marca = '<mark>' + html(m.evidencia) + '</mark>';
    return '<blockquote>' + html(m.fragmento.slice(0, m.inicio)) + marca +
      html(m.fragmento.slice(m.inicio + m.evidencia.length)) + '</blockquote>';
  }

  function evidenciaFecha(fecha, fila) {
    if (fecha.estado === "coincide" || fecha.estado === "sin-datos") return "";
    const diferencia = fecha.estado === "otra-fecha"
      ? " La ficha la registra como fecha de " + fecha.otra + "."
      : "";
    const canonica = fecha.canonica ? " La fecha de la ley según la ficha es el " + fechaLegible(fecha.canonica) + "." : "";
    const fuente = fila.destino?.norma.fichaFecha;
    return '<div class="constancia"><h3>' + (fecha.estado === "otra-fecha" ? "Otra fecha oficial citada" : "Fecha para revisar") +
      '</h3><p>El texto cita ' + html(fecha.literal) + "." + html(diferencia + canonica) + '</p>' +
      (fuente ? enlace("Ver fechas en SINALEVI", fuente) : "") + '</div>';
  }

  function renderEvidencia(fila) {
    const panel = $("evidencia");
    const cabecera = '<h2 id="titulo-evidencia" tabindex="-1">Evidencia de la remisión</h2>';
    if (!fila) {
      panel.innerHTML = cabecera + '<p class="diagnostico">Seleccione una remisión visible para consultar su evidencia.</p>';
      return;
    }
    const { origen, version, menciones, contexto, estadoDestino } = fila;
    const restan = menciones.length - 1;
    const otras = restan ? '<details><summary>' + restan + (restan === 1 ? " mención adicional" : " menciones adicionales") +
      '</summary>' + menciones.slice(1).map(fragmento).join("") + '</details>' : "";
    const modoCita = modo[menciones[0].modo];
    const incisos = [...new Set(menciones.map((m) => m.inciso).filter(Boolean))];
    const inciso = incisos.length ? " Inciso citado " + incisos.map((i) => i + ")").join(", ") + "." : "";
    const notaDestino = estadoDestino.version?.note;
    const alcance = notaDestino ? '<div class="constancia"><h3>Alcance del destino</h3><p>' + html(notaDestino) + '</p></div>' : "";
    const contextoHtml = contexto ? '<div class="constancia"><h3>Contexto documentado</h3><p>' + html(contexto.note) + '</p></div>' : "";
    const enlaces = [
      { title: "Versión del texto de origen · Lexifina", url: version.source.url },
      { title: "Fuente oficial del origen · SINALEVI", url: origen.norma.official }
    ];
    if (fila.targetOfficial) enlaces.push({ title: "Fuente oficial del destino · SINALEVI", url: fila.targetOfficial });
    if (estadoDestino.fuente) enlaces.push(estadoDestino.fuente);
    if (contexto) enlaces.push(...contexto.sources);
    const unicos = [...new Map(enlaces.map((fuente) => [fuente.url, fuente])).values()];
    const revisada = state.revisadas.has(claveRevision(fila));
    panel.innerHTML = cabecera +
      '<div class="ruta"><strong>' + html(origen.label) + '</strong><span aria-hidden="true">→</span>' + html(fila.targetLabel) + '</div>' +
      estadoChip(etiquetaFila(fila)) +
      '<p class="diagnostico">' + html(diagnosticos[fila.resultado]) + '</p>' +
      '<div class="evidencia-texto"><h3>Fragmento de origen</h3>' + fragmento(menciones[0]) + otras +
      '<p class="ayuda">' + html(modoCita + "." + inciso) + '</p></div>' +
      contextoHtml + alcance + fila.fechas.map((f) => evidenciaFecha(f, fila)).join("") +
      '<ul class="referencias">' + unicos.map((f) => '<li>' + enlace(f.title, f.url) + '</li>').join("") + '</ul>' +
      '<div class="revision"><p><strong>' + (revisada ? "Marcada como revisada" : "Revisión local pendiente") + '</strong>' +
      '<span class="ayuda-accion" id="ayuda-revision">' +
      (revisada ? "Devuelve la cita a revisión pendiente." : "Guarda una marca de revisión para esta cita y fecha en el navegador.") + '</span></p>' +
      '<button type="button" id="revision" class="boton secundario" aria-describedby="ayuda-revision">' +
      (revisada ? "Reabrir" : "Marcar revisada") + '</button></div>';
  }

  function renderResultados() {
    const terminos = aplanar($("busqueda").value).trim().split(/\s+/).filter(Boolean);
    const filas = state.resultados.filter((f) => {
      const texto = aplanar([f.origen.label, f.origen.title, f.origen.norma.title, f.targetLabel,
        f.destino?.title, f.destino?.norma.title, etiquetas[etiquetaFila(f)]].join(" "));
      return (state.filtro === "todas" || motor.grupo(f) === state.filtro) && terminos.every((t) => texto.includes(t));
    });
    if (!filas.some((f) => f.id === state.elegida)) state.elegida = filas[0]?.id ?? null;
    $("conteo").textContent = filas.length + " de " + state.resultados.length + " remisiones";
    $("filas").innerHTML = filas.map((f) => {
      const seleccion = f.id === state.elegida;
      const revisada = state.revisadas.has(claveRevision(f));
      return '<tr' + (seleccion ? ' class="seleccionada"' : '') + '><td>' +
        '<button type="button" class="enlace-fila" data-fila="' + html(f.id) + '" aria-label="' +
        html("Evidencia de " + f.origen.label + " a " + f.targetLabel) +
        '" aria-controls="evidencia" aria-pressed="' + seleccion + '">' + html(f.origen.label) + '</button>' +
        '<span class="meta-fila">' + html(f.origen.title) + '</span></td>' +
        '<td class="resultado-destino">' + html(f.targetLabel) + '</td><td>' + estadoChip(etiquetaFila(f)) +
        (revisada ? '<span class="meta-fila">Revisada</span>' : '') + '</td></tr>';
    }).join("");
    $("sin-resultados").hidden = filas.length > 0;
    $("sin-resultados").textContent = state.resultados.length
      ? "Sin coincidencias con la búsqueda y el filtro actual."
      : "La muestra registra cero remisiones de orígenes vigentes en esta fecha.";
    renderEvidencia(filas.find((f) => f.id === state.elegida));
  }

  function renderSimulacion() {
    const opciones = motor.objetivos(modelo, state.fecha);
    if (!opciones.some((d) => d.key === state.objetivo)) state.objetivo = opciones[0]?.key ?? "";
    $("objetivo").innerHTML = opciones.map((d) => '<option value="' + html(d.key) + '">' +
      html(d.article ? d.label : d.label + " · norma completa") + '</option>').join("");
    $("objetivo").value = state.objetivo;
    $("objetivo").disabled = !opciones.length;
    const escenario = state.objetivo ? motor.simular(modelo, state.fecha, state.objetivo, state.resultados) : null;
    if (!escenario) {
      $("nombre-objetivo").textContent = "La muestra carece de objetivos vigentes en esta fecha.";
      $("conteo-impacto").textContent = "";
      $("flujo").innerHTML = "";
      $("filas-impacto").innerHTML = "";
      $("retiradas").textContent = "";
    } else {
      const { objetivo, impactadas, excluidas } = escenario;
      $("nombre-objetivo").textContent = objetivo.title || objetivo.norma.title;
      $("conteo-impacto").textContent = impactadas.length + (impactadas.length === 1 ? " remisión afectada" : " remisiones afectadas");
      $("flujo").innerHTML = '<div class="flujo-nodo"><strong>' +
        new Set(impactadas.map((f) => f.origen.key)).size + '</strong><span>Artículos de origen</span></div>' +
        '<span class="flecha" aria-hidden="true">→</span><div class="flujo-nodo"><strong>' +
        html(objetivo.label) + '</strong><span>Objetivo de la derogación</span></div>';
      $("filas-impacto").innerHTML = impactadas.map((f) => '<tr><td>' +
        '<button type="button" class="enlace-fila" data-inspeccionar="' + html(f.id) + '">' + html(f.origen.label) + '</button>' +
        '<span class="meta-fila">' + html(f.origen.title) + '</span></td><td>' +
        estadoChip(f.resultado) + '<span class="meta-fila">' +
        html(f.resultado === "reconducida" ? "Destino supletorio " + objetivo.label : f.targetLabel) + '</span></td><td>' +
        estadoChip("impacto", f.resultado === "reconducida" ? "Destino supletorio retirado" : "Destino retirado") + '</td></tr>').join("");
      $("retiradas").textContent = excluidas.length
        ? excluidas.length + (excluidas.length === 1
          ? " remisión saldría del análisis porque se retira su origen."
          : " remisiones saldrían del análisis porque se retiran sus orígenes.")
        : "Los orígenes de la muestra conservan su situación en este escenario.";
    }
    $("sin-impacto").hidden = Boolean(escenario?.impactadas.length);
    $("sin-impacto").textContent = "La búsqueda de dependencias directas en la muestra dio cero coincidencias.";
    return escenario;
  }

  function cambiarFecha(fecha) {
    if (!motor.fechaValida(fecha) || fecha < corpus.from || fecha > corpus.cutoff) {
      $("fecha").value = state.fecha;
      $("error-fecha").textContent = "Use una fecha entre el " + fechaLegible(corpus.from) + " y el " + fechaLegible(corpus.cutoff) + ".";
      $("error-fecha").hidden = false;
      return;
    }
    $("error-fecha").hidden = true;
    state.fecha = fecha;
    $("fecha").value = fecha;
    const hito = corpus.hitos.find((h) => h.date === fecha);
    $("descripcion-fecha").textContent = hito?.note ?? "Consulta en el intervalo documental de la muestra.";
    botones($("hitos"), "data-date", fecha);
    state.resultados = motor.auditar(modelo, fecha);
    state.resultados.sort((a, b) => prioridad[motor.grupo(a)] - prioridad[motor.grupo(b)]);
    renderMetricas();
    renderResultados();
    if (state.pagina === "simulacion") renderSimulacion();
  }

  function cambiarVista(pagina) {
    state.pagina = pagina;
    for (const id of Object.keys(vista)) $(id).hidden = id !== pagina;
    for (const boton of document.querySelectorAll(".navegacion [data-view]")) {
      if (boton.dataset.view === pagina) boton.setAttribute("aria-current", "page");
      else boton.removeAttribute("aria-current");
    }
    const consultaVisible = pagina === "auditoria" || pagina === "simulacion";
    $("periodo").hidden = !consultaVisible;
    $("acciones").hidden = !consultaVisible;
    $("accion-simular").hidden = pagina !== "auditoria";
    $("ayuda-exportar").textContent = pagina === "simulacion"
      ? "Descarga la consulta completa y el escenario simulado en JSON."
      : "Descarga la consulta completa y sus fuentes en JSON.";
    $("titulo").textContent = vista[pagina][0];
    $("bajada").textContent = vista[pagina][1];
    if (pagina === "simulacion") renderSimulacion();
    $("titulo").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function abrirRemision(id, fecha) {
    state.elegida = id;
    state.filtro = "todas";
    $("busqueda").value = "";
    cambiarVista("auditoria");
    cambiarFecha(fecha);
    $("titulo-evidencia").focus();
  }

  function exportar() {
    const escenario = state.pagina === "simulacion" && state.objetivo
      ? motor.simular(modelo, state.fecha, state.objetivo, state.resultados) : null;
    const evidencia = (f) => ({
      id: f.id, origen: f.origen.label, destinoCitado: f.targetLabel, resultado: f.resultado,
      estadoDocumentalDestino: f.estadoDestino.estado, versionOrigenDesde: f.version.from,
      fechasCitadas: f.fechas, contexto: f.contexto ?? null,
      menciones: f.menciones.map((m) => ({ cita: m.evidencia, fragmento: m.fragmento, modo: m.modo, inciso: m.inciso })),
      fuentes: { versionOrigen: f.version.source, oficialOrigen: f.origen.norma.official,
        oficialDestino: f.targetOfficial, estadoDestino: f.estadoDestino.fuente },
      marcadaRevisada: state.revisadas.has(claveRevision(f))
    });
    const payload = { muestra: corpus.id, fechaConsulta: state.fecha, corteDocumental: corpus.cutoff,
      remisiones: state.resultados.map(evidencia) };
    if (escenario) payload.escenario = { tipo: "derogacion-hipotetica", objetivo: escenario.objetivo.key,
      afectadas: escenario.impactadas.map((f) => f.id), origenRetirado: escenario.excluidas.map((f) => f.id) };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" }));
    const a = document.createElement("a");
    a.download = "evidencia-normativa-cr-" + state.fecha + ".json";
    a.href = url;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $("aviso").textContent = "Evidencia descargada en JSON.";
  }

  const totalArticulos = corpus.normas.reduce((total, norma) => total + norma.articles.length, 0);
  const alcance = corpus.normas.length + " normas · " + totalArticulos + " artículos";
  $("alcance-breve").textContent = alcance;
  $("alcance-metodo").textContent = alcance + " · Corte " + fechaLegible(corpus.cutoff);
  $("fecha").min = corpus.from;
  $("fecha").max = corpus.cutoff;
  $("hitos").innerHTML = corpus.hitos.map((h) =>
    '<button type="button" class="hito" data-date="' + html(h.date) + '" aria-pressed="false"><span>' +
    html(fechaLegible(h.date)) + '</span><strong>' + html(h.label) + '</strong></button>').join("");
  $("metricas").innerHTML = metricas.map(([id, titulo]) => '<button type="button" class="metrica panel" data-filter="' +
    id + '" aria-pressed="false"><span class="metrica-label">' + html(titulo) + '</span><strong>0</strong></button>').join("");
  $("normas").innerHTML = corpus.normas.map((n) => '<li><div><strong>' + html(n.label + " · " + n.title) +
    '</strong><p>Artículos de la muestra ' + html(n.articles.map((a) => a.n).join(", ")) + '</p></div><div>' +
    enlace("SINALEVI", n.official) + (n.consolidated ? enlace("LawCodex", n.consolidated.url) :
      enlace("Lexifina", n.articles[0].versions[0].source.url)) + '</div></li>').join("");
  $("documentos").innerHTML = corpus.hitos.filter((h) => h.sources).map((h) =>
    '<li><div><strong>' + html(fechaLegible(h.date) + " · " + h.label) + '</strong><p>' + html(h.note) +
    '</p></div><div>' + h.sources.map((f) => enlace(f.title, f.url)).join(" ") + '</div></li>').join("");

  document.addEventListener("click", (e) => {
    const boton = e.target.closest("button[data-view]");
    if (boton) cambiarVista(boton.dataset.view);
  });
  $("fechas-ejemplo").addEventListener("click", (e) => {
    const boton = e.target.closest("[data-ejemplo-fecha]");
    if (!boton) return;
    state.fechaEjemplo = boton.dataset.ejemploFecha;
    renderEjemploFecha();
  });
  $("estados-ejemplo").addEventListener("click", (e) => {
    const boton = e.target.closest("[data-ejemplo-escenario]");
    if (!boton) return;
    state.escenarioEjemplo = boton.dataset.ejemploEscenario;
    renderEjemploImpacto();
  });
  $("abrir-ejemplo-fecha").addEventListener("click", () => abrirRemision(remisionEjemplo, state.fechaEjemplo));
  $("abrir-ejemplo-simulacion").addEventListener("click", () => {
    state.objetivo = objetivoEjemplo;
    cambiarFecha(corpus.cutoff);
    cambiarVista("simulacion");
  });
  $("fecha").addEventListener("change", (e) => cambiarFecha(e.target.value));
  $("hitos").addEventListener("click", (e) => {
    const boton = e.target.closest("[data-date]");
    if (boton) cambiarFecha(boton.dataset.date);
  });
  $("metricas").addEventListener("click", (e) => {
    const boton = e.target.closest("[data-filter]");
    if (!boton) return;
    state.filtro = boton.dataset.filter;
    renderMetricas();
    renderResultados();
  });
  $("busqueda").addEventListener("input", renderResultados);
  $("filas").addEventListener("click", (e) => {
    const boton = e.target.closest("[data-fila]");
    if (!boton) return;
    state.elegida = boton.dataset.fila;
    botones($("filas"), "data-fila", state.elegida);
    for (const b of $("filas").querySelectorAll("[data-fila]")) {
      b.closest("tr").classList.toggle("seleccionada", b === boton);
    }
    renderEvidencia(state.resultados.find((f) => f.id === state.elegida));
    if (matchMedia("(max-width: 695px)").matches) {
      $("titulo-evidencia").focus({ preventScroll: true });
      $("evidencia").scrollIntoView({ block: "start" });
    }
  });
  $("evidencia").addEventListener("click", (e) => {
    if (e.target.id !== "revision") return;
    const key = state.fecha + "/" + state.elegida;
    if (!state.revisadas.delete(key)) state.revisadas.add(key);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...state.revisadas]));
      $("aviso").textContent = "Revisión guardada en este navegador.";
    } catch {
      $("aviso").textContent = "La revisión queda guardada durante esta sesión.";
    }
    renderResultados();
    $("revision").focus();
  });
  $("objetivo").addEventListener("change", (e) => {
    state.objetivo = e.target.value;
    renderSimulacion();
  });
  $("filas-impacto").addEventListener("click", (e) => {
    const boton = e.target.closest("[data-inspeccionar]");
    if (boton) abrirRemision(boton.dataset.inspeccionar, state.fecha);
  });
  $("exportar").addEventListener("click", exportar);
  renderGuia();
  cambiarFecha(state.fecha);
})();
