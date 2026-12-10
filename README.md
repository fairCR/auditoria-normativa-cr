# Auditoría normativa de Costa Rica

Piloto de [FAIR Costa Rica](https://github.com/fairCR) para revisar referencias entre normas de contratación pública. A partir de la Ley General de Contratación Pública (Ley 9986), su reglamento (Decreto 43808) y las normas que citan, permite consultar el estado documentado de una referencia a una fecha y simular el impacto directo de una derogación.

Una **remisión** es la cita que una disposición de origen hace a una norma o artículo de destino. Si el destino cambia, el piloto ayuda a localizar las disposiciones que lo citan y reúne el fragmento, la versión y las fuentes para que una persona pueda revisar la relación.

## Inicio rápido

Con acceso al repositorio de FAIR, clona el proyecto.

```bash
git clone https://github.com/fairCR/auditoria-normativa-cr.git
cd auditoria-normativa-cr
```

Abre [index.html](index.html) de la copia local en un navegador. La interfaz y los datos funcionan sin instalar dependencias. Los enlaces a las fuentes requieren conexión.

- **Metodología** muestra dos ejemplos interactivos y explica qué comprueba Lean 4.
- **Remisiones** permite cambiar la fecha, filtrar por norma de origen o resultado y abrir la evidencia de cada cita.
- **Simular derogación** identifica las remisiones directas de orígenes vigentes que resultarían afectadas al retirar una norma o artículo de la muestra.
- **Glosario** y **Fuentes y alcance** explican las etiquetas del auditor y permiten consultar las versiones y documentos de respaldo.

**Exportar evidencia** descarga la consulta completa en JSON e incluye el escenario cuando la vista de simulación está activa. Las marcas de revisión se guardan en el navegador para cada remisión y fecha si el almacenamiento local está disponible.

### Casos para reproducir

| Qué consultar | Qué muestra el piloto |
| --- | --- |
| Ley 8660, art. 20 → Ley 7494, en el corte ampliado | La cita literal y la supletoriedad reconducida hacia la Ley 9986. |
| Ley 8660, art. 22 → Ley 7494, art. 27, primero el 7 de agosto de 2024 y luego el 26 de febrero de 2025 | El cambio de destino derogado a vigencia específica según los hitos documentados de la Sala Constitucional. |
| Decreto 43808, art. 140, el 25 y el 26 de mayo de 2026 | El cambio en la referencia a la caducidad, que pasa del art. 112 al art. 51 de la Ley 9986 en la versión reformada. |
| Búsqueda `6227 99` o `6227 100` en el corte ampliado | Las remisiones del art. 128 de la Ley 9986 a los artículos 99 y 100 de la Ley 6227, con sus fuentes. |
| Derogación hipotética de la Ley 9986, art. 1, en el corte ampliado | Cuatro remisiones entrantes de orígenes vigentes en el escenario. |

## Cobertura del piloto

**Corte documental ampliado del 13 de octubre de 2026.** El motor examina como origen 456 artículos con texto disponible. El índice de 492 artículos incluye los destinos complementarios. Para fechas anteriores, la aplicación consulta las versiones de la muestra histórica de 11 artículos.

| Etapa al corte documental | Normas indexadas | Artículos indexados | Vínculos detectados | Con estado documentado |
| --- | ---: | ---: | ---: | ---: |
| Muestra inicial | 5 | 11 | 9 | 7 |
| Primera ampliación | 18 | 487 | 362 | 344 |
| Ampliación con los destinos incorporados | 35 | 492 | 358 | 358 |

Las 18 citas pendientes de la primera ampliación quedaron documentadas con 15 leyes y dos decretos. El recuento bajó de 362 a 358 al agrupar cuatro menciones que se contaban tanto por número de ley como por artículo. El 100 % de cobertura corresponde a los 358 vínculos detectados en este corte.

El artículo 58 del Decreto 43808 cita la Ley 8279, derogada por el artículo 83 de la Ley 10473. La mención al Decreto 33411 en el artículo 327 del Decreto 43808 se rotula **Derogación expresa** porque ahí se dispone su derogación. [Ley 10473, artículo 83](https://www.micitt.go.cr/sites/default/files/marco_juridico_legal/03.%20Ley%20n.%C2%B0%2010473%20Ley%20del%20Sistema%20Nacional%20para%20la%20Calidad..pdf#page=56) · [Decreto 43808, artículo 327](https://www.hacienda.go.cr/docs/ReglamentoaLeyGeneralContratacionPublicaN43808.pdf#page=197)

## Método y verificación formal

El extractor reconoce citas numéricas, remisiones internas explícitas y denominaciones configuradas. Agrupa las menciones por par de origen y destino, y conserva los fragmentos para revisar cómo se hizo la cita. La consulta cruza los vínculos con el estado del destino en la fecha elegida y con el contexto documentado de esa remisión.

```mermaid
flowchart LR
    corpus["Textos y versiones archivadas"] --> citas["Extracción de remisiones"]
    citas --> motor["Consulta por fecha en JavaScript"]
    motor --> salida["Evidencia y simulación"]
    lean["Reglas y teoremas en Lean 4"] --> pruebas["Cotejo durante las pruebas"]
    motor -.-> pruebas
```

[Auditoria.lean](Auditoria.lean) formaliza la clasificación de destinos, los límites de los intervalos, el cotejo de fechas citadas y la condición de impacto directo. Por ejemplo, demuestra que la ausencia de datos de un destino siempre produce el resultado **Sin cobertura**.

```lean
theorem sinDatosImplicaSinCobertura (contexto : Contexto) :
    clasificar .sinDatos contexto = .sinCobertura := rfl
```

El navegador ejecuta el motor JavaScript. El verificador comprueba las pruebas de Lean y coteja **48 salidas** de ambas implementaciones para combinaciones de prueba. Las pruebas formales parten de los datos y estados que reciben. La extracción y el cotejo con las fuentes se revisan mediante los fragmentos y los casos de prueba.

El piloto comprueba referencias al nivel de artículo y conserva los incisos citados como evidencia. Las notas editoriales y las cláusulas de reforma y derogatoria de los artículos 134 y 135 de la Ley 9986 se tratan como contexto. La revisión jurídica determina los efectos transitorios, la retroactividad y la aplicación a casos concretos.

## Fuentes de datos

| Fuente | Uso en el piloto |
| --- | --- |
| [SINALEVI de la Procuraduría General de la República](https://www.pgr.go.cr/servicios/sinalevi/) | Texto normativo, fichas y versiones. |
| [La Gaceta](https://www.imprentanacional.go.cr/gaceta/?date=0) y [Nexus del Poder Judicial](https://nexuspj.poder-judicial.go.cr/) | Publicaciones oficiales y resoluciones para cotejar hitos y excepciones. |
| [LawCodex/cr](https://github.com/LawCodex/cr) | Textos consolidados y metadatos de las leyes complementarias con enlaces a SINALEVI. |
| [Lexifina/costa-rica-law](https://github.com/lexifina/costa-rica-law) | Textos por artículo e historial de versiones archivadas. |

Las versiones de LawCodex y Lexifina se enlazan a commits específicos. La evidencia incluye el fragmento citado y los enlaces disponibles para comprobar el origen, el destino y su contexto.

## Antecedentes y fundamentos

El informe técnico *Auditoría computacional del derecho. El experimento italiano DVNS Law y una propuesta para Costa Rica* (9 de diciembre de 2026, pp. 5–6) planteó un piloto nacional de auditoría de remisiones y simulación de reformas. El experimento italiano **DVNS Law** es el antecedente aplicado de la revisión de referencias legislativas con reglas formales y evidencia documental. [Metodología de DVNS Law](https://github.com/dg996/dvns-law/blob/main/METODO.md)

- **Identificación y versiones de documentos jurídicos.** La convención de nombres de Akoma Ntoso distingue la identidad de una norma de sus versiones y permite hacer referencia a sus partes. Es una referencia de diseño para entender el uso de identificadores de artículos y enlaces fechados en el piloto. [OASIS, Akoma Ntoso Naming Convention 1.0](https://docs.oasis-open.org/legaldocml/akn-nc/v1.0/os/akn-nc-v1.0-os.html)
- **Verificación formal.** Lean 4 ofrece un lenguaje para definir funciones y un núcleo que comprueba los términos de prueba. Aquí se usa para formular y verificar propiedades de reglas acotadas del auditor. [De Moura y Ullrich, 2021, *The Lean 4 Theorem Prover and Programming Language*](https://link.springer.com/chapter/10.1007/978-3-030-79876-5_37)
- **Reglas legibles por máquinas.** El trabajo de la OCDE sobre *Rules as Code* sitúa la formalización computacional dentro del proceso regulatorio y da contexto al uso de reglas explícitas y revisables. [Mohun y Roberts, 2020, *Cracking the Code*](https://www.oecd.org/en/publications/cracking-the-code_3afe6ba5-en.html)

## Estructura del repositorio

| Archivo | Función |
| --- | --- |
| [index.html](index.html), [app.js](app.js) y [estilos.css](estilos.css) | Interfaz local, filtros, simulación y exportación. |
| [motor.js](motor.js) | Extracción de remisiones, consulta temporal y simulación. |
| [datos.js](datos.js) y [datos-ampliados.js](datos-ampliados.js) | Muestra histórica y corpus del corte ampliado. |
| [Auditoria.lean](Auditoria.lean) y [verificar.cjs](verificar.cjs) | Modelo formal y comprobaciones reproducibles. |
| [scripts/preparar-corpus.cjs](scripts/preparar-corpus.cjs) | Generación del corpus ampliado y registro de sus fuentes. |

## Reproducibilidad

### Ejecutar las comprobaciones

Con Node.js y Lean 4.8.0 disponibles, ejecuta desde la raíz del repositorio.

```bash
node verificar.cjs
```

Si Lean está fuera de PATH, apunta la variable de entorno `LEAN_EXE` a su ejecutable. Usa `node verificar.cjs --solo-js` para ejecutar los casos documentales, la cobertura y las simulaciones en JavaScript.

### Reconstruir el corpus ampliado

Usa las carpetas archivadas de la [Ley 9986](https://github.com/lexifina/costa-rica-law/tree/37fe512063876fbbdb45eba28cfef111df7eed04/leyes/2021/9986) y del [Decreto 43808](https://github.com/lexifina/costa-rica-law/tree/0f8c7a2c5b2df116e287b6318ad704f7ad7bbde4/decretos-ejecutivos/2022/43808). Reúne en una carpeta los Markdown de [LawCodex al corte](https://github.com/LawCodex/cr/tree/dc0af49d5bd51fb01977673546d69119b2d54400/leyes) que enumera el [generador](scripts/preparar-corpus.cjs).

```bash
node scripts/preparar-corpus.cjs "ruta/a/leyes/2021/9986" "ruta/a/decretos-ejecutivos/2022/43808" "ruta/a/leyes-complementarias"
```

El comando genera `datos-ampliados.js`. Ejecuta el verificador para comprobar la cobertura y los casos de regresión de la edición. Cada destino complementario conserva un enlace al artículo o ficha que lo documenta. Para los decretos 43305 y 33411, el generador registra directamente las fuentes oficiales.

## Reportar un hallazgo o contribuir

Para reportar una cita, incluye el artículo de origen, el destino, la fecha de consulta, el resultado observado y la fuente que permite comprobarlo. Adjunta el JSON de evidencia cuando ayude a reproducir la consulta. [Incidencias en FAIR](https://github.com/fairCR/auditoria-normativa-cr/issues)

Para proponer una corrección, abre una solicitud de cambios con la fuente que la respalda y el resultado del verificador. Si el cambio afecta el corpus, indica el corte y los identificadores de las versiones utilizadas. [Solicitudes de cambios](https://github.com/fairCR/auditoria-normativa-cr/pulls)
