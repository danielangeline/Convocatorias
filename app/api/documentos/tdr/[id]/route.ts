import { NextResponse, type NextRequest } from "next/server";
import { conEmpresa } from "@/lib/api-empresa";
import { quitarTdr } from "@/lib/tdr-servidor";

// RF-124 · Quitar un TdR propio.
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return conEmpresa(request, async (usuarioId) => {
    const r = await quitarTdr(usuarioId, (await params).id);
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
    return NextResponse.json({ ok: true, datos: r.datos });
  });
}
