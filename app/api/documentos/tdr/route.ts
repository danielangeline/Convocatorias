import { NextResponse, type NextRequest } from "next/server";
import { conEmpresa, cuerpoDe } from "@/lib/api-empresa";
import { registrarTdr, terminosDisponibles } from "@/lib/tdr-servidor";

// CU-33, RF-124 · TdR disponibles (GET) y registro del archivo subido (POST).
export async function GET(request: NextRequest) {
  return conEmpresa(request, async (usuarioId) => {
    const r = await terminosDisponibles(usuarioId, request.nextUrl.searchParams.get("convocatoriaId"));
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
    return NextResponse.json({ ok: true, datos: r.datos });
  });
}

export async function POST(request: NextRequest) {
  return conEmpresa(request, async (usuarioId) => {
    const r = await registrarTdr(usuarioId, await cuerpoDe(request));
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
    return NextResponse.json({ ok: true, datos: r.datos }, { status: 201 });
  });
}
