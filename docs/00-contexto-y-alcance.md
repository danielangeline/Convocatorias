# Contexto, alcance y actores

> Parte de la especificación del MVP **v6** · Plataforma de Gestión de Convocatorias.
> Índice general en `docs/README.md`. Contexto rápido en `CLAUDE.md`.

---

## 1. Objetivo y alcance del MVP

El MVP valida tres hipótesis: (1) que una empresa encuentra la convocatoria correcta para su proyecto en una fracción del tiempo actual; (2) que la IA le ahorra el trabajo más pesado de la postulación —redactar el documento base adaptado a esa convocatoria—; y (3) que quien no tiene tiempo de gestionarla contrata un consultor a través de la plataforma. Los tres lados pagan suscripción.

### 1.1 Decisiones de alcance

| Decisión | Detalle |
|---|---|
| **Mercado** | Solo Colombia: Minciencias, cámaras de comercio, cooperación internacional, fondos regionales |
| **Ingesta** | Carga **manual** por un administrador: datos estructurados digitados + documentos adjuntos (TDR, términos, anexos). **Desde la sesión 032, también importación diaria desde las APIs oficiales de Grants.gov, la UE e iNNpulsa, siempre a borrador para que un administrador la revise y publique (RN-38, CU-48, CU-49).** Sin scraping. Cada convocatoria declara los países que pueden postularse y la moneda de su monto (RN-39, RN-40) *(mod. v6, sesión 032)* |
| **IA acotada** | La IA **no** estructura el catálogo ni hace matching semántico. Tiene tres usos en el MVP (el tercero, reescribir un apartado del proyecto a pedido de la empresa, desde la sesión 031): **generar el documento base de postulación** a partir del proyecto del usuario y del contexto de la convocatoria (datos estructurados + requisitos + TDR adjunto) y, *desde la sesión 030*, **proponer el borrador de un proyecto a partir de la explicación de la empresa** (CU-43, RN-37), que la empresa revisa antes de guardar |
| **Búsqueda sin IA** | Catálogo con filtros por categorías + sugerencias por cruce de atributos, presentadas como **porcentaje de compatibilidad** con desglose por criterio |
| **La plataforma no presenta la postulación** | La radicación se hace en el portal de la entidad convocante. La plataforma acompaña la **preparación**: encontrar, evaluar compatibilidad, generar el documento base, organizar el checklist y hacer seguimiento |
| **Red de consultores** | Tercer rol: perfil con portafolio, hoja de vida y redes; ingreso aprobado por administradores; encargos por tarea desde el proyecto o directo desde el directorio/perfil (RF-74), con directorio o asignación interna; rating por encargo completado |
| **Modelo de ingresos** | Suscripción mensual o anual para empresas y consultores. Los planes de **empresa** —**Gratis, Esencial y Pro** *(sesión 042)*— se diferencian entre sí **por las funciones que incluyen y por volumen de créditos de IA** (RN-41); el plan de **consultor** no lleva cupo —no existe operación que pueda consumirlo (RN-28)— y se vende por presencia en el directorio y recepción de encargos *(precisado en v6)*. ~~Trial de 7 días~~ **Plan Gratis sin vencimiento para toda empresa nueva** *(sesión 042: el Trial desaparece; al vencer un plan de pago, la empresa baja a Gratis)*. Piloto: activación manual; pasarela (Wompi) como primera evolución. La plataforma **no** intermedia el pago de los encargos (RN-14) |
| **Fuera del MVP** | Alertas por correo, extracción de TDR para poblar el esquema, matching semántico, scraping (raspado de páginas; la importación por API sí entra desde la sesión 032), pasarela en línea, comisión por encargo, marketplace de aliados, LATAM/Brasil, bóveda de documentos de la empresa (backlog — ver 14) |

### 1.2 Principio rector: veracidad del contenido generado

Heredado de la sección 6 del alcance inicial y ahora **operativo**: el documento generado por la IA **no completa datos, cifras ni antecedentes que el usuario no haya proporcionado**. Todo campo sin información de origen queda marcado en el documento como pendiente de completar, nunca inventado. El documento es una **base editable**, no una postulación lista: el usuario la revisa, la completa y la radica por su cuenta en el portal de la entidad.

---

## 2. Actores

| Actor | Descripción | Casos de uso |
|---|---|---|
| **Usuario Empresa o entidad** *(v6: entra por la puerta "Soy empresa o entidad")* | Suscriptor. Explora el catálogo, registra proyectos, genera documentos con IA, postula, hace seguimiento y contrata consultores | CU-07..14, CU-19..24, CU-28..30, CU-33..34 |
| **Consultor** | Suscriptor. Perfil aprobado por administrador; recibe y ejecuta encargos. **No genera documentos ni dispone de cupo propio de créditos de IA**: solo interviene sobre documentos que la empresa le autorice explícitamente (CU-34, RF-71), y esos ajustes los paga la empresa dueña (RN-28) *(precisado en v6)* | CU-14..18, CU-28..30, CU-34 |
| **Administrador de Contenido** | **Solo existe por invitación del Propietario (CU-41, CU-42) y con cuenta dedicada; el panel es invisible para cualquier otro usuario** *(v6)*. Fuentes y convocatorias; revisión y aprobación de consultores; asignaciones internas; planes, precios y suscripciones; **seguridad y auditoría** *(v5)* | CU-01..05, CU-25..27, CU-31, CU-37, **CU-38..40** |
| **Propietario de la plataforma** *(nuevo v6)* | Un único administrador designado fuera de la aplicación (RN-31). Además de todo lo del Administrador, es el único que invita administradores y revoca su acceso | CU-41, más los del Administrador |
| **Reloj del sistema** | pg_cron: cierre de convocatorias, vencimiento de suscripciones, reinicio mensual de créditos | CU-06, CU-32, CU-35 |
| **Servicio de IA (API de OpenAI)** *(mod. v6, sesión 026: antes Claude API)* | Actor externo. Recibe el contexto de generación y devuelve el documento base | CU-33 |
| **Agente de búsqueda** *(nuevo v6, sesión 046)* | Actor de sistema: rutina programada de Claude que cada 2 días busca convocatorias financieras en fuentes oficiales de cualquier país y las entrega por `/api/agente` con una clave de servicio; publica solo lo que cumple RN-01 (RN-42) | CU-52 |
| **Pasarela de pagos** | Actor externo, fase de evolución | CU-28, CU-29 |

---

## 12. Métricas de éxito del MVP

| Métrica | Meta |
|---|---|
| Convocatorias vigentes publicadas | ≥ 50 |
| Empresas piloto con al menos una postulación con checklist | ≥ 3 |
| **Documentos generados con IA durante el piloto** | ≥ 20 |
| **Documentos generados que el usuario exporta y usa** (señal de utilidad real) | ≥ 60 % de los generados |
| **Datos inventados detectados en la auditoría de veracidad** | 0 |
| **Costo promedio de IA por documento** | Dentro del margen previsto del plan |
| Consultores aprobados en el directorio | ≥ 5 |
| Encargos completados y calificados | ≥ 2 |
| Conversión de Gratis a plan de pago *(antes: de trial; sesión 042)* | ≥ 30 % [COMPLETAR: validar la meta con el plan Gratis sin vencimiento] |
| Reducción del tiempo de preparación frente al proceso manual | ≥ 50 % |

---

