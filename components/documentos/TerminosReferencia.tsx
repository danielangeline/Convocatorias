"use client";

import { useCallback, useEffect, useState } from "react";
import { FileText, Loader2, Trash2, Upload } from "lucide-react";
import type { TerminosDisponibles } from "@/lib/types";
import { crearClienteNavegador } from "@/lib/supabase/cliente";
import { formatFecha } from "@/lib/utils";

/**
 * CU-33, RF-124 · "¿Tienes los términos de referencia?" antes de generar: la
 * empresa carga los suyos (prevalecen) o usa los registrados en la plataforma,
 * con su fecha y nivel de confianza. El servidor repite cada comprobación.
 */
export function TerminosReferencia({ convocatoriaId }: { convocatoriaId: string }) {
  const [datos, setDatos] = useState<TerminosDisponibles | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    const r = await fetch(`/api/documentos/tdr?convocatoriaId=${convocatoriaId}`).catch(() => null);
    const json = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok) setDatos(json.datos as TerminosDisponibles);
    else setError(json.error ?? "No pudimos consultar los términos de referencia.");
  }, [convocatoriaId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargar();
  }, [cargar]);

  const pedir = async (url: string, method: string, cuerpo?: unknown) => {
    const r = await fetch(url, {
      method,
      headers: cuerpo ? { "content-type": "application/json" } : undefined,
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    }).catch(() => null);
    const json = r ? await r.json().catch(() => ({})) : {};
    if (!r?.ok) throw new Error(json.error ?? "No pudimos completar la acción. Intenta de nuevo.");
    return json.datos;
  };

  const ejecutar = async (accion: () => Promise<void>) => {
    setError(null);
    setOcupado(true);
    try {
      await accion();
      await cargar();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos completar la acción.");
    }
    setOcupado(false);
  };

  const subir = (archivo: File) =>
    ejecutar(async () => {
      const extension = archivo.name.slice(archivo.name.lastIndexOf(".") + 1).toLowerCase();
      const firma = await pedir("/api/documentos/tdr/subida", "POST", { convocatoriaId, extension, tamanoBytes: archivo.size });
      const { error: eSubida } = await crearClienteNavegador()
        .storage.from("tdr-empresa")
        .uploadToSignedUrl(firma.ruta, firma.token, archivo, { contentType: archivo.type });
      if (eSubida) throw new Error("No pudimos subir el archivo. Debe ser PDF o Word (.docx) de máximo 20 MB.");
      await pedir("/api/documentos/tdr", "POST", { convocatoriaId, id: firma.id, extension, nombre: archivo.name });
    });

  return (
    <div className="mt-6 rounded-md border border-line bg-surface p-5">
      <p className="text-sm font-semibold text-ink">¿Tienes los términos de referencia de esta convocatoria?</p>
      <p className="mt-1 text-xs text-ink-3">
        Si los tienes, cárgalos (PDF o Word .docx, máximo 20 MB y 3 archivos): prevalecen sobre los nuestros y el documento
        señala las diferencias.
      </p>

      {datos === null && !error && <p className="mt-3 text-sm text-ink-3">Consultando…</p>}

      {datos && (
        <>
          <ul className="mt-3 space-y-1.5">
            {datos.propios.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 rounded-[4px] bg-pri-soft px-3 py-2 text-sm text-ink">
                <span className="flex min-w-0 items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0 text-pri-text" />
                  <span className="truncate">{a.nombre}</span>
                  <span className="shrink-0 text-xs text-ink-3">tuyo</span>
                </span>
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => ejecutar(() => pedir(`/api/documentos/tdr/${a.id}`, "DELETE"))}
                  className="text-ink-3 hover:text-rose disabled:opacity-40"
                  aria-label={`Quitar ${a.nombre}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>

          {datos.plataforma.length > 0 ? (
            <p className="mt-3 text-xs text-ink-2">
              En la plataforma: {datos.plataforma.map((a) => `${a.nombre} (cargado el ${formatFecha(a.fecha)})`).join(", ")}. Nivel de
              confianza: {datos.confianza === "alta" ? "alta, cargados por un administrador" : "media, cargados por el agente de búsqueda"}.
            </p>
          ) : (
            datos.propios.length === 0 && (
              <p className="mt-3 rounded-[4px] bg-amber/10 px-3 py-2 text-sm text-amber-ink">
                No tenemos términos de referencia de esta convocatoria. Carga los tuyos para poder generar el documento.
              </p>
            )
          )}

          {datos.propios.length < 3 && (
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-pri-text hover:underline">
              {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Cargar mis términos
              <input
                type="file"
                accept=".pdf,.docx"
                disabled={ocupado}
                className="sr-only"
                onChange={(e) => {
                  const archivo = e.target.files?.[0];
                  e.target.value = "";
                  if (archivo) void subir(archivo);
                }}
              />
            </label>
          )}
        </>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-[4px] bg-rose-soft px-3 py-2 text-sm text-rose">
          {error}
        </p>
      )}
    </div>
  );
}
