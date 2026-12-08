# Casos de uso (CU-01 a CU-51)

> Parte de la especificación del MVP **v6** · Plataforma de Gestión de Convocatorias.
> Índice general en `docs/README.md`. Contexto rápido en `CLAUDE.md`.

---

## 3. Casos de uso

**38 casos de uso** en 10 módulos. Marcados *(mod. v4)* / *(nuevo v4)* los tocados en esa versión, y *(nuevo v5)* los agregados en la extensión de seguridad.

### Módulo A — Gestión de convocatorias (Administrador)

#### CU-01 · Parametrizar fuente

| Campo | Contenido |
|---|---|
| **Actor** | Administrador de Contenido |
| **Descripción** | Registrar o editar fuentes de convocatorias |
| **Precondiciones** | Sesión con rol administrador |
| **Flujo principal** | 1. Abre el módulo de fuentes. 2. Crea una fuente con nombre, tipo de entidad (pública/cámara/cooperante/fondo), URL y notas de parametrización. 3. El sistema guarda y la lista como activa |
| **Flujos alternos** | 3a. Editar. 3b. Desactivar (no se elimina: conserva convocatorias históricas) |
| **Postcondiciones** | Fuente disponible para asociar convocatorias |

#### CU-02 · Cargar convocatoria *(mod. v5; mod. v6, sesión 032)*

| Campo | Contenido |
|---|---|
| **Actor** | Administrador de Contenido |
| **Precondiciones** | Existe al menos una fuente activa |
| **Flujo principal** | 1. Crea la convocatoria asociada a una fuente. 2. Digita nombre, entidad convocante, descripción/objeto, monto mínimo y máximo **con su moneda (RN-40; por defecto COP)** *(sesión 032)*, **los países que pueden postularse —todos, o una lista (RN-39)—** *(sesión 032)*, **cobertura —nacional, o uno o más departamentos de la lista oficial (RN-34)— y, si hace falta, el detalle en texto (municipios, zona)** *(mod. v6, sesión 019)*, fecha de apertura y de cierre **y el enlace oficial de postulación (URL del portal de la entidad convocante)**. 3. Asigna categorías: tipo de proyecto, sector, tipo de entidad elegible. 4. Queda en estado **borrador** |
| **Flujos alternos** | 2a. Guardar incompleta y continuar después. **2b. Los montos se escriben en pesos enteros, en formato colombiano (`1.000.000`) o sin puntos (`1000000`); si el formato no es inequívoco —puntos mal agrupados, centavos, letras— se rechaza diciendo cómo escribirlo, nunca se interpreta a medias** *(mod. v6, sesión 016)*. **2c. Colombia no está entre los países elegibles → la cobertura por departamentos no se pide (RN-34 solo aplica a Colombia)** *(sesión 032)*. **2d. La convocatoria llegó del importador (CU-48) → la ficha muestra la fuente externa, el enlace a la ficha original y lo que falta para publicarla; se completa igual que una cargada a mano (CU-49)** *(sesión 032)* |
| **Incluye** | CU-03 |

#### CU-03 · Adjuntar documentos

| Campo | Contenido |
|---|---|
| **Actor** | Administrador de Contenido |
| **Descripción** | Adjuntar TDR, términos, anexos y formatos. Quedan disponibles para descarga del usuario **y como contexto de la generación con IA (CU-33)** |
| **Flujo principal** | 1. Adjunta archivos indicando su tipo. 2. Asigna nombre descriptivo. 3. Se almacenan en Supabase Storage vinculados a la convocatoria |
| **Flujos alternos** | 1a. Reemplazar o eliminar antes de publicar. **1b. En una convocatoria publicada se puede quitar un adjunto mientras quede al menos otro; el último no se quita (RN-01): se sube el reemplazo antes, o se despublica** *(mod. v6, sesión 016)* |
| **Relación** | Incluido en CU-02 |

#### CU-04 · Definir requisitos de postulación

| Campo | Contenido |
|---|---|
| **Actor** | Administrador de Contenido |
| **Descripción** | Lista de requisitos y documentos exigidos; genera el checklist (CU-11) y orienta la estructura del documento generado (CU-33) |
| **Flujo principal** | 1. Agrega ítems. 2. Define descripción, tipo (documento/condición), obligatoriedad y orden. 3. Guarda la lista |

#### CU-05 · Publicar convocatoria *(mod. v5; mod. v6)*

| Campo | Contenido |
|---|---|
| **Precondiciones** | La ficha completa según RN-01: nombre, entidad convocante, **cobertura (nacional o ≥1 departamento)** *(mod. v6, sesión 019)*, descripción u objeto, enlace oficial de postulación, **≥1 categoría**, **≥1 documento adjunto (CU-03)**, **≥2 requisitos (CU-04)** y fecha de cierre no vencida *(lista fijada en v6, sesión 015)* |
| **Flujo principal** | 1. Revisa la ficha. 2. "Publicar". 3. **El sistema guarda primero lo que hay en el formulario**; si el guardado pasa, valida la ficha y cambia a **publicada** registrando quién y cuándo |
| **Flujos alternos** | 3a. Falla la validación → **enumera de una vez todo lo que falta**, incluido un enlace de postulación faltante o inválido. **3d. Falla el guardado previo → no se publica nada y se muestra el error del guardado** *(nuevo v6, sesión 015)*. 3b. Despublicar. 3c. Editar (auditado). **3e. Editar una publicada poniéndole una fecha de cierre ya pasada → se advierte antes de guardar y, si se confirma, sigue publicada hasta la medianoche de Colombia, cuando el cierre diario la cierra (CU-06). Cubre a la entidad que cierra antes de lo anunciado; para retirarla en el acto se despublica** *(nuevo v6, sesión 017)* |

#### CU-06 · Cerrar convocatoria vencida (automático)

| Campo | Contenido |
|---|---|
| **Actor** | Reloj del sistema (pg_cron) |
| **Flujo principal** | Job diario: las publicadas con `fecha_cierre < hoy` pasan a **cerrada** y salen del catálogo, de las sugerencias y de la generación con IA. **"Hoy" es el día en Colombia: una convocatoria vence al terminar su día de cierre en hora de Bogotá, y el job corre a medianoche de Colombia** *(mod. v6, sesión 017)* |

#### CU-48 · Importar convocatorias de fuentes externas (automático) *(nuevo v6, sesión 032)*

| Campo | Contenido |
|---|---|
| **Actor** | Sistema (tarea diaria), o un Administrador que pulsa «Importar ahora» |
| **Descripción** | Traer cada día, de las APIs oficiales de Grants.gov, el Portal de Financiación y Licitaciones de la UE e iNNpulsa, las convocatorias nuevas o cambiadas que cumplen los filtros de cada fuente, y dejarlas en borrador para revisión (RN-38) |
| **Precondiciones** | Al menos un conector activo (RF-110), con su fuente del catálogo asociada |
| **Flujo principal** | 1. La tarea diaria (o «Importar ahora») abre una corrida (RF-114). 2. Por cada conector activo, en serie, pide a la API las convocatorias abiertas o próximas según sus parámetros. 3. Descarta las que no cumplen: cierre vencido o sin fecha de cierre, privadas o archivadas en la fuente, sin elegibilidad para Colombia cuando el conector lo exige, y las ya descartadas por un administrador. 4. Por cada una que queda, busca su identificador externo: **si no existe**, crea la convocatoria en `borrador` con lo que la fuente dice —nombre, entidad, descripción, fechas, montos en su moneda, enlace oficial, países si la fuente los declara— y descarga los documentos oficiales que la API ofrezca (RF-111); **si existe en borrador**, la actualiza con lo nuevo de la fuente sin pisar lo que el administrador ya completó (RF-112); **si existe publicada**, compara y, si algo cambió, registra el cambio pendiente (RF-113). 5. Cierra la corrida con sus conteos |
| **Flujos alternos** | 2a. La API falla, tarda o responde algo inesperado → ese conector queda con error en la corrida, la corrida queda `parcial` y los demás siguen; nada importado antes se borra (RNF-36). 2b. La corrida supera su tope de tiempo o de registros → se detiene ordenadamente y la siguiente continúa. 3a. La fuente no dice qué países pueden postularse → se importa sin países y no se puede publicar hasta que el administrador los declare (RN-39). 4a. La fuente cierra o cancela una que ya estaba publicada → cambio pendiente «cerrada en la fuente» |
| **Postcondiciones** | Borradores nuevos o actualizados marcados como importados; cambios pendientes sobre publicadas; corrida registrada. Ninguna empresa ve nada nuevo hasta que un administrador publica |
| **Nota** | No usa IA: los datos se copian de la fuente, campo por campo. Categorías y requisitos los pone el administrador (RNF-23) |

#### CU-49 · Revisar convocatorias importadas *(nuevo v6, sesión 032)*

| Campo | Contenido |
|---|---|
| **Actor** | Administrador de Contenido (con MFA) |
| **Descripción** | Decidir qué se publica de lo que trajo el importador y aplicar los cambios que la fuente hizo sobre las publicadas |
| **Precondiciones** | Hay importadas en borrador o cambios pendientes |
| **Flujo principal** | 1. Abre «Importadas» en el panel: borradores importados, el que cierra antes primero, con su fuente, la fecha de importación, los países y lo que falta para cumplir RN-01. 2. Abre una y ve, al lado, los datos tal como llegaron de la fuente y el enlace a la ficha original. 3. Completa lo que falta —países si no llegaron, cobertura si Colombia es elegible, categorías, al menos dos requisitos sacados del documento oficial, el documento si la API no lo trajo— y publica (CU-05) |
| **Flujos alternos** | 1a. No sirve para la plataforma → «Descartar» con motivo: se borra el borrador y el identificador queda vetado para el importador (RN-38). 1b. Cambios pendientes → la pestaña «Cambios en la fuente» muestra, por publicada, el valor actual y el de la fuente; «Aplicar» lo escribe con la misma validación de RN-01 (si la deja incompleta, se rechaza) y «Descartar» lo archiva. 1c. «Cerrada en la fuente» → al aplicarlo, la convocatoria se despublica |
| **Postcondiciones** | Lo publicado cumple RN-01; queda quién publicó, aplicó o descartó, y cuándo (RNF-11) |
| **Incluye** | CU-02, CU-03, CU-04, CU-05 |

#### CU-50 · Carga masiva de convocatorias desde un archivo *(nuevo v6, sesión 034; mod. v6, sesiones 035 y 036: con sus documentos, por archivo, por enlace o arrastrados a cada fila; mod. v6, sesión 039: plantilla en Excel con instrucciones para un agente de IA, y ninguna fila sin TDR)*

| Campo | Contenido |
|---|---|
| **Actor** | Administrador de Contenido (con MFA) |
| **Descripción** | Crear muchas convocatorias de una vez a partir de un archivo CSV que el administrador llena en Excel (u otra hoja de cálculo) con la plantilla que descarga del panel, una fila por convocatoria y una columna por cada campo de la ficha, **junto con sus documentos oficiales (TDR, términos, anexos y formatos)**, que se eligen en el mismo paso *(sesión 035)* |
| **Precondiciones** | Las categorías que nombra el archivo ya existen y están activas (RF-06). Las fuentes pueden registrarse desde la misma vista previa (4d) |
| **Flujo principal** | 1. En `/admin/convocatorias`, «Carga masiva». 2. Descarga la plantilla (CSV con todas las columnas, una fila de ejemplo y la guía de cada columna en pantalla, con las fuentes y categorías válidas). 2a. *(Sesión 039)* O descarga la **plantilla en Excel**, generada en ese momento: la hoja de carga con los encabezados exactos, las **instrucciones para el agente de IA** que busca las convocatorias (solo fuentes oficiales, no inventar, al menos un enlace directo al TDR por fila), la guía de columnas y las listas válidas **vigentes** (fuentes y categorías activas, departamentos, países). La llena una persona o un agente y se guarda como CSV UTF-8 para el paso 3. 3. La llena —en la columna `documentos`, por cada convocatoria, el **enlace oficial** de cada documento o el nombre de un archivo suyo, con su tipo— y sube el CSV junto con los archivos que nombre. 3a. *(Sesión 036)* En la vista previa, arrastra a cada convocatoria los documentos que no nombró en el CSV y elige su tipo. 4. El servidor valida **cada fila** con las mismas reglas del editor (CU-02, RF-05, RF-06, RF-08, RF-116, RF-117) y muestra una vista previa: cuáles se crearían y, de las que no, **todos** sus errores con el número de fila y la columna; **cada archivo nombrado debe estar entre los elegidos y cumplir RNF-18 (formato y 20 MB)**. 5. «Crear N borradores» → el servidor vuelve a validar y crea **en `borrador`** solo las filas válidas, con datos, países, cobertura, categorías y requisitos; luego **cada documento se sube y se registra por el mismo camino de RF-07** (URL firmada de un solo uso, registro con el tamaño y el tipo reales); **los que vienen por enlace los descarga el servidor** con las barreras de RNF-37 y los registra igual *(sesión 036)*. 6. El resultado enlaza cada borrador al editor y dice qué documentos quedaron adjuntos; desde ahí se revisa y se publica una por una (CU-05) |
| **Flujos alternos** | 4a. Una fila repite una convocatoria que ya existe (mismo nombre y entidad, sin distinguir tildes ni mayúsculas) o que ya está más arriba en el archivo → se marca como duplicada y no se crea: subir el mismo archivo dos veces no duplica. 4b. El archivo no tiene las columnas obligatorias, no es CSV, está vacío o pasa de 200 filas → se rechaza entero con el motivo. 5a. Ninguna fila es válida → no se crea nada. 4c. Se eligió un archivo que ninguna fila nombra → se avisa y no se sube *(sesión 035)*. 4d. *(Sesión 037)* El archivo nombra una fuente que no está registrada → la vista previa la lista una sola vez, con las filas que la usan, y ofrece «Registrar fuente» con el nombre tal como viene en el archivo y, opcionales, el tipo de entidad y el sitio web; al registrarla (RF-04, con su misma validación) se vuelve a revisar el archivo y esas filas quedan listas si no tienen otro error. Una fuente que existe pero está **inactiva** se señala aparte, con el enlace a Fuentes para activarla: activar no se hace desde el archivo. 5b. Un documento no llega a subirse (red, formato real distinto de la extensión) → el borrador queda creado y el resultado dice cuál falta, para subirlo desde el editor *(sesión 035)*. 4e. *(Sesión 039)* Una fila no trae **ningún documento de tipo TDR** —ni en la columna `documentos` (enlace o archivo con `=TDR`, o sin tipo, que vale TDR) ni arrastrado a esa fila en la vista previa con tipo TDR— → la fila no se crea y su error lo dice. Si ese es su único error, la vista previa le muestra igual el recuadro para arrastrar el TDR; al agregarlo (o cambiar a TDR el tipo de uno arrastrado) la vista previa se repite y la fila queda lista. Quitarlo la devuelve a error. 5c. Un enlace no se puede descargar (el portal lo bloquea, pide iniciar sesión, no es un PDF, Word, Excel o ZIP, pasa de 20 MB o apunta a una dirección interna) → igual que 5b, con el motivo *(sesión 036)* |
| **Postcondiciones** | Borradores creados por el administrador (queda `creado_por`). **Nada se publica desde el archivo**: ninguna empresa ve una convocatoria cargada así hasta que un administrador la completa y la publica con RN-01 |
| **Nota** | No usa IA: cada dato sale del archivo. Lo que el archivo no trae queda vacío (RNF-23) |

### Módulo B — Búsqueda y descubrimiento (Usuario Empresa)

#### CU-07 · Explorar catálogo con filtros *(mod. v4; mod. v6, sesión 032)*

| Campo | Contenido |
|---|---|
| **Actor** | Usuario Empresa |
| **Descripción** | Camino directo de búsqueda, navegable sin suscripción activa (modo consulta) |
| **Precondiciones** | Sesión iniciada con cuenta de **empresa o entidad**. Visitantes y consultores no acceden al catálogo (RN-33) *(mod. v6)* |
| **Flujo principal** | 1. Abre el catálogo (publicadas y vigentes). 2. Busca por texto libre. 3. Aplica filtros combinables: tipo de proyecto, sector, entidad, rango de monto, **departamento —trae las convocatorias de ese departamento y las de cobertura nacional—** *(mod. v6, sesión 019)*, fecha de cierre; **y, desde la sesión 029, quién puede postular, región, alcance, monto con/sin informar, cierre en los próximos N días o en un año, apertura, tipo de documento, exigencia de documentos y número máximo de requisitos (RF-12)**. 4. Ordena los resultados (RF-94) y ve sus filtros activos como etiquetas que puede quitar una a una (RF-95). 5. Resultados en < 2 s |
| **Flujos alternos** | 2a. **Chips de búsqueda sugerida** clickeables ("innovación agro Antioquia", "cooperación internacional ambiental") que precargan filtros y enseñan a usar la herramienta *(nuevo v4)*. **Se derivan del catálogo vigente —las categorías y los departamentos más frecuentes entre las publicadas— para que ningún chip lleve a un resultado vacío** *(mod. v6, sesión 016)*. 4a. Sin resultados → chips alternativos y sugerencia de relajar filtros **3b. Por defecto el catálogo muestra solo las convocatorias a las que el país de la empresa puede postularse; con «incluir las de otros países» aparecen las demás, marcadas «Tu país no es elegible» y sin acciones (RN-39). Los montos se muestran en su moneda, con el equivalente aproximado en pesos cuando hay tasa de referencia (RN-40)** *(sesión 032)* |

#### CU-08 · Ver detalle y descargar documentos *(mod. v4, mod. v5)*

| Campo | Contenido |
|---|---|
| **Precondiciones** | Sesión con cuenta de empresa o entidad (RN-33) *(mod. v6)* |
| **Flujo principal** | 1. Abre la convocatoria. 2. Ve datos completos, categorías, requisitos y fechas. 3. Descarga documentos (URLs firmadas). 4. Dispone de tres acciones: **"Postular"** (CU-11), **"Generar documento con IA"** (CU-33) y **"Ir al portal de la entidad"** — abre el enlace oficial de postulación en una pestaña nueva *(v5)* |

#### CU-09 · Registrar proyecto *(mod. v4 — enriquecido)*

| Campo | Contenido |
|---|---|
| **Actor** | Usuario Empresa |
| **Descripción** | El proyecto deja de ser solo un conjunto de atributos de filtrado y pasa a ser **el insumo de contenido de la generación con IA**. Se llena una vez y se reutiliza en todas las postulaciones |
| **Flujo principal** | 1. **Datos de clasificación** (los que alimentan filtros y sugerencias): nombre, monto buscado, **departamento donde se ejecuta (uno, de la lista oficial, RN-34) y, opcional, el municipio o detalle en texto** *(mod. v6, sesión 019)*, categorías (tipo de proyecto, sector, tipo de entidad). 2. **Datos de contenido** (los que alimentan la IA): problema que resuelve, objetivo general, objetivos específicos, población beneficiaria, actividades principales, resultados esperados, duración en meses, presupuesto estimado y experiencia o trayectoria de la empresa. 3. El sistema calcula y muestra un **indicador de completitud del proyecto**, advirtiendo que a mayor completitud, mejor el documento generado |
| **Flujos alternos** | 0a. **Crear a partir de una explicación, con IA (CU-43):** antes del formulario, la empresa puede contar el proyecto escribiendo o dictando y recibir el formulario ya lleno para revisarlo. Es opcional; el formulario manual sigue disponible sin costo *(nuevo v6, sesión 030)*. 1a. Guardar con solo los datos de clasificación: sirve para buscar, pero al generar documento el sistema avisa qué falta. 2a. Editar o eliminar un proyecto propio. **Al eliminar se avisa antes de que se perderán sus documentos generados; un proyecto con encargos no se puede eliminar.** **Los montos (monto buscado, presupuesto) se escriben en formato colombiano, como en CU-02 2b** *(mod. v6, sesión 018)* |
| **Postcondiciones** | Proyecto disponible para sugerencias (CU-10), generación con IA (CU-33) y solicitud de consultor (CU-19). **Los campos que el indicador de completitud señala como faltantes se pueden diligenciar desde la propia ficha, sin volver al listado (RF-81)** *(ampliado en v6)* |

#### CU-43 · Crear el proyecto a partir de una explicación, con IA *(nuevo v6, sesión 030; mod. v6, sesión 031)*

| Campo | Contenido |
|---|---|
| **Actor** | Usuario Empresa, con apoyo del Servicio de IA |
| **Descripción** | Atajo opcional de CU-09: la empresa cuenta su proyecto con sus palabras —escribiendo o dictando— y la IA lo convierte en un **proyecto** con los datos de clasificación (los que usan los filtros y las sugerencias) y los de contenido. **El proyecto se guarda en cuanto llega la propuesta y se abre su ficha, donde la empresa revisa y edita cada parte** *(mod. sesión 031, decisión del Product Owner)* |
| **Precondiciones** | Sesión de empresa; **un plan que incluya el proyecto con IA (RN-41: Esencial o Pro)** *(mod. sesión 042)*; saldo de créditos suficiente para la tarifa de crear un proyecto (RN-17) |
| **Flujo principal** | 1. En "Nuevo proyecto", antes del formulario, ve la opción "Cuéntanos tu proyecto". 2. Escribe la explicación o pulsa el **micrófono**: si el navegador lo permite, las palabras aparecen en el cuadro mientras habla (dictado en vivo, *mod. sesión 031*); si no, graba y, al detener, el audio se transcribe. En los dos casos el texto queda en el cuadro, donde se puede corregir (RF-97). 3. Pulsa "Crear con IA". 3b. **Preguntas de precisión** *(sesión 047, RF-123)*: el sistema muestra el diagnóstico de la idea y, si dos o más dimensiones están incompletas, hasta 7 preguntas; la empresa responde u omite y pulsa "Crear proyecto". 4. El sistema envía la explicación y las respuestas junto con la lista oficial de departamentos y las categorías activas, y recibe una propuesta: nombre, descripción, monto buscado, departamento, municipio, categorías y los nueve campos de contenido, más la lista de lo que la explicación no dice (RF-96). 5. Se descuenta la tarifa. 6. El sistema guarda la propuesta como proyecto (CU-09, con las mismas validaciones de `guardar_proyecto`). 7. Se abre la **ficha del proyecto** con el aviso «Creado con IA», la lista de lo que la explicación no dijo y cada parte —datos, clasificación y los nueve campos de contenido— con su botón para editarla. 8. Desde el aviso, la empresa va a las **sugerencias del proyecto (CU-10)**, ordenadas por compatibilidad (RF-98) |
| **Flujos alternos** | 1a. Prefiere llenarlo a mano → "Llenar el formulario" abre CU-09 vacío, sin costo. 2a. El navegador no graba o el permiso del micrófono se niega → se avisa y se puede escribir. 2b. La grabación llega a 5 minutos → se detiene sola y se transcribe lo grabado. 2c. Falla la transcripción → se avisa, el texto ya escrito se conserva y no se cobra. 3a. Explicación de menos de 80 caracteres → se pide más detalle, sin llamar a la IA. 3b. Sin crédito o sin suscripción vigente → se explica y se ofrecen el formulario manual y la compra de créditos. 4a. La IA falla o no responde a tiempo → se avisa, **no se cobra** (RN-17) y la explicación se conserva para reintentar. 6a. El guardado falla (p. ej., se corta la conexión) → la propuesta no se pierde: se abre el formulario de CU-09 lleno con ella para guardarlo a mano; el crédito ya se consumió, porque la propuesta se entregó, y se advierte antes de cerrar |
| **Postcondiciones** | Proyecto creado como en CU-09, con categorías y departamento; consumo de IA registrado con su crédito (RF-52). **Ni la explicación ni el audio se guardan** |
| **Nota** | La IA **propone, no decide**: la empresa revisa y corrige los atributos en la ficha y la compatibilidad sigue siendo el cruce determinístico de CU-10 (RN-05). La IA no inventa: un monto, una cifra, un plazo o un antecedente que la explicación no dice queda vacío y se señala (RNF-23, RN-37) |


#### CU-44 · Ver el inicio de la empresa *(nuevo v6, sesión 031)*

| Campo | Contenido |
|---|---|
| **Actor** | Usuario Empresa |
| **Descripción** | Pantalla de entrada del portal: resume en una sola vista lo que la empresa tiene y lo que le conviene hacer. **Solo presenta datos que ya existen** (catálogo, proyectos, sugerencias de CU-10, postulaciones y créditos); no crea reglas ni cálculos nuevos |
| **Precondiciones** | Sesión de empresa. Con la suscripción vencida las sugerencias no se calculan (CU-10, RN-16) y esa parte se omite |
| **Flujo principal** | 1. Entra al portal y ve el saludo con la fecha y una línea de resumen. 2. Ve cuatro indicadores: convocatorias compatibles, postulaciones activas, monto máximo en juego y créditos de IA. 3. Ve los fondos disponibles por mes de cierre, los próximos cierres, las sugeridas con su porcentaje y el avance de sus postulaciones. 4. Cada bloque lleva a su pantalla (catálogo, ficha, postulaciones) |
| **Flujos alternos** | 2a. Sin proyectos → en vez de sugeridas se invita a crear el primero (CU-09 o CU-43). 2b. Sin postulaciones → se invita a explorar el catálogo. Un bloque sin datos no se dibuja con valores inventados (RNF-23) |
| **Postcondiciones** | Ninguna: es de solo lectura |


#### CU-45 · Guardar convocatorias *(nuevo v6, sesión 031)*

| Campo | Contenido |
|---|---|
| **Actor** | Usuario Empresa |
| **Descripción** | Marcar convocatorias del catálogo para revisarlas después, sin postular |
| **Precondiciones** | Sesión de empresa. La convocatoria es una que la empresa ya puede ver (RN-33) |
| **Flujo principal** | 1. En la tarjeta del catálogo o en la ficha, pulsa el marcador «Guardar». 2. El sistema la guarda para esa empresa. 3. En «Guardadas» ve sus convocatorias guardadas, de la más reciente a la más antigua. 4. Pulsa de nuevo el marcador para quitarla |
| **Flujos alternos** | 1a. La convocatoria ya cerró → sigue en «Guardadas», atenuada y sin acciones (RN-02), y no se puede volver a guardar. 2a. Falla el guardado → la marca vuelve a como estaba y se avisa |
| **Postcondiciones** | La convocatoria queda (o deja de estar) en las guardadas de la empresa. Si cierra en los próximos 7 días, aparece en la campana (RF-105) |

#### CU-46 · Ajustes de la cuenta *(nuevo v6, sesión 031)*

| Campo | Contenido |
|---|---|
| **Actor** | Usuario Empresa |
| **Descripción** | Ver los datos de la cuenta y cambiar las preferencias de este navegador |
| **Precondiciones** | Sesión de empresa |
| **Flujo principal** | 1. Abre «Ajustes». 2. Ve la empresa, la persona de contacto y el correo con que se registró. 3. Puede pedir el cambio de contraseña (lleva a CU-15), cerrar la sesión, elegir el tema (claro, oscuro o el del sistema) y restablecer el menú lateral |
| **Postcondiciones** | El tema y el menú se recuerdan en este navegador; los datos de la cuenta no cambian desde aquí |


#### CU-52 · Buscar y publicar convocatorias con el agente de búsqueda (automático) *(nuevo v6, sesión 046)*

| Campo | Contenido |
|---|---|
| **Actor** | Agente de búsqueda (rutina programada de Claude, actor de sistema) |
| **Descripción** | Mantener el catálogo al día sin trabajo manual: cada 2 días el agente busca convocatorias financieras abiertas **a las que Colombia puede postularse**, en fuentes oficiales de cualquier país o región, y entrega **al menos 10 nuevas**, con su TDR, para que se publiquen solas (RN-42; mod. 8-dic) |
| **Precondiciones** | La vía del agente está configurada (RNF-38) y la rutina tiene la clave |
| **Flujo principal** | 1. La rutina se dispara (cada 2 días). 2. Pide `GET /api/agente/convocatorias/listas`: fuentes, categorías, países, monedas y las convocatorias que ya existen. 3. Busca en fuentes oficiales —entidades de gobierno, agencias de cooperación, bancos de desarrollo, fundaciones y programas internacionales de cualquier país— convocatorias abiertas con fecha de cierre futura, y descarta las que ya existen. 4. Para cada candidata confirma en la página oficial nombre, entidad, fechas, montos y moneda, países elegibles, requisitos y el enlace directo al TDR; lo que no encuentra lo deja vacío. 5. Entrega las nuevas en lotes de hasta 10 con `POST /api/agente/convocatorias`, con las claves de las columnas de la carga masiva (RF-118). 6. El sistema valida cada una igual que la carga masiva, registra la fuente si no existe, crea la convocatoria, descarga su TDR (RNF-37) y **la publica si cumple RN-01**. 7. El sistema responde por convocatoria: publicada, en borrador (y qué le falta), duplicada o rechazada (y por qué). 8. La rutina corrige lo rechazado si puede y termina con un informe: candidatas revisadas, publicadas, en borrador y descartadas |
| **Flujos alternos** | 3a. Lleva menos de 10 → sigue con otras fuentes y regiones; solo para si agotó la lista o el tiempo, y lo dice en el informe (RN-42). 3b. La convocatoria no admite a Colombia → se descarta; si se entrega, el servidor la rechaza. 6a. La categoría no existe → rechazada con el motivo; la lista válida está en el paso 2. 6b. El TDR no descarga (enlace roto, HTML, más de 20 MB) → queda en borrador con el motivo. 6c. Le falta algo de RN-01 (descripción, categoría, dos requisitos, cobertura si Colombia es elegible) → queda en borrador. 6d. Ya existe (mismo nombre y entidad) → duplicada, no se toca la existente. 6e. Clave ausente o equivocada → 401 y nada se escribe |
| **Postcondiciones** | Convocatorias nuevas publicadas o en borrador, marcadas como cargadas por el agente; la entrega queda en `entregas_agente`. Nada existente cambia |

#### CU-51 · Recorrido guiado de bienvenida *(nuevo v6, sesión 038)*

| Campo | Contenido |
|---|---|
| **Actor** | Usuario Empresa |
| **Descripción** | Conocer, la primera vez que entra, para qué sirve cada sección del portal |
| **Precondiciones** | Sesión de empresa. La cuenta no ha visto ni omitido el recorrido |
| **Flujo principal** | 1. Al entrar al portal por primera vez, el sistema muestra un mensaje de bienvenida. 2. Pulsa «Empezar». 3. El sistema resalta, una por una, cada sección del menú y de la barra superior (inicio, buscador, convocatorias, sugeridas, beneficios tributarios, guardadas, proyectos, postulaciones, documentos con IA, directorio, encargos, plan y créditos, medidor de créditos, notificaciones y ajustes) con un recuadro pequeño al lado que explica qué se hace ahí, y el avance «paso N de M». 4. Avanza con «Siguiente» o retrocede con «Anterior». 5. En el último paso pulsa «Terminar». 6. El sistema registra en la cuenta que el recorrido se vio y no lo vuelve a mostrar solo |
| **Flujos alternos** | 2a. Pulsa «Omitir tutorial» (o Esc) en cualquier paso → el recorrido se cierra y se registra como visto. 3a. La sección no está a la vista (pantalla angosta, grupo del menú plegado) → el recuadro se muestra centrado, sin resaltar nada. 6a. Quiere verlo otra vez → en «Ajustes», «Ver el recorrido» lo abre desde el principio. 6b. Falla el registro → el recorrido se cierra igual; puede volver a aparecer en el siguiente ingreso |
| **Postcondiciones** | `perfiles.recorrido_visto_at` queda con la fecha del primer cierre. El recorrido no cambia ningún dato de negocio ni consume créditos |


#### CU-47 · Editar un apartado del proyecto, a mano o con IA *(nuevo v6, sesión 031)*

| Campo | Contenido |
|---|---|
| **Actor** | Usuario Empresa, con apoyo del Servicio de IA |
| **Descripción** | Cambiar una sola parte del proyecto —nombre, descripción, monto, ubicación, cada grupo de categorías o cualquiera de los nueve campos de contenido— sin abrir el formulario completo, y pedirle a la IA que reescriba ese apartado |
| **Precondiciones** | Sesión de empresa; proyecto propio (RN-30). Para la IA: suscripción vigente y saldo para la tarifa «editar apartado» (RN-17) |
| **Flujo principal** | 1. En la ficha del proyecto pulsa el lápiz de un apartado. 2. Se abre el editor solo con ese apartado, en una caja grande que se puede agrandar. 3. Edita a mano, o pulsa «Editar con IA», escribe o dicta qué quiere cambiar (RF-97) y pulsa «Proponer cambio». 4. La IA devuelve el texto nuevo usando solo lo que ya dice el proyecto; lo que falte queda como [COMPLETAR: …] y se lista. 5. Se descuenta la tarifa. 6. La empresa pulsa «Usar esta versión» (pasa a la caja) o «Descartar». 7. Pulsa «Guardar cambios» (CU-09) |
| **Flujos alternos** | 2a. Quiere ver todo → «Ver todo el proyecto» abre el formulario completo. 3a. Sin crédito o sin suscripción vigente → se explica y se puede seguir a mano. 4a. La IA falla o tarda → se avisa y no se cobra (RN-17). 6a. Cierra sin guardar → lo aceptado no se guarda; la tarifa ya se cobró porque la propuesta se entregó |
| **Postcondiciones** | El apartado queda como la empresa lo guardó; consumo registrado (RF-52). La petición a la IA no se guarda |
| **Nota** | Solo los apartados de texto tienen «Editar con IA»; monto, duración, presupuesto, ubicación y categorías se editan a mano (la IA no propone cifras, RNF-23) |

#### CU-10 · Obtener convocatorias sugeridas *(mod. v4 — porcentaje)*

| Campo | Contenido |
|---|---|
| **Precondiciones** | Proyecto registrado + **un plan que incluya las sugerencias (RN-41: Esencial o Pro)** *(mod. sesión 042)* |
| **Flujo principal** | 1. Abre "Sugerencias" desde su proyecto. 2. El sistema cruza categorías proyecto × convocatoria vigente, más monto y ubicación. **La ubicación coincide si la convocatoria es de cobertura nacional o si incluye el departamento del proyecto; el monto, si el monto buscado cae dentro del rango (un extremo que la entidad no informó no pone límite). Un criterio sobre el que el proyecto no tiene dato no coincide** *(mod. v6, sesión 019)*. 3. Presenta cada resultado con un **porcentaje de compatibilidad** (criterios coincidentes sobre criterios evaluados) y el desglose de qué coincide y qué no. 4. Ordena de mayor a menor compatibilidad. 5. Responde en < 3 s |
| **Flujos alternos** | 2a. Sin coincidencias → indica qué atributo restringe más: **primero, los datos que le faltan al proyecto (categoría de algún tipo, monto o departamento), con el enlace para completarlos (RF-81); después, las convocatorias vigentes más cercanas —hasta 5, las que cierran antes— en 0 % y con su desglose, para que se vea por qué no coinciden. Si al proyecto no le falta nada, lo dice así: ninguna vigente coincide en ningún criterio** *(mod. v6, sesión 019)*. *Se descartó "el criterio que menos vigentes cumplen": sin ninguna coincidencia los cinco empatan en cero (decisión del Product Owner, sesión 019).* 2b. Sin suscripción vigente → no se calculan; se ofrece suscribirse |
| **Nota** | El porcentaje es presentación del mismo cálculo determinístico de coincidencias: **no interviene IA** y así se comunica al usuario (RN-05). **Solo se sugieren convocatorias a las que el país de la empresa puede postularse (RN-39); el monto en otra moneda se compara con la tasa de referencia (RN-40)** *(sesión 032)* |

#### CU-36 · Ver indicadores públicos del catálogo *(nuevo v4)*

| Campo | Contenido |
|---|---|
| **Actor** | Visitante / Usuario Empresa |
| **Descripción** | La landing muestra contadores calculados en vivo desde el catálogo: convocatorias vigentes, monto total disponible en COP, número de entidades convocantes y consultores aprobados. **Son solo cifras agregadas: el visitante no ve ninguna convocatoria; para explorarlas debe registrarse como empresa o entidad (RN-33)** *(mod. v6)* |
| **Flujo principal** | 1. El visitante abre la landing. 2. El sistema calcula los indicadores sobre convocatorias publicadas vigentes (con caché de 1 hora). 3. Los muestra como prueba social junto al llamado a registrarse |
| **Postcondiciones** | Ninguna (consulta pública) |

### Módulo C — Postulación y seguimiento (Usuario Empresa)

#### CU-11 · Iniciar postulación *(mod. v6, sesión 020)*

| Campo | Contenido |
|---|---|
| **Precondiciones** | Convocatoria publicada y vigente + **un plan que incluya las postulaciones (RN-41: Esencial o Pro)** *(mod. sesión 042)* |
| **Flujo principal** | 1. "Postular" desde la ficha. 2. Opcionalmente vincula un proyecto. 3. Se crea la postulación **en preparación** —siempre en ese estado, lo fija el servidor— y se **copian** los requisitos como checklist |
| **Flujos alternos** | 1a. Cerrada o despublicada → bloqueado. 1b. Sin suscripción → modal de suscripción. **1c. Ya existe una postulación en curso (no cerrada) de la empresa para ese mismo par proyecto-convocatoria —o sin proyecto, si no eligió ninguno— → no se crea otra: se abre la existente (RN-35)** |
| **Nota** | La postulación es un **expediente de preparación**: la radicación se hace en el portal de la entidad (RN-19) |

#### CU-12 · Gestionar checklist *(mod. v6, sesión 020)*

| Campo | Contenido |
|---|---|
| **Flujo principal** | 1. Abre la postulación. 2. Marca ítems completados o pendientes. 3. El sistema recalcula el porcentaje de avance |
| **Flujos alternos** | **2a. La postulación está cerrada → el checklist se muestra solo para lectura y el servidor rechaza cualquier cambio. En los demás estados, incluso después de presentada, se sigue marcando (RN-35)** |

#### CU-13 · Actualizar estado de postulación *(mod. v5; mod. v6, sesión 020)*

| Campo | Contenido |
|---|---|
| **Flujo principal** | 1. Cambia el estado siguiendo el grafo declarado (RF-83): en preparación → presentada → en evaluación → aprobada/rechazada → cerrada, y desde cualquier estado no cerrado se puede cerrar; **solo se ofrecen los estados alcanzables desde el actual, y las transiciones terminales piden confirmación**. Una cerrada no se reabre. 2. Cada transición queda en el historial con quién y cuándo. **3. El detalle de la postulación ofrece "Generar documento con IA" (CU-33) si aún no existe un documento para ese proyecto-convocatoria, o "Editar documento" (CU-34) si ya existe. 4. Botón "Ir al portal de la entidad", que abre el enlace oficial de postulación en una pestaña nueva — refuerza que la radicación se hace ahí, no en la plataforma (RN-19). 5. Botón "Solicitar consultor" (CU-19), con el proyecto y la convocatoria de la postulación ya preseleccionados (tipo de ayuda fijo en "convocatoria específica") (RF-28)** |
| **Flujos alternos** | 1a. Panel con todas las postulaciones activas, avance y fechas. **3a. Si la postulación no tiene un proyecto vinculado (CU-11, flujo 2), el botón primero pide elegir o vincular uno antes de continuar a la generación. El proyecto se vincula una sola vez: una postulación que ya tiene proyecto no lo cambia, y no se puede vincular un proyecto que ya tenga otra postulación en curso sobre la misma convocatoria (RN-35, sesión 020). 5a. Igual restricción aplica a "Solicitar consultor": sin proyecto vinculado, primero pide elegir o vincularlo** |

### Módulo D — Cuenta

#### CU-14 · Registrarse / iniciar sesión *(mod. v6; mod. v6, sesión 021)*

| Campo | Contenido |
|---|---|
| **Actor** | Visitante (futura empresa o entidad, o consultor) |
| **Flujo principal** | 1. La entrada (landing, registro e inicio de sesión) muestra **dos puertas: "Soy empresa o entidad" y "Soy consultor"**. Ninguna pantalla pública ofrece el rol administrador (RF-84, RF-85). 2. **Registro:** elige la puerta, escribe correo y contraseña, **marca la casilla obligatoria de autorización del tratamiento de sus datos personales (Ley 1581 de 2012, RF-88)** *(mod. v6, sesión 021)* y confirma su correo; la puerta fija el rol de la cuenta. 3. Empresa → portal Empresa con trial de **7 días** y 3 créditos de IA. Consultor → portal Consultor con perfil "incompleto". 4. **Inicio de sesión:** correo y contraseña desde cualquiera de las dos puertas; la cuenta entra siempre al portal de su rol. 5. Recuperación de contraseña |
| **Flujos alternos** | 2a. El correo ya tiene cuenta → no se crea otra; se ofrece iniciar sesión. 4a. La puerta elegida no coincide con el rol de la cuenta → se le lleva a su portal real con el aviso "Tu cuenta es de empresa" / "Tu cuenta es de consultor". 4b. La cuenta es de administrador → pasa directo a la verificación en dos pasos (CU-38), sin ningún aviso que delate la existencia del panel |
| **Postcondiciones** | Cada cuenta tiene un único rol, fijado al registrarse. Este caso de uso **nunca** produce un administrador: ese rol solo nace de CU-41 (RN-06, RN-32) |

### Módulo E — Perfil del consultor (Consultor)

#### CU-15 · Registrarse como consultor

| Campo | Contenido |
|---|---|
| **Flujo principal** | 1. Se registra por la puerta **"Soy consultor"** (CU-14) *(mod. v6)*. 2. Se crea la cuenta y el perfil vacío. 3. Solo accede a la edición de su perfil hasta ser aprobado |

#### CU-16 · Crear y editar perfil de consultor *(mod. v6, sesión 021)*

| Campo | Contenido |
|---|---|
| **Precondiciones** | Consentimiento de tratamiento de datos aceptado. **Se da al registrarse (CU-14, RF-88)**; una cuenta creada antes de que existiera la casilla lo acepta en el editor antes de su primer guardado, y el servidor rechaza guardar sin él *(sesión 021)* |
| **Flujo principal** | 1. Foto, nombre profesional, descripción. 2. Especialidades del catálogo de categorías. 3. Página web y redes (LinkedIn, Instagram, Facebook, otras). 4. Portafolio: proyectos previos con nombre, entidad, año, descripción y resultado. 5. Hoja de vida en PDF |
| **Flujos alternos** | Cambios de portafolio o redes tras la aprobación no requieren re-aprobación. **1a.** Con el perfil `en_revision` o `aprobado`, el servidor rechaza un guardado que lo deje sin alguno de los mínimos de CU-17 (foto, descripción, ≥1 especialidad, hoja de vida): lo que la revisión aprobó no se puede vaciar después *(sesión 021)*. **1b.** El nombre profesional no puede quedar vacío: es lo que identifica al consultor en el directorio *(sesión 021)* |
| **Nota** *(v5)* | El consultor los carga y el administrador los usa para verificar veracidad en CU-25; **la empresa solo los ve si tiene una solicitud activa —aceptada, encargo `en_curso`— con ese consultor** (RN-12, CU-21) |

#### CU-17 · Enviar perfil a revisión

| Campo | Contenido |
|---|---|
| **Precondiciones** | Mínimos: foto, descripción, ≥1 especialidad y hoja de vida |
| **Flujo principal** | 1. "Enviar a revisión". 2. **El servidor comprueba los mínimos —y que la foto y la hoja de vida existan de verdad en Storage— y rechaza enumerando lo que falta** *(sesión 021)*. 3. Pasa a `en_revision` y entra a la bandeja de administradores. 4. Ve el estado de su solicitud |
| **Flujos alternos** | 3a. Rechazado → ve el motivo, corrige y reenvía sin límite |

#### CU-18 · Gestionar encargos *(mod. v5; mod. v6)*

| Campo | Contenido |
|---|---|
| **Precondiciones** | Perfil aprobado. Para aceptar nuevos: suscripción activa |
| **Flujo principal** | 1. Ve solicitudes: proyecto (contenido completo, RF-68), convocatoria si aplica, tarea y tipo de ayuda — si es "buscar convocatoria", ve los datos de clasificación del proyecto para orientar la búsqueda (RF-69). 2. **Acepta** (revela el correo de la empresa, RF-70) o **rechaza**. 3. Si el tipo de ayuda es "buscar convocatoria", **una vez aceptado busca en el catálogo vigente desde el encargo, con las sugerencias del proyecto como punto de partida (RF-91), y propone candidatas con una nota de por qué sirven (RF-92); la empresa elige una y el encargo sigue con esa convocatoria (RF-93)** *(mod. v6, sesión 024: antes, candidatas en texto libre)*. 4. Registra notas de avance. 5. Marca finalización → la empresa puede calificar |
| **Flujos alternos** | **2a.** Suscripción vencida → termina los encargos en curso, no acepta nuevos. Igual que en CU-27, pasan a `cancelado` con motivo registrado ("Suscripción del consultor vencida") — mismo efecto en el dato, dos disparadores distintos (RN-10, RN-29). En el MVP este disparador es el job diario de `pg_cron` (CU-32); no tiene un botón equivalente en el prototipo mientras no exista ese job |
| **Detalle** *(mod. v6, sesión 023, Sprint 4 paso 3)* | Todo se valida en la base, con la sesión del consultor: solo responde, registra avances o completa el consultor del encargo, y cada acción exige el estado de origen del grafo de docs/05 §9.23 (`pendiente` → `en_curso` o `rechazado`; `en_curso` → `completado`). 1. La solicitud trae el contenido del proyecto, sus categorías y su departamento, la convocatoria con sus requisitos si la hay y, si el encargo quedó vinculado a una postulación, su checklist en solo lectura (RN-25). 2. Rechazar no lleva motivo. Mientras no existan planes con precio (Sprint 5), **aceptar no exige suscripción** (RN-10 transitorio, igual que RN-08). 4. Las notas de avance las escribe solo el consultor, mientras el encargo está `en_curso`; la empresa las lee. 5. Completar fija la fecha y suma uno al contador del consultor (RF-33). El correo de la empresa sigue visible en `completado` y `calificado` (RN-26) |

### Módulo F — Contratación de consultores (Usuario Empresa)

#### CU-19 · Solicitar consultor para una tarea *(mod. v5)*

| Campo | Contenido |
|---|---|
| **Precondiciones** | Proyecto registrado + **un plan que incluya los consultores (RN-41: Pro)** *(mod. sesión 042)* |
| **Flujo principal** | 1. "Solicitar consultor" en la ficha del proyecto. **2. Elige el tipo de ayuda: (a) ayuda con una convocatoria específica — busca por nombre y selecciona de su catálogo o postulaciones la convocatoria a la que quiere aplicar (RF-75); o (b) ayuda para encontrar una convocatoria — no selecciona ninguna.** 3. Describe la tarea (título y descripción, complementaria al contexto ya adjunto). **4. El sistema adjunta automáticamente los datos de contenido del proyecto y, si aplica, los de la convocatoria elegida y sus requisitos (RF-68).** 5. Elige camino: directorio (CU-20) o **pedir ayuda al equipo de la plataforma (CU-23)** *(sesión 023: antes "asignación interna")* |
| **Flujos alternos** | **1a.** También se abre directo desde la tarjeta del proyecto en el listado (`/proyectos`), sin entrar a la ficha completa — mismo modal, mismo resultado (RF-28). **2a.** Si elige "convocatoria específica" y ya existe una postulación en curso de ese proyecto a esa convocatoria, se vincula automáticamente — el consultor verá también el checklist. **2b.** Iniciado desde el detalle de una postulación (CU-13): el proyecto y la convocatoria quedan preseleccionados (tipo de ayuda fijo en "convocatoria específica"); si la postulación no tiene proyecto vinculado, primero pide vincular uno |

#### CU-20 · Explorar directorio de consultores *(mod. v5)*

| Campo | Contenido |
|---|---|
| **Descripción** | Solo consultores aprobados, activos y con suscripción vigente |
| **Flujo principal** | 1. Tarjetas con foto, nombre, rating, especialidades y encargos completados. 2. Filtra por especialidad y rating. 3. Entra al perfil de un consultor (CU-21), desde donde puede solicitarlo directamente sin depender de haber iniciado la solicitud desde CU-19 **(RF-74, nuevo v5)** |
| **Detalle** *(mod. v6, sesión 022, decisiones del Product Owner)* | Los consultores del **equipo interno no aparecen** en el directorio *(sesión 023: la asignación interna se retiró; ver CU-23)*. Mientras no existan planes con precio (Sprint 5), no se exige la suscripción vigente (RN-08 transitorio). El orden es por rating y, a igualdad, por encargos completados. La foto se sirve por URL firmada (RNF-16) |
| **Flujos alternos** | 1a. Directorio vacío → ofrece directamente pedir ayuda al equipo de la plataforma (CU-23). **1b. Si ya inició una solicitud desde la ficha de un proyecto (CU-19), un aviso lo recuerda y cada tarjeta lleva directo a confirmarla en el perfil elegido** |

#### CU-21 · Ver perfil del consultor *(mod. v5)*

| Campo | Contenido |
|---|---|
| **Flujo principal** | 1. Rating con reseñas, descripción, portafolio. **2. Sitio web, redes y hoja de vida solo si existe una solicitud activa entre ese consultor y la empresa que está mirando (RN-12, RF-80) — que otra empresa tenga una solicitud abierta con él no habilita a las demás; sin solicitud propia, esos campos aparecen ocultos con una nota de por qué. 3. Botón "Solicitar a este consultor": elige un proyecto propio (y, si aplica, el tipo de ayuda y la convocatoria — con buscador por nombre, RF-75 — igual que CU-19) o una postulación propia ya vinculada a un proyecto — la postulación resuelve proyecto y convocatoria en un solo paso. 4. Describe la tarea y confirma: crea el encargo `pendiente` vía directorio, el mismo resultado que CU-22, sin pasar antes por CU-19/CU-20 (RF-74, nuevo v5)** |
| **Flujos alternos** | **3a.** Si ya trae una solicitud iniciada desde su proyecto (CU-19 → CU-20), el botón pasa a ser "Solicitar para mi tarea" y usa esos datos en vez de abrir el selector. **3b.** Sin proyectos ni postulaciones propias → invita a crear un proyecto primero |
| **Detalle** *(mod. v6, sesión 022, decisión del Product Owner)* | **Antes de que el consultor acepte, el perfil muestra solo foto, nombre, descripción, especialidades, rating con reseñas y portafolio: ningún dato de contacto.** Una solicitud `pendiente` no revela nada. **Cuando el consultor acepta** (encargo `en_curso`, CU-23), la empresa de ese encargo ve sitio web, redes y hoja de vida (por URL firmada de 15 minutos), además del correo que revela RF-70. Al cerrarse el encargo, se vuelven a ocultar (RF-80). Un consultor que no está aprobado, o que es del equipo interno, responde "no encontrado" en el perfil del directorio |
| **Nota** | La restricción de redes protege el sentido de la suscripción del consultor: si fueran públicas desde el perfil, la empresa podría contactarlo por fuera sin pasar nunca por la plataforma |

#### CU-22 · Enviar solicitud a un consultor *(mod. v5; mod. v6)*

| Campo | Contenido |
|---|---|
| **Flujo principal** | 1. Envía la solicitud: tarea + tipo de ayuda + contexto del proyecto y convocatoria ya adjuntos, sea desde CU-19 o elegidos directamente en el perfil del consultor (CU-21, RF-74). 2. Queda `pendiente`. **3. El consultor ve el contexto completo antes de decidir. 4. Acepta (→ `en_curso`): el sistema revela a ambas partes el correo de contacto de la otra (RF-70), o rechaza** |
| **Flujos alternos** | 4a. Rechazada → puede enviarla a otro o pedir ayuda al equipo de la plataforma (CU-23); el correo **no** se revela. **1a.** *(nuevo v6, sesión 023)* Ya tiene una solicitud `pendiente` o un encargo `en_curso` de ese proyecto con ese mismo consultor → se rechaza con aviso (RN-36); a otro consultor sí puede pedírsela en paralelo. **1b.** *(nuevo v6, sesión 023)* La convocatoria elegida ya no está publicada y vigente → se rechaza (igual que RF-78). **2a.** *(nuevo v6, sesión 023)* Mientras siga `pendiente`, la empresa puede **retirarla** (RF-89): pasa a `cancelado` con el motivo "Retirada por la empresa" y el consultor la ve en su historial |
| **Nota** *(v5)* | Tiene dos puntos de entrada equivalentes — desde el proyecto (CU-19 → CU-20 → CU-21) o directo desde el directorio/perfil (CU-20/21, RF-74) — ambos producen el mismo encargo `pendiente` vía `directorio` |
| **Propuestas del consultor** *(nuevo v6, sesión 024)* | Si el encargo es "buscar convocatoria" y está `en_curso`: 5. La empresa ve en su encargo las convocatorias que propuso el consultor, cada una con su nota y el porcentaje de compatibilidad con el proyecto. 6. **Elige una** (RF-93): queda como la convocatoria del encargo, que sigue en curso. 7. Se le ofrece **"Postular"** con ese proyecto; la postulación se vincula sola al encargo y el consultor ve su checklist (RN-25). **5a.** Ninguna le sirve → no elige; puede seguir esperando propuestas o calificar al completarse el encargo. **6a.** La convocatoria elegida cerró o se despublicó desde que se propuso → se rechaza la elección con aviso (RF-78). **6b.** Ya eligió una → la elección no se cambia |

#### CU-23 · Pedir ayuda al equipo de la plataforma *(mod. v6, sesión 023 — antes "Solicitar asignación de consultor interno")*

| Campo | Contenido |
|---|---|
| **Flujo principal** | 1. "Pedir ayuda a nuestro equipo". 2. La solicitud queda `esperando_asignacion` (el identificador del estado se conserva; en pantalla, "Esperando a nuestro equipo") con el contexto ya adjunto (CU-19), y aparece en la bandeja del panel con un contador (CU-26). 3. **Un administrador contacta a la empresa por correo, fuera de la plataforma, y la marca como contactada** → `atendido`. 4. La empresa la ve como "Atendida por nuestro equipo": el resto de la conversación sigue por correo, sin consultor asignado, sin avances y sin calificación |
| **Flujos alternos** | **2a.** Ya tiene una solicitud al equipo esperando para ese proyecto → se rechaza con aviso (RN-36). **2b.** Mientras siga esperando, la empresa puede **retirarla** (RF-89) → `cancelado` con el motivo "Retirada por la empresa" |
| **Nota** *(sesión 023, decisión del Product Owner)* | Se descarta la asignación de un consultor del equipo interno desde la plataforma: el equipo atiende directamente por correo. No hay aviso por correo a los administradores hasta que exista SMTP propio; el aviso es la bandeja y el contador del panel. Como no hay consultor, RF-70 no aplica: el administrador ya ve el correo de la empresa en la bandeja |

#### CU-24 · Calificar al consultor

| Campo | Contenido |
|---|---|
| **Precondiciones** | Encargo `completado` sin calificación previa |
| **Flujo principal** | 1. El sistema invita a calificar. 2. 1 a 5 estrellas + comentario opcional. 3. Se guarda (inmutable), se recalcula el rating y el encargo pasa a `calificado` |
| **Detalle** *(sesión 023)* | Solo la empresa del encargo, sobre un encargo `completado` del directorio; la base impide la segunda calificación (RNF-17). El comentario admite hasta 1 000 caracteres. El rating es el promedio de todas las calificaciones del consultor, recalculado en la base; el contador de completados ya avanzó al completar (RF-33) |

### Módulo G — Gestión de consultores (Administrador)

#### CU-25 · Revisar solicitudes de ingreso

| Campo | Contenido |
|---|---|
| **Flujo principal** | 1. Bandeja de perfiles `en_revision`. 2. Revisa información, portafolio y hoja de vida. 3. **Aprueba** (entra al directorio y comienza su suscripción) o **rechaza con motivo obligatorio** |
| **Nota** *(sesión 021)* | **Mientras no existan planes con precio (Sprint 5), aprobar no crea suscripción y el directorio no la exige** (RN-08, decisión del Product Owner). La suscripción desde la aprobación vuelve con los planes |
| **Detalle** *(mod. v6, sesión 022)* | 2. La bandeja muestra, por perfil: foto, nombre, descripción, especialidades, portafolio, sitio web, redes, **el motivo del rechazo anterior si es un reenvío** y la hoja de vida, que el administrador abre por **URL firmada de 15 minutos** (RNF-16). 3. Aprobar o rechazar se valida en la base: solo se revisa un perfil `en_revision`, y se registra quién y cuándo (`revisado_por`, `revisado_at`). Aprobar borra el motivo del rechazo anterior |
| **Flujos alternos** *(nuevo v6, sesión 022)* | **3a.** Otro administrador ya lo revisó (el perfil dejó de estar `en_revision`): la acción se rechaza con aviso y la bandeja se recarga. **3b.** Rechazo sin motivo: no se permite (RN-13) |

#### CU-26 · Atender solicitudes al equipo de la plataforma *(mod. v6, sesión 023 — antes "Atender solicitudes de asignación interna")*

| Campo | Contenido |
|---|---|
| **Flujo principal** | 1. `/admin/encargos` muestra las solicitudes `esperando_asignacion`, la más antigua primero; el menú y el dashboard del panel llevan su número. 2. Por solicitud: empresa (nombre y **correo**), proyecto con su contenido completo, categorías y departamento, tarea, tipo de ayuda y convocatoria si la hay. 3. El administrador escribe a la empresa por correo, fuera de la plataforma. 4. Pulsa **"Marcar como contactada"**, con una nota interna opcional → `atendido`, con quién y cuándo. Sale de la bandeja y queda en la lista de atendidas |
| **Flujos alternos** | **4a.** Otro administrador ya la marcó, o la empresa la retiró → se rechaza con aviso y la bandeja se recarga |
| **Nota** *(sesión 023, decisión del Product Owner)* | La nota interna solo la leen los administradores. Ya no se asigna un consultor del equipo interno (ver CU-23) |

#### CU-27 · Administrar consultores activos *(mod. v5)*

| Campo | Contenido |
|---|---|
| **Flujo principal** | 1. Lista con estado, rating y encargos. 2. **Suspende** (sale del directorio, conserva historial) o **reactiva**. **3. Al suspender, sus encargos `en_curso` pasan a `cancelado` de inmediato, con un motivo registrado ("Consultor suspendido por el administrador"); el historial y las calificaciones ya emitidas no se alteran (RN-29). 4. La misma acción revoca en cascada las autorizaciones de documento que tuviera sobre esos encargos, de modo que pierde el acceso al instante sin que la empresa tenga que intervenir (RF-76, RN-27)** |
| **Flujos alternos** | **3a.** Reactivar el perfil no revive los encargos cancelados — la empresa debe solicitar de nuevo si quiere retomar el trabajo con ese consultor |
| **Detalle** *(mod. v6, sesión 022, decisiones del Product Owner)* | **Suspender exige un motivo escrito por el administrador**, que se guarda en el perfil y que el consultor ve en su portal; los encargos cancelados llevan el texto fijo del paso 3. **Al suspender se cancelan también las solicitudes `pendiente`** (enviadas y aún sin respuesta), con el mismo motivo: la empresa no queda esperando a quien ya no puede aceptar. Solo se suspende un perfil `aprobado` y solo se reactiva uno `suspendido`; reactivar lo devuelve a `aprobado` y borra el motivo de la suspensión. Todo ocurre en una sola transacción en la base |

### Módulo H — Suscripciones y créditos

#### CU-28 · Elegir plan y suscribirse *(mod. v4; mod. v6, sesión 042)*

| Campo | Contenido |
|---|---|
| **Descripción** | Planes por rol, modalidad mensual o anual (con descuento). Los de empresa se diferencian **por las funciones que incluyen y por el volumen de créditos de IA** (RN-41): **Gratis**, **Esencial** y **Pro** |
| **Precondiciones** | Empresa: cuenta creada (ya está en Gratis desde el registro, RN-11). Consultor: perfil aprobado (nunca paga antes) |
| **Flujo principal** | 1. Ve los planes de su rol con precios, créditos incluidos y **qué funciones abre cada uno**, leídos del dato del plan (RF-82). 2. Elige plan de pago y modalidad. 3. **Piloto:** pago acordado por fuera y activación por el administrador (`CONTRATAR_EN_PILOTO`). **Con pasarela:** pago en línea y activación automática |
| **Flujos alternos** *(nuevo, sesión 042)* | **1a.** La empresa llega desde una función bloqueada (RF-120) con «Mejorar plan»: la pantalla de su plan señala el plan que la incluye. **2a.** El plan Gratis no se contrata: es el de toda empresa sin plan de pago vigente |
| **Postcondiciones** | Suscripción `activa` con fechas, cupo de créditos del periodo y las funciones del plan |

#### CU-29 · Renovar suscripción

| Campo | Contenido |
|---|---|
| **Flujo principal** | 1. Avisos al acercarse el vencimiento. 2. Vencida → `en_gracia` por 5 días. 3. Renovada → nueva fecha de vencimiento y cupo. 4. No renovada tras la gracia → **empresa: baja a Gratis** sin borrar nada (RN-16, sesión 042); **consultor:** `vencida` y se restringe el acceso |

#### CU-30 · Consultar estado de suscripción y consumo *(mod. v4)*

| Campo | Contenido |
|---|---|
| **Flujo principal** | 1. Ve plan, modalidad, fechas. 2. **Créditos de IA: incluidos, consumidos, disponibles y fecha de reinicio.** 3. Historial de pagos y comprobantes |

#### CU-31 · Gestionar planes y suscripciones (Administrador) *(mod. v4)*

| Campo | Contenido |
|---|---|
| **Flujo principal** | 1. Crea o edita planes: nombre, rol, precio mensual y anual, **créditos de IA mensuales**, activo — sin despliegue. 2. Activa suscripciones manualmente registrando el pago. 3. **Otorga paquetes de créditos adicionales.** 4. Suspende por falta de pago. 5. Tablero: **en Gratis** *(antes "trial", sesión 042)*, activas, en gracia, vencidas, suspendidas, y **consumo de IA del periodo**. **6. Funciones de cada plan** *(nuevo, sesión 042)*: marca qué incluye cada plan de empresa —proyecto con IA, sugerencias, documento con IA, postulaciones, consultores (RN-41)— sin despliegue; el plan Gratis sigue siendo de empresa, gratis y activo |

#### CU-32 · Restringir acceso por suscripción (Sistema)

| Campo | Contenido |
|---|---|
| **Flujo principal** | 1. Verificación en cada acción restringida, **en servidor y en RLS**. 2. ~~Empresa sin suscripción: no postula, no ve sugerencias, no solicita consultor, no genera documentos (catálogo sí navegable).~~ **Empresa (mod. sesión 042): cada acción exige que su plan efectivo incluya la función (RN-41, `privado.plan_incluye`)**; si no, se rechaza con `funcion_no_incluida` y la pantalla la muestra bloqueada (RF-120). Catálogo, ficha, guardadas y proyectos a mano están siempre abiertos. 3. Consultor sin suscripción: no aparece en directorio ni acepta nuevos encargos. 4. Job diario: `activa → en_gracia → vencida`. **5. Al pasar a `vencida`, los encargos `en_curso` del consultor se cancelan (RN-29) y con ellos se revocan en cascada sus autorizaciones de documento (RF-76) — mismo efecto que CU-27, con el job como disparador en vez del administrador** *(ampliado en v6)* |
| **Detalle** *(mod. v6, sesión 023, Sprint 4 paso 4 — decisiones del Product Owner)* | **"Hoy" es el día en Colombia** (`privado.hoy_colombia()`), igual que el cierre de convocatorias. La fecha de vencimiento es el último día con acceso. 4. El job corre a medianoche de Colombia: `activa` con la fecha ya pasada → `en_gracia`; `en_gracia` (o una que el job no alcanzó a mover) con más de 5 días pasados → **empresa: `gratis` con el plan Gratis, sin vencimiento, conservando sus créditos de paquete** *(sesión 042)*; **consultor: `vencida`**. ~~El trial también tiene los 5 días de gracia.~~ (El Trial se retiró en la sesión 042; el plan Gratis no vence.) La verificación de las acciones no depende de que el job haya corrido: compara también la fecha (RF-40). 5. Al vencer la de un consultor se cancelan sus encargos `en_curso` y `pendiente`, con el motivo "Suscripción del consultor vencida", como en la suspensión (RN-29); mientras los consultores no tengan suscripción (RN-11 transitorio) no ocurre. **6. Aviso (RN-16):** una franja en todas las pantallas del portal desde 3 días antes del vencimiento ("vence en N días"), durante la gracia ("te quedan N días") y ya vencida (qué queda restringido y que el catálogo sigue disponible). El aviso por correo llega con el SMTP propio |
| **Flujos alternos** *(nuevo v6, sesión 023)* | **4a.** Hasta que existan planes con precio y la renovación (Sprint 5), una suscripción vencida solo la reactiva el equipo, directamente en la base (decisión del Product Owner); no hay pantalla |

#### CU-35 · Gestionar cupo de créditos de IA (Sistema) *(nuevo v4)*

| Campo | Contenido |
|---|---|
| **Actor** | Sistema / Reloj |
| **Descripción** | Contabilidad de créditos que hace viable el modelo de negocio y controla el costo de la API |
| **Flujo principal** | 1. Antes de cada generación verifica cupo disponible (créditos del plan no consumidos + créditos adicionales). 2. Descuenta **la tarifa del uso** (RN-17: 100 por documento, 50 por proyecto, 10 por ajuste desde el cuarto) *(mod. v6, sesión 030)*. 3. Registra el consumo con tokens y costo estimado para auditoría. 4. Job mensual: reinicia el cupo del periodo según la fecha de la suscripción |
| **Flujos alternos** | 1a. Sin cupo → bloquea con mensaje de mejora de plan o compra de paquete adicional. 2a. **Generación fallida (error o timeout) → no descuenta crédito** |
| **Postcondiciones** | Cupo actualizado y consumo auditado |

### Módulo I — Generación documental con IA *(nuevo v4)*

#### CU-33 · Generar documento base con IA *(mod. v6)*

| Campo | Contenido |
|---|---|
| **Actor** | Usuario Empresa, con apoyo del Servicio de IA. **El consultor no genera documentos**: no tiene proyectos propios (los proyectos son de la empresa, CU-09) y su plan no incluye cupo de créditos (RN-28). Su intervención sobre un documento se limita a CU-34, previa autorización explícita *(precisado en v6 — hasta v5 la línea de actor lo incluía sin darle flujo ni precondición viable)* |
| **Descripción** | Producir el borrador del documento de postulación adaptando un proyecto de la empresa a la convocatoria elegida |
| **Precondiciones** | Convocatoria publicada y vigente —**verificado en el servidor al generar, no solo al pintar el botón (RF-78)**— · al menos un proyecto propio registrado · **un plan que incluya el documento con IA (RN-41: Esencial o Pro)** *(mod. sesión 042)* · **cupo de créditos disponible** (CU-35) |
| **Flujo principal** | 1. Desde la ficha de la convocatoria pulsa **"Generar documento con IA"**. 2. El sistema muestra la lista de sus proyectos con su indicador de completitud y el **cupo de créditos restante**. 3. Selecciona el proyecto con el que quiere aplicar. 4. El sistema pregunta por los **términos de referencia**: la empresa puede cargar los suyos (PDF o .docx), que prevalecen, o usar los registrados en la plataforma, con su fecha de carga y nivel de confianza *(sesión 047, RF-124)*; con ellos arma el contexto: datos de contenido del proyecto + datos de la convocatoria + requisitos (CU-04) + texto de los TdR. 5. Confirma la generación (se le advierte que consumirá un crédito). 6. El servicio de IA redacta el documento con la estructura derivada de los requisitos de la convocatoria; los datos sin fuente se marcan como pendientes. 7. Se descuenta el crédito, se guarda el documento y se muestra la vista previa (CU-34) |
| **Flujos alternos** | 1a. **Entrada simétrica:** desde la ficha del proyecto → "Generar documento para..." → selecciona convocatoria. 2a. Proyecto con baja completitud → advertencia de que el resultado será pobre y ofrecimiento de completarlo antes. 2b. Sin proyectos → invitación a crear uno. 3a. Sin cupo → bloqueo con opciones de mejora de plan o paquete adicional. 4a. **Sin ningún TdR legible** (ni cargado ni en la plataforma) → no se genera ni se cobra y se pide cargarlos *(sesión 047)*. 6a. **Falla la generación** (timeout o error del servicio) → mensaje claro, **sin descontar crédito**, con opción de reintentar. 7a. Si ya existe una postulación de ese proyecto a esa convocatoria, el documento queda vinculado a ella |
| **Postcondiciones** | Documento base guardado, asociado al par proyecto-convocatoria, con su lista de pendientes y su consumo registrado |

#### CU-34 · Revisar, ajustar y exportar el documento generado *(mod. v5; ampliado en v6)*

| Campo | Contenido |
|---|---|
| **Actor** | Usuario Empresa (dueña) / **Consultor autorizado, con permisos restringidos** |
| **Precondiciones** | Documento generado (CU-33). Para el consultor: encargo `en_curso` **y** autorización explícita de la empresa para ese documento (RN-22, RF-71). **Ambas condiciones se reevalúan en cada petición: el permiso guardado por sí solo no da acceso (RN-27)** |
| **Flujo principal** | 1. Ve el documento en pantalla por secciones, con los **pendientes resaltados** y su conteo. 2. Edita libremente el texto (sin costo). 3. Puede pedir **ajustes a la IA** en lenguaje natural ("más breve", "enfatiza el componente ambiental"): hasta 3 ajustes por documento sin consumir crédito. 4. Guarda los cambios. 5. **(Solo la empresa) Descarga el documento en Word** para completarlo y radicarlo en el portal de la entidad |
| **Flujos alternos** | 3a. Cuarto ajuste en adelante → cuenta como nueva generación (consume crédito **del cupo de la empresa**, sin importar si quien lo pidió fue la empresa o el consultor autorizado — RN-28). **3b. Si la empresa dueña no tiene cupo, el ajuste se rechaza sin consumir nada y sin tocar el documento; al consultor se le indica que debe avisarle (RF-77) — nunca se recurre al cupo de quien pidió el ajuste.** 5a. Regenerar desde cero → consume un crédito y crea una nueva versión, conservando la anterior (**solo la empresa** puede regenerar). 5b. Acceder después al documento desde el proyecto, la convocatoria o la postulación asociada. **5c. El consultor autorizado ve los pasos 1-4, pero no tiene el botón de descarga/exportar ni de regenerar. Pierde el acceso de inmediato tanto si la empresa revoca la autorización como si el encargo deja de estar `en_curso` — al completarse, cancelarse o rechazarse, al suspenderse su perfil o al vencer su suscripción: la revocación es automática y en cascada, no requiere que la empresa haga nada (RN-27, RF-76)** |
| **Postcondiciones** | Documento editado y exportado; el usuario es responsable de verificar y completar antes de radicar (RN-19, RN-22). Cada edición registra si la hizo la empresa o el consultor, **y cada acceso de lectura del consultor queda registrado, de modo que tras revocar la autorización pueda reconstruirse qué consultó mientras estuvo activa (RF-79, RNF-11)** |

#### CU-37 · Gestionar las plantillas de la IA (Administrador) *(nuevo v4; mod. v6, sesión 030)*

| Campo | Contenido |
|---|---|
| **Actor** | Administrador |
| **Descripción** | Administrar las instrucciones con que trabaja la IA: es el activo de conocimiento del producto, no código. **Desde la sesión 030 son dos plantillas independientes, cada una con sus versiones:** la del **documento base** (CU-33) y la de **creación de proyectos** (CU-43, RF-99). Se eligen con dos pestañas en la misma pantalla |
| **Flujo principal** | 1. Consulta la plantilla activa con su versión. 2. La edita o crea una nueva versión (la anterior se conserva). 3. Marca cuál queda activa. 4. Cada documento generado registra con qué versión de plantilla se produjo, para poder comparar calidad entre versiones. **En la de creación de proyectos, cada propuesta registra su versión en el consumo, y cada versión muestra cuántas propuestas entregó, cuántas fallaron, los tokens y el costo medio** *(sesión 030)* |
| **Flujos alternos** | 2a. Probar una versión en borrador antes de activarla |
| **Postcondiciones** | Plantilla vigente aplicada a las próximas generaciones, sin necesidad de desplegar |

### Módulo J — Seguridad y auditoría (Administrador) *(nuevo v5)*

#### CU-38 · Activar autenticación multifactor (MFA)

| Campo | Contenido |
|---|---|
| **Actor** | Administrador de Contenido |
| **Descripción** | Configura un segundo factor (TOTP) para su propia cuenta; requisito obligatorio para operar con rol administrador |
| **Precondiciones** | Cuenta de administrador creada por invitación del Propietario (CU-41) y activada (CU-42) *(mod. v6)* |
| **Flujo principal** | 1. Al iniciar sesión sin MFA activo, el sistema bloquea el acceso a las funciones administrativas y ofrece "Activar verificación en dos pasos". 2. Escanea el código QR con una app autenticadora. 3. Confirma con un código de 6 dígitos. 4. El sistema marca `mfa_habilitado = true` en su perfil y permite continuar |
| **Flujos alternos** | 3a. Código incorrecto → reintenta. 4a. Pérdida del segundo factor → recuperación asistida por soporte, fuera de la interfaz |
| **Postcondiciones** | La cuenta no puede volver a operar funciones administrativas sin el segundo factor verificado en cada inicio de sesión (RNF-28) |

#### CU-39 · Consultar eventos de seguridad

| Campo | Contenido |
|---|---|
| **Actor** | Administrador de Contenido |
| **Descripción** | Revisa el registro de eventos de seguridad: logins fallidos, accesos denegados a rutas administrativas, bloqueos por límite de tasa |
| **Precondiciones** | MFA activo (CU-38) |
| **Flujo principal** | 1. Abre el panel de seguridad. 2. Filtra por tipo de evento, usuario o rango de fecha. 3. Ve el detalle de cada evento: tipo, ruta, IP, usuario si aplica, fecha |
| **Postcondiciones** | Ninguna (consulta) |
| **Nota** | Alimentado por `eventos_seguridad` (RNF-11, RNF-25..27) |

#### CU-40 · Gestionar bloqueos por límite de tasa

| Campo | Contenido |
|---|---|
| **Actor** | Administrador de Contenido |
| **Descripción** | Revisa las cuentas o IPs bloqueadas temporalmente por exceder el límite de tasa (RNF-27) y puede liberarlas antes de que expiren, si determina que fue un falso positivo |
| **Precondiciones** | MFA activo (CU-38); existe al menos un bloqueo activo (`eventos_seguridad.bloqueado_hasta` en el futuro) |
| **Flujo principal** | 1. Ve la lista de bloqueos activos con motivo, usuario/IP y expiración. 2. Selecciona uno. 3. "Liberar ahora" (pone `bloqueado_hasta` en el pasado) o lo deja expirar solo |
| **Postcondiciones** | Bloqueo liberado y registrado en el evento correspondiente |

### Módulo K — Gestión de administradores (Propietario) *(nuevo v6)*

#### CU-41 · Gestionar administradores

| Campo | Contenido |
|---|---|
| **Actor** | Propietario de la plataforma |
| **Descripción** | Otorga y retira el acceso al panel administrativo. Es la **única** vía por la que una persona llega a ser administrador |
| **Precondiciones** | Sesión del Propietario con segundo factor verificado (CU-38) |
| **Flujo principal** | 1. Abre "Administradores" en el panel: ve los administradores activos, los revocados y las invitaciones pendientes, con quién hizo cada cosa y cuándo. 2. "Invitar administrador": escribe nombre y correo. 3. El sistema comprueba que el correo no tenga ya una cuenta (RN-32), registra la invitación con vencimiento a las 72 horas, crea la cuenta invitada como administrador y envía el enlace *(mod. v6, sesión 008)*. 4. Para retirar un acceso, elige un administrador → "Revocar acceso" → confirma. 5. El sistema le quita todo privilegio desde la siguiente petición, cierra sus sesiones y bloquea la cuenta (RF-87) |
| **Flujos alternos** | 3a. El correo ya tiene cuenta de empresa o consultor → se rechaza: el administrador usa una cuenta dedicada. 3b. Ya hay una invitación pendiente para ese correo → se ofrece reenviarla o cancelarla. 4a. Intenta revocarse a sí mismo → no se permite (RN-31) |
| **Postcondiciones** | Cada invitación, cancelación y revocación queda en `eventos_seguridad` con el Propietario que la hizo (RF-65) |
| **Nota** | Para cualquier otro usuario —incluido un administrador que no es Propietario— esta sección responde 404 (RF-85, RF-86). El Propietario se designa fuera de la aplicación (RN-31) |

#### CU-42 · Activar la cuenta de administrador invitada

| Campo | Contenido |
|---|---|
| **Actor** | Persona invitada |
| **Precondiciones** | Invitación pendiente y vigente (CU-41) |
| **Flujo principal** | 1. Abre el enlace del correo. 2. Define su contraseña. 3. Activa el segundo factor (CU-38). 4. Entra al panel administrativo |
| **Flujos alternos** | 1a. Invitación vencida, cancelada o ya usada → mensaje genérico de enlace no válido; debe pedir una nueva al Propietario. 1b. El enlace caducó (dura menos que la invitación) pero la invitación sigue vigente → pide al Propietario que lo reenvíe *(sesión 008)*. 3a. La invitación vence antes de activar el segundo factor → la cuenta queda sin privilegios |
| **Postcondiciones** | Cuenta con rol administrador, sin portal de empresa ni de consultor y sin suscripción (RN-32). La invitación queda marcada como aceptada |

### Relaciones y dependencias

- CU-03 **incluido en** CU-02 · CU-05 **exige** CU-02+03+04 · CU-11 **incluye** el checklist desde CU-04.
- CU-33 usa la plantilla activa del documento base y CU-43 la de creación de proyectos, ambas definidas en CU-37.
- CU-33 **depende de** CU-09 (contenido del proyecto), CU-03 y CU-04 (contexto de la convocatoria) y CU-35 (cupo). CU-34 **extiende** CU-33.
- CU-43 **extiende** CU-09 *(sesión 030)*: es otra forma de llenar el mismo formulario y termina en CU-09 y CU-10.
- CU-19 **nace dentro de** CU-09; CU-22 y CU-23 son **caminos alternos**; CU-24 solo sobre encargos completados.
- CU-25 es **precondición** de CU-20. CU-32 y CU-35 son **precondiciones transversales** de CU-10, CU-11, CU-18, CU-19, CU-20 y CU-33.
- **CU-41 es la única puerta de entrada al rol administrador** *(nuevo v6)*: CU-42 la completa y CU-38 es su último paso. CU-14 nunca produce administradores (RN-06, RN-31, RN-32).
- **CU-38 (MFA activo) es precondición transversal de todo caso de uso del Administrador** (CU-01..05, CU-25..27, CU-31, CU-37, CU-39, CU-40, **CU-41**): sin segundo factor verificado no hay acceso a funciones administrativas (RNF-28).
- **CU-19 adjunta contexto (RF-68/69) que CU-22, CU-23, CU-26 y CU-18 heredan** — ninguno de esos cuatro vuelve a pedir esa información. El correo de contacto (RF-70) se revela en el mismo punto en los tres caminos de aceptación: CU-22 (directorio), CU-26 (asignación interna) — nunca antes de `en_curso` (RN-26).
- **CU-20/CU-21 son también un punto de entrada del flujo de solicitud, no solo un destino de CU-19** *(RF-74, nuevo v5)*: desde el directorio o la ficha del consultor la empresa elige proyecto o postulación en el propio perfil y confirma — el resultado es el mismo encargo `pendiente` vía `directorio` que produce CU-22 al llegar desde CU-19 → CU-20.
- **CU-34 (compartir con el consultor) es independiente de CU-22/CU-23/CU-26**: el encargo `en_curso` es precondición necesaria pero no suficiente — sin la autorización explícita de RF-71, el consultor no ve el documento aunque el encargo esté activo (RN-22, RN-27).
- **CU-33/CU-34 tienen ahora tres puntos de entrada simétricos** (RF-53, *v5*): la ficha de la convocatoria (CU-08), la ficha del proyecto (CU-09) y el detalle de la postulación (CU-13) — los tres resuelven al mismo documento del par proyecto-convocatoria, no crean copias distintas.

### Ciclos de vida

| Objeto | Estados |
|---|---|
| Convocatoria | `borrador → publicada → cerrada / despublicada` |
| Postulación | `en_preparacion → presentada → en_evaluacion → aprobada / rechazada → cerrada` |
| Perfil de consultor | `incompleto → en_revision → aprobado / rechazado → suspendido / reactivado` |
| Encargo | `pendiente → en_curso / rechazado → completado → calificado` · variante `esperando_asignacion` · `cancelado` |
| Suscripción | Empresa *(mod. sesión 042)*: `gratis ⇄ activa → en_gracia (5 días) → gratis` · `suspendida`. Consultor: `activa → en_gracia (5 días) → vencida → suspendida` |
| **Documento generado** | `generando → generado → editado → exportado` · `error` (no consume crédito) |
| **Bloqueo por límite de tasa** *(nuevo v5)* | `activo → liberado (manual)` / `expirado (automático)` |

---

