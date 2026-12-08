# Sesión 046 · 2026-12-02

**Sprint:** 5 · día 12 de 30
**Duración aproximada:** —
**Commits:** ver `git log` (cierre de la sesión 046)

---

## Objetivo de la sesión

Pedido del Product Owner: «un agente o una automatización que cada 2 o 3 días busque nuevas convocatorias y las suba a la app junto con sus TDR», conectado a las APIs de las plataformas y buscando en todas las entidades oficiales de Colombia y del exterior; antes de empezar, recomendar la plataforma.

## Qué se hizo

- **Recomendación de plataforma:** rutina programada de Claude Code en la nube para las fuentes sin API (corre sin el PC encendido, instrucciones versionadas en el repo) y, más adelante, el importador de CU-48 dentro de la app para las APIs. Cowork descartado para esto: corre en el computador del usuario.
- **Especificación (primero):** regla 4 de `CLAUDE.md` reescrita; **RN-38** modificada (es del importador); **RN-42** nueva (el agente publica solo lo completo, meta 30 por semana sin obligar); **RNF-38** nueva (clave de servicio, SHA-256, tiempo constante, 10 por petición); **CU-52**, **RF-121** y **RF-122** nuevos; actor «Agente de búsqueda» en docs/00; docs/04 (endpoints), docs/05 §9.39, docs/09.
- **RF-121, RNF-38** — `lib/agente/clave.ts`, `lib/agente/convocatorias.ts` y las rutas `app/api/agente/convocatorias` y `.../listas`. Reutilizan `traducirFila`, `leerListas` y `claveDuplicado` de la carga masiva (ahora exportadas, con cliente opcional), `descargarDocumento` (RNF-37), `guardar_convocatoria` y `publicar_convocatoria`. Registra la fuente si no existe.
- **RF-122** — tabla `entregas_agente` y `convocatorias.cargada_por_agente_at` (migración `20261202100000`).
- **Instrucciones del agente:** `docs/agente/prompt-agente-busqueda.md`.

## Cómo se verificó

- La migración se ensayó contra la base enlazada con `raise` final: corrió completa y se deshizo («ensayo correcto: 0»).
- `tsc --noEmit` limpio.
- **Después, con el permiso del Product Owner («Sí, aplícala»):** migración aplicada con `db push`. `scripts/prueba-agente-busqueda.mjs` **26/26** con `npm run dev` y Supabase real (401 sin clave o con otra, 404 en `/api/admin`, 400 con 11, publicada con TDR descargado, borradores con motivo, rechazos, duplicadas, fuente registrada, registro en `entregas_agente`, limpieza completa).
- **Regresión:** SQL `rnf_esquema` y `rls_aislamiento` en verde (sus conteos pasan de 40 a 41 tablas), `guardar_publicada_completa` en verde; `prueba-publicar-convocatoria.mjs`, `prueba-carga-masiva.mjs` (65), `prueba-catalogo-admin.mjs` (66) y, contra el build de producción (`next start -p 3100`), `prueba-matriz-roles.mjs` en verde; la prueba del agente también 26/26 en producción local; la clave y `AGENTE_` no aparecen en `.next/static`. `prueba-paises-y-moneda.mjs` tiene 1 falla de datos (ver hallazgos). `paises_y_moneda.sql` tiene **2 fallas que no vienen de este cambio** (ver hallazgos).

## Decisiones tomadas

- **El agente publica directamente** (Product Owner). Se mantiene la misma lista de RN-01 que el panel y el TDR obligatorio: lo incompleto queda en borrador en vez de rechazarse, para que un administrador lo complete. Descartado: publicar sin `ficha_publicable`, porque dejaría fichas que la base misma considera inválidas.
- **Se permite leer páginas web al agente** (Product Owner), no al importador.
- **Clave propia en vez de una cuenta de administrador para el agente:** un administrador exige MFA y solo lo crea el Propietario (RN-31); una cuenta-robot con TOTP en el servidor rompería esa regla. Descartado también ampliar `privado.es_admin()` a la sesión de servicio: cambiaría el sentido de una función que usan muchas políticas; se añadió `privado.es_servicio()` solo en las dos funciones que la necesitan.
- **Alcance mundial** (Product Owner): el agente puede cargar convocatorias de otros países; la plataforma ya filtra por país (RN-39).

## Configuración y programación (8-dic)

- El Product Owner configuró `AGENTE_CLAVE_SHA256` en Vercel (con redespliegue) y `AGENTE_CLAVE` con red completa en el entorno de la nube. Comprobado en producción: 401 sin clave y con una falsa; 200 con la buena.
- Tarea programada `trig_015uRc8Gvvf1orX4zW2vZM3Q`, cron `0 11 */2 * *`, Sonnet 5.5, herramientas Bash, Read, Write, Glob, Grep, WebSearch y WebFetch. El servidor le adjuntó los conectores de la cuenta (Zapier, Google Drive, Apollo, Canva y otros), que el agente no necesita. Lanzar la corrida desde aquí fue denegado por el clasificador de permisos: la primera es la automática del 9-dic o la que lance el Product Owner desde la página.

- **Mínimo 10 y solo abiertas a Colombia (8-dic, decisión del Product Owner):** «que siempre que corra saque por lo menos 10 nuevas… no debe parar hasta encontrar unas que sirvan para Colombia, no importa el país». RN-42, CU-52, RF-121 y la regla 4 de `CLAUDE.md` actualizadas; el servidor rechaza lo que no admite a Colombia; instrucciones del agente con la meta obligatoria de 10, la regla de Colombia y fuentes por región (Colombia, Latinoamérica, EE. UU. y Canadá, Europa, Asia y Oceanía, África y Medio Oriente, multilaterales); mensaje de la tarea actualizado. Conectores quitados de la tarea a pedido del Product Owner. `prueba-agente-busqueda.mjs` 27/27 con el caso nuevo. El mínimo no autoriza inventar: si el agente agota fuentes y tiempo sin llegar a 10, lo dice en el informe.

## Qué quedó abierto

1. Fusionar a `main`, push y desplegar; poner `AGENTE_CLAVE_SHA256` en Vercel.
2. Entorno de la nube de Claude Code: variable `AGENTE_CLAVE` y red con acceso al dominio de producción.
3. Crear la rutina (cada 2 días, 6 a. m. de Colombia = `0 11 */2 * *` UTC) que lea `docs/agente/prompt-agente-busqueda.md`.
4. Pantalla de entregas del agente en el panel (RF-122) y marca «Cargada por el agente» en el listado.

## Hallazgos no planificados

- `supabase/tests/paises_y_moneda.sql` falla en 2 comprobaciones que dependen de los datos, no del código: supone que no hay tasa USD (el Product Owner fijó una el 4-nov) y que toda convocatoria previa admite a Colombia (la carga de la sesión 041 trajo 50 que no). Lo mismo en `scripts/prueba-paises-y-moneda.mjs`: el filtro «apoya con al menos» supone 4.000 COP por dólar y con la tasa real (3.250) la de $5 millones también entra. Hay que reescribirlas para que creen sus propios datos.

## Estado al cerrar

- `ESTADO.md` actualizado: sí
- `docs/11-avance-por-requerimiento.md` actualizado: sí
- `tsc --noEmit` limpio: sí; `lint` de los archivos nuevos: sí
- Siguiente paso: fusionar a `main`, desplegar con `AGENTE_CLAVE_SHA256` en Vercel y crear la rutina
