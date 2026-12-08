"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PencilLine, Sparkles, X } from "lucide-react";
import type { Diagnostico, PropuestaProyecto, RespuestaPrecision } from "@/lib/types";
import { textoCreditos, useCreditos, usePlanEfectivo, useTarifas } from "@/lib/hooks";
import { AvisoFuncionBloqueada } from "@/components/plan/FuncionBloqueada";
import { FUNCIONES } from "@/lib/planes";
import { Button } from "@/components/ui/Button";
import { BotonDictado, dictadoEnVivoDisponible } from "./BotonDictado";
import { cuerpoDeFormulario, desdePropuesta } from "@/components/ProyectoFormModal";

/**
 * CU-43 · Primer paso de "Nuevo proyecto": la empresa cuenta su proyecto,
 * escribiendo o dictando (RF-97), la IA arma la propuesta (RF-96) y el
 * proyecto se guarda enseguida para editarlo en su ficha (RF-98, RN-37). Es
 * opcional: "Llenar el formulario a mano" abre CU-09 vacío, sin costo.
 */

const sinSuscripcion = () => () => {};

const MIN = 80;
const MAX = 8000;

export function AsistenteProyecto({
  onCreado,
  onPropuesta,
  onManual,
  onClose,
}: {
  /** RF-98: el proyecto ya quedó guardado; `faltantes` es lo que la explicación no dijo. */
  onCreado: (id: string, faltantes: string[]) => void;
  /** 6a: si el guardado falla, la propuesta abre el formulario para no perderla. */
  onPropuesta: (p: PropuestaProyecto) => void;
  onManual: () => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const { disponibles, vigente } = useCreditos();
  // RN-41, RF-120 (sesión 042): crear con IA es de Esencial y Pro.
  const conFuncion = usePlanEfectivo().incluye("proyecto_ia");
  // RN-17: crear con IA cuesta la tarifa vigente (50 al iniciar la sesión 030).
  const costo = useTarifas().estructuracion;
  const [explicacion, setExplicacion] = useState("");
  // RF-97 en vivo: lo que el navegador aún está reconociendo (puede cambiar).
  const [parcial, setParcial] = useState("");
  const enVivo = useSyncExternalStore(sinSuscripcion, dictadoEnVivoDisponible, () => false);
  const [error, setError] = useState<string | null>(null);
  const [creando, setCreando] = useState(false);
  const [etapa, setEtapa] = useState<"revisando" | "armando" | "guardando">("armando");
  // RF-123: las preguntas de precisión, si la idea tiene vacíos.
  const [diagnostico, setDiagnostico] = useState<Diagnostico | null>(null);
  const [respuestas, setRespuestas] = useState<string[]>([]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !creando) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, creando]);

  const largo = explicacion.trim().length;
  const sinCredito = !vigente || disponibles < costo;

  const agregarDictado = (texto: string) => {
    setExplicacion((actual) => {
      const junto = actual.trim() ? `${actual.trimEnd()} ${texto}` : texto;
      return junto.slice(0, MAX);
    });
  };

  // Primer paso: diagnóstico sin créditos. Sin preguntas, o si falla, se crea de una vez.
  const revisar = async () => {
    setError(null);
    if (largo < MIN) {
      setError("Cuéntanos un poco más: qué hace el proyecto, para quién, dónde y cuánto necesitas.");
      return;
    }
    setCreando(true);
    setEtapa("revisando");
    const r = await fetch("/api/proyectos/preguntas", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ explicacion }),
    }).catch(() => null);
    const json = r ? await r.json().catch(() => ({})) : {};
    const d = r?.ok ? (json.datos as Diagnostico) : null;
    if (d && d.preguntas.length > 0) {
      setDiagnostico(d);
      setRespuestas(d.preguntas.map(() => ""));
      setCreando(false);
      return;
    }
    // Un rechazo de plan, saldo o tasa también lo daría crear: se muestra aquí.
    if (r && [401, 402, 403].includes(r.status)) {
      setError(json.error ?? "No puedes usar la IA en este momento.");
      setCreando(false);
      return;
    }
    await crear([]);
  };

  const crear = async (contestadas: RespuestaPrecision[]) => {
    setError(null);
    setCreando(true);
    setEtapa("armando");
    try {
      const r = await fetch("/api/proyectos/estructurar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ explicacion, respuestas: contestadas }),
      });
      const json = await r.json().catch(() => ({}));
      if (!r.ok) {
        setError(json.error ?? "No pudimos armar el proyecto con IA. No se descontó ningún crédito.");
        setCreando(false);
        return;
      }
      // El crédito ya se descontó: el indicador de créditos se actualiza.
      router.refresh();
      const propuesta = json.datos as PropuestaProyecto;
      // RF-98: se guarda enseguida por CU-09, con las validaciones de siempre.
      setEtapa("guardando");
      const g = await fetch("/api/proyectos", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(cuerpoDeFormulario(desdePropuesta(propuesta))),
      }).catch(() => null);
      const gj = g ? await g.json().catch(() => ({})) : {};
      if (g?.ok && gj?.datos?.id) {
        onCreado(gj.datos.id as string, propuesta.faltantes);
        return;
      }
      onPropuesta(propuesta);
    } catch {
      setError("No pudimos conectarnos. Revisa tu conexión e intenta de nuevo.");
      setCreando(false);
    }
  };

  if (!conFuncion) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Nuevo proyecto"
          className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-md border border-line bg-surface p-6 shadow-card"
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-ink">Nuevo proyecto</h3>
            <button onClick={onClose} className="text-ink-3 hover:text-ink" aria-label="Cerrar">
              <X className="h-5 w-5" />
            </button>
          </div>
          <AvisoFuncionBloqueada funcion="proyecto_ia" texto="Crear el proyecto con IA, escribiendo o dictando" />
          <p className="mt-4 text-sm leading-[1.6] text-ink-2">{FUNCIONES.proyecto_ia.explicacion}</p>
          <p className="mt-3 text-sm leading-[1.6] text-ink-2">
            En su plan puede registrar el proyecto con el formulario, sin costo y sin límite.
          </p>
          <div className="mt-6 flex justify-end">
            <Button variant="primary" onClick={onManual}>
              <PencilLine className="h-4 w-4" /> Llenar el formulario a mano
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (diagnostico) {
    const contestadas = diagnostico.preguntas
      .map((pregunta, i) => ({ pregunta, respuesta: respuestas[i]?.trim() ?? "" }))
      .filter((x) => x.respuesta);
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Preguntas sobre tu proyecto"
          className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-md border border-line bg-surface p-6 shadow-card"
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-ink">Antes de formular</h3>
            <button onClick={onClose} disabled={creando} className="text-ink-3 hover:text-ink disabled:opacity-40" aria-label="Cerrar">
              <X className="h-5 w-5" />
            </button>
          </div>
          <p className="text-sm leading-[1.6] text-ink-2">{diagnostico.resumen}</p>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {diagnostico.dimensiones.map((d) => (
              <li
                key={d.nombre}
                className={`rounded-[4px] px-2 py-1 text-xs ${d.estado === "completa" ? "bg-surface-2 text-ink-2" : "bg-amber/10 text-amber-ink"}`}
              >
                {d.nombre}: {d.estado}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-ink-3">Responde las que puedas. Lo que dejes en blanco queda marcado como pendiente.</p>
          <ol className="mt-2 space-y-3">
            {diagnostico.preguntas.map((p, i) => (
              <li key={p}>
                <label htmlFor={`pregunta-${i}`} className="mb-1 block text-sm font-semibold text-ink">
                  {i + 1}. {p}
                </label>
                <textarea
                  id={`pregunta-${i}`}
                  rows={2}
                  maxLength={2000}
                  disabled={creando}
                  value={respuestas[i] ?? ""}
                  onChange={(e) => setRespuestas((a) => a.map((v, j) => (j === i ? e.target.value : v)))}
                  className="block w-full resize-y rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-pri disabled:bg-surface-2"
                />
              </li>
            ))}
          </ol>
          {error && (
            <p role="alert" className="mt-3 rounded-[4px] bg-rose-soft px-3 py-2.5 text-sm text-rose">
              {error}
            </p>
          )}
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <Button variant="ghost" onClick={() => setDiagnostico(null)} disabled={creando}>
              Volver a mi explicación
            </Button>
            <Button variant="primary" onClick={() => crear(contestadas)} disabled={creando || sinCredito}>
              {creando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> {etapa === "guardando" ? "Guardando…" : "Armando tu proyecto…"}
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" /> {contestadas.length ? "Crear proyecto" : "Crear sin responder"} · {textoCreditos(costo)}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Nuevo proyecto"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-md border border-line bg-surface p-6 shadow-card"
      >
        <div className="mb-1 flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-ink">Nuevo proyecto</h3>
          <button onClick={onClose} disabled={creando} className="text-ink-3 hover:text-ink disabled:opacity-40" aria-label="Cerrar">
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 flex items-center gap-1.5 text-sm font-semibold text-pri-text">
          <Sparkles className="h-4 w-4" /> Cuéntanos tu proyecto y la IA lo crea por ti
        </p>

        <label htmlFor="explicacion-proyecto" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-3">
          ¿De qué trata tu proyecto?
        </label>
        <div className="rounded-md border border-line focus-within:border-pri">
          <textarea
            id="explicacion-proyecto"
            value={parcial ? `${explicacion ? `${explicacion.trimEnd()} ` : ""}${parcial}` : explicacion}
            onChange={(e) => setExplicacion(e.target.value.slice(0, MAX))}
            readOnly={parcial !== ""}
            aria-live="polite"
            disabled={creando}
            rows={8}
            placeholder="Escribe o dicta con el micrófono: qué problema resuelve, a quién beneficia, dónde se ejecuta, qué actividades harás, cuánto dinero buscas, en cuánto tiempo y qué experiencia tiene tu empresa."
            className="block w-full resize-none rounded-t-xl bg-surface px-3 py-2.5 text-sm text-ink outline-none disabled:bg-surface-2"
          />
          <div className="flex items-center justify-between gap-3 border-t border-line-2 px-2 py-1.5">
            <BotonDictado onTexto={agregarDictado} onParcial={setParcial} onError={setError} deshabilitado={creando || sinCredito} />
            <span className={`text-xs ${largo > 0 && largo < MIN ? "text-amber-ink" : "text-ink-3"}`}>
              {largo < MIN ? `${largo}/${MIN} caracteres mínimos` : `${largo.toLocaleString("es-CO")} caracteres`}
            </span>
          </div>
        </div>

        <p className="mt-2 text-xs text-ink-3">
          {enVivo && "Al dictar, las palabras aparecen mientras hablas: las reconoce tu navegador (en Chrome, con el servicio de voz de Google). "}
          La IA usa solo lo que tú cuentes. Creamos el proyecto y lo abrimos para que revises y edites cada parte; lo que no digas queda vacío y marcado. Ni el audio ni el texto se guardan.
        </p>

        {sinCredito && (
          <p className="mt-3 rounded-[4px] bg-amber/10 px-3 py-2.5 text-sm text-amber-ink">
            {vigente
              ? `Crear con IA cuesta ${textoCreditos(costo)} y te quedan ${textoCreditos(disponibles)}. Puedes llenar el formulario a mano sin costo.`
              : "Necesitas una suscripción vigente para crear el proyecto con IA. Puedes llenar el formulario a mano."}
          </p>
        )}

        {error && (
          <p role="alert" className="mt-3 rounded-[4px] bg-rose-soft px-3 py-2.5 text-sm text-rose">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button variant="ghost" onClick={onManual} disabled={creando}>
            <PencilLine className="h-4 w-4" /> Llenar el formulario a mano
          </Button>
          <Button variant="primary" onClick={revisar} disabled={creando || sinCredito || largo === 0}>
            {creando ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> {etapa === "revisando" ? "Revisando tu idea…" : etapa === "armando" ? "Armando tu proyecto…" : "Guardando…"}
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Crear con IA · {textoCreditos(costo)}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
