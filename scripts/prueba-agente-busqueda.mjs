// Prueba de la vía del agente de búsqueda contra Supabase real (CU-52, RF-121, RF-122, RN-42, RNF-38).
//
//   npm run dev                                   (en otra terminal; o PRUEBA_URL=http://localhost:3100 con next start)
//   node --env-file=.env.local scripts/prueba-agente-busqueda.mjs
//
// Usa la clave AGENTE_CLAVE de .env.local (el servidor debe tener su SHA-256 en
// AGENTE_CLAVE_SHA256). Crea una categoría de prueba y convocatorias marcadas
// «[PRUEBA agente …]»; una se publica unos segundos. Borra al terminar todo lo que crea.
import { createClient } from "@supabase/supabase-js";
import crypto from "node:crypto";

const APP = process.env.PRUEBA_URL ?? "http://localhost:3000";
const CLAVE = process.env.AGENTE_CLAVE;
const svc = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
// PDF público y estable para la descarga del TDR (RNF-37).
const PDF = process.env.PRUEBA_PDF ?? "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf";
let fallas = 0;
const ok = (c, d) => { console.log(c ? "ok   " : "FALLA", d); if (!c) fallas++; };

const sufijo = crypto.randomBytes(3).toString("hex");
const FUENTE = `Fuente prueba agente ${sufijo}`;
const CATEGORIA = `Categoría prueba agente ${sufijo}`;
let categoriaId = null;
const inicio = new Date().toISOString();

async function pedir(ruta, { metodo = "GET", clave = CLAVE, cuerpo } = {}) {
  const headers = { "content-type": "application/json" };
  if (clave !== null) headers.authorization = `Bearer ${clave}`;
  const r = await fetch(APP + ruta, { method: metodo, headers, redirect: "manual", body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  return { status: r.status, json: await r.json().catch(() => null) };
}

const cierre = new Date(Date.now() + 40 * 864e5).toISOString().slice(0, 10);
const base = (nombre, extra = {}) => ({
  fuente: FUENTE,
  fuente_tipo_entidad: "Cooperación internacional",
  fuente_url: "https://example.org",
  nombre: `[PRUEBA agente ${sufijo}] ${nombre}`,
  entidad_convocante: `Entidad prueba ${sufijo}`,
  descripcion: "Convocatoria de prueba de la vía del agente; se borra al terminar.",
  tipo: "fondo",
  origen: "cooperacion",
  moneda: "USD",
  monto_minimo: "10000",
  monto_maximo: "50000",
  paises: "CO|PE",
  cobertura_nacional: "si",
  fecha_apertura: "",
  fecha_cierre: cierre,
  url_postulacion: "https://example.org/convocatoria",
  categorias: CATEGORIA,
  requisitos_documentos: "Formulario de solicitud|Presupuesto",
  requisitos_condiciones: "Empresa legalmente constituida",
  documentos: `${PDF}=TDR`,
  ...extra,
});

try {
  if (!CLAVE) throw new Error("Falta AGENTE_CLAVE en .env.local");
  const { data: cat, error } = await svc.from("categorias").insert({ tipo: "sector", nombre: CATEGORIA }).select("id").single();
  if (error) throw error;
  categoriaId = cat.id;

  console.log("— RNF-38 · clave");
  ok((await pedir("/api/agente/convocatorias/listas", { clave: null })).status === 401, "sin cabecera → 401");
  ok((await pedir("/api/agente/convocatorias/listas", { clave: "x".repeat(43) })).status === 401, "clave equivocada → 401");
  ok((await pedir("/api/agente/convocatorias", { metodo: "POST", clave: null, cuerpo: { convocatorias: [base("x")] } })).status === 401, "POST sin clave → 401");
  const admin = await pedir("/api/admin/convocatorias");
  ok(admin.status === 404, `la clave no abre /api/admin → ${admin.status}`);

  console.log("— RF-121 · listas");
  const listas = await pedir("/api/agente/convocatorias/listas");
  ok(listas.status === 200, `listas → ${listas.status}`);
  ok(listas.json?.categorias?.some((c) => c.nombre === CATEGORIA), "trae la categoría activa de prueba");
  ok(listas.json?.paises?.some((p) => p.codigo === "CO") && listas.json?.monedas?.includes("USD"), "trae países y monedas");
  ok(Array.isArray(listas.json?.existentes) && Array.isArray(listas.json?.columnas), "trae las existentes y las columnas");

  console.log("— Límites");
  const once = Array.from({ length: 11 }, (_, i) => base(`lote ${i}`));
  ok((await pedir("/api/agente/convocatorias", { metodo: "POST", cuerpo: { convocatorias: once } })).status === 400, "11 en una petición → 400");
  ok((await pedir("/api/agente/convocatorias", { metodo: "POST", cuerpo: { convocatorias: [] } })).status === 400, "vacía → 400");

  console.log("— RN-42 · entrega");
  const entrega = await pedir("/api/agente/convocatorias", {
    metodo: "POST",
    cuerpo: {
      convocatorias: [
        base("completa"),
        base("sin categoría", { categorias: "" }),
        base("categoría inexistente", { categorias: "No existe esta categoría" }),
        base("sin TDR", { documentos: "" }),
        base("vencida", { fecha_cierre: "2020-01-01" }),
        base("TDR roto", { documentos: "https://example.org/no-existe-tdr.pdf=TDR" }),
        base("completa"),
        base("sin Colombia", { paises: "PE|MX", cobertura_nacional: "no" }),
      ],
    },
  });
  ok(entrega.status === 200, `entrega → ${entrega.status}`);
  const r = entrega.json?.resultados ?? [];
  const estado = (i) => r[i]?.estado;
  ok(estado(0) === "publicada", `completa → ${estado(0)} ${r[0]?.motivo ?? ""} ${JSON.stringify(r[0]?.errores ?? "")}`);
  ok(estado(1) === "borrador" && /categor/.test(r[1]?.motivo ?? ""), `sin categoría → borrador: ${r[1]?.motivo}`);
  ok(estado(2) === "rechazada", `categoría inexistente → ${estado(2)}`);
  ok(estado(3) === "rechazada" && (r[3]?.errores ?? []).some((e) => /TDR/.test(e)), `sin TDR → ${estado(3)}`);
  ok(estado(4) === "rechazada", `vencida → ${estado(4)}`);
  ok(estado(5) === "borrador" && /TDR/.test(r[5]?.motivo ?? ""), `TDR que no descarga → borrador: ${r[5]?.motivo}`);
  ok(estado(6) === "duplicada", `repetida en la misma entrega → ${estado(6)}`);
  ok(estado(7) === "rechazada" && (r[7]?.errores ?? []).some((e) => /Colombia/.test(e)), `no abierta a Colombia → ${estado(7)} (RN-42, 8-dic)`);

  const { data: fuente } = await svc.from("fuentes").select("id, activa, tipo_entidad").eq("nombre", FUENTE).maybeSingle();
  ok(fuente?.activa === true && fuente?.tipo_entidad === "Cooperación internacional", "registró la fuente nueva (RF-04)");

  if (r[0]?.id) {
    const { data: c } = await svc.from("convocatorias").select("estado, moneda, todos_los_paises, cargada_por_agente_at, publicado_por, creado_por").eq("id", r[0].id).single();
    ok(c?.estado === "publicada" && c?.cargada_por_agente_at && c?.publicado_por === null, "publicada, marcada y sin persona como autora");
    ok(c?.moneda === "USD", "moneda original guardada (RN-40)");
    const { data: paises } = await svc.from("convocatoria_pais").select("pais_codigo").eq("convocatoria_id", r[0].id);
    ok((paises ?? []).map((p) => p.pais_codigo).sort().join(",") === "CO,PE", "países elegibles guardados (RN-39)");
    const { data: docs } = await svc.from("documentos_convocatoria").select("tipo_doc, tipo_mime").eq("convocatoria_id", r[0].id);
    ok(docs?.length === 1 && docs[0].tipo_doc === "TDR" && docs[0].tipo_mime === "application/pdf", "TDR descargado y registrado (RNF-37)");
  }

  console.log("— Idempotencia");
  const otra = await pedir("/api/agente/convocatorias", { metodo: "POST", cuerpo: { convocatorias: [base("completa")] } });
  ok(otra.json?.resultados?.[0]?.estado === "duplicada", "entregarla otra vez → duplicada, nada cambia");

  console.log("— RF-122 · registro");
  const { data: entregas } = await svc.from("entregas_agente").select("recibidas, publicadas, borradores, duplicadas, rechazadas").gte("recibida_at", inicio);
  const grande = (entregas ?? []).find((e) => e.recibidas === 8);
  ok(grande && grande.publicadas === 1 && grande.borradores === 2 && grande.duplicadas === 1 && grande.rechazadas === 4, `entrega registrada: ${JSON.stringify(grande)}`);
} catch (e) {
  console.error(e);
  fallas++;
} finally {
  const { data: fuentes } = await svc.from("fuentes").select("id").eq("nombre", FUENTE);
  for (const { id } of fuentes ?? []) {
    const { data: convs } = await svc.from("convocatorias").select("id").eq("fuente_id", id);
    for (const c of convs ?? []) {
      const { data: objetos } = await svc.storage.from("documentos-convocatorias").list(c.id);
      if (objetos?.length) await svc.storage.from("documentos-convocatorias").remove(objetos.map((o) => `${c.id}/${o.name}`));
      await svc.from("documentos_convocatoria").delete().eq("convocatoria_id", c.id);
    }
    await svc.from("convocatorias").delete().eq("fuente_id", id);
    await svc.from("fuentes").delete().eq("id", id);
  }
  if (categoriaId) await svc.from("categorias").delete().eq("id", categoriaId);
  await svc.from("entregas_agente").delete().gte("recibida_at", inicio);
  const { count } = await svc.from("convocatorias").select("id", { count: "exact", head: true }).ilike("nombre", `%PRUEBA agente ${sufijo}%`);
  ok(count === 0, "limpieza: no queda ninguna convocatoria de prueba");
  console.log(fallas ? `\n${fallas} FALLA(S)` : "\nTODO PASA");
  process.exit(fallas ? 1 : 0);
}
