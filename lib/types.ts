export type TipoCategoria = "tipo_proyecto" | "sector" | "tipo_entidad";

export interface Categoria {
  id: string;
  tipo: TipoCategoria;
  nombre: string;
}

export type EstadoConvocatoria = "borrador" | "publicada" | "despublicada" | "cerrada";

export type TipoDocumento = "TDR" | "terminos" | "anexo" | "formato";

export interface Documento {
  id: string;
  tipo: TipoDocumento;
  nombre: string;
  archivo: string;
  pesoKb: number;
}

export type TipoRequisito = "documento" | "condicion";

export interface Requisito {
  id: string;
  descripcion: string;
  tipo: TipoRequisito;
  obligatorio: boolean;
  orden: number;
}

/** RF-102 · Tipo de convocatoria: fondos (financiación) o beneficio tributario. */
export type TipoConvocatoria = "fondo" | "beneficio_tributario";
/** RF-102 · Origen de quien convoca. */
export type OrigenConvocatoria = "publico" | "privado" | "cooperacion";

export interface Convocatoria {
  id: string;
  nombre: string;
  entidadConvocante: string;
  descripcion: string;
  // Nulos cuando la entidad no los informa: nunca se rellenan con 0 (RNF-23).
  montoMin: number | null;
  montoMax: number | null;
  /** Cobertura (RN-34): nacional, o los departamentos por código DANE. */
  coberturaNacional: boolean;
  departamentos: string[];
  /** Detalle en texto (municipios, zona): se muestra, nunca se compara. */
  ubicacion: string;
  fechaApertura: string | null; // ISO date
  fechaCierre: string; // ISO date
  estado: EstadoConvocatoria;
  categorias: string[]; // Categoria ids
  documentos: Documento[];
  requisitos: Requisito[];
  // Enlace oficial de postulación (RF-05, RF-09, RF-73) — obligatorio para publicar (RN-01).
  urlPostulacion?: string;
  /** RF-102. Ausentes solo en los datos de ejemplo: se leen como fondo / público. */
  tipo?: TipoConvocatoria;
  origen?: OrigenConvocatoria;
  /** Cuándo se publicó (para «nuevas esta semana»); nulo si nunca se publicó. */
  publicadaAt?: string | null;
  /** RN-40: moneda de montoMin y montoMax (ISO 4217). Ausente en los datos de ejemplo: COP. */
  moneda?: string;
  /** RN-39: países que pueden postularse; `todosLosPaises` manda sobre la lista. */
  todosLosPaises?: boolean;
  paises?: string[];
  /** RN-39: si el país de la empresa puede postularse. Ausente en los datos de ejemplo: sí. */
  elegible?: boolean;
  /** RN-40: los montos en pesos con la tasa de referencia, solo para comparar; null sin tasa. */
  montoMinCop?: number | null;
  montoMaxCop?: number | null;
  /** Fecha de la tasa usada para el equivalente en pesos (null si es COP o no hay tasa). */
  tasaVigenteDesde?: string | null;
}

export interface Proyecto {
  id: string;
  // Propietario (RN-30): la empresa dueña. Ningún listado se sirve sin filtrar
  // por esta columna; en Supabase es `usuario_id` y la política RLS la exige.
  usuarioId: string;
  nombre: string;
  descripcion: string;
  // Nulo si la empresa no lo ha indicado: nunca se rellena con 0 (RNF-23).
  montoBuscado: number | null;
  /** Departamento donde se ejecuta (código DANE, RN-34); nulo si no se ha indicado. */
  departamento: string | null;
  /** Municipio o detalle en texto: se muestra, nunca se compara. */
  ubicacion: string;
  categorias: string[]; // Categoria ids
  /** 0–100, calculada por la base al guardar (docs/05 §9.17); ausente en los datos de ejemplo. */
  completitud?: number;

  // Contenido (para generación de documentos con IA) — todos opcionales,
  // determinan el indicador de completitud del proyecto.
  problema?: string;
  objetivoGeneral?: string;
  objetivosEspecificos?: string[];
  poblacionBeneficiaria?: string;
  actividades?: string;
  resultadosEsperados?: string;
  duracionMeses?: number;
  presupuestoEstimado?: number;
  experienciaEmpresa?: string;
}

export type EstadoPostulacion =
  | "en_preparacion"
  | "presentada"
  | "en_evaluacion"
  | "aprobada"
  | "rechazada"
  | "cerrada";

export interface ChecklistItem {
  id: string;
  descripcion: string;
  obligatorio: boolean;
  completado: boolean;
}

export interface HistorialItem {
  id: string;
  estadoAnterior: EstadoPostulacion | null;
  estadoNuevo: EstadoPostulacion;
  fecha: string; // ISO date
}

export interface Postulacion {
  id: string;
  usuarioId: string; // Propietario (RN-30) — empresa dueña de la postulación
  convocatoriaId: string;
  proyectoId: string | null;
  estado: EstadoPostulacion;
  checklist: ChecklistItem[];
  historial: HistorialItem[];
}

/**
 * La postulación como la entrega el servidor, con su convocatoria (Sprint 3
 * paso 3). La convocatoria puede ser una cerrada o despublicada: la empresa la
 * sigue viendo porque está ligada a su postulación (docs/05 §9.11, punto 7).
 */
export interface PostulacionConConvocatoria extends Postulacion {
  convocatoria: Convocatoria | null;
  creadaAt: string;
}

export interface Fuente {
  id: string;
  nombre: string;
  tipoEntidad: string;
  url: string;
  activa: boolean;
}

// ---------------------------------------------------------------------------
// Empresas (mínimo, solo para mostrar nombre en paneles de admin)
// ---------------------------------------------------------------------------

export interface Empresa {
  id: string;
  nombre: string;
  // Revelado al consultor solo cuando el encargo pasa a en_curso (RF-70, RN-26).
  correo: string;
}

// ---------------------------------------------------------------------------
// Consultores
// ---------------------------------------------------------------------------

export type RedSocialTipo = "linkedin" | "instagram" | "facebook" | "otra";

export interface RedSocial {
  id: string;
  tipo: RedSocialTipo;
  url: string;
}

export interface ItemPortafolio {
  id: string;
  nombreProyecto: string;
  entidad: string;
  anio: number;
  descripcion: string;
  resultado: string;
}

export type EstadoPerfilConsultor =
  | "incompleto"
  | "en_revision"
  | "aprobado"
  | "rechazado"
  | "suspendido";

export interface PerfilConsultor {
  id: string;
  nombreProfesional: string;
  descripcion: string;
  fotoUrl: string;
  sitioWeb: string;
  redes: RedSocial[];
  especialidades: string[]; // Categoria ids
  portafolio: ItemPortafolio[];
  cvNombre: string;
  estadoPerfil: EstadoPerfilConsultor;
  motivoRechazo?: string;
  esEquipoInterno: boolean;
  ratingPromedio: number;
  totalEncargosCompletados: number;
  // Correo de contacto — visible a empresas solo con solicitud activa (RN-12, ampliado en v5);
  // sitioWeb/redes/cvNombre ya existían pero ahora se ocultan con la misma regla en la UI.
  correo: string;
}

export interface ItemPortafolioPropio {
  nombreProyecto: string;
  entidad: string;
  anio: number | null;
  descripcion: string;
  resultado: string;
}

/**
 * El perfil tal como lo ve y edita su dueño (CU-16, docs/05 §9.20). La foto y
 * la hoja de vida llegan como URL firmada de 15 minutos, no como ruta.
 */
export interface PerfilConsultorPropio {
  id: string;
  nombreProfesional: string;
  descripcion: string;
  sitioWeb: string;
  especialidades: string[];
  redes: Omit<RedSocial, "id">[];
  portafolio: ItemPortafolioPropio[];
  fotoUrl: string | null;
  tieneHojaDeVida: boolean;
  estadoPerfil: EstadoPerfilConsultor;
  motivoRechazo: string | null;
  // CU-27: el consultor ve por qué lo suspendieron (sesión 022).
  motivoSuspension: string | null;
  // RF-88: sin fecha, el editor pide aceptar antes de guardar.
  consentimientoDatos: boolean;
}

// Consultor visto desde el panel (CU-25, CU-27 · docs/05 §9.21). La hoja de
// vida no viaja aquí: se pide por URL firmada al abrirla (RNF-16).
export interface ConsultorAdmin {
  id: string;
  nombreProfesional: string;
  descripcion: string;
  sitioWeb: string;
  fotoUrl: string | null;
  tieneHojaDeVida: boolean;
  estadoPerfil: EstadoPerfilConsultor;
  motivoRechazo: string | null;
  motivoSuspension: string | null;
  suspendidoAt: string | null;
  revisadoAt: string | null;
  esEquipoInterno: boolean;
  ratingPromedio: number;
  totalEncargosCompletados: number;
  encargosActivos: number;
  especialidades: { id: string; nombre: string; tipo: TipoCategoria }[];
  redes: Omit<RedSocial, "id">[];
  portafolio: ItemPortafolioPropio[];
  actualizadoAt: string;
}

// Directorio de consultores visto por la empresa (CU-20, CU-21 · docs/05
// §9.22). Antes de la aceptación no trae ningún dato de contacto.
export interface ConsultorDirectorio {
  id: string;
  nombreProfesional: string;
  fotoUrl: string | null;
  ratingPromedio: number;
  totalEncargosCompletados: number;
  especialidades: { id: string; nombre: string; tipo: TipoCategoria }[];
}

export interface PerfilConsultorPublico extends ConsultorDirectorio {
  descripcion: string;
  portafolio: ItemPortafolioPropio[];
  resenas: { estrellas: number; comentario: string | null; fecha: string }[];
  // RF-80: solo con un encargo en curso de la empresa de la sesión.
  contacto: { sitioWeb: string; redes: Omit<RedSocial, "id">[]; tieneHojaDeVida: boolean } | null;
}

// ---------------------------------------------------------------------------
// Encargos
// ---------------------------------------------------------------------------

export type ViaEncargo = "directorio" | "asignacion_interna";

// Sesión 023: `asignacion_interna` y `esperando_asignacion` conservan el
// identificador, pero ya no asignan un consultor: la solicitud va al equipo de
// la plataforma, que la atiende por correo y la marca `atendido` (CU-23, CU-26).
export type EstadoEncargo =
  | "esperando_asignacion"
  | "atendido"
  | "pendiente"
  | "en_curso"
  | "rechazado"
  | "completado"
  | "calificado"
  | "cancelado";

// Tipo de ayuda elegido al solicitar consultor (CU-19, RF-28 mod. v5).
export type TipoAyudaEncargo = "convocatoria_especifica" | "buscar_convocatoria";

export interface AvanceEncargo {
  id: string;
  nota: string;
  fecha: string; // ISO date
}

export interface Encargo {
  id: string;
  proyectoId: string;
  empresaId: string;
  consultorId: string | null;
  tituloTarea: string;
  descripcionTarea: string;
  via: ViaEncargo;
  estado: EstadoEncargo;
  // Se completa solo cuando estado = "cancelado" (suspensión del consultor o
  // vencimiento de su suscripción, RN-29, nuevo v5).
  motivoCancelacion?: string;
  avances: AvanceEncargo[];
  fechas: {
    creada: string;
    aceptado: string | null;
    completado: string | null;
  };
  // Contexto adjuntado automáticamente al solicitar (RF-68/69, nuevo v5).
  tipoAyuda: TipoAyudaEncargo;
  convocatoriaId: string | null; // solo si tipoAyuda = convocatoria_especifica
  postulacionId: string | null; // autovinculado si ya existía una postulación en curso
}

/**
 * Un encargo leído del servidor (docs/05 §9.23), para la empresa o el
 * consultor. Los nombres y el correo vienen de `datos_de_mis_encargos()`: el
 * correo solo en encargos del directorio aceptados (RF-70, RN-26).
 */
export interface EncargoDetalle extends Encargo {
  proyectoNombre: string;
  convocatoriaNombre: string | null;
  empresaNombre: string;
  correoContraparte: string | null;
  atendidoAt: string | null;
  // Para la empresa: el consultor del encargo (RN-15, aunque esté suspendido).
  consultor: { id: string; nombre: string; fotoUrl: string | null } | null;
  calificacion: { estrellas: number; comentario: string | null; fecha: string } | null;
  // RF-92, RF-93: solo en los encargos "buscar convocatoria"; vacío en los demás.
  propuestas: PropuestaEncargo[];
}

export type EstadoPropuesta = "propuesta" | "elegida" | "retirada" | "descartada";

/** RF-92 · Una convocatoria que el consultor propone a la empresa (docs/05 §9.25). */
export interface PropuestaEncargo {
  id: string;
  convocatoriaId: string;
  convocatoriaNombre: string;
  entidad: string;
  fechaCierre: string;
  /** Publicada y vigente ahora; si no, ya no se puede elegir (RF-78). */
  vigente: boolean;
  /** Compatibilidad con el proyecto del encargo, calculada al consultar; nula si ya no está vigente. */
  porcentaje: number | null;
  nota: string;
  estado: EstadoPropuesta;
  creada: string;
}

/** RF-91 · El encargo desde el que el consultor busca: suyo, "buscar convocatoria" y en curso. */
export interface EncargoDeBusqueda {
  id: string;
  proyectoId: string;
  tituloTarea: string;
  descripcionTarea: string;
  proyectoNombre: string;
  empresaNombre: string;
  /** Fijada al elegir una propuesta (RF-93); la búsqueda sigue abierta. */
  convocatoriaId: string | null;
  propuestas: PropuestaEncargo[];
}

/**
 * Lo que el consultor ve de la solicitud antes de decidir (RF-68, RF-69,
 * RN-25): nulo cuando ya no puede leerlo (encargo cerrado).
 */
export interface ContextoEncargo {
  proyecto: Proyecto & { categoriasNombres: string[] };
  convocatoria: {
    id: string;
    nombre: string;
    entidad: string;
    fechaCierre: string;
    urlPostulacion: string | null;
    requisitos: { descripcion: string; obligatorio: boolean }[];
  } | null;
  checklist: { descripcion: string; obligatorio: boolean; completado: boolean }[] | null;
}

export interface EncargoConsultor extends EncargoDetalle {
  contexto: ContextoEncargo | null;
}

/** RF-90 · Una solicitud al equipo de la plataforma, para el panel. */
export interface SolicitudEquipo {
  id: string;
  proyectoId: string;
  empresaNombre: string;
  empresaContacto: string;
  empresaCorreo: string;
  tituloTarea: string;
  descripcionTarea: string;
  tipoAyuda: TipoAyudaEncargo;
  convocatoriaId: string | null;
  convocatoriaNombre: string | null;
  creadaAt: string;
  atendidoAt: string | null;
  atendidoPorNombre: string | null;
  notaInterna: string | null;
  proyecto: (Proyecto & { categoriasNombres: string[] }) | null;
}

export interface Calificacion {
  id: string;
  encargoId: string;
  consultorId: string;
  estrellas: number;
  comentario: string;
  fecha: string; // ISO date
}

// ---------------------------------------------------------------------------
// Planes y suscripciones
// ---------------------------------------------------------------------------

export type RolPlan = "empresa" | "consultor";

export interface Plan {
  id: string;
  nombre: string;
  rol: RolPlan;
  precioMensual: number;
  precioAnual: number;
  creditosIaMensuales: number;
  // RN-11 (sesión 042): el plan Gratis, de empresa y sin vencimiento. No se contrata.
  esGratuito?: boolean;
  // RN-41 (sesión 042): qué funciones abre el plan, leídas de `planes.incluye_*`.
  funciones?: FuncionesPlan;
  // Panel (docs/05 §9.28): un plan no se borra, se desactiva.
  activo?: boolean;
}

/** RN-41 · Las funciones que un plan de empresa puede incluir (docs/05 §9.38). */
export type FuncionPlan = "proyecto_ia" | "sugerencias" | "documento_ia" | "postulaciones" | "consultores";

export type FuncionesPlan = Record<FuncionPlan, boolean>;

export const SIN_FUNCIONES: FuncionesPlan = {
  proyecto_ia: false,
  sugerencias: false,
  documento_ia: false,
  postulaciones: false,
  consultores: false,
};

/** RN-41, RF-120 · El plan que rige lo que la sesión puede hacer (`mi_plan_efectivo()`). */
export interface PlanEfectivo {
  planId: string;
  nombre: string;
  esGratuito: boolean;
  funciones: FuncionesPlan;
}

export type ModalidadSuscripcion = "gratis" | "mensual" | "anual";

export type EstadoSuscripcion = "gratis" | "activa" | "en_gracia" | "vencida" | "suspendida";

export interface Pago {
  id: string;
  suscripcionId: string;
  monto: number;
  fecha: string; // ISO date
  // docs/05 §9.28: una suscripción (con su plan y modalidad) o un paquete de créditos.
  concepto?: "suscripcion" | "paquete";
  planNombre?: string | null;
  modalidad?: "mensual" | "anual" | null;
  creditos?: number | null;
}

/** RF-42 · Una cuenta de empresa o consultor aprobado y su suscripción, para el panel (docs/05 §9.28). */
export interface CuentaSuscripcion {
  usuarioId: string;
  rol: RolPlan;
  nombre: string;
  correo: string;
  suscripcionId: string | null;
  planId: string | null;
  planNombre: string | null;
  modalidad: ModalidadSuscripcion | null;
  estado: EstadoSuscripcion | null;
  fechaInicio: string | null;
  fechaVencimiento: string | null;
  creditosIncluidos: number;
  creditosUsados: number;
  creditosExtra: number;
}

/** RF-42 / CU-31 paso 5 · Estados y consumo de IA del mes en curso (Colombia). */
export interface TableroSuscripciones {
  gratis: number;
  activas: number;
  enGracia: number;
  vencidas: number;
  suspendidas: number;
  generacionesExitosas: number;
  generacionesFallidas: number;
  ajustes: number;
  creditosDescontados: number;
  costoUsd: number;
}

export interface Suscripcion {
  id: string;
  usuarioId: string;
  planId: string;
  modalidad: ModalidadSuscripcion;
  estado: EstadoSuscripcion;
  fechaInicio: string; // ISO date
  fechaVencimiento: string | null; // ISO date; nula en el plan Gratis (sesión 042)

  // Créditos de IA
  creditosUsadosPeriodo: number;
  creditosExtra: number; // paquetes comprados, no expiran
  periodoCreditosInicio: string; // ISO date — inicio del ciclo mensual de créditos
}

// ---------------------------------------------------------------------------
// Generación de documentos con IA
// ---------------------------------------------------------------------------

export interface SeccionDocumento {
  id: string;
  titulo: string;
  contenido: string;
}

export type EstadoDocumento = "generado" | "editado" | "exportado";

/**
 * Documento generado leído de Supabase (docs/05 §9.26, Sprint 5). Lo entrega
 * `lib/documentos-servidor.ts` a las pantallas del portal Empresa.
 */
export interface DocumentoServidor {
  id: string;
  usuarioId: string;
  proyectoId: string;
  convocatoriaId: string;
  postulacionId: string | null;
  titulo: string;
  secciones: SeccionDocumento[];
  pendientes: string[];
  estado: EstadoDocumento;
  version: number;
  ajustesUsados: number;
  compartidoConConsultorId: string | null;
  ultimaEdicionPor: "empresa" | "consultor" | null;
  creadoAt: string;
  actualizadoAt: string;
  proyectoNombre: string;
  convocatoriaNombre: string;
  entidadConvocante: string;
}

export interface DocumentoGenerado {
  id: string;
  // Propietario (RN-30): la empresa dueña del proyecto, aunque edite un consultor
  // autorizado. De aquí sale el crédito que se descuenta (RN-28).
  usuarioId: string;
  proyectoId: string;
  convocatoriaId: string;
  titulo: string;
  version: number;
  estado: EstadoDocumento;
  promptVersionId: string;
  secciones: SeccionDocumento[];
  ajustesGratisUsados: number;
  fechaCreacion: string; // ISO date
  fechaActualizacion: string; // ISO date
  // Consultor autorizado a leer/editar (nunca descargar) — RN-22, RN-27, RF-71.
  compartidoConConsultorId: string | null;
  // Quién hizo el último cambio, para auditoría (RNF-11, nuevo v5).
  ultimaEdicionPor: "empresa" | "consultor" | null;
}

export interface PromptVersion {
  id: string;
  version: number;
  contenido: string;
  activa: boolean;
  fechaCreacion: string; // ISO date
}

/** Una versión de la plantilla de generación en el panel (CU-37, RF-63 · docs/05 §9.27). */
export interface PlantillaAdmin {
  id: string;
  version: number;
  contenido: string;
  activa: boolean;
  modelo: string;
  precioEntradaUsdMtok: number;
  precioSalidaUsdMtok: number;
  topeCaracteresTdr: number;
  creadoAt: string;
  activadaAt: string | null;
  // Estadísticas de los documentos generados con esta versión (CU-37 paso 4).
  documentos: number;
  generacionesExitosas: number;
  generacionesFallidas: number;
  tokensEntradaPromedio: number | null;
  tokensSalidaPromedio: number | null;
  costoPromedioUsd: number | null;
  pendientesPromedio: number | null;
}

/** Una versión de la plantilla de generación en el panel (CU-37, RF-63 · docs/05 §9.27). */
export interface PlantillaAdmin {
  id: string;
  version: number;
  contenido: string;
  activa: boolean;
  modelo: string;
  precioEntradaUsdMtok: number;
  precioSalidaUsdMtok: number;
  topeCaracteresTdr: number;
  creadoAt: string;
  activadaAt: string | null;
  // Estadísticas de los documentos generados con esta versión (CU-37 paso 4).
  documentos: number;
  generacionesExitosas: number;
  generacionesFallidas: number;
  tokensEntradaPromedio: number | null;
  tokensSalidaPromedio: number | null;
  costoPromedioUsd: number | null;
  pendientesPromedio: number | null;
}

export interface EstadisticasIA {
  generaciones: number;
  ajustes: number;
  fallidas: number;
  costoEstimadoCOP: number;
}

// ---------------------------------------------------------------------------
// Seguridad y auditoría (CU-38..40, RNF-25..28, nuevo v5)
// ---------------------------------------------------------------------------

export type TipoEventoSeguridad =
  | "login_fallido"
  | "acceso_denegado"
  | "limite_tasa"
  | "mfa_activado"
  | "mfa_fallido"
  // Gestión de administradores (CU-41, RF-65, v6)
  | "admin_invitado"
  | "invitacion_cancelada"
  | "admin_revocado";

export interface EventoSeguridad {
  id: string;
  tipo: TipoEventoSeguridad;
  usuarioNombre: string | null;
  ip: string;
  ruta: string;
  detalle: string;
  // Solo para tipo === "limite_tasa": bloqueo activo si esta fecha es futura.
  bloqueadoHasta: string | null; // ISO datetime
  fecha: string; // ISO datetime
}

// ---------------------------------------------------------------------------
// Sesión (Supabase Auth — RF-01, RF-02, RN-06, RNF-28)
// ---------------------------------------------------------------------------

export type RolUsuario = "empresa" | "consultor" | "administrador";

export interface SesionUsuario {
  usuarioId: string; // auth.uid()
  correo: string;
  nombre: string;
  nombreEmpresa: string | null;
  rol: RolUsuario;
  // Nivel de autenticación de la sesión: aal2 = segundo factor verificado.
  aal: "aal1" | "aal2";
  // Propietario de la plataforma (RN-31): el único que gestiona administradores.
  esPropietario: boolean;
}

// ---------------------------------------------------------------------------
// Gestión de administradores (CU-41, RF-86, RF-87 — docs/05 §9.12)
// ---------------------------------------------------------------------------

export type EstadoInvitacionAdmin = "pendiente" | "aceptada" | "cancelada" | "vencida";

export interface AdministradorListado {
  id: string;
  nombre: string | null;
  correo: string;
  esPropietario: boolean;
  mfaHabilitado: boolean;
  creadoAt: string; // ISO datetime
  invitadoPorNombre: string | null;
  revocadoAt: string | null;
  revocadoPorNombre: string | null;
}

export interface InvitacionAdminListado {
  id: string;
  correo: string;
  nombre: string | null;
  // "pendiente" ya vencida se entrega como "vencida": es lo que ve el Propietario.
  estado: EstadoInvitacionAdmin;
  invitadoPorNombre: string | null;
  creadaAt: string;
  expiraAt: string;
  resueltaAt: string | null;
  tieneCuenta: boolean;
}

// ---------------------------------------------------------------------------
// Catálogo en el panel de administración (Supabase, sesión 011 — RF-04..08)
// ---------------------------------------------------------------------------

export interface FuenteAdmin {
  id: string;
  nombre: string;
  tipoEntidad: string;
  url: string;
  notas: string;
  activa: boolean;
}

export interface CategoriaAdmin {
  id: string;
  tipo: TipoCategoria;
  nombre: string;
  activa: boolean;
  /** Cuántas convocatorias la usan. Con 0 se puede borrar; si no, solo desactivar (RN-07). */
  usos: number;
}

export interface RequisitoAdmin {
  // Sin id: requisito nuevo que aún no se ha guardado.
  id?: string;
  descripcion: string;
  tipo: TipoRequisito;
  obligatorio: boolean;
}

export interface ConvocatoriaAdminListado {
  id: string;
  nombre: string;
  entidadConvocante: string;
  fuenteNombre: string | null;
  montoMin: number | null;
  montoMax: number | null;
  /** RN-40: moneda de los montos (ISO 4217). */
  moneda: string;
  fechaCierre: string;
  estado: EstadoConvocatoria;
}

export interface ConvocatoriaAdmin {
  id: string;
  fuenteId: string | null;
  nombre: string;
  entidadConvocante: string;
  descripcion: string;
  montoMin: number | null;
  montoMax: number | null;
  /** RN-40: moneda de los montos (ISO 4217). */
  moneda: string;
  /** RN-39: países que pueden postularse; `todosLosPaises` manda sobre la lista. */
  todosLosPaises: boolean;
  paises: string[];
  coberturaNacional: boolean;
  departamentos: string[];
  ubicacion: string;
  fechaApertura: string | null;
  fechaCierre: string;
  urlPostulacion: string;
  tipo: TipoConvocatoria;
  origen: OrigenConvocatoria;
  estado: EstadoConvocatoria;
  publicadaAt: string | null;
  actualizadoAt: string;
  categorias: string[];
  requisitos: RequisitoAdmin[];
  documentos: DocumentoAdmin[];
}

/** Adjunto de una convocatoria ya guardado en Storage (RF-07, docs/05 §9.14). */
export interface DocumentoAdmin {
  id: string;
  tipo: TipoDocumento;
  nombre: string;
  tipoMime: string;
  tamanoBytes: number | null;
  creadoAt: string;
}

export interface ListadoAdministradores {
  administradores: AdministradorListado[];
  invitaciones: InvitacionAdminListado[];
}

/** Lo que el servidor lee de Supabase para la sesión y entrega al cliente. */
export interface DatosSesion {
  sesion: SesionUsuario;
  suscripcion: Suscripcion | null;
  plan: Plan | null;
  /** RN-41: solo para empresas; null para los demás roles. */
  planEfectivo: PlanEfectivo | null;
  consultor: PerfilConsultor | null;
}

/**
 * CU-43, RF-96 · Propuesta de proyecto que arma la IA con la explicación de la
 * empresa. Mismos nombres que el formulario de CU-09; no se guarda hasta que
 * la empresa la confirma (RN-37).
 */
export interface PropuestaProyecto {
  nombre: string;
  descripcion: string;
  montoBuscado: number | null;
  departamento: string | null;
  ubicacion: string;
  categorias: string[];
  problema: string;
  objetivoGeneral: string;
  objetivosEspecificos: string[];
  poblacionBeneficiaria: string;
  actividades: string;
  resultadosEsperados: string;
  duracionMeses: number | null;
  presupuestoEstimado: number | null;
  experienciaEmpresa: string;
  faltantes: string[];
}

/**
 * RN-17, RF-100 · Cuántos créditos cuesta cada uso de la IA (docs/05 §9.32).
 * Es un dato de la base que el administrador cambia; estos valores solo se usan
 * mientras la pantalla aún no recibió los del servidor.
 */
export interface TarifasIA {
  generacion: number;
  estructuracion: number;
  ajuste: number;
  /** RF-109: editar un apartado del proyecto con IA. */
  edicion_apartado: number;
}

export const TARIFAS_POR_DEFECTO: TarifasIA = { generacion: 100, estructuracion: 50, ajuste: 10, edicion_apartado: 10 };

/** RF-123 · Diagnóstico de la idea y preguntas de precisión (CU-43). */
export type EstadoDimension = "completa" | "parcial" | "ausente";

export interface Diagnostico {
  resumen: string;
  dimensiones: { nombre: string; estado: EstadoDimension }[];
  preguntas: string[];
}

export interface RespuestaPrecision {
  pregunta: string;
  respuesta: string;
}

/** RF-124 · TdR disponibles para generar el documento de una convocatoria. */
export interface TerminosDisponibles {
  propios: { id: string; nombre: string; creadoAt: string }[];
  plataforma: { nombre: string; fecha: string }[];
  confianza: "alta" | "media";
}
