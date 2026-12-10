"use strict";

const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { join } = require("node:path");
const corpus = require("./datos.js");
const indice = require("./datos-ampliados.js");
const motor = require("./motor.js");
const modelo = motor.preparar(corpus);
const consulta = (dia) => new Map(motor.auditar(modelo, dia).map((f) => [f.id, f]));

const supletoriedad = "ley-8660:20>ley-7494";
const umbrales = "ley-8660:22>ley-7494:27";
assert.equal(consulta("2022-11-30").get(supletoriedad).resultado, "vigente");
assert.equal(consulta("2022-12-01").has(supletoriedad), false);
assert.equal(consulta("2024-08-06").has(supletoriedad), false);
assert.equal(consulta("2024-08-07").get(supletoriedad).resultado, "reconducida");
assert.equal(consulta("2024-08-07").get(umbrales).resultado, "derogado");
assert.equal(consulta("2025-02-25").get(umbrales).resultado, "derogado");
assert.equal(consulta("2025-02-26").get(umbrales).resultado, "excepcion");
assert.equal(consulta("2025-02-26").get(umbrales).menciones.length, 3);
assert.equal(consulta(corpus.cutoff).get(supletoriedad).fechas[0].estado, "otra-fecha");
assert.equal(consulta(corpus.cutoff).get(supletoriedad).fechas[0].otra, "entrada en vigor");

const remisionAnterior = "decreto-43808:140>ley-9986:112";
const reglamentoAnterior = "decreto-43808:140>decreto-43808:292";
const actoFinal = "decreto-43808:140>ley-9986:51";
assert.equal(consulta("2026-04-08").has(remisionAnterior), true, "La fecha del decreto no activa su reforma");
assert.equal(consulta("2026-05-25").has(reglamentoAnterior), true);
assert.equal(consulta("2026-05-25").get(actoFinal).menciones.length, 1);
assert.equal(consulta("2026-05-26").has(remisionAnterior), false);
assert.equal(consulta("2026-05-26").has(reglamentoAnterior), false);
assert.equal(consulta("2026-05-26").get(actoFinal).menciones.length, 2);
const corte = consulta(corpus.cutoff);
assert.equal(corte.size, 9);
for (const articulo of [99, 100]) {
  assert.equal(corte.get("ley-9986:128>ley-6227:" + articulo).resultado, "sin-cobertura");
}
assert.equal(consulta("2025-04-07").get("ley-9986:128>ley-6227:99").version.from, "2022-12-01");
assert.equal(consulta("2025-04-08").get("ley-9986:128>ley-6227:99").version.from, "2025-04-08");
assert.equal(corte.get("ley-9986:128>ley-6227:99").version.from, "2025-04-18");
assert.equal(corte.get("ley-9986:1>ley-9986:128").menciones[0].inciso, "d");
assert.equal(corte.get("decreto-43808:1>ley-9986:1").menciones[0].modo, "numerica");
assert.equal(motor.fechaValida("2024-02-29"), true);
assert.equal(motor.fechaValida("2025-02-29"), false);
assert.throws(() => consulta("2026-10-14"), RangeError);
assert.throws(() => consulta("2026-09-31"), RangeError);
assert.throws(() => motor.simular(modelo, corpus.cutoff, "ley-7494"), RangeError);

const articulo = motor.simular(modelo, corpus.cutoff, "ley-9986:1");
assert.deepEqual(articulo.impactadas.map((f) => f.id), [
  "ley-9986:128>ley-9986:1", "decreto-43808:1>ley-9986:1"
]);
assert.equal(articulo.excluidas.length, 2);
const ley = motor.simular(modelo, corpus.cutoff, "ley-9986");
assert.deepEqual(ley.impactadas.map((f) => f.id), [
  supletoriedad, "decreto-43808:1>ley-9986:1", actoFinal
]);
assert.equal(ley.excluidas.length, 5);
console.log("Casos documentales, límites temporales y simulaciones verificados.");

const ampliado = motor.preparar(motor.ampliar(corpus, indice));
const remisiones = motor.auditar(ampliado, corpus.cutoff);
const porId = new Map(remisiones.map((f) => [f.id, f]));
assert.equal(remisiones.length, 358);
assert.deepEqual(motor.cobertura(ampliado, corpus.cutoff, remisiones), {
  normas: 35, articulosIndexados: 492, origenes: 456, resueltas: 358,
  faltantes: { norma: 0, articulo: 0, estado: 0 }
});
assert.throws(() => motor.auditar(ampliado, "2026-10-12"), RangeError);
assert.equal(porId.get(supletoriedad).resultado, "reconducida");
assert.equal(porId.get(umbrales).resultado, "excepcion");
for (const n of [99, 100]) {
  const fila = porId.get("ley-9986:128>ley-6227:" + n);
  assert.equal(fila.resultado, "vigente");
  assert.match(fila.estadoDestino.fuente.url, /LawCodex\/cr\/blob\/.+ley-6227-id13231\.md#L\d+$/);
}
assert.equal(porId.get("ley-9986:128>ley-9986:22 bis").resultado, "vigente");
assert.equal(porId.get("decreto-43808:18>ley-7558:48").resultado, "vigente");
const pendientesIncorporadas = [
  "ley-9986:19>ley-8454", "ley-9986:28>ley-9416:5", "ley-9986:28>ley-4755:117",
  "ley-9986:68>ley-8653:18", "decreto-43808:17>ley-8292", "decreto-43808:17>ley-8508",
  "decreto-43808:17>ley-9342", "decreto-43808:37>ley-8687", "decreto-43808:58>ley-8279",
  "decreto-43808:76>ley-6054", "decreto-43808:77>ley-9576", "decreto-43808:78>decreto-43305",
  "decreto-43808:168>ley-8653:18", "decreto-43808:186>ley-8114:6",
  "decreto-43808:224>ley-7732", "decreto-43808:288>ley-9699:11",
  "decreto-43808:306>ley-7337", "decreto-43808:327>decreto-33411"
];
for (const id of pendientesIncorporadas) {
  const fila = porId.get(id);
  assert.ok(fila && !fila.faltaCobertura && fila.estadoDestino.fuente?.url, "Falta evidencia para " + id);
}
const beneficiarios = porId.get("ley-9986:28>ley-9416:5");
assert.match(beneficiarios.estadoDestino.version.excerpts.join(" "), /beneficiarios finales/);
const calidad = porId.get("decreto-43808:58>ley-8279");
assert.equal(calidad.resultado, "derogado");
assert.equal(calidad.derogacionExpresa, false);
assert.match(calidad.estadoDestino.fuente.title, /10473/);
const derogatoria = porId.get("decreto-43808:327>decreto-33411");
assert.equal(derogatoria.resultado, "derogado");
assert.equal(derogatoria.derogacionExpresa, true);
assert.equal(porId.has("decreto-43808:168>ley-8653"), false, "El número de ley es parte de la cita de su artículo");
assert.equal(porId.has("decreto-43808:247>ley-7428"), false, "Una cita con nombre y número no debe contarse dos veces");
assert.equal(porId.get("ley-9986:37>ley-10524:4"), undefined, "Una nota editorial no se audita como remisión");
assert.equal(ampliado.direcciones.get("decreto-43808:69").article.versions[0].status, "derogado");
assert.equal(remisiones.some((f) => ["ley-9986:134", "ley-9986:135", "decreto-43808:69"].includes(f.origen.key)), false);
assert.deepEqual(motor.simular(ampliado, corpus.cutoff, "ley-9986:1", remisiones).impactadas.map((f) => f.id), [
  "ley-9986:36>ley-9986:1", "ley-9986:128>ley-9986:1",
  "decreto-43808:1>ley-9986:1", "decreto-43808:25>ley-9986:1"
]);
console.log("Destinos incorporados, derogatorias documentadas y remisiones agrupadas verificados.");

if (process.argv.includes("--solo-js")) process.exit(0);

const esperados = [];
for (const estado of ["vigente", "derogado", "sin-vigencia", "sin-datos"]) {
  for (const contexto of ["ninguno", "excepcion", "reconduccion"]) {
    esperados.push(motor.clasificar(estado, contexto));
  }
}
for (const dia of ["2022-11-30", "2022-12-01", "2024-08-06", "2024-08-07", "2025-02-25", "2025-02-26"]) {
  esperados.push(motor.enIntervalo(dia, "2022-12-01", "2024-08-07"));
  esperados.push(motor.enIntervalo(dia, "2024-08-07", null));
}
for (const origenRetirado of [false, true]) {
  for (const coincide of [false, true]) {
    for (const confirmado of [false, true]) {
      esperados.push(motor.afectaDirectamente(origenRetirado, coincide, confirmado));
    }
  }
}
for (const posible of [false, true]) {
  for (const conocida of [false, true]) {
    for (const coincide of [false, true]) {
      for (const otraOficial of [false, true]) {
        esperados.push(motor.compararFecha(posible, conocida, coincide, otraOficial));
      }
    }
  }
}
const lean = spawnSync(process.env.LEAN_EXE || "lean", ["--run", join(__dirname, "Auditoria.lean")], {
  encoding: "utf-8",
  windowsHide: true
});
if (lean.error) throw lean.error;
assert.equal(lean.status, 0, (lean.stdout || "") + (lean.stderr || ""));
assert.deepEqual(lean.stdout.trim().split(/\r?\n/), esperados.map(String));
console.log("Lean 4 compilado y " + esperados.length + " salidas cotejadas con el motor del navegador.");
