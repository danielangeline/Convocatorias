import "server-only";
import { crearClienteServicio } from "@/lib/supabase/servidor";
import { sanearTextoTercero, type AdjuntoSaneado, type TerminosDeReferencia } from "./contexto";
import { fechaColombia } from "@/lib/fechas";

/**
 * RF-55 · Texto de los términos de referencia de la convocatoria, saneado
 * (RN-23, RNF-31) y dentro del tope de la plantilla (RNF-24). Se leen el TDR y
 * los términos: los anexos y formatos son plantillas para diligenciar, no
 * contexto. Solo PDF y Word moderno (.docx); el resto se omite sin fallar.
 *
 * Se leen con service_role porque quien genera ya pasó por la vigencia y la
 * propiedad del proyecto en `iniciar_generacion`, y el bucket es privado.
 */

const BUCKET = "documentos-convocatorias";
const TIPOS = ["TDR", "terminos"];

async function textoDe(ruta: string, datos: ArrayBuffer): Promise<string | null> {
  const ext = ruta.slice(ruta.lastIndexOf(".") + 1).toLowerCase();
  if (ext === "pdf") {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(datos));
    const { text } = await extractText(pdf, { mergePages: true });
    return text;
  }
  if (ext === "docx") {
    const mammoth = await import("mammoth");
    const { value } = await mammoth.extractRawText({ buffer: Buffer.from(datos) });
    return value;
  }
  return null;
}

export const BUCKET_TDR_EMPRESA = "tdr-empresa";

interface Origen {
  bucket: string;
  nombre: string;
  tipo: string;
  ruta: string;
}

interface Leidos {
  adjuntos: AdjuntoSaneado[];
  neutralizadas: number;
  omitidos: string[];
}

async function leer(archivos: Origen[], tope: number): Promise<Leidos> {
  const supabase = crearClienteServicio();
  const r: Leidos = { adjuntos: [], neutralizadas: 0, omitidos: [] };
  let restante = tope;
  for (const a of archivos) {
    if (restante <= 0) {
      r.omitidos.push(a.nombre);
      continue;
    }
    try {
      const { data: archivo, error } = await supabase.storage.from(a.bucket).download(a.ruta);
      if (error || !archivo) throw error ?? new Error("sin archivo");
      const crudo = await textoDe(a.ruta, await archivo.arrayBuffer());
      if (!crudo || !crudo.trim()) {
        r.omitidos.push(a.nombre);
        continue;
      }
      const saneado = sanearTextoTercero(crudo, restante);
      restante -= saneado.texto.length;
      r.neutralizadas += saneado.neutralizadas;
      r.adjuntos.push({ nombre: a.nombre, tipo: a.tipo, texto: saneado.texto });
    } catch (e) {
      console.error("IA: no se pudo leer el adjunto", a.ruta, e instanceof Error ? e.message : e);
      r.omitidos.push(a.nombre);
    }
  }
  return r;
}

/**
 * RF-55, RF-124 · Los TdR de la generación: los que cargó la empresa y los de la
 * plataforma, saneados y dentro del tope de la plantilla. Si hay de los dos, los
 * de la empresa van primero y dejan al menos un tercio para comparar.
 */
export async function terminosDeReferencia(
  usuarioId: string,
  convocatoriaId: string,
  tope: number
): Promise<TerminosDeReferencia & { neutralizadas: number }> {
  const supabase = crearClienteServicio();
  const [propios, plataforma, conv] = await Promise.all([
    supabase.from("tdr_empresa").select("nombre, storage_path").eq("usuario_id", usuarioId).eq("convocatoria_id", convocatoriaId).order("creado_at"),
    supabase
      .from("documentos_convocatoria")
      .select("nombre, tipo_doc, storage_path, creado_at")
      .eq("convocatoria_id", convocatoriaId)
      .in("tipo_doc", TIPOS)
      .order("tipo_doc", { ascending: true }),
    supabase.from("convocatorias").select("cargada_por_agente_at").eq("id", convocatoriaId).maybeSingle(),
  ]);
  if (propios.error) console.error("IA: no se pudieron listar los TdR de la empresa", propios.error.code, propios.error.message);
  if (plataforma.error) console.error("IA: no se pudieron listar los adjuntos", plataforma.error.code, plataforma.error.message);

  const deLaEmpresa = (propios.data ?? []).map((f) => ({ bucket: BUCKET_TDR_EMPRESA, nombre: f.nombre, tipo: "cargado por la empresa", ruta: f.storage_path }));
  const dePlataforma = (plataforma.data ?? []).map((f) => ({
    bucket: BUCKET,
    nombre: f.nombre,
    tipo: f.tipo_doc === "TDR" ? "términos de referencia" : "términos",
    ruta: f.storage_path,
  }));

  const empresa = await leer(deLaEmpresa, dePlataforma.length ? Math.floor((tope * 2) / 3) : tope);
  const usado = empresa.adjuntos.reduce((n, a) => n + a.texto.length, 0);
  const resto = await leer(dePlataforma, tope - usado);

  return {
    empresa: empresa.adjuntos,
    plataforma: resto.adjuntos,
    fechaPlataforma: (plataforma.data ?? []).map((f) => fechaColombia(f.creado_at)).sort().at(-1) ?? null,
    confianzaPlataforma: conv.data?.cargada_por_agente_at
      ? "media (cargados por el agente de búsqueda automático)"
      : "alta (cargados por un administrador de la plataforma)",
    neutralizadas: empresa.neutralizadas + resto.neutralizadas,
  };
}
