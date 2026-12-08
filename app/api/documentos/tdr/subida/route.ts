import { NextResponse, type NextRequest } from "next/server";
import { conEmpresa, cuerpoDe } from "@/lib/api-empresa";
import { firmarSubidaTdr } from "@/lib/tdr-servidor";

// RF-124 · URL firmada para subir un TdR propio al bucket privado.
export async function POST(request: NextRequest) {
  return conEmpresa(request, async (usuarioId) => {
    const r = await firmarSubidaTdr(usuarioId, await cuerpoDe(request));
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
    return NextResponse.json({ ok: true, datos: r.datos });
  });
}
