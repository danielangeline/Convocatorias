# Sesión 047 · 2026-12-08

**Sprint:** 5
**Commits:** el de cierre de esta sesión (`git log`, «Sesión 047»)

---

## Objetivo de la sesión

Pedido del Product Owner, con dos prompts pegados: «agrega estos dos prompts para que con ellos se haga la formulación de los proyectos y la adaptación del doc para la convocatoria».

## Qué se hizo

- **RF-123 (CU-43)** — antes de crear un proyecto con IA, diagnóstico de la idea y hasta 7 preguntas si faltan dos dimensiones o más; se pueden contestar o saltar. No cobra.
- **RF-96** — la formulación usa el primer prompt, con las respuestas.
- **RF-124 (CU-33)** — la empresa carga sus TdR (PDF o .docx, 3 archivos, 20 MB); prevalecen sobre los de la plataforma. Sin TdR legible: 409 y sin cobro.
- **RF-125, RF-56, RF-57** — el documento sigue el segundo prompt: ficha, elegibilidad, 12 apartados, matriz, autoevaluación y cierre; tablas en pantalla y Word; cuatro marcas de pendiente.

## Cómo se verificó

- SQL: `rls_aislamiento` (42 tablas), `rnf_esquema`, `generacion_ia`, `estructuracion_proyecto`, `plantillas_generacion`, `planes_funciones`, `creditos_por_tarifa`.
- HTTP: `prueba-generacion-ia`, `prueba-proyecto-ia`, `prueba-editar-apartado`, `prueba-planes-funciones`, `prueba-saneamiento-tdr`, `rnf-criticos`, `proyectos`, `prueba-plantillas`, en verde.
- Modelo real (gpt-5.4-mini), ≈USD 0,14: diagnóstico, formulación y 3 generaciones (≈28.700 tokens de entrada y 5.000 de salida, ≈USD 0,044 y 32–35 s cada una).
- Pantallas en navegador aparte con cuenta y plan temporales, borrados al final: bloque de TdR, documento con 7 tablas, preguntas, móvil de 375 px.

## Decisiones tomadas

Del Product Owner:

- Preguntas como paso propio (descartado: formular sin preguntar).
- Los 12 apartados van en el documento; la ficha del proyecto no cambia (descartado: ampliar la ficha).
- La empresa puede cargar sus TdR; sin ninguno legible no se genera.
- Aplicar migraciones, probar y desplegar.

De implementación: la elegibilidad no detiene la generación para preguntar si continuar (es una sola pasada; el documento lo dice); no se aceptan TdR por enlace.

## Qué quedó abierto

- Abrir un `.docx` exportado y revisar las tablas (RF-125 queda `servidor`).
- La regla «no copiar el monto buscado como presupuesto» se agregó a la plantilla después de verlo con el modelo real y no se volvió a probar con él.

## Hallazgos no planificados

- Las 16 cuentas `admin.carga.*@example.com` (administradoras, de pruebas de carga masiva) **se borraron el 8-dic** con autorización del Product Owner. Antes se vaciaron `creado_por` y `publicado_por` en 165 convocatorias; el catálogo quedó igual (103 en la API de producción antes y después, contenido idéntico). El vínculo anterior (RNF-11) queda en `docs/incidentes/2026-12-08-autoria-cuentas-de-prueba.csv`. Quedan 2 administradores.
- Archivos de `tdr-empresa` sin limpieza al borrar cuenta o convocatoria.
- Convocatoria DEVCOM BAA con nombre de persona como entidad.

## Estado al cerrar

- `ESTADO.md` actualizado: sí
- `docs/11-avance-por-requerimiento.md` actualizado: sí
- `tsc --noEmit` y `lint` limpios: sí
- Siguiente paso: prueba del Product Owner con un proyecto y un TdR reales.
