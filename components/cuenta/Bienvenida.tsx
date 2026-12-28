"use client";
import { useT } from "@/lib/idioma/idioma";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Boton } from "@/components/comun/ui";
import { usePreferencia } from "@/lib/comun/preferencia";
import { CLAVE_BIENVENIDA, PASOS_BIENVENIDA, pasoSiguiente } from "@/lib/negocio/bienvenida";

/**
 * Recorrido de 3 pasos la primera vez. No tapa la pantalla: es una tarjeta
 * arriba del Inicio que se puede saltar (botón o Escape) y no vuelve a salir.
 * En el servidor cuenta como "vista" para no parpadear a quien ya la cerró.
 */
export default function Bienvenida() {
  const t = useT();
  const [vista, marcarVista] = usePreferencia(CLAVE_BIENVENIDA, true);
  const [paso, setPaso] = useState(0);
  const titulo = useRef<HTMLHeadingElement>(null);
  const primera = useRef(true);

  // Al avanzar, el foco va al título del paso nuevo (no al primero: no robar el foco al entrar).
  useEffect(() => {
    if (primera.current) {
      primera.current = false;
      return;
    }
    titulo.current?.focus();
  }, [paso]);

  if (vista) return null;
  const p = PASOS_BIENVENIDA[paso];
  const siguiente = pasoSiguiente(paso);
  const total = PASOS_BIENVENIDA.length;

  return (
    <section
      aria-labelledby="bienvenida-titulo"
      onKeyDown={(e) => e.key === "Escape" && marcarVista(true)}
      className="rounded-3xl border border-brand/30 bg-white p-5 nb-shadow-sm sm:p-6"
    >
      <p className="text-sm font-semibold text-brandink">{t("Paso {0} de {1}", { 0: paso + 1, 1: total })}</p>
      <h2 id="bienvenida-titulo" ref={t(titulo)} tabIndex={-1} className="mt-1 font-display text-xl font-bold text-ink focus:outline-none">
        {t(p.titulo)}
      </h2>
      <p className="mt-2 max-w-prose text-ink/70">{t(p.texto)}</p>
      {p.href && (
        <Link href={p.href} onClick={() => marcarVista(true)} className="mt-2 inline-block font-semibold text-brandink underline underline-offset-4">
          {t(p.enlace)}
        </Link>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <ol aria-hidden="true" className="flex gap-1.5">
          {PASOS_BIENVENIDA.map((x, i) => (
            <li key={x.titulo} className={`h-2 w-6 rounded-full ${i <= paso ? "bg-brand" : "bg-line"}`} />
          ))}
        </ol>
        <div className="flex gap-2">
          <Boton variant="ghost" className="min-h-11" onClick={() => marcarVista(true)}>{t("Saltar")}</Boton>
          <Boton className="min-h-11" onClick={() => (siguiente === null ? marcarVista(true) : setPaso(siguiente))}>
            {siguiente === null ? t("Listo") : t("Siguiente")}
          </Boton>
        </div>
      </div>
    </section>
  );
}
