(function () {
  "use strict";

  const lawcodexCommit = "dc0af49d5bd51fb01977673546d69119b2d54400";
  const inicio9986 = "b178bd6b4e11071795e4f5a312c9652de7a7135a";
  const fallo9986 = "5ba4cf7701d9d80a3bb98e26efd89cb17a077f05";
  const reforma10659 = "81415ec82b486a06a7ceeadcf5a8d08dd5c8dbf4";
  const reforma10654 = "6c0e4cff48243db7542dd3323d05758f3bd08f79";
  const inicio8660 = "e6b724ce6c740be0490d6d8012ab70773803877e";
  const fallo8660 = "37dd13f05eeb8a7075b0bbf2cae77be19714c3b0";
  const inicio43808 = "b56315a548c15fe35704f0972d368e5053a35845";
  const reforma43808 = "0f8c7a2c5b2df116e287b6318ad704f7ad7bbde4";

  const lawcodex = (path) => ({
    title: "Texto consolidado · LawCodex",
    url: `https://github.com/LawCodex/cr/blob/${lawcodexCommit}/leyes/${path}.md`
  });
  const lexifina = (commit, path, article) => ({
    title: "Versión archivada · Lexifina",
    url: `https://github.com/lexifina/costa-rica-law/blob/${commit}/${path}/articulo-${article}.md`
  });
  const ficha = (id, version) =>
    `https://sinalevi.go.cr/ResultadosNormativa/Informacion?param1=${id}&param2=${version}&param3=1`;
  const fallo2024 = {
    title: "Voto 2024-022483 · transcrito por la PGR",
    url: "https://www.pgrweb.go.cr/DOCS/DICTAMENES/1/P/D/2020-2029/2020-2024/2024/16F6B8.HTML"
  };
  const adicion2025 = {
    title: "Voto 2025-005944 · Sala Constitucional",
    url: "https://nexuspj.poder-judicial.go.cr/document/sen-1-0007-1277284"
  };
  const gaceta2026 = {
    title: "Decreto 45782 · publicación en La Gaceta",
    url: "https://www.hacienda.go.cr/docs/ALCANCENo62GACETANo95del26-05-2026DecretoEjecutivoNo45782H-MIDEPLAN-MICITT.pdf"
  };
  const reformaOficial = {
    title: "Fecha de vigencia · ficha SINALEVI del Decreto 45782",
    url: "https://sinalevi.go.cr/ResultadosNormativa/Informacion?param1=107160&param2=151215&param3=2"
  };
  const derogatoria = {
    title: "Ley 9986, art. 135 · texto original",
    url: lexifina(inicio9986, "leyes/2021/9986", 135).url
  };
  const ley7494Oficial = {
    title: "Ley 7494 · texto y nota de SINALEVI",
    url: "https://www.pgrweb.go.cr/DOCS/NORMAS/1/VIGENTE/L/1990-1999/1995-1999/1995/5EDC/155D97.HTML"
  };
  const ley9986Oficial = ficha(94469, 152662);
  const ley8660Oficial = ficha(63786, 142829);
  const reglamentoOficial = ficha(98344, 133694);

  const disposicion = (n, title, ...versions) => ({ n: String(n), title, versions });
  const version = (from, source, excerpts = [], details = {}) =>
    ({ from, status: "vigente", source, excerpts, ...details });
  const retirada = (from, source) =>
    version(from, source, [], { status: "derogado" });
  const ley9986 = (commit, article) => lexifina(commit, "leyes/2021/9986", article);
  const ley8660 = (commit, article) => lexifina(commit, "leyes/2008/8660", article);
  const reglamento = (commit, article) => lexifina(commit, "decretos-ejecutivos/2022/43808", article);

  const ambito9986 = [
    "La actividad contractual de los sujetos privados cuando administren o custodien fondos públicos o cuando sean receptores de beneficios patrimoniales gratuitos o sin contraprestación alguna provenientes de componentes de la Hacienda Pública, conforme al artículo 5 de la Ley N.º 7428, Ley Orgánica de la Contraloría General de la República de 4 de noviembre de 1994, deberán aplicar esta ley únicamente cuando la contratación supere el 50% del límite inferior del umbral fijado para la licitación menor del régimen ordinario.",
    "En los casos en que los sujetos privados no apliquen esta ley deberán respetar el régimen de prohibiciones, los principios constitucionales y legales de la contratación pública, y lo dispuesto en el artículo 128, inciso d) de esta ley."
  ];
  const remisionAmbito = "d) Emitir los lineamientos para los sujetos privados, conforme a lo previsto en el artículo 1 de esta ley, que serán de acatamiento obligatorio para ellos.";
  const autoridad9986 = [
    "c) Proponer directrices al Poder Ejecutivo, previa escucha de la opinión de los distintos actores, así como de la ciudadanía, conforme a lo establecido en los artículos 99 y 100 de la Ley 6227, Ley General de la Administración Pública, de 2 de mayo de 1978, al menos para lo siguiente:",
    remisionAmbito
  ];
  const supletoriedad8660 = [
    "La Ley de Contratación Administrativa, N.° 7494, de 1° de mayo de 1996, sus reformas, y su Reglamento se aplicarán de manera supletoria."
  ];
  const umbrales8660 = [
    "Si de la aplicación de este párrafo resultan límites inferiores a los establecidos en el artículo 27 de la Ley N.° 7494, Contratación administrativa, se utilizarán los indicados en dicha Ley.",
    "Se aplicará el procedimiento de licitación abreviada, para contratos cuya cuantía se ubique entre el monto para contratación directa señalado en el inciso a) del artículo 27 de la Ley N.° 7494, Contratación administrativa y la cuantía para la licitación pública, que resulte de la aplicación de la fórmula expresada en el párrafo anterior.",
    "El presupuesto de referencia es el que se debe aplicar al ICE, considerado individualmente, de conformidad con el artículo 27 de la Ley N.° 7494, Contratación administrativa, con sus ajustes vigentes."
  ];
  const nuevoActo = "Si la Administración revoca el acto originalmente dictado por acto motivado, dispondrá de un plazo máximo de diez días hábiles en la licitación mayor, máximo de cinco días hábiles en la licitación menor y máximo de tres días hábiles en la licitación reducida, para dictar un nuevo acto, conforme a lo previsto en el artículo 51 de la Ley General de Contratación Pública.";

  const datos = {
    id: "contratacion-cr-2026-10-13",
    from: "2022-11-30",
    cutoff: "2026-10-13",
    normas: [
      {
        id: "ley-8660", label: "Ley 8660", number: "8660", type: "ley",
        title: "Fortalecimiento y Modernización de las Entidades Públicas del Sector Telecomunicaciones",
        enacted: "2008-08-08", published: "2008-08-13", from: "2008-08-13",
        official: ley8660Oficial, consolidated: lawcodex("2008/ley-8660-id63786"),
        articles: [
          disposicion(20, "Regulación de la contratación",
            version("2008-08-13", ley8660(inicio8660, 20), supletoriedad8660),
            retirada("2022-12-01", derogatoria),
            version("2024-08-07", ley8660(fallo8660, 20), supletoriedad8660, { evidence: fallo2024 })),
          disposicion(22, "Procedimientos ordinarios de concurso",
            version("2008-08-13", ley8660(inicio8660, 22), umbrales8660),
            retirada("2022-12-01", derogatoria),
            version("2024-08-07", ley8660(fallo8660, 22), umbrales8660, { evidence: fallo2024 }))
        ]
      },
      {
        id: "ley-9986", label: "Ley 9986", number: "9986", type: "ley",
        title: "Ley General de Contratación Pública",
        aliases: ["Ley General de Contratación Pública", "Ley General de Contratación Públicas"],
        enacted: "2021-05-27", published: "2021-05-31", from: "2022-12-01",
        official: ley9986Oficial, consolidated: lawcodex("2021/ley-9986-id94469"),
        articles: [
          disposicion(1, "Ámbito de aplicación",
            version("2022-12-01", ley9986(inicio9986, 1), ambito9986),
            version("2024-08-28", ley9986(fallo9986, 1), ambito9986, {
              note: "La nota de SINALEVI recoge la declaratoria de inconstitucionalidad respecto de la aplicación de este artículo al ICE."
            })),
          disposicion(51, "Acto final del procedimiento",
            version("2022-12-01", ley9986(inicio9986, 51), [
              "Si transcurrido el plazo de seis meses, contado a partir del vencimiento de la prórroga, no se ha emitido el primer acto final, operará la caducidad del procedimiento."
            ])),
          disposicion(112, "Caducidad",
            version("2022-12-01", ley9986(inicio9986, 112), [
              "En materia de contratación pública aplicará la figura de la caducidad ante la inactividad de la Administración o del contratista, por un período que alcance seis meses, ya sea de forma continua o de la sumatoria de las suspensiones parciales e implicará la extinción del contrato en la etapa en que se encuentre."
            ])),
          disposicion(128, "Autoridad de Contratación Pública",
            version("2022-12-01", ley9986(inicio9986, 128), [
              "c) Proponer directrices al Poder Ejecutivo, previa escucha de la opinión de los distintos actores así como de la ciudadanía, conforme a lo establecido en los artículos 99 y 100 de la Ley 6227, Ley General de la Administración Pública, de 2 de mayo de 1978, al menos para lo siguiente:",
              remisionAmbito
            ]),
            version("2025-04-08", ley9986(reforma10659, 128), autoridad9986),
            version("2025-04-18", ley9986(reforma10654, 128), autoridad9986))
        ]
      },
      {
        id: "decreto-43808", label: "Decreto 43808", number: "43808", type: "decreto",
        title: "Reglamento a la Ley General de Contratación Pública",
        enacted: "2022-11-22", published: "2022-11-30", from: "2022-12-01",
        official: reglamentoOficial,
        articles: [
          disposicion(1, "Ámbito de aplicación",
            version("2022-12-01", reglamento(inicio43808, 1), [
              "El ámbito de aplicación de este Reglamento está regulado en el artículo 1 de la Ley No. 9986, denominada Ley General de Contratación Pública."
            ]),
            version("2026-05-26", reglamento(reforma43808, 1), [
              "El ámbito de aplicación de este Reglamento está regulado en el artículo 1 de la Ley N º 9986, denominada Ley General de Contratación Pública."
            ], { evidence: reformaOficial })),
          disposicion(140, "Caducidad del procedimiento",
            version("2022-12-01", reglamento(inicio43808, 140), [
              "Si transcurrido el plazo de seis meses contados a partir del vencimiento del plazo original o su prórroga no se ha emitido el primer acto final, operará la caducidad del procedimiento, conforme a lo previsto en el artículo 112 de la Ley General de Contratación Públicas y 292 del presente Reglamento.",
              nuevoActo
            ]),
            version("2026-05-26", reglamento(reforma43808, 140), [
              "Si transcurrido el plazo de seis meses contados a partir del vencimiento del plazo original o su prórroga no se ha emitido el primer acto final, operará la caducidad del procedimiento, conforme a lo previsto en el artículo 51 de la Ley General de Contratación Pública.",
              nuevoActo
            ], { evidence: gaceta2026 })),
          disposicion(292, "Caducidad del contrato",
            version("2022-12-01", reglamento(inicio43808, 292), [
              "Artículo 292. Caducidad."
            ]))
        ]
      },
      {
        id: "ley-7494", label: "Ley 7494", number: "7494", type: "ley",
        title: "Ley de Contratación Administrativa",
        enacted: "1995-05-02", published: "1995-06-08", from: "1996-05-01",
        repealed: "2022-12-01", repealEvidence: derogatoria,
        official: ley7494Oficial.url, consolidated: lawcodex("1995/ley-7494-id24284"),
        fichaFecha: "https://sinalevi.go.cr/ResultadosNormativa/Informacion?param1=24284&param2=25692&param3=2",
        articles: [
          disposicion(27, "Determinación del procedimiento",
            version("2022-11-30", ley7494Oficial, ["Artículo 27.- Determinación del procedimiento."]),
            retirada("2022-12-01", derogatoria))
        ]
      },
      {
        id: "ley-7428", label: "Ley 7428", number: "7428", type: "ley",
        title: "Ley Orgánica de la Contraloría General de la República",
        enacted: "1994-09-07", published: "1994-11-04", from: "1994-11-04",
        official: ficha(21629, 150688), consolidated: lawcodex("1994/ley-7428-id21629"),
        articles: [
          disposicion(5, "Control sobre fondos y actividades privados",
            version("2022-11-30", lawcodex("1994/ley-7428-id21629")))
        ]
      }
    ],
    contextos: [
      {
        origin: "ley-8660:20", target: "ley-7494", from: "2024-08-07", type: "reconduccion",
        replacement: "ley-9986",
        note: "La Sala indicó que la supletoriedad debe entenderse referida a la Ley 9986 y su reglamento, en lo no previsto y compatible con la Ley 8660 y su reglamento.",
        sources: [fallo2024]
      },
      {
        origin: "ley-8660:22", target: "ley-7494:27", from: "2025-02-26", type: "excepcion",
        note: "La Sala adicionó el voto anterior para que el artículo 27 recobrara vigencia específicamente en relación con el artículo 22 de la Ley 8660.",
        sources: [adicion2025, ley7494Oficial]
      }
    ],
    hitos: [
      { date: "2022-11-30", label: "Antes de la reforma", note: "Último día antes de la entrada en vigor de la Ley 9986." },
      { date: "2022-12-01", label: "Entra la Ley 9986", note: "La Ley 9986 deroga la Ley 7494 y disposiciones de la Ley 8660.", sources: [derogatoria] },
      { date: "2024-08-07", label: "Voto sobre el ICE", note: "El voto 2024-022483 anula la derogatoria parcial de la Ley 8660 y reconduce la remisión del art. 20. El fallo tiene efectos retroactivos dimensionados.", sources: [fallo2024] },
      { date: "2025-02-26", label: "Adición de la Sala", note: "El voto 2025-005944 documenta el restablecimiento del art. 27 de la Ley 7494 para la remisión específica del art. 22 de la Ley 8660.", sources: [adicion2025, ley7494Oficial] },
      { date: "2026-05-26", label: "Reforma del reglamento", note: "El Decreto 45782 cambia la remisión del segundo párrafo del art. 140 hacia el art. 51 de la Ley 9986. Lexifina registra el 8 de abril, fecha del decreto. El piloto usa el 26 de mayo, fecha de vigencia que consta en SINALEVI y La Gaceta.", sources: [gaceta2026, reformaOficial] },
      { date: "2026-10-13", label: "Corte de la muestra", note: "Fecha de la captura consolidada de LawCodex." }
    ]
  };

  if (typeof module === "object" && module.exports) module.exports = datos;
  else globalThis.corpusNormativo = datos;
})();
