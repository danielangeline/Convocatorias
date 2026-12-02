"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { CLAVE_CORREO_PORTADA } from "@/lib/rutas";

/**
 * Tarjeta de acceso de la portada (RF-84). El correo no viaja en la URL: se deja
 * en `sessionStorage` y el formulario de registro lo toma de ahí.
 */
export function TarjetaAcceso({ conSesion }: { conSesion: boolean }) {
  const router = useRouter();
  const [correo, setCorreo] = useState("");

  const continuar = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (correo) sessionStorage.setItem(CLAVE_CORREO_PORTADA, correo);
    } catch {
      // Sin almacenamiento disponible, el registro pide el correo otra vez.
    }
    router.push("/registro?puerta=empresa");
  };

  const boton =
    "flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-pri px-5 text-base font-semibold text-on-pri hover:bg-pri-hover";

  return (
    <div
      id="acceso"
      className="flex w-full min-w-0 scroll-mt-6 flex-col gap-4 rounded-[6px] bg-surface p-6 text-ink shadow-[0_24px_60px_rgba(0,0,0,0.35)] sm:p-8 lg:w-[420px] lg:flex-none"
    >
      <h2 className="text-[26px] font-semibold leading-[1.2]">Entre a la plataforma de búsqueda</h2>
      {conSesion ? (
        <>
          <p className="text-[15px] leading-normal text-ink-2">Ya tiene una sesión abierta en este navegador.</p>
          <Link href="/login" className={boton}>
            Ir a mi portal <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </>
      ) : (
        <>
          <p className="text-[15px] leading-normal text-ink-2">
            <strong className="font-semibold text-ink">Soy empresa o entidad.</strong> Use su correo institucional. Dentro
            encontrará las convocatorias, los filtros y su espacio de trabajo.
          </p>
          <form onSubmit={continuar} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="correo-portada" className="text-sm font-semibold">
                Correo electrónico
              </label>
              <input
                id="correo-portada"
                type="email"
                required
                autoComplete="email"
                placeholder="nombre@organizacion.org"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                className="w-full rounded-[4px] border border-line-strong bg-surface p-[13px] text-base text-ink"
              />
            </div>
            <button type="submit" className={boton}>
              Continuar
            </button>
          </form>
          <p className="flex items-center gap-2 text-[13px] text-ink-3">
            <Check className="h-4 w-4 shrink-0 text-pri-text" aria-hidden />
            Plan Gratis sin vencimiento. Sin tarjeta de crédito.
          </p>
          <p className="text-[13px] text-ink-3">
            ¿Ya tiene cuenta?{" "}
            <Link href="/login?puerta=empresa" className="font-semibold text-pri-text hover:underline">
              Iniciar sesión
            </Link>
          </p>
        </>
      )}
      <p className="border-t border-line-2 pt-3 text-[13px] text-ink-3">
        ¿Es consultor?{" "}
        <a href="#consultores" className="font-semibold text-pri-text hover:underline">
          Publique su perfil
        </a>
      </p>
    </div>
  );
}
