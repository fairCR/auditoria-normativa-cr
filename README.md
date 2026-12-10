# Auditoría normativa de Costa Rica

Abra **index.html** en un navegador. La aplicación funciona localmente y carga los archivos del proyecto desde la misma carpeta. Los enlaces a las fuentes requieren conexión.

La portada **Metodología** incluye dos ejemplos interactivos. Puedes comparar una remisión en dos fechas y ver qué cambiaría al retirar un artículo. Cada ejemplo abre su caso en las vistas de trabajo. El **Glosario** explica los conceptos y las etiquetas de resultado.

El prototipo aplica al dominio de contratación pública la auditoría de remisiones y la simulación de reformas planteadas en las páginas 5 y 6 de *Auditoría computacional del derecho. El experimento italiano DVNS Law y una propuesta para Costa Rica*. La muestra abarca cinco normas y once artículos, con nueve remisiones extraídas de fragmentos al corte del 13 de octubre de 2026.

## Recorrido de prueba

1. Desde la portada, elija **Consultar remisiones** y abra **Ley 8660 · art. 20 → Ley 7494** en el corte de la muestra. La ficha conserva la cita literal, explica la supletoriedad hacia la Ley 9986 y distingue la fecha citada de entrada en vigor de la fecha de la ley.
2. Cambie al **7 de agosto de 2024**. La remisión del art. 22 de la Ley 8660 al art. 27 de la Ley 7494 figura con destino derogado en la secuencia documental. Seleccione **26 de febrero de 2025** para ver la vigencia específica registrada tras la adición de la Sala. Las fechas de los dos votos ordenan la evidencia histórica. El cálculo deja fuera su aplicación retroactiva a expedientes concretos.
3. Consulte el art. 140 del Decreto 43808 el **25 de mayo de 2026** y luego el **26 de mayo de 2026**. La referencia al art. 112 de la Ley 9986 y la remisión al art. 292 del reglamento desaparecen en el segundo corte. El piloto usa la vigencia que consta en SINALEVI y la fecha de publicación de La Gaceta.
4. Vuelva al corte de la muestra y abra **Simular derogación**. Para el art. 1 de la Ley 9986 se obtienen dos remisiones entrantes de orígenes que conservarían su vigencia. La hipótesis se calcula para la fecha de consulta.

**Exportar evidencia** descarga la consulta completa en JSON e incluye el escenario si la vista de simulación está activa. El estado de revisión se guarda en el navegador para cada remisión y fecha cuando el almacenamiento local está disponible.

## Evidencia y alcance

[LawCodex/cr](https://github.com/LawCodex/cr) aporta la instantánea consolidada y metadatos con enlaces a SINALEVI. [Lexifina](https://github.com/lexifina/costa-rica-law) aporta el texto por artículo y el historial de versiones. Los enlaces a versiones del corpus se fijan por commit. Los hitos se contrastan con SINALEVI, La Gaceta o las resoluciones citadas en la aplicación.

El corpus es curado. El extractor agrupa por artículo de origen y destino, conserva cada aparición y reconoce citas numéricas, remisiones internas explícitas y la denominación configurada de la Ley 9986. **Sin cobertura** indica que el destino carece de datos en la muestra. La comprobación llega al nivel de artículo y conserva el inciso citado como evidencia. Los efectos transitorios, el contexto material y la determinación jurídica quedan a cargo de quien revisa la evidencia.

## Verificación reproducible

Ejecute el siguiente comando desde esta carpeta con Node.js y Lean 4.8.0 disponibles.

```powershell
node verificar.cjs
```

Si Lean está fuera de PATH, asigne su ruta ejecutable a `LEAN_EXE`. Para comprobar solo los casos documentales y de simulación de JavaScript, ejecute `node verificar.cjs --solo-js`.

`Auditoria.lean` formaliza los estados, los límites de los intervalos, el contraste de fechas y la condición de impacto directo. El verificador compila las pruebas y coteja 48 salidas con las funciones equivalentes en JavaScript. Las pruebas formales operan sobre los datos que recibe el motor. Las fuentes y los casos documentales permiten revisar esas premisas.
