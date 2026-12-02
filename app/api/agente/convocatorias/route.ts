import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { rechazarSinClave } from "@/lib/agente/clave";
import { recibirEntrega } from "@/lib/agente/convocatorias";

// Cada documento puede tardar hasta 30 s en descargarse (RNF-37); 10 por petición.
export const maxDuration = 300;

// CU-52, RF-121 · El agente de búsqueda entrega convocatorias nuevas. Sin sesión:
// solo con la clave del agente (RNF-38). Publica lo que cumple RN-01 (RN-42).
export async function POST(request: NextRequest) {
  const rechazo = rechazarSinClave(request);
  if (rechazo) return rechazo;
  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json({ error: "El cuerpo no es JSON." }, { status: 400 });
  }
  try {
    const r = await recibirEntrega(cuerpo);
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
    return NextResponse.json(r.datos);
  } catch (e) {
    console.error("Agente: la entrega falló", e);
    return NextResponse.json({ error: "No pudimos procesar la entrega. Intenta de nuevo." }, { status: 500 });
  }
}
