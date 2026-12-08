# Matriz de trazabilidad CU ↔ RF ↔ RNF/RN

> Parte de la especificación del MVP **v6** · Plataforma de Gestión de Convocatorias.
> Índice general en `docs/README.md`. Contexto rápido en `CLAUDE.md`.

---

## 15. Matriz de trazabilidad

| Caso de uso | RF | RNF / RN |
|---|---|---|
| CU-01 Parametrizar fuente | RF-04 | RN-07 |
| CU-02 Cargar convocatoria *(v5: enlace oficial; v6 sesión 019: cobertura por departamentos; sesión 032: países elegibles y moneda)* | RF-05, 06, **116, 117** | RNF-11, 14, 29, **RN-34**, **RN-39, 40** |
| CU-03 Adjuntar documentos | RF-07 | RNF-02, 06, **RNF-16, RNF-18**, **RN-01** *(v6, sesion 016: una publicada no pierde su ultimo adjunto)*, *(v6, sesion 012: los adjuntos viven en un bucket privado y se entregan por URL firmada de 15 min; tipos y tamano validados en cliente, en servidor y en el propio bucket)* |
| CU-04 Definir requisitos | RF-08 | RN-04 |
| CU-05 Publicar *(v5: exige enlace válido; v6 sesión 019: exige cobertura; sesión 032: exige países)* | RF-09 | RN-01, RNF-11, 29, **RN-34**, **RN-39** |
| CU-06 Cierre automático | RF-10 | RN-02, RNF-12 |
| CU-07 Catálogo y chips *(v6: cerradas fuera del listado por defecto; solo empresas; sesión 016: chips derivados del catálogo vigente; sesión 019: filtro por departamento; sesión 029: 20 filtros, orden y filtros a la vista)* | RF-11, 12, 43, 94, 95 | RNF-04, **RN-02, RN-33, RN-34**, **RN-39, RN-40** *(sesión 032)* |
| CU-08 Detalle y descargas *(v5: enlace al portal; v6: solo empresas; sesión 016: descarga por URL firmada heredando la visibilidad de la fila)* | RF-13, **73** | RNF-06, **RNF-16**, **RN-33** |
| CU-09 Proyecto enriquecido *(v6: completitud accionable; sesión 019: departamento)* | RF-14, 45, 46, 47, **81** | RN-21, RNF-03, **RNF-07**, **RN-34** |
| **CU-43 Crear el proyecto con IA a partir de una explicación** *(nuevo v6, sesión 030)* | **RF-96, 97, 98, 99**, RF-14, 45, 52 | **RN-05, 17, 34, 37**, RNF-20, 22, 23, 24 |
| **CU-44 Ver el inicio de la empresa** *(nuevo v6, sesión 031)* | **RF-101**, RF-15, 16, 20, 39 | RN-16, 30, 33, RNF-23, 30 |
| **CU-45 Guardar convocatorias** *(nuevo v6, sesión 031)* | **RF-103**, RF-105 | RN-02, 30, 33, RNF-20, 30 |
| **CU-46 Ajustes de la cuenta** *(nuevo v6, sesión 031)* | **RF-107**, RF-03 | RNF-30 |
| **CU-47 Editar un apartado del proyecto, a mano o con IA** *(nuevo v6, sesión 031)* | **RF-109**, RF-14, 52, 81, 97, 100 | RN-17, 30, 37, RNF-20, 22, 23 |
| **CU-48 Importar convocatorias de fuentes externas** *(nuevo v6, sesión 032)* | **RF-110, 111, 112, 113, 114**, RF-04, 07, 116, 117 | **RN-38, 39, 40, RNF-36**, RN-01, RNF-11, 23, 25, 30 |
| **CU-49 Revisar convocatorias importadas** *(nuevo v6, sesión 032)* | **RF-113, 115**, RF-05, 06, 07, 08, 09 | **RN-38**, RN-01, 34, 39, RNF-11, 28, 35 |
| **CU-50 Carga masiva de convocatorias desde un archivo** *(nuevo v6, sesión 034)* | **RF-118**, RF-04, 05, 06, 08, 116, 117 | RN-01, 07, 34, 39, 40, RNF-18, 20, 23, 28, 29, **37** |
| **CU-51 Recorrido guiado de bienvenida** *(nuevo v6, sesión 038)* | **RF-119**, RF-107 | RN-19, RN-30, RNF-30 |
| **CU-52 Buscar y publicar convocatorias con el agente de búsqueda** *(nuevo v6, sesión 046)* | **RF-121**, **RF-122**, RF-04, 05, 06, 08, 09, 116, 117, 118 | RN-01, 07, 38, 39, 40, **42**, RNF-23, 29, 36, 37, **38** |
| CU-10 Sugerencias con % *(v6: solo vigentes; sesión 019: cálculo en servidor, ubicación por departamento, 2a y 2b; sesión 032: elegibilidad por país y moneda)* | RF-15, 16, **81**, **116, 117** | RN-05, RNF-05, **RN-02**, **RNF-20**, **RN-34**, **RN-39, 40** |
| CU-11 Iniciar postulación *(v6: vigencia verificada en servidor; sesión 020: una en curso por par)* | RF-17, 21, **78** | RN-03, 04, 19, **RNF-20**, **RN-35** |
| CU-12 Checklist *(sesión 020: solo lectura si está cerrada)* | RF-18, 20 | **RN-35** |
| CU-13 Estados *(v5: generar/editar documento, enlace al portal, solicitar consultor; v6: grafo de transiciones y jerarquía del portal)* | RF-19, 20, 28, 53, 73, **83** | RNF-11, 12, **RN-19**, **RN-35** |
| CU-14 Cuenta *(v6: dos puertas, panel oculto; sesión 021: consentimiento)* | RF-01, 02, 03, **84, 85, 88** | RNF-01, **30, 35**, RN-06, **32** |
| CU-15..17 Perfil consultor *(sesión 021: consentimiento, mínimos en el servidor)* | RF-22..25, **88** | RN-13, RNF-16, 18 |
| CU-18 Encargos (consultor) *(v5: contexto, contacto; sesión 023: grafo en la base, checklist vinculado, correo visible al completar; sesión 024: búsqueda en el catálogo y propuestas en "buscar convocatoria")* | RF-29, 30, 32, 33, **68, 69, 70, 91, 92** | RN-05, RN-10, **29**, RN-25, RN-26, **RN-33**, RF-40, RF-15, 16 |
| CU-19..23 Contratación *(v5: contexto, tipo de ayuda, contacto, solicitud directa, buscador; v6: visibilidad por pareja empresa-consultor; sesión 022: contacto solo tras aceptar, sin equipo interno en el directorio; sesión 023: retirar, una abierta por par, CU-23 pasa a pedir ayuda al equipo; sesión 024: CU-22 elige una propuesta del consultor)* | RF-26, **27**, 28..31, 68, 69, 70, 74, 75, **80, 89, 92, 93**, 17, 78 | RN-08, 12, 25, 26, **36**, **RN-35**, RNF-19, **RNF-16, 30** |
| CU-24 Calificar *(v6: contador al completar; sesión 023: en la base)* | RF-33 | RN-09, RNF-17 |
| CU-25..27 Gestión consultores *(CU-26 v5: contacto; CU-27 v5: cancela encargos en curso; v6: revoca autorizaciones en cascada; sesión 022: motivo de suspensión y cancelación de las solicitudes pendientes; sesión 023: CU-26 pasa a atender por correo)* | RF-34, 35, **76**, **80**, **90** | RN-08, 13, 15, 26, 29, RNF-11, **16**, **RN-27** |
| CU-28..30 Suscripción *(v6: comparador con atributos reales; sesión 042: Gratis, Esencial y Pro con funciones)* | RF-37, 38, 41, **82**, **120** | RN-11, 16, **RN-41**, **RNF-14** |
| CU-31 Planes y suscripciones *(sesión 042: funciones de cada plan)* | RF-36, 42, 51, **108** | RNF-14, 20, **RN-41** |
| CU-32 Enforcement *(v6: revocación en cascada al vencer; sesión 023: fecha de Colombia, aviso en el portal; sesión 042: verificación por función del plan y bajada a Gratis)* | RF-40, 39, **76**, **120** | RNF-20, RN-08, 10, **16**, **RN-27, 29**, **RN-41** |
| **CU-33 Generar documento** *(v6: actor solo empresa; vigencia verificada en servidor)* | RF-53..57, 62, 48, **78** | RN-17, 19, 20, 21, RNF-21, 23, 24, **RN-28, RNF-30** |
| **CU-34 Revisar y exportar** *(v5: acceso del consultor; v6: autorización derivada, cupo y traza)* | RF-58..61, 71, 72, **76, 77, 79** | RN-20, 22, 27, 28, RNF-23, **RNF-11, 20** |
| **CU-35 Cupo de créditos** *(sesión 030: tarifas por uso)* | **RF-48, 49, 50, 52, 100** | **RN-17, 18, RNF-20, 24** |
| **CU-36 Indicadores landing** *(v6: cifra legible en reposo; solo agregados)* | **RF-44** | RNF-04, **RNF-07, RN-33** |
| **CU-37 Plantillas de la IA** *(v4 — ausente de la matriz hasta v6; sesión 030: también la de creación de proyectos)* | **RF-63, 99** | **RNF-14, 22, 23, RN-37** |
| **CU-38 Activar MFA** *(v5; v6: la cuenta nace de CU-41/42)* | **RF-64** | **RNF-28**, RN-06 |
| **CU-39 Eventos de seguridad** *(v5)* | **RF-65** | **RNF-11, 25, 26, 27** |
| **CU-40 Bloqueos por límite de tasa** *(v5)* | **RF-66, 67** | **RNF-27, 33** |
| **CU-41 Gestionar administradores** *(nuevo v6)* | **RF-65, 85, 86, 87** | **RN-06, 31, 32, RNF-28, 30, 35** |
| **CU-42 Activar cuenta de administrador invitada** *(nuevo v6)* | **RF-03, 64, 86** | **RN-32, RNF-28** |
| **Transversal — autorización y aislamiento** *(nuevo v6)* | **RF-76..80** | **RNF-03, 11, 16, 20, 30..33, RN-12, 27, 28, 30** |
| **Transversal — usabilidad de los flujos** *(nuevo v6)* | **RF-81, 82, 83** | **RNF-07, 08, 14, 34** |

---

*Especificación del MVP v6 · Plataforma de Gestión de Convocatorias · Septiembre 2026. Diagramas complementarios: `Arquitectura_Empresarial_MVP_v4.png` y `Modelo_de_Datos_IA_Creditos.png`, más los de la v2 y v3 para la base y el módulo de consultores.*

### Sesión 047 · Prompts de formulación y adaptación

| Requerimiento | Caso de uso | Relacionado con |
|---|---|---|
| RF-123 | CU-43 | RF-96, RF-99, RF-52, RN-37, RNF-23 |
| RF-124 | CU-33 | RF-55, RN-23, RN-30, RNF-18, RNF-20, RNF-31 |
| RF-125 | CU-33, CU-34 | RF-56, RF-57, RF-60, RF-63, RNF-23 |
