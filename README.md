# Auditoría normativa de Costa Rica

Abra **index.html** en un navegador. La aplicación funciona localmente y carga los archivos del proyecto desde la misma carpeta. Los enlaces a las fuentes requieren conexión.

La portada **Metodología** incluye dos ejemplos interactivos. Puedes comparar una remisión en dos fechas y ver qué cambiaría al retirar un artículo. Cada ejemplo abre su caso en las vistas de trabajo. El **Glosario** explica los conceptos y las etiquetas de resultado.

El prototipo aplica a contratación pública la auditoría de remisiones y la simulación de reformas planteadas en las páginas 5 y 6 de *Auditoría computacional del derecho. El experimento italiano DVNS Law y una propuesta para Costa Rica*.

| Consulta al 13 de octubre de 2026 | Normas indexadas | Artículos indexados | Remisiones detectadas | Con estado documentado |
| --- | ---: | ---: | ---: | ---: |
| Muestra inicial | 5 | 11 | 9 | 7 |
| Corte ampliado inicial | 18 | 487 | 362 | 344 |
| Corte ampliado con destinos incorporados | 35 | 492 | 358 | 358 |

En el corte ampliado se examinan como origen 456 artículos vigentes con texto disponible, principalmente de la Ley 9986 y del Decreto 43808. Los destinos de las 18 citas pendientes se incorporaron a partir de 15 leyes y dos decretos. El recuento pasó de 362 a 358 porque se agruparon cuatro menciones que el extractor contaba por separado como una referencia a la ley y otra a su artículo. El 100 % se refiere a los vínculos detectados por el piloto al corte documental.

La cita del artículo 58 del Decreto 43808 a la Ley 8279 figura con destino derogado. La derogación consta en el artículo 83 de la Ley 10473. La mención al Decreto 33411 figura como **Derogación expresa**, porque el artículo 327 del Decreto 43808 es la disposición que lo deroga. [Ley 10473, artículo 83](https://www.micitt.go.cr/sites/default/files/marco_juridico_legal/03.%20Ley%20n.%C2%B0%2010473%20Ley%20del%20Sistema%20Nacional%20para%20la%20Calidad..pdf#page=56) · [Decreto 43808, artículo 327](https://www.hacienda.go.cr/docs/ReglamentoaLeyGeneralContratacionPublicaN43808.pdf#page=197)

## Recorrido de prueba

1. Desde la portada, elija **Consultar remisiones** y abra **Ley 8660 · art. 20 → Ley 7494** en el corte de la muestra. La ficha conserva la cita literal, explica la supletoriedad hacia la Ley 9986 y distingue la fecha citada de entrada en vigor de la fecha de la ley.
2. Cambie al **7 de agosto de 2024**. La remisión del art. 22 de la Ley 8660 al art. 27 de la Ley 7494 figura con destino derogado en la secuencia documental. Seleccione **26 de febrero de 2025** para ver la vigencia específica registrada tras la adición de la Sala. Las fechas de los dos votos ordenan la evidencia histórica. El cálculo deja fuera su aplicación retroactiva a expedientes concretos.
3. Consulte el art. 140 del Decreto 43808 el **25 de mayo de 2026** y luego el **26 de mayo de 2026**. La referencia al art. 112 de la Ley 9986 y la remisión al art. 292 del reglamento desaparecen en el segundo corte. El piloto usa la vigencia que consta en SINALEVI y la fecha de publicación de La Gaceta.
4. Vuelva al **Corte ampliado** y abra **Simular derogación**. Para el art. 1 de la Ley 9986 se obtienen cuatro remisiones entrantes de orígenes que conservarían su vigencia. En la muestra inicial aparecían dos.
5. En el corte ampliado, busque **6227 99** o **6227 100**. Ambas remisiones del art. 128 de la Ley 9986 tienen ahora un destino documentado. Use el selector de norma de origen y la paginación para revisar conjuntos mayores.

**Exportar evidencia** descarga la consulta completa en JSON e incluye el escenario si la vista de simulación está activa. El estado de revisión se guarda en el navegador para cada remisión y fecha cuando el almacenamiento local está disponible.

## Evidencia y alcance

[LawCodex/cr](https://github.com/LawCodex/cr) aporta la instantánea consolidada y metadatos con enlaces a SINALEVI. [Lexifina](https://github.com/lexifina/costa-rica-law) aporta el texto por artículo y el historial de versiones. Los enlaces a versiones del corpus se fijan por commit. Los hitos se contrastan con SINALEVI, La Gaceta o las resoluciones citadas en la aplicación.

El extractor agrupa por par origen y destino, conserva cada aparición y reconoce citas numéricas, remisiones internas explícitas y denominaciones configuradas. La comprobación llega al nivel de artículo, incluidos numerales como 22 bis, y conserva el inciso citado como evidencia.

El corte ampliado se usa exclusivamente el 13 de octubre de 2026. Para las fechas anteriores, se consultan los 11 artículos de la muestra histórica. Las notas editoriales y las cláusulas de reforma y derogatoria de los artículos 134 y 135 se tratan como contexto. Los transitorios, los efectos materiales y la determinación jurídica se dejan para la revisión de cada caso.

## Reconstruir el corte ampliado

El archivo `datos-ampliados.js` se genera a partir de las carpetas archivadas de la [Ley 9986](https://github.com/lexifina/costa-rica-law/tree/37fe512063876fbbdb45eba28cfef111df7eed04/leyes/2021/9986) y del [Decreto 43808](https://github.com/lexifina/costa-rica-law/tree/0f8c7a2c5b2df116e287b6318ad704f7ad7bbde4/decretos-ejecutivos/2022/43808), y de los Markdown de las leyes complementarias de [LawCodex al corte](https://github.com/LawCodex/cr/tree/dc0af49d5bd51fb01977673546d69119b2d54400/leyes). Los archivos concretos se enumeran en `scripts/preparar-corpus.cjs`. Las leyes complementarias se guardan juntas en una carpeta de entrada.

```powershell
node scripts/preparar-corpus.cjs "ruta/a/leyes/2021/9986" "ruta/a/decretos-ejecutivos/2022/43808" "ruta/a/leyes-complementarias"
```

Cada destino complementario conserva un enlace al artículo o a la ficha que lo documenta. El generador también registra las fuentes oficiales de los decretos 43305 y 33411. Los destinos a nivel de artículo muestran un fragmento en la ficha de evidencia. La aplicación carga el archivo generado junto con la muestra histórica y funciona localmente.

## Verificación reproducible

Ejecute el siguiente comando desde esta carpeta con Node.js y Lean 4.8.0 disponibles.

```powershell
node verificar.cjs
```

Si Lean está fuera de PATH, asigne su ruta ejecutable a `LEAN_EXE`. Para comprobar solo los casos documentales y de simulación de JavaScript, ejecute `node verificar.cjs --solo-js`.

`Auditoria.lean` formaliza los estados, los límites de los intervalos, el contraste de fechas y la condición de impacto directo. El verificador compila las pruebas y coteja 48 salidas con las funciones equivalentes en JavaScript. Las pruebas formales operan sobre los datos que recibe el motor. Las fuentes y los casos documentales permiten revisar esas premisas.
