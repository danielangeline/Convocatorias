import "server-only";
import { crearClienteServicio } from "@/lib/supabase/servidor";
import { refrescarIndicadores } from "@/lib/catalogo";
import { hoyColombia } from "@/lib/fechas";
import { esUrlHttp } from "@/lib/admin/catalogo";
import { COLUMNAS_CARGA, normalizar } from "@/lib/admin/carga-masiva";
import { claveDuplicado, leerListas, traducirFila, type Listas } from "@/lib/admin/carga-masiva-servidor";
import { descargarDocumento } from "@/lib/admin/descarga-enlace";
import { BUCKET, FORMATOS, TAMANO_MAXIMO } from "@/lib/admin/documentos";

/**
 * CU-52, RF-121, RN-42 · Lo que entrega el agente de búsqueda.
 *
 * Cada convocatoria trae las mismas claves que las columnas de la carga masiva
 * y pasa por la misma traducción y `validarFicha` (RF-118), así que el agente
 * no tiene reglas propias sobre la ficha. Lo distinto: no hay sesión (escribe
 * el cliente de servicio, después de comprobar la clave —RNF-38—), registra la
 * fuente si no existe, descarga los documentos en el acto (RNF-37) y publica
 * lo que cumple RN-01; lo demás queda en borrador con el motivo. Nunca toca una
 * convocatoria que ya existe.
 */

export const MAXIMO_POR_PETICION = 10;

type Cliente = ReturnType<typeof crearClienteServicio>;
type EstadoEntrega = "publicada" | "borrador" | "duplicada" | "rechazada";
export type ResultadoEntrega = {
  nombre: string;
  estado: EstadoEntrega;
  id?: string;
  motivo?: string;
  errores?: string[];
};

const CLAVES = COLUMNAS_CARGA.map((c) => c.clave);

/** Lo que el agente necesita para no repetir y para usar nombres válidos. */
export async function listasParaAgente() {
  const supabase = crearClienteServicio();
  const [fuentes, categorias, paises, monedas, convocatorias] = await Promise.all([
    supabase.from("fuentes").select("nombre, tipo_entidad, url").eq("activa", true).order("nombre"),
    supabase.from("categorias").select("nombre, tipo").eq("activa", true).order("nombre"),
    supabase.from("paises").select("codigo, nombre").order("nombre"),
    supabase.from("monedas").select("codigo").order("codigo"),
    supabase.from("convocatorias").select("nombre, entidad_convocante, estado, fecha_cierre").limit(10000),
  ]);
  for (const r of [fuentes, categorias, paises, monedas, convocatorias]) {
    if (r.error) throw new Error(`Agente: no se pudieron leer las listas: ${r.error.message}`);
  }
  return {
    hoy: hoyColombia(),
    columnas: COLUMNAS_CARGA.map((c) => ({ clave: c.clave, obligatoria: c.obligatoria, guia: c.guia, ejemplo: c.ejemplo })),
    fuentes: fuentes.data,
    categorias: categorias.data,
    paises: paises.data,
    monedas: (monedas.data ?? []).map((m) => m.codigo),
    existentes: convocatorias.data,
  };
}

/** Celdas en texto, solo con las columnas conocidas. */
function aCeldas(entrada: Record<string, unknown>): Record<string, string> {
  const celdas: Record<string, string> = {};
  for (const clave of CLAVES) {
    const valor = entrada[clave];
    if (valor === undefined || valor === null) continue;
    celdas[clave] = (Array.isArray(valor) ? valor.join("|") : String(valor)).trim().slice(0, 20000);
  }
  return celdas;
}

/** Registra la fuente si no existe (RF-04); devuelve un error legible o null. */
async function asegurarFuente(supabase: Cliente, listas: Listas, entrada: Record<string, unknown>): Promise<string | null> {
  const nombre = String(entrada.fuente ?? "").trim().replace(/\s+/g, " ").slice(0, 200);
  if (!nombre) return null; // traducirFila dirá que falta
  const clave = normalizar(nombre);
  if (listas.fuentes.has(clave)) return null;
  if (listas.fuentesInactivas.has(clave)) return `fuente: «${nombre}» está inactiva; un administrador la desactivó.`;
  const url = String(entrada.fuente_url ?? "").trim();
  const tipoEntidad = String(entrada.fuente_tipo_entidad ?? "").trim().slice(0, 100);
  const { data, error } = await supabase
    .from("fuentes")
    .insert({
      nombre,
      tipo_entidad: tipoEntidad || null,
      url: url && esUrlHttp(url) && url.length <= 500 ? url : null,
      notas_parametrizacion: "Registrada por el agente de búsqueda (CU-52).",
      activa: true,
    })
    .select("id")
    .single();
  if (error) {
    // Otra petición pudo registrarla a la vez (nombre único normalizado).
    const { data: existente } = await supabase.from("fuentes").select("id, nombre, activa");
    const encontrada = (existente ?? []).find((f) => normalizar(f.nombre) === clave && f.activa);
    if (encontrada) {
      listas.fuentes.set(clave, encontrada.id);
      return null;
    }
    console.error("Agente: no se pudo registrar la fuente", error.code, error.message);
    return `fuente: no se pudo registrar «${nombre}».`;
  }
  listas.fuentes.set(clave, data.id);
  return null;
}

/** Descarga un documento (RNF-37), lo sube al bucket y registra la fila. */
async function adjuntar(supabase: Cliente, convocatoriaId: string, enlace: string, tipo: string): Promise<string | null> {
  const r = await descargarDocumento(enlace, TAMANO_MAXIMO);
  if (!r.ok) return `${enlace}: ${r.error}`;
  const { contenido, extension, nombre } = r.descarga;
  const documentoId = crypto.randomUUID();
  const ruta = `${convocatoriaId}/${documentoId}.${extension}`;
  const mime = FORMATOS[extension][0];
  const { error: eSubida } = await supabase.storage.from(BUCKET).upload(ruta, contenido, { contentType: mime, upsert: false });
  if (eSubida) {
    console.error("Agente: no se pudo guardar lo descargado", eSubida.message);
    return `${enlace}: se descargó, pero no se pudo guardar.`;
  }
  const { error } = await supabase.from("documentos_convocatoria").insert({
    id: documentoId,
    convocatoria_id: convocatoriaId,
    tipo_doc: tipo,
    nombre,
    storage_path: ruta,
    tipo_mime: mime,
    tamano_bytes: contenido.byteLength,
  });
  if (error) {
    await supabase.storage.from(BUCKET).remove([ruta]);
    console.error("Agente: no se pudo registrar el documento", error.code, error.message);
    return `${enlace}: no se pudo registrar el documento.`;
  }
  return null;
}

/** Qué le falta para RN-01, con lo que ya se sabe de la ficha. */
function faltaParaPublicar(datos: Record<string, unknown>, categorias: string[], requisitos: unknown[]): string[] {
  const falta: string[] = [];
  const todos = datos.todos_los_paises === true;
  const paises = Array.isArray(datos.paises) ? (datos.paises as string[]) : [];
  if (!todos && paises.length === 0) falta.push("los países que pueden postularse");
  const colombia = todos || paises.includes("CO");
  const deptos = Array.isArray(datos.departamentos) ? datos.departamentos : [];
  if (colombia && datos.cobertura_nacional !== true && deptos.length === 0) falta.push("la cobertura en Colombia (cobertura_nacional=si o departamentos)");
  if (!String(datos.descripcion ?? "").trim()) falta.push("la descripción");
  if (!String(datos.url_postulacion ?? "").trim()) falta.push("el enlace oficial (url_postulacion)");
  if (categorias.length === 0) falta.push("al menos una categoría");
  if (requisitos.length < 2) falta.push("al menos dos requisitos");
  return falta;
}

export async function recibirEntrega(cuerpo: unknown): Promise<
  { ok: true; datos: { resultados: ResultadoEntrega[]; resumen: Record<EstadoEntrega, number> } } | { ok: false; status: number; error: string }
> {
  const lista = (cuerpo as { convocatorias?: unknown } | null)?.convocatorias;
  if (!Array.isArray(lista) || lista.length === 0) {
    return { ok: false, status: 400, error: "Envía { convocatorias: [ … ] } con al menos una." };
  }
  if (lista.length > MAXIMO_POR_PETICION) {
    return { ok: false, status: 400, error: `Máximo ${MAXIMO_POR_PETICION} convocatorias por petición.` };
  }

  const supabase = crearClienteServicio();
  const listas = await leerListas(supabase as unknown as Parameters<typeof leerListas>[0]);
  const hoy = hoyColombia();
  const resultados: ResultadoEntrega[] = [];

  for (const bruta of lista) {
    const entrada = bruta && typeof bruta === "object" && !Array.isArray(bruta) ? (bruta as Record<string, unknown>) : {};
    const celdas = aCeldas(entrada);
    const nombre = celdas.nombre ?? "";

    const errorFuente = await asegurarFuente(supabase, listas, entrada);
    if (errorFuente) {
      resultados.push({ nombre, estado: "rechazada", errores: [errorFuente] });
      continue;
    }

    // Solo enlaces: el agente no sube archivos (RF-121).
    const traducida = traducirFila(celdas, listas, hoy, new Map(), []);
    if ("errores" in traducida) {
      resultados.push({ nombre, estado: "rechazada", errores: traducida.errores });
      continue;
    }
    // RN-42 (8-dic, decisión del Product Owner) · El agente solo entrega lo que Colombia puede postular.
    const elegible = traducida.ficha.p_datos;
    const conColombia =
      elegible.todos_los_paises === true || (Array.isArray(elegible.paises) && (elegible.paises as string[]).includes("CO"));
    if (!conColombia) {
      resultados.push({ nombre, estado: "rechazada", errores: ["paises: Colombia no puede postularse; el agente solo entrega convocatorias abiertas a Colombia (TODOS o una lista con CO)."] });
      continue;
    }
    const clave = claveDuplicado(celdas.nombre, celdas.entidad_convocante);
    if (listas.existentes.has(clave)) {
      resultados.push({ nombre, estado: "duplicada", motivo: "Ya existe una convocatoria con este nombre y esta entidad." });
      continue;
    }
    listas.existentes.add(clave);

    const { ficha, fuenteId, documentos } = traducida;
    const datos = ficha.p_datos;
    const { data: creada, error: eCrear } = await supabase
      .from("convocatorias")
      .insert({
        fuente_id: fuenteId,
        nombre: datos.nombre,
        entidad_convocante: datos.entidad_convocante,
        fecha_cierre: datos.fecha_cierre,
        estado: "borrador",
        cargada_por_agente_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (eCrear) {
      console.error("Agente: no se pudo crear", eCrear.code, eCrear.message);
      resultados.push({ nombre, estado: "rechazada", errores: ["No se pudo crear la convocatoria."] });
      continue;
    }
    const id = creada.id as string;

    const { error: eGuardar } = await supabase.rpc("guardar_convocatoria", { p_id: id, ...ficha });
    if (eGuardar) {
      console.error("Agente: no se guardó la ficha", eGuardar.code, eGuardar.message);
      resultados.push({ nombre, id, estado: "borrador", motivo: `Se creó, pero no se guardó la ficha completa: ${eGuardar.message}` });
      continue;
    }

    const fallos: string[] = [];
    let tdr = false;
    for (const doc of documentos) {
      if (!doc.enlace) continue;
      const fallo = await adjuntar(supabase, id, doc.enlace, doc.tipo);
      if (fallo) fallos.push(fallo);
      else if (doc.tipo === "TDR") tdr = true;
    }

    const falta = faltaParaPublicar(datos, ficha.p_categorias, ficha.p_requisitos);
    if (!tdr) falta.push("el TDR descargado");
    if (falta.length > 0) {
      resultados.push({ nombre, id, estado: "borrador", motivo: `Para publicar falta: ${falta.join(", ")}.`, ...(fallos.length && { errores: fallos }) });
      continue;
    }

    const { error: ePublicar } = await supabase.rpc("publicar_convocatoria", { p_id: id, p_publicar: true });
    if (ePublicar) {
      resultados.push({ nombre, id, estado: "borrador", motivo: `No se publicó: ${ePublicar.hint ?? ePublicar.message}.`, ...(fallos.length && { errores: fallos }) });
      continue;
    }
    resultados.push({ nombre, id, estado: "publicada", ...(fallos.length && { errores: fallos }) });
  }

  const resumen: Record<EstadoEntrega, number> = { publicada: 0, borrador: 0, duplicada: 0, rechazada: 0 };
  for (const r of resultados) resumen[r.estado]++;

  // RF-122 · Registro de la entrega. Si falla, la entrega ya está hecha: solo se anota.
  const { error: eRegistro } = await supabase.from("entregas_agente").insert({
    recibidas: lista.length,
    publicadas: resumen.publicada,
    borradores: resumen.borrador,
    duplicadas: resumen.duplicada,
    rechazadas: resumen.rechazada,
    detalle: resultados,
  });
  if (eRegistro) console.error("Agente: no se registró la entrega", eRegistro.message);

  if (resumen.publicada + resumen.borrador > 0) refrescarIndicadores();
  return { ok: true, datos: { resultados, resumen } };
}
