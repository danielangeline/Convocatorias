import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { rechazarSinClave } from "@/lib/agente/clave";
import { listasParaAgente } from "@/lib/agente/convocatorias";

// CU-52 paso 2, RF-121 · Fuentes, categorías, países, monedas y lo que ya existe,
// para que el agente use nombres válidos y no repita. Solo con la clave (RNF-38).
export async function GET(request: NextRequest) {
  const rechazo = rechazarSinClave(request);
  if (rechazo) return rechazo;
  try {
    return NextResponse.json(await listasParaAgente());
  } catch (e) {
    console.error("Agente: listas", e);
    return NextResponse.json({ error: "No pudimos leer las listas." }, { status: 500 });
  }
}
