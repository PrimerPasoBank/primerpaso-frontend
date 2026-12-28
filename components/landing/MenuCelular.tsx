"use client";
// Cabecera de la portada en pantallas angostas: crear cuenta a la vista y el
// resto en un menú que se cierra al elegir, al tocar afuera o con Escape.
import { useEffect, useState } from "react";
import Link from "next/link";
import Logo from "@/components/comun/Logo";
import Icono from "@/components/comun/Icono";
import FilaMenu, { FILA_MENU } from "@/components/comun/FilaMenu";
import { SelectorIdioma, useT } from "@/lib/idioma/idioma";

const ENLACES = [
  { href: "#como-funciona", titulo: "Cómo funciona", detalle: "Apartas, recibes y recuperas", d: "M7 20V5M3.5 8.5L7 5l3.5 3.5M17 4v15M13.5 15.5L17 19l3.5-3.5" },
  { href: "#simulador", titulo: "Simulador", detalle: "Calcula tu cuota y el costo", d: "M3 6h18v13H3zM3 10.5h18M7 15h3" },
  { href: "#avance", titulo: "Tu avance", detalle: "De la garantía a la credencial", d: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" },
  { href: "#roles", titulo: "Para quién", detalle: "Estudiantes, garantes y verificadores", d: "M9 11.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 5a3.3 3.3 0 010 6.2M18 14.5c2 .8 3.2 2.7 3.5 5.5" },
  { href: "#beneficios", titulo: "Historial verificable", detalle: "Tu credencial de buen pagador", d: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.5v2.5H14zM20 14v6h-3" },
];

export default function MenuCelular() {
  const [abierto, setAbierto] = useState(false);
  const cerrar = () => setAbierto(false);
  const t = useT();

  useEffect(() => {
    if (!abierto) return;
    const alPulsar = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    window.addEventListener("keydown", alPulsar);
    return () => window.removeEventListener("keydown", alPulsar);
  }, [abierto]);

  return (
    <div className="md:hidden">
      {abierto && <button type="button" tabIndex={-1} aria-label={t("Cerrar menú")} onClick={cerrar} className="fixed inset-0 bg-[#060c34]/50" />}
      <div className="relative flex items-center justify-between gap-2 bg-[#d3d8ef] px-3.5 py-2">
        <Link href="/" aria-label={t("PrimerPaso, inicio")} onClick={cerrar} className="flex min-h-11 items-center">
          <Logo className="[&_img]:h-6 max-[360px]:[&_img]:h-5" />
        </Link>
        <div className="flex items-center gap-2">
          <Link href="/registro" className="flex min-h-11 items-center whitespace-nowrap rounded-full bg-[#111a45] px-4 text-sm font-bold text-white max-[360px]:px-3">
            {t("Crear cuenta")}
          </Link>
          <button
            type="button"
            onClick={() => setAbierto((v) => !v)}
            aria-expanded={abierto}
            aria-label={t("Menú")}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-ink"
          >
            <Icono d={abierto ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} size={24} />
          </button>
        </div>
      </div>
      {abierto && (
        <nav aria-label={t("Menú de la portada")} className="absolute inset-x-0 top-full max-h-[calc(100dvh-60px)] overflow-y-auto rounded-b-[28px] bg-white px-3 pb-5 pt-3 shadow-2xl">
          {ENLACES.map((e) => (
            <a key={e.href} href={e.href} onClick={cerrar} className={FILA_MENU}>
              <FilaMenu d={e.d} titulo={t(e.titulo)} detalle={t(e.detalle)} />
            </a>
          ))}
          <div className="mt-2 flex gap-2 border-t border-line pt-3.5">
            <Link href="/ingresar" className="flex min-h-[52px] flex-1 items-center justify-center rounded-full bg-brand/10 font-bold text-brandink">
              {t("Ingresar")}
            </Link>
            <Link href="/registro" className="flex min-h-[52px] flex-1 items-center justify-center rounded-full bg-brand font-bold text-white">
              {t("Crear cuenta")}
            </Link>
          </div>
          <div className="mt-3 flex justify-center">
            <SelectorIdioma />
          </div>
        </nav>
      )}
    </div>
  );
}
