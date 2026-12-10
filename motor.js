(function () {
  "use strict";

  const articulo = String.raw`\bartículos?\s+(\d{1,4}(?:(?:,\s*|\s+y\s+)\d{1,4})*)(?:\s*,?\s*inciso\s+([a-zñ])\))?\s+`;
  const ley = String.raw`\bLey(?:\s+\p{L}+(?:\s+\p{L}+){0,11},)?\s+(?:n(?:úm(?:ero)?\.?|o\.?|\.?\s*[º°])\s*)?(\d{1,6})(?!\d)`;
  const local = String.raw`(?:de\s+(?:esta|la presente)\s+ley|del\s+presente\s+reglamento|de\s+este\s+reglamento)`;
  const meses = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" ");
  const fechaAdjunta = /^\s*,?\s*(?:,\s*\p{L}+(?:\s+\p{L}+){0,12}(?=,))?\s*,?\s+de\s+(\d{1,2})[°º]?\s+de\s+(\p{L}+)\s+de\s+(\d{4})\b/iu;

  function fechaValida(fecha) {
    if (typeof fecha !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(fecha)) return false;
    const dia = new Date(fecha + "T00:00:00.000Z");
    return Number.isFinite(dia.valueOf()) && dia.toISOString().slice(0, 10) === fecha;
  }

  function fechaCitada(texto) {
    const match = texto.match(fechaAdjunta);
    if (!match) return null;
    const mes = match[2].toLowerCase().replace("setiembre", "septiembre");
    if (!meses.includes(mes)) return null;
    const iso = [match[3], String(meses.indexOf(mes) + 1).padStart(2, "0"), match[1].padStart(2, "0")].join("-");
    return { iso, literal: match[1] + " de " + match[2] + " de " + match[3], possible: fechaValida(iso) };
  }

  function extraer(fragmento, origen, alias) {
    const menciones = [];
    const segmentos = [];
    const lista = (numeros) => numeros.match(/\d+/g);
    function registrar(inicio, evidencia, norma, articulos, modo, inciso = null, fecha = null) {
      segmentos.push({ start: inicio, end: inicio + evidencia.length });
      for (const numero of articulos) {
        menciones.push({ norma, numero, modo, inciso, fecha, inicio, evidencia, fragmento });
      }
    }
    const ocupado = (indice) => segmentos.some((s) => s.start <= indice && indice < s.end);

    for (const match of fragmento.matchAll(new RegExp(articulo + "de\\s+la\\s+" + ley, "giu"))) {
      const despues = fragmento.slice(match.index + match[0].length);
      registrar(match.index, match[0], "ley-" + match[3], lista(match[1]), "numerica", match[2], fechaCitada(despues));
    }
    for (const match of fragmento.matchAll(new RegExp(articulo + local, "giu"))) {
      registrar(match.index, match[0], origen, lista(match[1]), "interna", match[2]);
    }
    for (const { pattern, id } of alias) {
      for (const match of fragmento.matchAll(pattern)) {
        if (ocupado(match.index)) continue;
        registrar(match.index, match[0], id, lista(match[1]), "denominacion", match[2]);
        // Un artículo numérico coordinado puede tener un instrumento distinto.
        const coordinado = fragmento.slice(match.index + match[0].length)
          .match(/^\s+y\s+(\d{1,4})\s+del\s+presente\s+reglamento\b/iu);
        if (coordinado) {
          registrar(match.index + match[0].length + coordinado[0].indexOf(coordinado[1]),
            coordinado[0].slice(coordinado[0].indexOf(coordinado[1])), origen, [coordinado[1]], "interna");
        }
      }
    }
    for (const match of fragmento.matchAll(new RegExp(ley, "giu"))) {
      if (ocupado(match.index)) continue;
      const despues = fragmento.slice(match.index + match[0].length);
      registrar(match.index, match[0], "ley-" + match[1], [null], "numerica", null, fechaCitada(despues));
    }
    return menciones.sort((a, b) => a.inicio - b.inicio);
  }

  function clasificar(estado, contexto) {
    if (estado === "sin-datos") return "sin-cobertura";
    if (estado === "derogado" && contexto === "excepcion") return "excepcion";
    if (estado === "derogado" && contexto === "reconduccion") return "reconducida";
    return estado;
  }

  function compararFecha(posible, conocida, coincide, otraOficial) {
    if (!posible) return "imposible";
    if (!conocida) return "sin-datos";
    if (coincide) return "coincide";
    if (otraOficial) return "otra-fecha";
    return "discordante";
  }

  function enIntervalo(fecha, desde, hasta) {
    return desde <= fecha && (hasta === null || fecha < hasta);
  }

  function afectaDirectamente(origenRetirado, coincide, destinoConfirmado) {
    return !origenRetirado && coincide && destinoConfirmado;
  }

  function preparar(corpus) {
    const normas = new Map(corpus.normas.map((norma) => [norma.id, norma]));
    const direcciones = new Map();
    const alias = corpus.normas.flatMap((norma) => (norma.aliases || []).map((nombre) => ({
      id: norma.id,
      pattern: new RegExp(articulo + "de\\s+la\\s+" + nombre.replace(/[.*+?^$\{\}()|[\]\\]/g, "\\$&") + "(?=[\\s,.;:)]|$)", "giu")
    })));
    const referencias = new Map();
    for (const norma of normas.values()) {
      direcciones.set(norma.id, { key: norma.id, norma, article: null, label: norma.label, title: norma.title });
      for (const article of norma.articles) {
        const key = norma.id + ":" + article.n;
        direcciones.set(key, { key, norma, article, label: norma.label + " · art. " + article.n, title: article.title });
        for (const version of article.versions) {
          referencias.set(version, version.excerpts.flatMap((texto) => extraer(texto, norma.id, alias)));
        }
      }
    }
    return { corpus, normas, direcciones, referencias };
  }

  function situacion(direccion, fecha) {
    if (!direccion) return { estado: "sin-datos", version: null, fuente: null };
    const { norma, article } = direccion;
    if (fecha < norma.from) return { estado: "sin-vigencia", version: null, fuente: null };
    if (!article) {
      const estado = norma.repealed && fecha >= norma.repealed ? "derogado" : "vigente";
      return { estado, version: null, fuente: estado === "derogado" ? norma.repealEvidence : norma.consolidated };
    }
    const versions = article.versions;
    const version = versions.find((v, i) => enIntervalo(fecha, v.from, versions[i + 1]?.from ?? null));
    return {
      estado: version?.status ?? "sin-datos",
      version: version ?? null,
      fuente: version?.evidence ?? version?.source ?? null
    };
  }

  function auditar(modelo, fecha) {
    const { corpus, normas, direcciones, referencias } = modelo;
    if (!fechaValida(fecha) || fecha < corpus.from || fecha > corpus.cutoff) {
      throw new RangeError("La fecha debe estar dentro del intervalo de la muestra.");
    }
    const resultados = [];
    for (const origen of direcciones.values()) {
      if (!origen.article) continue;
      const { estado, version } = situacion(origen, fecha);
      if (estado !== "vigente") continue;
      const destinos = new Map();
      for (const m of referencias.get(version)) {
        const key = m.numero ? m.norma + ":" + m.numero : m.norma;
        if (!destinos.has(key)) destinos.set(key, []);
        destinos.get(key).push(m);
      }
      for (const [targetKey, menciones] of destinos) {
        const normaDestino = normas.get(menciones[0].norma);
        const destino = direcciones.get(targetKey);
        const estadoDestino = situacion(destino, fecha);
        const contexto = corpus.contextos.find((c) =>
          c.origin === origen.key && c.target === targetKey && enIntervalo(fecha, c.from, c.until ?? null));
        const resultado = clasificar(estadoDestino.estado, contexto?.type ?? "ninguno");
        const fechas = menciones.filter((m) => m.fecha).map(({ fecha: citada }) => ({
          ...citada,
          canonica: normaDestino?.enacted ?? null,
          otra: citada.iso === normaDestino?.from ? "entrada en vigor"
            : citada.iso === normaDestino?.published ? "publicación" : null,
          estado: compararFecha(citada.possible, Boolean(normaDestino?.enacted),
            citada.iso === normaDestino?.enacted,
            citada.iso === normaDestino?.published || citada.iso === normaDestino?.from)
        }));
        resultados.push({
          id: origen.key + ">" + targetKey, origen, version, targetKey, destino, estadoDestino,
          targetLabel: destino?.label ?? "Ley " + menciones[0].norma.slice(4) +
            (menciones[0].numero ? " · art. " + menciones[0].numero : ""),
          targetOfficial: normaDestino?.official ?? null, menciones, fechas, resultado, contexto
        });
      }
    }
    return resultados;
  }

  function revisarFecha(fila) {
    return fila.fechas.some((f) => f.estado === "discordante" || f.estado === "imposible");
  }

  function grupo(fila) {
    if (fila.resultado === "sin-cobertura") return "sin-cobertura";
    return fila.resultado === "vigente" && !revisarFecha(fila) ? "vigente" : "revisar";
  }

  function objetivos(modelo, fecha) {
    return [...modelo.direcciones.values()].filter((d) => situacion(d, fecha).estado === "vigente");
  }

  function simular(modelo, fecha, targetKey, resultados = auditar(modelo, fecha)) {
    const objetivo = modelo.direcciones.get(targetKey);
    if (situacion(objetivo, fecha).estado !== "vigente") {
      throw new RangeError("Seleccione un objetivo vigente en la muestra.");
    }
    const coincide = (key) => key === objetivo.key || (!objetivo.article && key.startsWith(objetivo.key + ":"));
    const impactadas = [];
    const excluidas = [];
    for (const fila of resultados) {
      if (coincide(fila.origen.key)) {
        excluidas.push(fila);
        continue;
      }
      const reconducida = fila.resultado === "reconducida";
      const efectiva = reconducida ? fila.contexto.replacement : fila.targetKey;
      const confirmada = fila.resultado === "vigente" || (reconducida &&
        situacion(modelo.direcciones.get(efectiva), fecha).estado === "vigente");
      if (afectaDirectamente(false, coincide(efectiva), confirmada)) impactadas.push(fila);
    }
    return { objetivo, impactadas, excluidas };
  }

  const motor = { auditar, clasificar, compararFecha, enIntervalo, fechaValida, grupo, objetivos, preparar, simular, afectaDirectamente };
  if (typeof module === "object" && module.exports) module.exports = motor;
  else globalThis.motorNormativo = motor;
})();
