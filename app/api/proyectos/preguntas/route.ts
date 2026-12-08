import { NextResponse, type NextRequest } from "next/server";
import { conEmpresa, cuerpoDe } from "@/lib/api-empresa";
import { diagnosticarIdea } from "@/lib/proyectos-ia-servidor";
import { limitarIA } from "@/lib/limite-tasa";

export const maxDuration = 60;

// CU-43, RF-123 · Diagnóstico de la idea y hasta 7 preguntas. Sin créditos.
export async function POST(request: NextRequest) {
  return conEmpresa(request, async (usuarioId) => {
    const limitado = await limitarIA(usuarioId, "/api/proyectos/preguntas");
    if (limitado) return limitado;
    const r = await diagnosticarIdea(usuarioId, await cuerpoDe(request));
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
    return NextResponse.json({ ok: true, datos: r.datos });
  });
}
