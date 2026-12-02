import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import {
  Bell,
  Building2,
  Check,
  CircleCheck,
  FileText,
  GraduationCap,
  Landmark,
  MapPinCheck,
  Radar,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { LogoMarca } from "@/components/shell/Logo";
import { PlanesPortada } from "@/components/landing/PlanesPortada";
import { TarjetaAcceso } from "@/components/landing/TarjetaAcceso";
import { haySesion } from "@/lib/auth";
import { obtenerIndicadores } from "@/lib/catalogo";
import { leerTarifas, listarPlanesDelRol } from "@/lib/suscripcion-servidor";
import { nombreCortoPlan } from "@/lib/planes";
import { cn, formatCOPCorto } from "@/lib/utils";
import { TARIFAS_POR_DEFECTO, type Plan, type TarifasIA } from "@/lib/types";

/**
 * Portada pública con el diseño FundScout (CU-14, CU-36 · RF-44, RF-82, RF-84 · sesión 043).
 *
 * Reglas que no se rompen aquí:
 * - Ninguna convocatoria real sin cuenta de empresa (RN-33). El buscador es una
 *   vista ilustrativa, rotulada como tal, con datos de ejemplo.
 * - Las cifras son las reales del catálogo (RF-44); si no se pueden calcular, no se muestran.
 * - Los planes de empresa, sus precios, créditos y funciones se leen de la base (RF-82, RN-41).
 * - La plataforma prepara; la postulación se radica en el portal oficial (RN-19).
 * - Sin testimonios ni promesas de funciones que no existen.
 */

export const metadata: Metadata = {
  title: "FundScout · Financiación para su organización",
  description: "Encuentre convocatorias de financiación y beneficios tributarios, y prepare su postulación.",
};

const ENLACES = [
  ["#para-quien", "Para quién"],
  ["#producto", "Plataforma"],
  ["#financiacion", "Financiación"],
  ["#consultores", "Consultores"],
  ["#planes", "Planes"],
] as const;

const PERFILES = [
  "Empresas",
  "Fundaciones y ONG",
  "Universidades y centros de I+D",
  "Entidades territoriales",
  "Emprendimientos",
];

const FUENTES = [
  "Minciencias",
  "Cámaras de comercio",
  "Bancóldex y Findeter",
  "CAF y BID",
  "Cooperación internacional",
  "Fondos regionales",
  "Fundaciones privadas",
];

const PARA_QUIEN: { icono: LucideIcon; titulo: string; texto: string }[] = [
  {
    icono: Building2,
    titulo: "Empresas",
    texto: "Cofinanciación de I+D+i, beneficios tributarios y programas de cámaras de comercio.",
  },
  {
    icono: MapPinCheck,
    titulo: "Fundaciones y ONG",
    texto: "Cooperación internacional, fondos de fundaciones privadas y subvenciones sociales y ambientales.",
  },
  {
    icono: GraduationCap,
    titulo: "Universidades y centros de I+D",
    texto: "Convocatorias de investigación, becas, movilidad y alianzas con la industria.",
  },
  {
    icono: Landmark,
    titulo: "Entidades territoriales",
    texto: "Fondos regionales, banca de desarrollo y programas de cooperación para municipios y departamentos.",
  },
  { icono: Zap, titulo: "Emprendimientos", texto: "Capital semilla, aceleradoras y fondos para emprender." },
];

// Vista ilustrativa: ninguna de estas filas es una convocatoria real (RN-33).
const FILAS = [
  {
    entidad: "Minciencias",
    tipo: "No reembolsable",
    nuevo: true,
    nombre: "Cofinanciación de proyectos de I+D+i con participación empresarial",
    monto: "COP 2.500 M",
    cierre: "15 feb 2027",
    pronto: false,
  },
  {
    entidad: "Cámara de Comercio de Bogotá",
    tipo: "Programa",
    nuevo: true,
    nombre: "Programa de fortalecimiento para pymes exportadoras",
    monto: "Sin monto",
    cierre: "18 dic 2026",
    pronto: true,
  },
  {
    entidad: "Bancóldex",
    tipo: "Crédito de fomento",
    nuevo: false,
    nombre: "Línea de modernización empresarial con tasa compensada",
    monto: "Hasta COP 5.000 M",
    cierre: "Hasta agotar",
    pronto: false,
  },
  {
    entidad: "Cooperación internacional",
    tipo: "No reembolsable",
    nuevo: false,
    nombre: "Subvenciones para proyectos de economía circular en Latinoamérica",
    monto: "USD 150.000",
    cierre: "20 mar 2027",
    pronto: false,
  },
];

const FILTROS: { titulo: string; opciones: [string, boolean][] }[] = [
  {
    titulo: "Tipo de organización",
    opciones: [
      ["Empresa", true],
      ["Fundación / ONG", false],
      ["Universidad", false],
      ["Entidad territorial", false],
    ],
  },
  {
    titulo: "Tipo de recurso",
    opciones: [
      ["No reembolsable", true],
      ["Crédito de fomento", true],
      ["Inversión de impacto", false],
    ],
  },
];

const PASOS: { icono: LucideIcon; etiqueta: string; titulo: string; texto: string }[] = [
  {
    icono: Radar,
    etiqueta: "01 · RASTREO",
    titulo: "Reunimos las fuentes",
    texto: "Reunimos convocatorias de fuentes oficiales y nuestro equipo revisa cada una antes de publicarla.",
  },
  {
    icono: Bell,
    etiqueta: "02 · PING",
    titulo: "Le mostramos las suyas",
    texto: "Registre su proyecto y vea qué tan compatible es cada convocatoria vigente, con su fecha de cierre.",
  },
  {
    icono: CircleCheck,
    etiqueta: "03 · DECISIÓN",
    titulo: "Usted decide",
    texto: "Pulse «Postular» y se abre su expediente con requisitos, plazos y lista de documentos.",
  },
  {
    icono: FileText,
    etiqueta: "04 · POSTULACIÓN",
    titulo: "Prepare con apoyo",
    texto: "Genere con IA el documento base de la propuesta o contrate un consultor aprobado para completarla.",
  },
];

const TIPOS = [
  {
    titulo: "Fondos públicos",
    texto: "Convocatorias de entidades nacionales y regionales, con su término de referencia oficial.",
  },
  { titulo: "Fondos privados", texto: "Programas de fundaciones, cámaras de comercio y organizaciones privadas." },
  {
    titulo: "Cooperación internacional",
    texto: "Agencias, fundaciones y multilaterales con convocatorias abiertas a la región.",
  },
  {
    titulo: "Beneficios tributarios",
    texto: "Incentivos a los que su organización puede acceder si cumple los requisitos.",
  },
];

function preguntas(tarifas: TarifasIA, planes: Plan[]): { pregunta: string; respuesta: string }[] {
  const n = (v: number) => v.toLocaleString("es-CO");
  const cupos = planes
    .filter((p) => !p.esGratuito && p.creditosIaMensuales > 0)
    .map((p) => `${nombreCortoPlan(p.nombre)} incluye ${n(p.creditosIaMensuales)} al mes`)
    .join(" y ");
  return [
    {
      pregunta: "¿Quién puede usar FundScout?",
      respuesta:
        "Empresas, fundaciones y ONG, universidades y centros de investigación, entidades territoriales y emprendimientos. También consultores que acompañan postulaciones.",
    },
    {
      pregunta: "¿De dónde salen las convocatorias?",
      respuesta:
        "De fuentes oficiales. Cada convocatoria muestra su entidad, su monto cuando se conoce y su fecha de cierre, y nuestro equipo la revisa antes de publicarla.",
    },
    {
      pregunta: "¿Qué incluye el plan Gratis?",
      respuesta:
        "El catálogo de convocatorias, las guardadas y sus proyectos cargados a mano, sin vencimiento y sin tarjeta de crédito. La IA, las sugerencias, las postulaciones y los consultores están en los planes de pago.",
    },
    {
      pregunta: "¿Qué es un crédito de IA?",
      respuesta:
        `Es la unidad con la que se paga cada uso de la IA. Generar un documento base usa ${n(tarifas.generacion)} créditos; crear un proyecto con IA, ${n(tarifas.estructuracion)}; editar un apartado del proyecto, ${n(tarifas.edicion_apartado)}, y cada ajuste del documento desde el cuarto, ${n(tarifas.ajuste)}. Si la IA falla no se descuenta nada.` +
        (cupos ? ` ${cupos}; los créditos se renuevan cada mes y no se acumulan.` : ""),
    },
    {
      pregunta: "¿FundScout postula por mí?",
      respuesta:
        "No. La plataforma le ayuda a encontrar, preparar y hacer seguimiento. La postulación la hace su organización en el portal oficial de la entidad, sola o con un consultor de la red.",
    },
  ];
}

async function planesDeEmpresa(): Promise<Plan[] | null> {
  try {
    return await listarPlanesDelRol("empresa");
  } catch (e) {
    // Las interrupciones de Next (render dinámico) no son errores: se dejan pasar.
    unstable_rethrow(e);
    console.error("Portada: no se pudieron leer los planes", e);
    return null;
  }
}

async function tarifasPublicas(): Promise<TarifasIA> {
  try {
    return await leerTarifas();
  } catch (e) {
    unstable_rethrow(e);
    return TARIFAS_POR_DEFECTO;
  }
}

const caja = "mx-auto max-w-[1200px] px-6";
const seccion = "scroll-mt-6 py-16 lg:py-24";
const antetitulo = "text-[13px] font-semibold uppercase tracking-[0.08em]";
const titular = "text-[30px] font-semibold leading-[1.12] sm:text-[40px]";
const parrafo = "text-[17px] leading-[1.6] text-[#3d4b53]";
const textoTarjeta = "text-[15px] leading-[1.55] text-[#3d4b53]";

function Ping({ tamano }: { tamano: number }) {
  return (
    <svg aria-hidden width={tamano} height={tamano} viewBox="0 0 14 14" className="shrink-0 overflow-visible">
      <circle className="ping-portada" cx="7" cy="7" r="4" fill="#F2A93B" />
      <circle cx="7" cy="7" r="4" fill="#F2A93B" />
    </svg>
  );
}

export default async function LandingPage() {
  // RF-44: cifras reales, calculadas en el servidor con caché de 1 hora. Si no
  // se pueden calcular, no se muestran: una cifra inventada es peor que ninguna.
  const [conSesion, indicadores, planes, tarifas] = await Promise.all([
    haySesion(),
    obtenerIndicadores(),
    planesDeEmpresa(),
    tarifasPublicas(),
  ]);
  const listaPlanes = planes ?? [];
  const cifras = indicadores
    ? [
        [indicadores.convocatoriasVigentes.toLocaleString("es-CO"), "Convocatorias vigentes"],
        [formatCOPCorto(indicadores.montoDisponible), "Monto total disponible (COP)"],
        [indicadores.entidades.toLocaleString("es-CO"), "Entidades convocantes"],
        [indicadores.consultoresAprobados.toLocaleString("es-CO"), "Consultores aprobados"],
      ]
    : [];

  return (
    <div className="portada min-h-screen overflow-x-hidden">
      <header className="border-b border-line bg-surface">
        <div className={cn(caja, "flex flex-wrap items-center justify-between gap-4 py-4")}>
          <span className="flex items-center gap-2.5">
            <LogoMarca />
            <span className="font-display text-[26px] font-semibold tracking-[-0.01em]">
              Fund<span className="text-pri-text">Scout</span>
            </span>
          </span>
          <nav aria-label="Secciones" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px] text-ink-2">
            {ENLACES.map(([href, texto]) => (
              <a key={href} href={href} className="hidden hover:text-pri-text md:inline">
                {texto}
              </a>
            ))}
            {/* RF-84: con sesión abierta, la cabecera solo ofrece «Ir a mi portal». */}
            {!conSesion && (
              <Link href="/login" className="hover:text-pri-text">
                Iniciar sesión
              </Link>
            )}
            <Link
              href={conSesion ? "/login" : "/registro?puerta=empresa"}
              className="rounded-[4px] bg-pri px-[18px] py-3 font-semibold text-on-pri hover:bg-pri-hover"
            >
              {conSesion ? "Ir a mi portal" : "Crear cuenta"}
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section
          className="bg-[#0a1a22] bg-cover bg-center text-white"
          style={{ backgroundImage: "url(/landing/hero-mapa.png)" }}
        >
          <div className="bg-[linear-gradient(90deg,rgba(10,26,34,0.96)_0%,rgba(10,26,34,0.88)_55%,rgba(10,26,34,0.55)_100%)]">
            <div className={cn(caja, "flex flex-col gap-12 py-16 lg:flex-row lg:items-center lg:pb-20 lg:pt-24")}>
              <div className="flex min-w-0 flex-1 flex-col gap-6">
                <p className={cn(antetitulo, "flex items-center gap-2.5 text-amber")}>
                  <Ping tamano={14} />
                  Convocatorias de fuentes oficiales en Colombia y Latinoamérica
                </p>
                <h1 className="text-[36px] font-semibold leading-[1.06] tracking-[-0.015em] sm:text-[58px]">
                  ¿A qué financiación puede postular su organización hoy?
                </h1>
                <p className="max-w-[580px] text-[19px] leading-[1.6] text-[#c9d3dd]">
                  FundScout reúne convocatorias, subvenciones, beneficios tributarios y cooperación internacional para
                  empresas, fundaciones, universidades y entidades públicas. Le muestra cuáles le aplican y le ayuda a
                  preparar la postulación.
                </p>
                <ul className="flex flex-wrap gap-2">
                  {PERFILES.map((p) => (
                    <li key={p} className="rounded-full border border-white/35 px-3.5 py-1.5 text-[13px] font-semibold">
                      {p}
                    </li>
                  ))}
                </ul>
                {cifras.length > 0 && (
                  <dl className="grid grid-cols-2 gap-x-10 gap-y-5 border-t border-white/[0.18] pt-5 sm:flex sm:flex-wrap">
                    {cifras.map(([valor, etiqueta]) => (
                      <div key={etiqueta} className="flex flex-col-reverse gap-1">
                        <dt className="text-[13px] text-[#c9d3dd]">{etiqueta}</dt>
                        <dd className="font-tabular text-2xl font-medium text-amber sm:text-[28px]">{valor}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
              <TarjetaAcceso conSesion={conSesion} />
            </div>
          </div>
        </section>

        <section aria-labelledby="titulo-fuentes" className="border-b border-line bg-surface">
          <div className={cn(caja, "flex flex-wrap items-center gap-x-9 gap-y-4 py-7")}>
            <h2 id="titulo-fuentes" className="font-sans! text-xs font-semibold uppercase tracking-[0.08em] text-ink-3">
              Tipos de fuentes que consultamos
            </h2>
            {FUENTES.map((f) => (
              <span key={f} className="text-[15px] font-semibold text-ink-2">
                {f}
              </span>
            ))}
          </div>
        </section>

        <section id="para-quien" className={cn(caja, seccion, "flex flex-col gap-9")}>
          <div className="flex max-w-[760px] flex-col gap-3">
            <p className={cn(antetitulo, "text-pri-text")}>Para quién</p>
            <h2 className={titular}>Una sola plataforma para quienes buscan recursos, sea cual sea su figura jurídica</h2>
            <p className={parrafo}>
              Filtre el catálogo por sector, monto, ubicación y fecha de cierre, y con su proyecto registrado vea cuáles le
              aplican.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {PARA_QUIEN.map(({ icono: Icono, titulo, texto }) => (
              <div key={titulo} className="flex min-w-0 flex-col gap-3 rounded-[6px] border border-line bg-surface px-5 py-7">
                <span className="flex h-12 w-12 items-center justify-center rounded-[6px] bg-pri-soft text-pri-text">
                  <Icono className="h-[26px] w-[26px]" strokeWidth={1.7} aria-hidden />
                </span>
                <h3 className="font-display text-[21px] font-semibold leading-tight">{titulo}</h3>
                <p className={textoTarjeta}>{texto}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="producto" className="scroll-mt-6 border-y border-line bg-surface">
          <div className={cn(caja, "flex flex-col gap-10 py-16 lg:py-24")}>
            <div className="flex flex-wrap items-end justify-between gap-8">
              <div className="flex max-w-[720px] flex-col gap-3">
                <p className={cn(antetitulo, "text-pri-text")}>La plataforma</p>
                <h2 className={titular}>Busque, filtre y decida con la fecha de cierre a la vista</h2>
                <p className={parrafo}>Cada convocatoria muestra entidad, monto, cierre y su término de referencia oficial.</p>
              </div>
              <p className="rounded-[4px] border border-line bg-bg px-2.5 py-1.5 text-xs font-semibold text-ink-3">
                Vista ilustrativa del buscador
              </p>
            </div>

            <div className="overflow-hidden rounded-lg border border-line shadow-card">
              <div className="flex items-center gap-2 bg-[#0a1a22] px-[18px] py-3">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="h-2.5 w-2.5 rounded-full bg-[#3a4a52]" />
                ))}
                <span className="ml-3 truncate font-mono text-xs text-[#b9c4ca]">app.fundscout.co/convocatorias</span>
              </div>
              <div className="flex flex-col bg-bg md:flex-row">
                <div className="hidden w-60 flex-none flex-col gap-[18px] border-r border-line bg-surface p-5 text-[13px] md:flex">
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-3">Filtros</p>
                  {FILTROS.map(({ titulo, opciones }) => (
                    <div key={titulo} className="flex flex-col gap-2">
                      <p className="font-semibold">{titulo}</p>
                      {opciones.map(([texto, marcada]) => (
                        <p key={texto} className="flex items-center gap-2 text-ink-2">
                          <span
                            className={cn("h-3.5 w-3.5 rounded-[3px]", marcada ? "bg-pri" : "border border-line-strong")}
                          />
                          {texto}
                        </p>
                      ))}
                    </div>
                  ))}
                  <div className="flex flex-col gap-2">
                    <p className="font-semibold">Cierre</p>
                    <p className="text-ink-2">Próximos 60 días</p>
                  </div>
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2.5 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2.5 pb-1.5">
                    <p className="text-sm text-[#3d4b53]">
                      <span className="font-semibold text-ink">20 convocatorias</span> coinciden con su perfil
                    </p>
                    <p className="flex items-center gap-2 text-[13px] font-semibold text-pri-text">
                      <Ping tamano={12} />3 nuevas esta semana
                    </p>
                  </div>
                  {FILAS.map((f) => (
                    <div
                      key={f.nombre}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-line bg-surface px-[18px] py-4"
                    >
                      <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-1">
                        <p className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
                          <span>{f.entidad}</span>
                          <span aria-hidden>·</span>
                          <span>{f.tipo}</span>
                          {f.nuevo && (
                            <span className="rounded-[3px] bg-amber px-[7px] py-0.5 text-[11px] font-bold text-ink">NUEVO</span>
                          )}
                        </p>
                        <p className="font-display text-[17px] font-semibold leading-[1.3]">{f.nombre}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                        <p className="flex flex-col gap-0.5">
                          <span className="text-[11px] text-ink-3">Monto</span>
                          <span className="font-mono text-sm font-medium">{f.monto}</span>
                        </p>
                        <p className="flex flex-col gap-0.5">
                          <span className="text-[11px] text-ink-3">Cierre</span>
                          <span className={cn("font-mono text-sm font-medium", f.pronto && "text-[#b45309]")}>
                            {f.cierre}
                          </span>
                        </p>
                        <span className="whitespace-nowrap rounded-[4px] border border-pri px-3 py-2 text-[13px] font-semibold text-pri-text">
                          Me interesa
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="como-funciona" className={cn(caja, seccion, "flex flex-col gap-9")}>
          <div className="flex max-w-[720px] flex-col gap-3">
            <p className={cn(antetitulo, "text-pri-text")}>Cómo funciona</p>
            <h2 className={titular}>Un aviso, una decisión, una postulación</h2>
          </div>
          <ol className="grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {PASOS.map(({ icono: Icono, etiqueta, titulo, texto }, i) => (
              <li
                key={etiqueta}
                className={cn(
                  "flex min-w-0 flex-col gap-2.5 rounded-[4px] border border-t-[3px] border-line bg-surface p-[26px]",
                  i === 1 ? "border-t-amber" : "border-t-pri"
                )}
              >
                <Icono className="h-8 w-8 text-pri-text" strokeWidth={1.6} aria-hidden />
                <p className="font-mono text-[13px] font-medium text-pri-text">{etiqueta}</p>
                <h3 className="font-display text-[22px] font-semibold leading-tight">{titulo}</h3>
                <p className={textoTarjeta}>{texto}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-pri bg-cover bg-center text-white" style={{ backgroundImage: "url(/landing/banda.png)" }}>
          <div className={cn(caja, "flex flex-col gap-12 py-16 lg:flex-row lg:items-center lg:py-24")}>
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <p className={cn(antetitulo, "text-amber")}>Acompañamiento</p>
              <h2 className={titular}>De la oportunidad al documento, sin empezar de cero</h2>
              <p className="max-w-[540px] text-[17px] leading-[1.6] text-[#c9d3dd]">
                Con los datos de su proyecto y los términos de la convocatoria, FundScout redacta el documento base de la
                postulación sin inventar datos: lo que falte queda marcado para completar. Si necesita apoyo experto, elija
                un consultor aprobado y siga el encargo en la plataforma.
              </p>
              <ul className="flex flex-wrap gap-6 pt-2 text-[15px]">
                {["Documento base con IA", "Lista de requisitos", "Seguimiento del estado"].map((t) => (
                  <li key={t} className="flex items-center gap-2.5">
                    <Check className="h-[18px] w-[18px] text-amber" strokeWidth={2.2} aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="min-w-0 flex-1 lg:max-w-[560px]">
              <Image
                src="/landing/equipo.jpg"
                alt="Equipo revisando una postulación en una sala de juntas"
                width={1194}
                height={894}
                sizes="(min-width: 1024px) 560px, 100vw"
                className="h-auto w-full rounded-[6px] shadow-[0_24px_60px_rgba(0,0,0,0.4)]"
              />
            </div>
          </div>
        </section>

        <section id="financiacion" className={cn(caja, seccion, "flex flex-col gap-9")}>
          <div className="flex max-w-[760px] flex-col gap-3">
            <p className={cn(antetitulo, "text-pri-text")}>Tipos de financiación</p>
            <h2 className={titular}>Más que convocatorias: fondos y beneficios en un solo catálogo</h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {TIPOS.map(({ titulo, texto }) => (
              <div key={titulo} className="flex min-w-0 flex-col gap-2 rounded-[6px] border border-line bg-surface p-[26px]">
                <span className="h-[3px] w-7 bg-amber" />
                <h3 className="font-display text-[21px] font-semibold leading-tight">{titulo}</h3>
                <p className={textoTarjeta}>{texto}</p>
              </div>
            ))}
          </div>
        </section>

        {/* RF-82, RN-41: planes de empresa leídos de la base. */}
        <section id="planes" className="scroll-mt-6 border-y border-line bg-surface">
          <div className={cn(caja, "flex flex-col gap-9 py-16 lg:py-24")}>
            <div className="flex max-w-[720px] flex-col gap-3">
              <p className={cn(antetitulo, "text-pri-text")}>Planes para empresas y entidades</p>
              <h2 className={titular}>Empiece gratis y mejore cuando lo necesite</h2>
              <p className={parrafo}>
                Todos los planes incluyen el catálogo, las guardadas y sus proyectos. Si un plan de pago vence, la cuenta
                vuelve a Gratis sin perder nada.
              </p>
            </div>
            {listaPlanes.length > 0 ? (
              <PlanesPortada planes={listaPlanes} tarifaDocumento={tarifas.generacion} />
            ) : (
              <p className="text-sm text-ink-3">No pudimos cargar los planes en este momento. Intente de nuevo más tarde.</p>
            )}
            <p className="text-sm text-ink-3">
              Durante el piloto, el pago de los planes se acuerda con nuestro equipo y nosotros los activamos: en la
              plataforma no se hace ningún cobro. Precios en pesos colombianos.
            </p>
          </div>
        </section>

        <section id="consultores" className={cn(caja, seccion)}>
          <div className="flex flex-wrap items-center justify-between gap-8 rounded-lg bg-[#0a1a22] p-7 text-white sm:p-12">
            <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-3">
              <p className={cn(antetitulo, "text-amber")}>Red de consultores</p>
              <h2 className="text-[28px] font-semibold leading-[1.15] sm:text-[34px]">
                ¿Formula proyectos o acompaña postulaciones?
              </h2>
              <p className="max-w-[560px] text-base leading-[1.6] text-[#c9d3dd]">
                Publique su perfil con su experiencia y reciba encargos de organizaciones que preparan sus postulaciones. Su
                perfil pasa por revisión antes de publicarse, y el pago del servicio lo acuerda directamente con quien lo
                contrata.
              </p>
            </div>
            <div className="flex flex-col items-start gap-3">
              <Link
                href="/registro?puerta=consultor"
                className="rounded-[4px] bg-amber px-[22px] py-3.5 font-semibold text-[#0a1a22]"
              >
                Registrarme como consultor
              </Link>
              <Link href="/login?puerta=consultor" className="text-sm font-semibold text-white hover:underline">
                Soy consultor y ya tengo cuenta
              </Link>
            </div>
          </div>
        </section>

        <section id="preguntas" className={cn(caja, "flex flex-col gap-12 pb-16 lg:flex-row lg:pb-24")}>
          <div className="flex flex-col gap-2.5 lg:w-[320px] lg:flex-none">
            <p className={cn(antetitulo, "text-pri-text")}>Preguntas frecuentes</p>
            <h2 className="text-[28px] font-semibold leading-[1.12] sm:text-[36px]">Antes de crear su cuenta</h2>
          </div>
          <div className="min-w-0 flex-1">
            {preguntas(tarifas, listaPlanes).map(({ pregunta, respuesta }) => (
              <div key={pregunta} className="flex flex-col gap-2 border-t border-line py-[22px]">
                <h3 className="font-display text-xl font-semibold">{pregunta}</h3>
                <p className="text-[15px] leading-[1.6] text-[#3d4b53]">{respuesta}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-pri text-on-pri">
          <div className={cn(caja, "flex flex-wrap items-center justify-between gap-6 py-[72px]")}>
            <div className="flex max-w-[640px] flex-col gap-2">
              <h2 className="text-[28px] font-semibold leading-[1.15] sm:text-[34px]">
                Encuentre la próxima convocatoria antes de que cierre
              </h2>
              <p className="text-base text-[#c9e2e6]">
                Plan Gratis sin vencimiento para empresas, fundaciones, universidades y entidades.
              </p>
            </div>
            <Link
              href="/registro?puerta=empresa"
              className="rounded-[4px] bg-amber px-[26px] py-4 text-base font-semibold text-[#0a1a22]"
            >
              Crear cuenta gratis
            </Link>
          </div>
        </section>
      </main>

      <footer className="bg-[#0a1a22] text-[#b9c4ca]">
        <div className={cn(caja, "flex flex-wrap justify-between gap-10 pb-6 pt-12")}>
          <div className="flex max-w-[320px] flex-col gap-3">
            <span className="flex items-center gap-2.5">
              <LogoMarca tamano={28} className="text-[#7fb6c2]" />
              <span className="font-display text-[22px] font-semibold text-white">FundScout</span>
            </span>
            <p className="text-sm leading-[1.6]">
              Financiación para organizaciones de Colombia y Latinoamérica, en un solo lugar.
            </p>
          </div>
          <div className="flex flex-wrap gap-12 text-sm">
            <div className="flex flex-col gap-2.5">
              <p className="font-semibold text-white">Producto</p>
              <a href="#producto">Buscador</a>
              <a href="#financiacion">Tipos de financiación</a>
              <a href="#planes">Planes</a>
              <a href="#consultores">Consultores</a>
            </div>
            <div className="flex flex-col gap-2.5">
              <p className="font-semibold text-white">Organización</p>
              <a href="#para-quien">Para quién</a>
              <Link href="/login">Iniciar sesión</Link>
              <Link href="/registro?puerta=empresa">Crear cuenta</Link>
            </div>
          </div>
        </div>
        <div className={cn(caja, "text-[13px]")}>
          <div className="flex flex-wrap justify-between gap-3 border-t border-[#22343e] pb-8 pt-4">
            <p>© 2026 FundScout</p>
            <p>Bogotá, Colombia · La postulación se presenta en el portal de cada entidad.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
