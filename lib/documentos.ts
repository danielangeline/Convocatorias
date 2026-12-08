import type { Convocatoria, DocumentoGenerado, Postulacion, Proyecto, SeccionDocumento } from "./types";
import { formatCOP, formatFecha } from "./utils";
import { formatRangoConvocatoria } from "@/lib/monedas";

// RF-57, RF-125 · Las marcas de lo que falta o hay que confirmar. La base tiene
// el mismo patrón en `privado.pendientes_de`.
const PATRON_COMPLETAR = /\[(COMPLETAR|PENDIENTE|ACLARAR CON LA ENTIDAD|SUGERENCIA POR VERIFICAR):\s*([^\]]+)\]/g;

/** El texto de la lista: lo que falta va solo; aclaraciones y sugerencias dicen qué son. */
function textoPendiente(m: RegExpMatchArray): string {
  return m[1] === "COMPLETAR" || m[1] === "PENDIENTE" ? m[2].trim() : `${m[1]}: ${m[2].trim()}`;
}

function marcador(descripcion: string): string {
  return `[COMPLETAR: ${descripcion}]`;
}

export interface ResultadoComposicion {
  secciones: SeccionDocumento[];
  pendientes: string[];
}

/**
 * Compone el documento a partir de los datos REALES del proyecto y la
 * convocatoria. Nunca inventa información: cuando el proyecto no tiene un
 * dato, inserta un marcador [COMPLETAR: ...] visible en su lugar y lo
 * acumula en `pendientes`. Este es el principio de veracidad del módulo de
 * IA — no hay llamada a ningún modelo real, todo se arma con plantillas.
 */
export function componerDocumento(proyecto: Proyecto, convocatoria: Convocatoria): ResultadoComposicion {
  const pendientes: string[] = [];

  const campo = (valor: string | undefined | null, descripcionFaltante: string): string => {
    if (valor && valor.trim()) return valor.trim();
    pendientes.push(descripcionFaltante);
    return marcador(descripcionFaltante);
  };

  const campoNumerico = (valor: number | undefined, formateador: (n: number) => string, descripcionFaltante: string): string => {
    if (valor && valor > 0) return formateador(valor);
    pendientes.push(descripcionFaltante);
    return marcador(descripcionFaltante);
  };

  const objetivosEspecificosTexto = (): string => {
    if (proyecto.objetivosEspecificos && proyecto.objetivosEspecificos.filter((o) => o.trim()).length > 0) {
      return proyecto.objetivosEspecificos
        .filter((o) => o.trim())
        .map((o, i) => `${i + 1}. ${o.trim()}`)
        .join("\n");
    }
    pendientes.push("al menos un objetivo específico del proyecto");
    return marcador("al menos un objetivo específico del proyecto");
  };

  const secciones: SeccionDocumento[] = [
    {
      id: "titulo",
      titulo: "Título",
      contenido: `${proyecto.nombre} — Propuesta para la convocatoria "${convocatoria.nombre}" de ${convocatoria.entidadConvocante}`,
    },
    {
      id: "resumen-ejecutivo",
      titulo: "Resumen ejecutivo",
      contenido:
        `${proyecto.nombre} presenta esta propuesta a la convocatoria "${convocatoria.nombre}", ` +
        `convocada por ${convocatoria.entidadConvocante}. ${campo(proyecto.descripcion, "una descripción general del proyecto")} ` +
        `El proyecto busca una financiación de ${campoNumerico(proyecto.montoBuscado ?? undefined, formatCOP, "el monto de financiación que busca el proyecto")}` +
        // RNF-23: si la entidad no informó el monto, no se menciona ningún rango.
        (convocatoria.montoMin == null && convocatoria.montoMax == null
          ? "."
          : `; el monto que ofrece esta convocatoria es: ${formatRangoConvocatoria(convocatoria).toLowerCase()}.`),
    },
    {
      id: "problema-justificacion",
      titulo: "Problema y justificación",
      contenido: campo(proyecto.problema, "la descripción del problema que atiende el proyecto y por qué es urgente resolverlo"),
    },
    {
      id: "objetivos",
      titulo: "Objetivos",
      contenido:
        `Objetivo general: ${campo(proyecto.objetivoGeneral, "el objetivo general del proyecto")}\n\n` +
        `Objetivos específicos:\n${objetivosEspecificosTexto()}`,
    },
    {
      id: "poblacion-beneficiaria",
      titulo: "Población beneficiaria",
      contenido: campo(proyecto.poblacionBeneficiaria, "la caracterización de la población o los aliados que se beneficiarán del proyecto"),
    },
    {
      id: "metodologia-actividades",
      titulo: "Metodología y actividades",
      contenido: campo(proyecto.actividades, "las actividades y la metodología que se usarán para ejecutar el proyecto"),
    },
    {
      id: "resultados-esperados",
      titulo: "Resultados esperados",
      contenido: campo(proyecto.resultadosEsperados, "los resultados o impactos esperados del proyecto"),
    },
    {
      id: "presupuesto",
      titulo: "Presupuesto",
      contenido:
        `Monto solicitado a ${convocatoria.entidadConvocante}: ${campoNumerico(proyecto.montoBuscado ?? undefined, formatCOP, "el monto que se solicita a la entidad")}.\n` +
        `Presupuesto estimado total del proyecto: ${campoNumerico(proyecto.presupuestoEstimado, formatCOP, "el presupuesto estimado total del proyecto, desglosado por rubros")}.`,
    },
    {
      id: "cronograma",
      titulo: "Cronograma",
      contenido: `Duración estimada de ejecución: ${campoNumerico(proyecto.duracionMeses, (n) => `${n} meses`, "la duración estimada del proyecto en meses")}, contados a partir de la fecha de aprobación de la cofinanciación.`,
    },
    {
      id: "experiencia-organizacion",
      titulo: "Experiencia de la organización",
      contenido: campo(proyecto.experienciaEmpresa, "la experiencia previa de la empresa u organización ejecutora"),
    },
  ];

  return { secciones, pendientes };
}

/** Extrae en vivo los pendientes desde el contenido actual de las secciones. */
export function extraerPendientes(secciones: SeccionDocumento[]): Array<{ seccionId: string; seccionTitulo: string; texto: string }> {
  const resultado: Array<{ seccionId: string; seccionTitulo: string; texto: string }> = [];
  for (const seccion of secciones) {
    const coincidencias = seccion.contenido.matchAll(PATRON_COMPLETAR);
    for (const m of coincidencias) {
      resultado.push({ seccionId: seccion.id, seccionTitulo: seccion.titulo, texto: textoPendiente(m) });
    }
  }
  return resultado;
}

/** Divide un texto en fragmentos, resaltando los marcadores [COMPLETAR: ...]. */
export function dividirPorPendientes(contenido: string): Array<{ texto: string; pendiente: boolean }> {
  const partes: Array<{ texto: string; pendiente: boolean }> = [];
  let ultimoIndice = 0;
  for (const m of contenido.matchAll(PATRON_COMPLETAR)) {
    const inicio = m.index ?? 0;
    if (inicio > ultimoIndice) partes.push({ texto: contenido.slice(ultimoIndice, inicio), pendiente: false });
    partes.push({ texto: m[0], pendiente: true });
    ultimoIndice = inicio + m[0].length;
  }
  if (ultimoIndice < contenido.length) partes.push({ texto: contenido.slice(ultimoIndice), pendiente: false });
  return partes;
}

/**
 * Simula un ajuste solicitado a la IA modificando visiblemente el texto de
 * las secciones. No hay ningún modelo real detrás: son transformaciones de
 * texto sencillas que reaccionan a palabras clave de la instrucción.
 */
export function aplicarAjusteTexto(secciones: SeccionDocumento[], instruccion: string): SeccionDocumento[] {
  const texto = instruccion.toLowerCase();

  const acortar = (contenido: string): string => {
    const oraciones = contenido.split(/(?<=[.!?])\s+/).filter(Boolean);
    if (oraciones.length <= 1) return contenido;
    const mitad = Math.max(1, Math.ceil(oraciones.length / 2));
    return oraciones.slice(0, mitad).join(" ");
  };

  const conFraseAmbiental = (contenido: string): string =>
    `${contenido}\n\nEste componente también contribuye a la reducción de la huella ambiental del sector y promueve prácticas productivas más sostenibles.`;

  const conTonoTecnico = (contenido: string): string =>
    contenido
      .replace(/\bbuscamos\b/gi, "se plantea como objetivo")
      .replace(/\bhacer\b/gi, "ejecutar")
      .concat("\n\nSe ajustó la redacción a un registro técnico, con terminología propia del sector.");

  const conNotaGenerica = (contenido: string): string =>
    `${contenido}\n\n(Ajuste aplicado según tu indicación: "${instruccion.trim()}".)`;

  return secciones.map((seccion) => {
    if (seccion.id === "titulo") return seccion; // el título no se ajusta con IA
    let contenido = seccion.contenido;

    if (texto.includes("breve") || texto.includes("corto") || texto.includes("resumido")) {
      contenido = acortar(contenido);
    } else if (texto.includes("ambiental") || texto.includes("impacto ambiental") || texto.includes("sostenib")) {
      contenido = conFraseAmbiental(contenido);
    } else if (texto.includes("técnico") || texto.includes("tecnico") || texto.includes("formal")) {
      contenido = conTonoTecnico(contenido);
    } else {
      contenido = conNotaGenerica(contenido);
    }

    return { ...seccion, contenido };
  });
}

function escapeHtml(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function resaltarPendientesHtml(textoEscapado: string): string {
  return textoEscapado.replace(
    PATRON_COMPLETAR,
    '<span style="background:#fde68a;padding:0 4px;border-radius:3px;">[$1: $2]</span>'
  );
}

function slugify(texto: string): string {
  const sinAcentos = texto
    .toLowerCase()
    .normalize("NFD")
    .replace(new RegExp("[\\u0300-\\u036f]", "g"), "");
  const limpio = sinAcentos.replace(/[^a-z0-9]+/g, "-").replace(/(^-+|-+$)/g, "").slice(0, 60);
  return limpio || "documento";
}

/** Genera un .doc (HTML disfrazado, sin librerías externas) y dispara la descarga. */
export function exportarDocumentoWord(documento: DocumentoGenerado): void {
  const cuerpo = documento.secciones
    .map((s) => {
      const parrafos = escapeHtml(s.contenido)
        .split("\n")
        .filter((p) => p.trim().length > 0)
        .map((p) => `<p>${resaltarPendientesHtml(p)}</p>`)
        .join("\n");
      return `<h2>${escapeHtml(s.titulo)}</h2>\n${parrafos}`;
    })
    .join("\n");

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>${escapeHtml(documento.titulo)}</title></head>
<body style="font-family: Calibri, sans-serif; font-size: 12pt;">
<h1>${escapeHtml(documento.titulo)}</h1>
${cuerpo}
</body>
</html>`;

  const blob = new Blob(["﻿", html], { type: "application/msword" });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = `${slugify(documento.titulo)}.doc`;
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  URL.revokeObjectURL(url);
}

export const EJEMPLOS_AJUSTE = ["hazlo más breve", "enfatiza el impacto ambiental", "usa un tono más técnico"];

export const ESTADO_DOCUMENTO_LABEL: Record<string, string> = {
  generado: "Generado",
  editado: "Editado",
  exportado: "Exportado",
};

export const ESTADO_DOCUMENTO_ESTILO: Record<string, string> = {
  generado: "bg-pri-soft text-pri-text",
  editado: "bg-amber/10 text-amber-ink",
  exportado: "bg-pri-soft text-pri-text",
};

export function postulacionParaProyectoConv(
  proyectoId: string,
  convocatoriaId: string,
  postulaciones: Postulacion[]
): Postulacion | undefined {
  return postulaciones.find((p) => p.proyectoId === proyectoId && p.convocatoriaId === convocatoriaId);
}

export function documentoParaProyectoConv(
  proyectoId: string,
  convocatoriaId: string,
  documentos: DocumentoGenerado[]
): DocumentoGenerado | undefined {
  return documentos
    .filter((d) => d.proyectoId === proyectoId && d.convocatoriaId === convocatoriaId)
    .sort((a, b) => (a.fechaActualizacion < b.fechaActualizacion ? 1 : -1))[0];
}

export function formatFechaCorta(iso: string): string {
  return formatFecha(iso);
}

// ---------------------------------------------------------------------------
// Contenido guardado (docs/05 §9.26): Markdown con una sección por "## ".
// Lo usan el servidor y las pantallas; los pendientes se calculan siempre a
// partir de los marcadores, nunca los envía el cliente (RF-57).
// ---------------------------------------------------------------------------

export function seccionesAContenido(secciones: Array<{ titulo: string; contenido: string }>): string {
  return secciones.map((s) => `## ${s.titulo.replace(/\n/g, " ").trim()}\n\n${s.contenido.trim()}`).join("\n\n");
}

export function contenidoASecciones(contenido: string | null): SeccionDocumento[] {
  if (!contenido) return [];
  return contenido
    .split(/^## /m)
    .filter((bloque) => bloque.trim())
    .map((bloque, i) => {
      const salto = bloque.indexOf("\n");
      const titulo = (salto === -1 ? bloque : bloque.slice(0, salto)).trim();
      const cuerpo = salto === -1 ? "" : bloque.slice(salto + 1).trim();
      return { id: `s${i}`, titulo, contenido: cuerpo };
    });
}

export function pendientesDe(contenido: string): string[] {
  const vistos = new Set<string>();
  for (const m of contenido.matchAll(PATRON_COMPLETAR)) vistos.add(textoPendiente(m));
  return [...vistos];
}

/** El modelo a veces deja la marca sin descripción: así no se perdería de la lista. */
export function completarMarcas(contenido: string): string {
  return contenido.replace(/\[(COMPLETAR|PENDIENTE|ACLARAR CON LA ENTIDAD|SUGERENCIA POR VERIFICAR)\]/g, "[$1: sin detalle, revisa este punto]");
}

/**
 * RF-125 · Separa el contenido de una sección en texto y tablas. Una tabla son
 * líneas seguidas que empiezan y terminan en "|"; la primera es el encabezado.
 */
export type BloqueContenido = { tipo: "texto"; texto: string } | { tipo: "tabla"; filas: string[][] };

export function bloquesDe(contenido: string): BloqueContenido[] {
  const bloques: BloqueContenido[] = [];
  let texto: string[] = [];
  let filas: string[][] = [];
  const cerrarTexto = () => {
    if (texto.join("\n").trim()) bloques.push({ tipo: "texto", texto: texto.join("\n").replace(/^\n+|\n+$/g, "") });
    texto = [];
  };
  const cerrarTabla = () => {
    if (filas.length) bloques.push({ tipo: "tabla", filas });
    filas = [];
  };
  for (const linea of contenido.split("\n")) {
    const l = linea.trim();
    if (l.length > 1 && l.startsWith("|") && l.endsWith("|")) {
      cerrarTexto();
      const celdas = l.slice(1, -1).split("|").map((c) => c.trim());
      // La línea de guiones del formato Markdown no es una fila.
      if (!celdas.every((c) => /^:?-{2,}:?$/.test(c))) filas.push(celdas);
    } else {
      cerrarTabla();
      texto.push(linea);
    }
  }
  cerrarTexto();
  cerrarTabla();
  return bloques;
}
