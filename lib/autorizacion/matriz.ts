import "server-only";
import type { RolUsuario } from "@/lib/types";

/**
 * Matriz rol × ruta (RNF-30). Es la única declaración de quién entra a qué, y
 * la aplica `proxy.ts` a cada petición: páginas, peticiones RSC, Server
 * Actions y `/api`. Una ruta que no figura aquí responde 404 (cerrado por
 * defecto): una pantalla o endpoint nuevo no queda abierto por olvido.
 *
 * Este módulo nombra las rutas del panel: nunca debe llegar al navegador
 * (RNF-35), de ahí `server-only`.
 */
export type Regla =
  | { tipo: "publica" }
  | {
      tipo: "roles";
      roles: RolUsuario[];
      // Panel administrativo: a quien no es administrador se le responde 404,
      // no 403, para no revelar que existe (RF-85, RNF-35).
      oculta?: boolean;
      // Exige segundo factor verificado en la sesión (RNF-28).
      exigeMfa?: boolean;
      // Solo el Propietario (RF-86): a los demás administradores, 404.
      soloPropietario?: boolean;
    };

const EMPRESA: Regla = { tipo: "roles", roles: ["empresa"] };
const CONSULTOR: Regla = { tipo: "roles", roles: ["consultor"] };
const PANEL: Regla = { tipo: "roles", roles: ["administrador"], oculta: true, exigeMfa: true };
const PROPIETARIO: Regla = { ...PANEL, soloPropietario: true };

// Rutas exactas.
const EXACTAS: Record<string, Regla> = {
  "/": { tipo: "publica" },
};

// Prefijos: aplican a la ruta y a todo lo que cuelga de ella. Gana el primero
// que coincide: los más específicos van antes.
const PREFIJOS: [string, Regla][] = [
  // Identidad (CU-14, CU-42)
  ["/login", { tipo: "publica" }],
  ["/registro", { tipo: "publica" }],
  ["/auth/confirmar", { tipo: "publica" }],
  ["/auth/recuperar", { tipo: "publica" }],
  ["/auth/definir-contrasena", { tipo: "publica" }],
  // Verificación en dos pasos: solo administradores, todavía sin aal2 (CU-38)
  ["/mfa", { tipo: "roles", roles: ["administrador"], oculta: true }],
  // Gestión de administradores: solo el Propietario (CU-41, RF-86)
  ["/admin/administradores", PROPIETARIO],
  ["/api/admin/administradores", PROPIETARIO],
  ["/api/admin/invitaciones", PROPIETARIO],
  // Panel administrativo (RF-85)
  ["/admin", PANEL],
  ["/api/admin", PANEL],
  // Portal Empresa (docs/04 §8.2)
  ["/inicio", EMPRESA],
  ["/sugeridas", EMPRESA],
  ["/guardadas", EMPRESA],
  ["/ajustes", EMPRESA],
  ["/api/guardadas", EMPRESA],
  ["/convocatorias", EMPRESA],
  // Sprint 2 paso 4: catálogo de la empresa (RN-33) e indicadores públicos (RF-44).
  ["/api/convocatorias", EMPRESA],
  ["/api/indicadores", { tipo: "publica" }],
  // Sesión 046 · Vía del agente de búsqueda (CU-52): sin sesión, protegida por su
  // clave en el propio endpoint (RNF-38). La clave no abre ninguna otra ruta.
  ["/api/agente", { tipo: "publica" }],
  // Sprint 3: proyectos de la empresa (RN-30), incluidas sus sugerencias
  // (/api/proyectos/[id]/sugerencias, CU-10), y la creación con IA
  // (/api/proyectos/estructurar y /api/proyectos/transcribir, CU-43).
  ["/api/proyectos", EMPRESA],
  // RF-88: autorización de datos de las empresas anteriores a la sesión 021.
  ["/api/cuenta", EMPRESA],
  ["/proyectos", EMPRESA],
  // Sprint 5: documentos con IA. Generar y exportar son solo de la empresa
  // (`conEmpresa` en la ruta, RF-72); leer, editar y ajustar los comparte con el
  // consultor autorizado (RN-22, RN-27), y la base decide qué documento.
  ["/api/documentos", { tipo: "roles", roles: ["empresa", "consultor"] }],
  ["/documentos", EMPRESA],
  // Sprint 3 pasos 3 y 4: postulaciones, su checklist y su estado (RN-30, RF-83).
  ["/api/postulaciones", EMPRESA],
  ["/api/checklist", EMPRESA],
  ["/postulaciones", EMPRESA],
  // Sprint 4 paso 1c: directorio y perfil público (RF-26, RF-27, RF-80).
  ["/api/consultores", EMPRESA],
  ["/consultores", EMPRESA],
  // Sprint 4 paso 3: encargos de la empresa (RN-30, RF-89). Los del consultor
  // cuelgan de /api/consultor y los del panel de /api/admin.
  ["/api/encargos", EMPRESA],
  ["/encargos", EMPRESA],
  ["/suscripcion", EMPRESA],
  // Portal Consultor
  // Sprint 4 paso 1a: perfil propio, archivos y envío a revisión (CU-16, CU-17).
  // Sprint 5: la búsqueda y las propuestas de un encargo "buscar convocatoria"
  // (/consultor/encargos/[id]/convocatorias, /api/consultor/encargos/[id]/…,
  // /api/consultor/propuestas, RF-91, RF-92) cuelgan de estos mismos prefijos;
  // el encargo concreto lo comprueba cada ruta (404 si no es suyo y en curso).
  ["/api/consultor", CONSULTOR],
  ["/consultor", CONSULTOR],
];

// Rutas internas del servidor de desarrollo de Next (overlay de errores).
if (process.env.NODE_ENV === "development") {
  PREFIJOS.push(["/__nextjs", { tipo: "publica" }]);
}

export function reglaDeRuta(ruta: string): Regla | null {
  if (EXACTAS[ruta]) return EXACTAS[ruta];
  for (const [prefijo, regla] of PREFIJOS) {
    if (ruta === prefijo || ruta.startsWith(prefijo + "/")) return regla;
  }
  return null;
}
