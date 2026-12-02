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
- **No se verificó nada más:** aplicar la migración a la base fue denegado por el clasificador de permisos y queda a decisión del Product Owner; sin migración, `guardar_convocatoria` rechaza a la sesión de servicio, así que la prueba `scripts/prueba-agente-busqueda.mjs` no se corrió.

## Decisiones tomadas

- **El agente publica directamente** (Product Owner). Se mantiene la misma lista de RN-01 que el panel y el TDR obligatorio: lo incompleto queda en borrador en vez de rechazarse, para que un administrador lo complete. Descartado: publicar sin `ficha_publicable`, porque dejaría fichas que la base misma considera inválidas.
- **Se permite leer páginas web al agente** (Product Owner), no al importador.
- **Clave propia en vez de una cuenta de administrador para el agente:** un administrador exige MFA y solo lo crea el Propietario (RN-31); una cuenta-robot con TOTP en el servidor rompería esa regla. Descartado también ampliar `privado.es_admin()` a la sesión de servicio: cambiaría el sentido de una función que usan muchas políticas; se añadió `privado.es_servicio()` solo en las dos funciones que la necesitan.
- **Alcance mundial** (Product Owner): el agente puede cargar convocatorias de otros países; la plataforma ya filtra por país (RN-39).

## Qué quedó abierto

1. Aplicar la migración `20261202100000` (`npx supabase db push --linked`).
2. Correr `node --env-file=.env.local scripts/prueba-agente-busqueda.mjs` con `npm run dev`.
3. Fusionar a `main`, push y desplegar; poner `AGENTE_CLAVE_SHA256` en Vercel.
4. Entorno de la nube de Claude Code: variable `AGENTE_CLAVE` y red con acceso al dominio de producción.
5. Crear la rutina (cada 2 días, 6 a. m. de Colombia = `0 11 */2 * *` UTC) que lea `docs/agente/prompt-agente-busqueda.md`.
6. Pantalla de entregas del agente en el panel (RF-122) y marca «Cargada por el agente» en el listado.

## Hallazgos no planificados

- `scripts/prueba-matriz-roles.mjs` puede necesitar la ruta nueva `/api/agente` (pública por diseño); revisar al correr la regresión.

## Estado al cerrar

- `ESTADO.md` actualizado: sí
- `docs/11-avance-por-requerimiento.md` actualizado: sí
- `tsc --noEmit` limpio: sí; `lint` de los archivos nuevos: sí
- Siguiente paso: aplicar la migración y correr la prueba
