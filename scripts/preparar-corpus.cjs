"use strict";

const { readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const base = require("../datos.js");
const motor = require("../motor.js");

const corte = base.cutoff;
const lawcodex = "https://github.com/LawCodex/cr/blob/dc0af49d5bd51fb01977673546d69119b2d54400/";
const lexifina = "https://github.com/lexifina/costa-rica-law";
const [dirLey, dirReglamento, dirLawCodex] = process.argv.slice(2);
if (!dirLey || !dirReglamento || !dirLawCodex) {
  throw new Error("Indique las carpetas de la Ley 9986 de Lexifina, el Decreto 43808 de Lexifina y los Markdown de LawCodex.");
}

const sufijos = "bis|ter|qu[aá]ter|quinquies|sexies|septies|octies|nonies|decies";
const numero = String.raw`(\d{1,4}(?:[ -]+(?:` + sufijos + String.raw`)\b)?)(?:\.?[º°])?`;
const archivoArticulo = new RegExp("^articulo-" + numero + "\\.md$", "iu");
const encabezadoLex = new RegExp("^\\s*Art[íi]culo\\s+" + numero + "(?!\\d)\\s*[.\\-–—]*\\s*", "iu");
const encabezadoLaw = new RegExp("^#{4,6}\\s+Art[íi]culo\\s+" + numero + "(?!\\d)\\s*[.\\-–—]*\\s*", "iu");
const notaEditorial = /^\s*(?:\(\*\)\s*)?\(+\*?\s*(?:así\s+(?:reformad|adicionad|corregid|modificad|interpretad|renumerad)|nota\s+(?:de\s+|del\s+)|mediante\s+(?:resoluci[oó]n|sentencia)|eliminad[oa]\s+(?:este|esta)|v[eé]ase\s|ver\s+la\s+nota)/iu;
const seccion = /^(?:#+|(?:CAP[IÍ]TULO|T[IÍ]TULO|SECCI[OÓ]N|TRANSITORIO)\s+[IVXLCDM]+(?:\s|$))/u;
const retiro = /^(?:(?:[^()]{0,180}\s+)?\(+\s*)?(derogad[oa]|anulad[oa])(?=\s+(?:por|mediante)|[.)]|\s*$)/iu;

function texto(ruta) {
  return readFileSync(ruta, "utf-8").replace(/^\uFEFF/, "").split(/\r?\n/);
}

function separar(lineas, estadoNorma) {
  const parrafos = lineas.map((linea) => linea.trim()).filter((linea) => linea && !seccion.test(linea));
  const primero = parrafos[0] || "";
  const marcador = primero.match(retiro);
  const estado = estadoNorma === "derogado" ? "derogado" : marcador
    ? (marcador[1].toLowerCase().startsWith("derog") ? "derogado" : "sin-datos")
    : parrafos.length ? "vigente" : "sin-datos";
  const fragmentos = estado === "vigente"
    ? parrafos.filter((linea) => !notaEditorial.test(linea) && !/^\(+\s*(?:derogad|anulad)/iu.test(linea))
    : [];
  return { estado, fragmentos };
}

function porArticulo({ id, numeroNorma, carpeta, ruta, commit, soloIndice = [] }) {
  const original = base.normas.find((n) => n.id === id);
  const archivos = texto(join(carpeta, "index.txt")).filter((nombre) => archivoArticulo.test(nombre));
  const url = lexifina + "/blob/" + commit + "/" + ruta + "/";
  const articulos = archivos.map((nombre) => {
    const n = motor.normalizarArticulo(nombre.match(archivoArticulo)[1]);
    const lineas = texto(join(carpeta, nombre));
    const i = lineas.findIndex((linea) => {
      const match = linea.match(encabezadoLex);
      return match && motor.normalizarArticulo(match[1]) === n;
    });
    if (i < 0) throw new Error("Encabezado ausente en " + id + "/" + nombre);
    const encabezado = lineas[i].replace(encabezadoLex, "").trim();
    const { estado, fragmentos } = separar([encabezado, ...lineas.slice(i + 1)], "vigente");
    const title = encabezado.match(/^[^.!?()]{4,125}(?=[.!?()])/u)?.[0]?.trim() ||
      (encabezado.length < 95 && !encabezado.startsWith("(") ? encabezado : "");
    const auditar = !soloIndice.includes(n);
    return {
      n, title, status: estado,
      source: { title: "Texto al corte · Lexifina", url: url + nombre },
      excerpts: auditar ? fragmentos : [], ...(!auditar ? { auditar: false } : {})
    };
  });
  if (new Set(articulos.map((a) => a.n)).size !== articulos.length) {
    throw new Error("Artículos repetidos en el índice de " + id);
  }
  return {
    id, label: original.label, number: numeroNorma, type: original.type,
    title: original.title, official: original.official,
    consolidated: original.consolidated ?? { title: "Versión archivada · Lexifina", url: url + "index.txt" },
    origen: true, articulos
  };
}

function leyComplementaria(ruta) {
  const lineas = texto(join(dirLawCodex, ruta.split("/").at(-1)));
  const finMetadatos = lineas.indexOf("---", 1);
  const metadatos = Object.fromEntries(lineas.slice(1, finMetadatos).map((l) => {
    const i = l.indexOf(":");
    return [l.slice(0, i), l.slice(i + 1).trim().replace(/^['"]|['"]$/g, "")];
  }));
  if (!["in_force", "repealed"].includes(metadatos.status) || metadatos.retrieved !== corte ||
      !metadatos.source?.startsWith("https://sinalevi.go.cr/")) {
    throw new Error("Metadatos inesperados en " + ruta);
  }
  const numeroNorma = ruta.match(/ley-(\d+)-id/)[1];
  const id = "ley-" + numeroNorma;
  const previa = base.normas.find((n) => n.id === id);
  const title = metadatos.title.split(" — ").at(-1);
  const estadoCorte = metadatos.status === "repealed" ? "derogado" : "vigente";
  const source = { title: "Texto consolidado · LawCodex", url: lawcodex + "leyes/" + ruta };
  const encabezados = lineas.flatMap((linea, i) => {
    const match = linea.match(encabezadoLaw);
    return match ? [{ i, n: motor.normalizarArticulo(match[1]) }] : [];
  });
  const repeticiones = new Map();
  for (const { n } of encabezados) repeticiones.set(n, (repeticiones.get(n) || 0) + 1);
  const articulos = encabezados.flatMap(({ n, i }, pos) => {
    if (repeticiones.get(n) > 1) return [];
    const siguiente = encabezados[pos + 1]?.i ?? lineas.length;
    const encabezado = lineas[i].replace(encabezadoLaw, "").trim();
    const { estado } = separar([encabezado, ...lineas.slice(i + 1, siguiente)], estadoCorte);
    return [{
      n, title: encabezado && encabezado.length < 95 ? encabezado : "",
      status: estado, source: { ...source, url: source.url + "#L" + (i + 1) }, excerpts: []
    }];
  });
  return {
    id, label: "Ley " + numeroNorma, number: numeroNorma, type: "ley", title,
    aliases: previa?.aliases ?? [title], enacted: metadatos.date, estadoCorte,
    official: previa?.official ?? metadatos.source, consolidated: source, origen: false, articulos
  };
}

const indice = {
  id: "contratacion-cr-ampliada-2026-10-13",
  corte,
  normas: [
    porArticulo({
      id: "ley-9986", numeroNorma: "9986", carpeta: dirLey, ruta: "leyes/2021/9986",
      commit: "37fe512063876fbbdb45eba28cfef111df7eed04", soloIndice: ["134", "135"]
    }),
    porArticulo({
      id: "decreto-43808", numeroNorma: "43808", carpeta: dirReglamento, ruta: "decretos-ejecutivos/2022/43808",
      commit: "0f8c7a2c5b2df116e287b6318ad704f7ad7bbde4"
    }),
    ...[
      "1964/ley-3284-id6239.md", "1978/ley-6227-id13231.md", "1983/ley-6914-id1933.md",
      "1994/ley-7428-id21629.md", "1994/ley-7472-id26481.md", "1995/ley-7494-id24284.md",
      "1995/ley-7527-id23655.md", "1995/ley-7558-id40928.md", "2001/ley-8131-id47258.md",
      "2002/ley-8262-id48533.md", "2004/ley-8422-id53738.md", "2005/ley-8488-id56178.md",
      "2008/ley-8634-id63047.md", "2008/ley-8660-id63786.md", "2009/ley-8720-id65274.md",
      "2019/ley-9736-id90054.md"
    ].map(leyComplementaria)
  ]
};

const modeloPrevio = motor.preparar(motor.ampliar(base, indice));
const destinos = new Set(motor.auditar(modeloPrevio, corte).map((fila) => fila.targetKey));
indice.normas = indice.normas.filter((n) => n.origen || destinos.has(n.id) ||
  n.articulos.some((a) => destinos.has(n.id + ":" + a.n)));
for (const norma of indice.normas) {
  if (!norma.origen) norma.articulos = norma.articulos.filter((a) => destinos.has(norma.id + ":" + a.n));
}

const contenido = "/* Generado con scripts/preparar-corpus.cjs para el corte documental indicado. */\n" +
  "(function () {\n  \"use strict\";\n  const datos = " + JSON.stringify(indice, null, 2) + ";\n" +
  "  if (typeof module === \"object\" && module.exports) module.exports = datos;\n" +
  "  else globalThis.indiceAmpliado = datos;\n})();\n";
writeFileSync(join(__dirname, "..", "datos-ampliados.js"), contenido, "utf-8");

const modelo = motor.preparar(motor.ampliar(base, indice));
const resultados = motor.auditar(modelo, corte);
console.log(JSON.stringify({ remisiones: resultados.length, ...motor.cobertura(modelo, corte, resultados) }));
