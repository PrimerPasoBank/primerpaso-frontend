"use client";
import { SelectorIdioma, useT } from "@/lib/idioma/idioma";

import { useState } from "react";
import Link from "next/link";
import Logo from "@/components/comun/Logo";
import MenuCelular from "@/components/landing/MenuCelular";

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
    <header className="sticky top-0 z-40 bg-[#d3d8ef] md:relative">
      <MenuCelular />
      <nav aria-label={t("Navegación principal")} className="mx-auto hidden max-w-[1100px] flex-wrap items-center justify-between gap-3 px-5 py-3.5 md:flex">
        <Link href="/" aria-label={t("PrimerPaso, inicio")}>
          <Logo />
        </Link>
        <div className="flex items-center gap-1.5 text-[15px] font-semibold">
          <button
            type="button"
            onClick={() => setAbierto((v) => !v)}
            aria-expanded={abierto}
            className="min-h-11 rounded-full bg-[#c0c6e2] px-5"
          >
            {t("Productos")}
          </button>
          <a href="#simulador" className="px-4 py-3">{t("Simulador")}</a>
          <a href="#roles" className="px-4 py-3">{t("Para quién")}</a>
        </div>
        <div className="flex items-center gap-2 whitespace-nowrap text-[15px]">
          <SelectorIdioma />
          <Link href="/ingresar" className="px-3 py-3 font-semibold">{t("Ingresar")}</Link>
          <Link href="/registro" className="rounded-full bg-[#111a45] px-5 py-3 font-bold text-white">{t("Crear cuenta")}</Link>
        </div>
      </nav>

      {abierto && (
        <div className="absolute inset-x-4 top-full mx-auto hidden md:grid max-w-[1050px] gap-6 rounded-3xl bg-[#070c26] p-8 text-white shadow-2xl sm:grid-cols-2 lg:grid-cols-4">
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
