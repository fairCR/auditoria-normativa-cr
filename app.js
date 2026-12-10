(function () {
  "use strict";

  const corpus = globalThis.corpusNormativo;
  const motor = globalThis.motorNormativo;
  const modeloHistorico = motor.preparar(corpus);
  const modeloAmpliado = motor.preparar(motor.ampliar(corpus, globalThis.indiceAmpliado));
  const resultadosCorte = motor.auditar(modeloAmpliado, corpus.cutoff);
  const tamPagina = 25;
  const $ = (id) => document.getElementById(id);
  const storageKey = "auditoria-cr:" + corpus.id + ":revisiones";
  const fechaCorta = new Intl.DateTimeFormat("es-CR", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC"
  });
  const porcentaje = new Intl.NumberFormat("es-CR", { style: "percent", maximumFractionDigits: 1 });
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
    derogacion: "Derogación expresa",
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
    derogacion: "El artículo de origen dispone expresamente la derogación de la norma citada.",
    "sin-vigencia": "La entrada en vigor registrada para el destino es posterior a la fecha seleccionada.",
    excepcion: "La fuente registra una vigencia específica para esta remisión.",
    reconducida: "La cita conserva el número de la ley derogada."
  };
  const coberturaPendiente = {
    norma: ["Norma fuera del índice", "La norma citada está fuera del índice de esta consulta."],
    articulo: ["Artículo fuera del índice", "La norma está indexada. Falta documentar el artículo citado."],
    estado: ["Estado por documentar", "El artículo aparece en la muestra. Sus fuentes requieren revisión para establecer el estado."]
  };
  const metricas = [
    ["todas", "Remisiones detectadas"],
    ["vigente", "Destinos vigentes"],
    ["revisar", "Para revisión"],
    ["sin-cobertura", "Sin cobertura"]
  ];
  const modo = { numerica: "Cita con identificador numérico", interna: "Remisión interna explícita", denominacion: "Denominación identificada" };
  const prioridad = { revisar: 0, vigente: 1, "sin-cobertura": 2 };
  const remisionEjemplo = "ley-8660:22>ley-7494:27";
  const objetivoEjemplo = "ley-9986:1";
  const state = {
    fecha: corpus.cutoff, pagina: "metodologia", filtro: "todas", elegida: null,
    objetivo: objetivoEjemplo, resultados: [], revisadas: cargarRevisiones(),
    fechaEjemplo: "2024-08-07", escenarioEjemplo: "documentado", paginas: { remisiones: 1, impacto: 1 }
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

  function modeloPara(fecha) {
    return fecha === corpus.cutoff ? modeloAmpliado : modeloHistorico;
  }

  function claveRevision(id) {
    const ambito = state.fecha === corpus.cutoff ? modeloAmpliado.corpus.id + "/" : "";
    return ambito + state.fecha + "/" + id;
  }

  function etiquetaFila(fila) {
    if (fila.derogacionExpresa) return "derogacion";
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
    const fila = motor.auditar(modeloHistorico, state.fechaEjemplo).find((f) => f.id === remisionEjemplo);
    botones($("fechas-ejemplo"), "data-ejemplo-fecha", state.fechaEjemplo);
    $("diagrama-fecha").innerHTML = nodoEjemplo("Origen", fila.origen.label) + flechaEjemplo("Cita") +
      nodoEjemplo("Destino citado", fila.targetLabel, fila.resultado);
    $("lectura-fecha").textContent = fila.contexto?.note ??
      "La Ley 9986 dispuso la derogatoria general de la Ley 7494. Consulta el siguiente hito para ver la excepción que documentó la Sala.";
  }

  function renderEjemploImpacto() {
    const { objetivo, impactadas } = motor.simular(modeloAmpliado, corpus.cutoff, objetivoEjemplo, resultadosCorte);
    const origenes = [...new Set(impactadas.map((f) => f.origen.label))];
    const hipotetico = state.escenarioEjemplo === "hipotetico";
    botones($("estados-ejemplo"), "data-ejemplo-escenario", state.escenarioEjemplo);
    $("diagrama-impacto").innerHTML = '<ul class="origenes-ejemplo" aria-label="Artículos que citan">' +
      origenes.slice(0, 2).map((nombre) => '<li>' + nodoEjemplo("", nombre) + '</li>').join("") +
      (origenes.length > 2 ? '<li class="otros-origenes">y ' + (origenes.length - 2) + ' más</li>' : '') + '</ul>' +
      flechaEjemplo("Citan") + nodoEjemplo("Destino", objetivo.label, hipotetico ? "impacto" : "vigente");
    $("lectura-impacto").textContent = hipotetico
      ? "En este supuesto, quedarían para revisión " + impactadas.length + " remisiones de artículos que seguirían vigentes."
      : "El destino figura vigente y recibe " + impactadas.length + " remisiones directas en el corte ampliado.";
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
      derogacion: "El artículo que contiene la cita dispone expresamente la derogación de la norma mencionada.",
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

  function actualizarCobertura(modelo) {
    const { normas, origenes, resueltas, faltantes } = motor.cobertura(modelo, state.fecha, state.resultados);
    const rotulo = modelo === modeloAmpliado ? "Corte ampliado" : "Muestra histórica";
    $("alcance-consulta").textContent = rotulo + " · " + normas + " normas indexadas · " + origenes + " artículos de origen examinados";
    const total = state.resultados.length;
    const pendientes = Object.entries(faltantes).filter(([, cantidad]) => cantidad > 0)
      .map(([motivo, cantidad]) => coberturaPendiente[motivo][0].toLowerCase() + " (" + cantidad + ")");
    $("detalle-cobertura").textContent = resueltas + " de " + total + " remisiones con estado documentado." +
      (pendientes.length ? " Falta cobertura por " + pendientes.join(", ") + "." : "");
    $("porcentaje-cobertura").textContent = total ? porcentaje.format(resueltas / total) : "—";
    $("cobertura").max = total || 1;
    $("cobertura").value = resueltas;
  }

  function paginar(tipo, filas) {
    const total = Math.max(1, Math.ceil(filas.length / tamPagina));
    const pagina = Math.min(Math.max(1, state.paginas[tipo]), total);
    state.paginas[tipo] = pagina;
    const i = (pagina - 1) * tamPagina;
    const visibles = filas.slice(i, i + tamPagina);
    $("paginacion-" + tipo).hidden = total === 1;
    $(tipo + "-pagina").textContent = "Página " + pagina + " de " + total;
    $(tipo + "-anterior").disabled = pagina === 1;
    $(tipo + "-siguiente").disabled = pagina === total;
    return { visibles, inicio: i + 1, fin: i + visibles.length };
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
    const fragmentosDestino = estadoDestino.version?.excerpts ?? [];
    const textoDestino = fragmentosDestino.length ? '<details class="evidencia-texto"><summary>Ver fragmento del destino</summary>' +
      fragmentosDestino.slice(0, 2).map((s) => '<blockquote>' + html(s) + '</blockquote>').join("") + '</details>' : "";
    const enlaces = [
      version.source,
      { title: "Fuente oficial del origen · SINALEVI", url: origen.norma.official }
    ];
    if (fila.targetOfficial) enlaces.push({ title: "Fuente oficial del destino · SINALEVI", url: fila.targetOfficial });
    if (estadoDestino.fuente) enlaces.push(estadoDestino.fuente);
    if (contexto) enlaces.push(...contexto.sources);
    const unicos = [...new Map(enlaces.map((fuente) => [fuente.url, fuente])).values()];
    const revisada = state.revisadas.has(claveRevision(fila.id));
    const diagnostico = fila.derogacionExpresa ? diagnosticos.derogacion
      : coberturaPendiente[fila.faltaCobertura]?.[1] ?? diagnosticos[fila.resultado];
    panel.innerHTML = cabecera +
      '<div class="ruta"><strong>' + html(origen.label) + '</strong><span aria-hidden="true">→</span>' + html(fila.targetLabel) + '</div>' +
      estadoChip(etiquetaFila(fila)) +
      '<p class="diagnostico">' + html(diagnostico) + '</p>' +
      '<div class="evidencia-texto"><h3>Fragmento de origen</h3>' + fragmento(menciones[0]) + otras +
      '<p class="ayuda">' + html(modoCita + "." + inciso) + '</p></div>' +
      contextoHtml + alcance + textoDestino + fila.fechas.map((f) => evidenciaFecha(f, fila)).join("") +
      '<ul class="referencias">' + unicos.map((f) => '<li>' + enlace(f.title, f.url) + '</li>').join("") + '</ul>' +
      '<div class="revision"><p><strong>' + (revisada ? "Marcada como revisada" : "Revisión local pendiente") + '</strong>' +
      '<span class="ayuda-accion" id="ayuda-revision">' +
      (revisada ? "Devuelve la cita a revisión pendiente." : "Guarda una marca de revisión para esta cita y fecha en el navegador.") + '</span></p>' +
      '<button type="button" id="revision" class="boton secundario" aria-describedby="ayuda-revision">' +
      (revisada ? "Reabrir" : "Marcar revisada") + '</button></div>';
  }

  function renderResultados(mostrarElegida = false) {
    const terminos = aplanar($("busqueda").value).trim().split(/\s+/).filter(Boolean);
    const norma = $("filtro-origen").value;
    const filas = state.resultados.filter((f) => {
      if (norma && f.origen.norma.id !== norma) return false;
      if (state.filtro !== "todas" && motor.grupo(f) !== state.filtro) return false;
      const texto = aplanar([f.origen.label, f.origen.title, f.origen.norma.title, f.targetLabel,
        f.destino?.title, f.destino?.norma.title, etiquetas[etiquetaFila(f)]].join(" "));
      const numeros = new Set(texto.match(/\d+/g));
      return terminos.every((t) => /^\d+$/.test(t) ? numeros.has(t) : texto.includes(t));
    });
    if (mostrarElegida) {
      const posicion = filas.findIndex((f) => f.id === state.elegida);
      if (posicion >= 0) state.paginas.remisiones = Math.floor(posicion / tamPagina) + 1;
    }
    const { visibles, inicio, fin } = paginar("remisiones", filas);
    if (!visibles.some((f) => f.id === state.elegida)) state.elegida = visibles[0]?.id ?? null;
    $("conteo").textContent = filas.length > tamPagina ? inicio + "–" + fin + " de " + filas.length + " remisiones" :
      filas.length + " de " + state.resultados.length + " remisiones";
    $("filas").innerHTML = visibles.map((f) => {
      const seleccion = f.id === state.elegida;
      const revisada = state.revisadas.has(claveRevision(f.id));
      return '<tr' + (seleccion ? ' class="seleccionada"' : '') + '><td>' +
        '<button type="button" class="enlace-fila" data-fila="' + html(f.id) + '" aria-label="' +
        html("Evidencia de " + f.origen.label + " a " + f.targetLabel) +
        '" aria-controls="evidencia" aria-pressed="' + seleccion + '">' + html(f.origen.label) + '</button>' +
        '<span class="meta-fila">' + html(f.origen.title) + '</span></td>' +
        '<td class="resultado-destino">' + html(f.targetLabel) + '</td><td>' + estadoChip(etiquetaFila(f)) +
        (revisada ? '<span class="meta-fila">Revisada</span>' : '') + '</td></tr>';
    }).join("");
    $("sin-resultados").hidden = filas.length > 0;
    const coberturaCompleta = state.filtro === "sin-cobertura" && state.resultados.length > 0 &&
      state.resultados.every((f) => !f.faltaCobertura);
    $("sin-resultados").textContent = coberturaCompleta ? "Todas las remisiones detectadas en esta consulta tienen un destino documentado."
      : state.resultados.length ? "Sin coincidencias con la búsqueda y el filtro actual."
        : "La muestra registra cero remisiones de orígenes vigentes en esta fecha.";
    renderEvidencia(visibles.find((f) => f.id === state.elegida));
  }

  function renderSimulacion() {
    const modelo = modeloPara(state.fecha);
    const opciones = motor.objetivos(modelo, state.fecha);
    if (!opciones.some((d) => d.key === state.objetivo)) state.objetivo = opciones[0]?.key ?? "";
    const norma = modelo.direcciones.get(state.objetivo)?.norma.id;
    $("objetivo-norma").innerHTML = opciones.filter((d) => !d.article)
      .map((d) => '<option value="' + html(d.key) + '">' + html(d.label) + '</option>').join("");
    $("objetivo-norma").value = norma ?? "";
    $("objetivo-norma").disabled = !opciones.length;
    $("objetivo").innerHTML = opciones.filter((d) => d.norma.id === norma)
      .map((d) => '<option value="' + html(d.key) + '">' +
        html(d.article ? d.article.n + " · " + d.title : "Norma completa") + '</option>').join("");
    $("objetivo").value = state.objetivo;
    $("objetivo").disabled = !opciones.length;
    const escenario = state.objetivo ? motor.simular(modelo, state.fecha, state.objetivo, state.resultados) : null;
    const pagina = paginar("impacto", escenario?.impactadas ?? []);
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
      $("filas-impacto").innerHTML = pagina.visibles.map((f) => '<tr><td>' +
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

  function cambiarFecha(fecha, mostrarElegida = false) {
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
    $("descripcion-fecha").textContent = fecha === corpus.cutoff
      ? "Consulta ampliada de la Ley 9986, su reglamento y los destinos relacionados."
      : hito?.note ?? "Consulta en el intervalo documental de la muestra histórica.";
    botones($("hitos"), "data-date", fecha);
    const modelo = modeloPara(fecha);
    state.resultados = modelo === modeloAmpliado ? [...resultadosCorte] : motor.auditar(modeloHistorico, fecha);
    state.resultados.sort((a, b) => prioridad[motor.grupo(a)] - prioridad[motor.grupo(b)]);
    state.paginas.remisiones = 1;
    state.paginas.impacto = 1;
    const filtro = $("filtro-origen").value;
    const opciones = new Map(state.resultados.map((fila) => [fila.origen.norma.id, fila.origen.norma.label]));
    $("filtro-origen").innerHTML = '<option value="">Todos los orígenes</option>' +
      [...opciones].map(([id, label]) => '<option value="' + html(id) + '">' + html(label) + '</option>').join("");
    $("filtro-origen").value = opciones.has(filtro) ? filtro : "";
    renderMetricas();
    actualizarCobertura(modelo);
    renderResultados(mostrarElegida);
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
    $("filtro-origen").value = "";
    cambiarVista("auditoria");
    cambiarFecha(fecha, true);
    $("titulo-evidencia").focus();
  }

  function exportar() {
    const modelo = modeloPara(state.fecha);
    const escenario = state.pagina === "simulacion" && state.objetivo
      ? motor.simular(modelo, state.fecha, state.objetivo, state.resultados) : null;
    const evidencia = (f) => ({
      id: f.id, origen: f.origen.label, destinoCitado: f.targetLabel, resultado: f.resultado,
      tipoVinculo: f.derogacionExpresa ? "derogacion-expresa" : "remision",
      estadoDocumentalDestino: f.estadoDestino.estado, causaSinCobertura: f.faltaCobertura,
      versionOrigenDesde: f.version.observada ? null : f.version.from,
      textoOrigenObservadoAlCorte: f.version.observada ? f.version.from : null,
      fechasCitadas: f.fechas, contexto: f.contexto ?? null,
      menciones: f.menciones.map((m) => ({ cita: m.evidencia, fragmento: m.fragmento, modo: m.modo, inciso: m.inciso })),
      fuentes: { versionOrigen: f.version.source, oficialOrigen: f.origen.norma.official,
        oficialDestino: f.targetOfficial, estadoDestino: f.estadoDestino.fuente },
      marcadaRevisada: state.revisadas.has(claveRevision(f.id))
    });
    const payload = { muestra: modelo.corpus.id, fechaConsulta: state.fecha, corteDocumental: corpus.cutoff,
      cobertura: motor.cobertura(modelo, state.fecha, state.resultados),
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

  const { normas, articulosIndexados, origenes, resueltas } = motor.cobertura(modeloAmpliado, corpus.cutoff, resultadosCorte);
  const alcance = normas + " normas · " + articulosIndexados + " artículos indexados";
  $("alcance-breve").textContent = alcance;
  $("alcance-metodo").textContent = alcance + " · Corte " + fechaLegible(corpus.cutoff);
  $("avance-metodo").textContent = "El corte ampliado examina " + origenes + " artículos de origen y documenta el estado del destino en " +
    resueltas + " de " + resultadosCorte.length + " remisiones.";
  $("fecha").min = corpus.from;
  $("fecha").max = corpus.cutoff;
  $("hitos").innerHTML = corpus.hitos.map((h) =>
    '<button type="button" class="hito" data-date="' + html(h.date) + '" aria-pressed="false"><span>' +
    html(fechaLegible(h.date)) + '</span><strong>' + html(h.date === corpus.cutoff ? "Corte ampliado" : h.label) + '</strong></button>').join("");
  $("metricas").innerHTML = metricas.map(([id, titulo]) => '<button type="button" class="metrica panel" data-filter="' +
    id + '" aria-pressed="false"><span class="metrica-label">' + html(titulo) + '</span><strong>0</strong></button>').join("");
  $("normas").innerHTML = modeloAmpliado.corpus.normas.map((n) => {
    const detalle = n.articles.length > 8 ? n.articles.length + " artículos indexados"
      : n.articles.length ? "Artículos indexados " + n.articles.map((a) => a.n).join(", ") : "Referencia a la norma";
    return '<li><div><strong>' + html(n.label + " · " + n.title) + '</strong><p>' + html(detalle) +
      '</p></div><div>' + enlace("SINALEVI", n.official) +
      (n.consolidated ? enlace(n.consolidated.title, n.consolidated.url) : "") + '</div></li>';
  }).join("");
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
  function aplicarFiltros() {
    state.paginas.remisiones = 1;
    renderResultados();
  }
  $("metricas").addEventListener("click", (e) => {
    const boton = e.target.closest("[data-filter]");
    if (!boton) return;
    state.filtro = boton.dataset.filter;
    renderMetricas();
    aplicarFiltros();
  });
  $("busqueda").addEventListener("input", aplicarFiltros);
  $("filtro-origen").addEventListener("change", aplicarFiltros);
  for (const [tipo, actualizar] of [["remisiones", renderResultados], ["impacto", renderSimulacion]]) {
    $(tipo + "-anterior").addEventListener("click", () => {
      state.paginas[tipo]--;
      actualizar();
    });
    $(tipo + "-siguiente").addEventListener("click", () => {
      state.paginas[tipo]++;
      actualizar();
    });
  }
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
    const key = claveRevision(state.elegida);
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
  function seleccionarObjetivo(e) {
    state.objetivo = e.target.value;
    state.paginas.impacto = 1;
    renderSimulacion();
  }
  $("objetivo").addEventListener("change", seleccionarObjetivo);
  $("objetivo-norma").addEventListener("change", seleccionarObjetivo);
  $("filas-impacto").addEventListener("click", (e) => {
    const boton = e.target.closest("[data-inspeccionar]");
    if (boton) abrirRemision(boton.dataset.inspeccionar, state.fecha);
  });
  $("exportar").addEventListener("click", exportar);
  renderGuia();
  cambiarFecha(state.fecha);
})();
