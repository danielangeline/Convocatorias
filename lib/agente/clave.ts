import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

/**
 * RNF-38 · La vía del agente de búsqueda (CU-52) no tiene sesión: solo entra
 * quien presenta `Authorization: Bearer <clave>`. El servidor guarda solo el
 * SHA-256 de la clave (`AGENTE_CLAVE_SHA256`, en hexadecimal) y lo compara en
 * tiempo constante. Sin la variable, la vía está apagada (503).
 *
 * Devuelve null si la clave es buena, o la respuesta de rechazo.
 */
export function rechazarSinClave(request: NextRequest): NextResponse | null {
  const esperado = (process.env.AGENTE_CLAVE_SHA256 ?? "").trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(esperado)) {
    return NextResponse.json({ error: "La vía del agente no está configurada." }, { status: 503 });
  }
  const cabecera = request.headers.get("authorization") ?? "";
  const clave = cabecera.startsWith("Bearer ") ? cabecera.slice(7).trim() : "";
  const recibido = createHash("sha256").update(clave).digest();
  const valido = clave.length >= 32 && timingSafeEqual(recibido, Buffer.from(esperado, "hex"));
  if (!valido) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  return null;
}
