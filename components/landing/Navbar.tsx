"use client";
import { SelectorIdioma, useT } from "@/lib/idioma/idioma";

import { useState } from "react";
import Link from "next/link";
import Logo from "@/components/comun/Logo";

const MENU = [
  { titulo: "Crédito", enlaces: [["#como-funciona", "Cómo funciona"], ["#simulador", "Simulador"], ["#avance", "Tu avance"]] },
  { titulo: "Personas", enlaces: [["#roles", "Estudiantes"], ["#roles", "Garantes"], ["#roles", "Verificadores"]] },
  { titulo: "Confianza", enlaces: [["#cuenta", "Verificar un historial"], ["#beneficios", "Historial verificable"], ["#faq", "Preguntas frecuentes"]] },
  { titulo: "Cuenta", enlaces: [["#cuenta", "Cuenta en dólares"], ["/ingresar", "Ingresar"], ["/registro", "Crear cuenta"]] },
] as const;

export default function Navbar() {
  const [abierto, setAbierto] = useState(false);
  const t = useT();

  return (
    <header className="relative z-40 bg-[#d3d8ef]">
      <nav aria-label={t("Navegación principal")} className="mx-auto flex max-w-[1100px] flex-wrap items-center justify-between gap-1.5 px-3 py-2.5 sm:gap-3 sm:px-5 sm:py-3.5">
        <Link href="/" aria-label={t("PrimerPaso, inicio")}>
          <Logo className="[&_img]:h-[22px] max-[360px]:[&_img]:h-[18px] sm:[&_img]:h-7" />
        </Link>
        <div className="order-last flex w-full flex-wrap items-center justify-center gap-1.5 text-[15px] font-semibold md:order-none md:w-auto">
          <button
            type="button"
            onClick={() => setAbierto((v) => !v)}
            aria-expanded={abierto}
            className="min-h-11 rounded-full bg-[#c0c6e2] px-5 max-[360px]:px-3"
          >
            {t("Productos")}
          </button>
          <a href="#simulador" className="px-4 py-3 max-[360px]:px-2">{t("Simulador")}</a>
          <a href="#roles" className="px-4 py-3 max-[360px]:px-2">{t("Para quién")}</a>
        </div>
        <div className="flex items-center gap-0.5 whitespace-nowrap text-sm sm:gap-2 sm:text-[15px]">
          <SelectorIdioma />
          <Link href="/ingresar" className="px-2.5 py-3 font-semibold max-[360px]:px-1.5 sm:px-3">{t("Ingresar")}</Link>
          <Link href="/registro" className="rounded-full bg-[#111a45] px-3.5 py-3 font-bold text-white max-[360px]:px-2.5 sm:px-5">{t("Crear cuenta")}</Link>
        </div>
      </nav>

      {abierto && (
        <div className="absolute inset-x-4 top-full mx-auto grid max-w-[1050px] gap-6 rounded-3xl bg-[#070c26] p-8 text-white shadow-2xl sm:grid-cols-2 lg:grid-cols-4">
          {MENU.map((grupo) => (
            <div key={grupo.titulo}>
              <p className="mb-1.5 text-xs font-bold text-[#8a91b0]">{t(grupo.titulo)}</p>
              {grupo.enlaces.map(([href, texto]) => (
                <Link key={texto} href={href} onClick={() => setAbierto(false)} className="block py-2 font-semibold">
                  {t(texto)}
                </Link>
              ))}
            </div>
          ))}
        </div>
      )}
    </header>
  );
}
