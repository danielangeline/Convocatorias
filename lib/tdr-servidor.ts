import "server-only";
import { randomUUID } from "node:crypto";
import { crearClienteServicio, crearClienteServidor } from "@/lib/supabase/servidor";
import { BUCKET_TDR_EMPRESA } from "@/lib/ia/adjuntos";
import { rechazoFuncion } from "@/lib/plan-servidor";
import { fechaColombia } from "@/lib/fechas";
import type { TerminosDisponibles } from "@/lib/types";

/**
 * RF-124 · TdR que la empresa carga para generar su documento (docs/05 §9.40).
 * El archivo va del navegador al bucket privado por una URL firmada; el
 * servidor decide la ruta (carpeta de la empresa) y es el único que lee y
 * escribe la tabla, después de comprobar plan y convocatoria.
 */

type Resultado<T> = { ok: true; datos: T } | { ok: false; status: number; error: string };
type Cuerpo = Record<string, unknown> | null;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAXIMO_BYTES = 20 * 1024 * 1024;
const MAXIMO_ARCHIVOS = 3;
const EXTENSIONES = ["pdf", "docx"];

const fallo = (status: number, error: string) => ({ ok: false as const, status, error });
const GENERICO = "No pudimos completar la acción. Intenta de nuevo.";

/** La convocatoria que la empresa ve (con su sesión) y el plan que incluye generar. */
async function comprobar(usuarioId: string, convocatoriaId: unknown): Promise<Resultado<{ id: string }>> {
  if (typeof convocatoriaId !== "string" || !UUID.test(convocatoriaId)) return fallo(400, "Falta la convocatoria.");
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("convocatorias").select("id").eq("id", convocatoriaId).maybeSingle();
  if (!data) return fallo(404, "La convocatoria no existe.");
  const { data: incluida, error } = await crearClienteServicio().rpc("plan_incluye_documento", { p_usuario: usuarioId });
  if (error) {
    console.error("TdR: no se pudo comprobar el plan", error.code, error.message);
    return fallo(500, GENERICO);
  }
  if (!incluida) return { ok: false, ...rechazoFuncion("documento_ia") };
  return { ok: true, datos: { id: convocatoriaId } };
}

export async function terminosDisponibles(usuarioId: string, convocatoriaId: unknown): Promise<Resultado<TerminosDisponibles>> {
  const c = await comprobar(usuarioId, convocatoriaId);
  if (!c.ok) return c;
  const servicio = crearClienteServicio();
  const [propios, plataforma, conv] = await Promise.all([
    servicio.from("tdr_empresa").select("id, nombre, creado_at").eq("usuario_id", usuarioId).eq("convocatoria_id", c.datos.id).order("creado_at"),
    servicio.from("documentos_convocatoria").select("nombre, creado_at").eq("convocatoria_id", c.datos.id).in("tipo_doc", ["TDR", "terminos"]),
    servicio.from("convocatorias").select("cargada_por_agente_at").eq("id", c.datos.id).maybeSingle(),
  ]);
  if (propios.error || plataforma.error) {
    console.error("TdR: no se pudieron listar", propios.error?.message ?? plataforma.error?.message);
    return fallo(500, GENERICO);
  }
  return {
    ok: true,
    datos: {
      propios: propios.data.map((f) => ({ id: f.id, nombre: f.nombre, creadoAt: fechaColombia(f.creado_at) })),
      plataforma: plataforma.data.map((f) => ({ nombre: f.nombre, fecha: fechaColombia(f.creado_at) })),
      confianza: conv.data?.cargada_por_agente_at ? "media" : "alta",
    },
  };
}

async function cuantos(usuarioId: string, convocatoriaId: string): Promise<number> {
  const { count } = await crearClienteServicio()
    .from("tdr_empresa")
    .select("id", { count: "exact", head: true })
    .eq("usuario_id", usuarioId)
    .eq("convocatoria_id", convocatoriaId);
  return count ?? MAXIMO_ARCHIVOS;
}

const LLENO = `Puedes cargar hasta ${MAXIMO_ARCHIVOS} archivos por convocatoria. Quita uno para subir otro.`;

const rutaDe = (usuarioId: string, convocatoriaId: string, id: string, extension: string) =>
  `${usuarioId}/${convocatoriaId}/${id}.${extension}`;

export async function firmarSubidaTdr(usuarioId: string, cuerpo: Cuerpo): Promise<Resultado<{ id: string; ruta: string; token: string }>> {
  const c = await comprobar(usuarioId, cuerpo?.convocatoriaId);
  if (!c.ok) return c;
  const extension = String(cuerpo?.extension ?? "").toLowerCase();
  if (!EXTENSIONES.includes(extension)) return fallo(415, "Se aceptan PDF y Word (.docx).");
  const tamano = Number(cuerpo?.tamanoBytes);
  if (!Number.isFinite(tamano) || tamano <= 0 || tamano > MAXIMO_BYTES) return fallo(413, "El archivo debe pesar máximo 20 MB.");
  if ((await cuantos(usuarioId, c.datos.id)) >= MAXIMO_ARCHIVOS) return fallo(409, LLENO);
  const id = randomUUID();
  const ruta = rutaDe(usuarioId, c.datos.id, id, extension);
  const { data, error } = await crearClienteServicio().storage.from(BUCKET_TDR_EMPRESA).createSignedUploadUrl(ruta);
  if (error) {
    console.error("TdR: no se pudo firmar la subida", error.message);
    return fallo(500, GENERICO);
  }
  return { ok: true, datos: { id, ruta, token: data.token } };
}

export async function registrarTdr(usuarioId: string, cuerpo: Cuerpo): Promise<Resultado<{ id: string }>> {
  const c = await comprobar(usuarioId, cuerpo?.convocatoriaId);
  if (!c.ok) return c;
  const id = String(cuerpo?.id ?? "");
  const extension = String(cuerpo?.extension ?? "").toLowerCase();
  const nombre = typeof cuerpo?.nombre === "string" ? cuerpo.nombre.trim().slice(0, 200) : "";
  if (!UUID.test(id) || !EXTENSIONES.includes(extension) || !nombre) return fallo(400, "Datos del archivo incompletos.");

  // La ruta se arma aquí, con el usuario de la sesión: nunca la que diga el cliente.
  const ruta = rutaDe(usuarioId, c.datos.id, id, extension);
  const servicio = crearClienteServicio();
  const { data: info, error: eInfo } = await servicio.storage.from(BUCKET_TDR_EMPRESA).info(ruta);
  if (eInfo || !info?.size) return fallo(400, "No encontramos el archivo subido. Intenta de nuevo.");
  if ((await cuantos(usuarioId, c.datos.id)) >= MAXIMO_ARCHIVOS) {
    await servicio.storage.from(BUCKET_TDR_EMPRESA).remove([ruta]);
    return fallo(409, LLENO);
  }
  const { error } = await servicio
    .from("tdr_empresa")
    .insert({ id, usuario_id: usuarioId, convocatoria_id: c.datos.id, nombre, storage_path: ruta, tamano_bytes: info.size });
  if (error) {
    console.error("TdR: no se pudo registrar", error.code, error.message);
    return fallo(500, GENERICO);
  }
  return { ok: true, datos: { id } };
}

export async function quitarTdr(usuarioId: string, id: string): Promise<Resultado<{ id: string }>> {
  if (!UUID.test(id)) return fallo(404, "El archivo no existe.");
  const servicio = crearClienteServicio();
  const { data, error } = await servicio.from("tdr_empresa").delete().eq("id", id).eq("usuario_id", usuarioId).select("storage_path").maybeSingle();
  if (error) {
    console.error("TdR: no se pudo quitar", error.code, error.message);
    return fallo(500, GENERICO);
  }
  if (!data) return fallo(404, "El archivo no existe.");
  await servicio.storage.from(BUCKET_TDR_EMPRESA).remove([data.storage_path]);
  return { ok: true, datos: { id } };
}
