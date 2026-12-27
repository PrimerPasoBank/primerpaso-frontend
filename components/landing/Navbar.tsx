"use client";

import { useState } from "react";
import Link from "next/link";
import Logo from "@/components/comun/Logo";

const enlaces = [
  { href: "#cuenta", label: "Cuenta" },
  { href: "#simulador", label: "Crédito" },
  { href: "#beneficios", label: "Familia" },
  { href: "#faq", label: "Preguntas" },
];

export default function Navbar() {
  const [abierto, setAbierto] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#dfe8dc] bg-[#f5f7f0]/95 backdrop-blur">
      <nav aria-label="Navegación principal" className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 sm:px-8">
        <Link href="/" aria-label="PrimerPaso, inicio">
          <Logo />
        </Link>

        {/* Enlaces de escritorio */}
        <div className="hidden items-center gap-7 md:flex">
          {enlaces.map((e) => (
            <a
              key={e.href}
              href={e.href}
              className="text-sm font-semibold text-[#43594f] transition hover:text-[#142e26]"
            >
              {e.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/ingresar"
            className="rounded-full px-3 py-2 text-sm font-semibold text-[#43594f] transition hover:bg-[#e5ede2]"
          >
            Ingresar
          </Link>
          <Link
            href="/registro"
            className="rounded-full bg-[#18372b] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#285141]"
          >
            Abrir cuenta
          </Link>
        </div>

        {/* Botón móvil */}
        <button
          type="button"
          onClick={() => setAbierto((v) => !v)}
          className="grid size-11 place-items-center rounded-full border border-[#d1ddd0] bg-white text-[#18372b] md:hidden"
          aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={abierto}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            {abierto ? (
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M4 7h16M4 12h16M4 17h16"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            )}
          </svg>
        </button>
      </nav>

      {/* Menú móvil desplegable */}
      {abierto && (
        <div className="border-t border-[#dfe8dc] bg-[#f5f7f0] md:hidden">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3 sm:px-6">
            {enlaces.map((e) => (
              <a
                key={e.href}
                href={e.href}
                onClick={() => setAbierto(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-bold text-[#18372b] hover:bg-white"
              >
                {e.label}
              </a>
            ))}
            <div className="mt-2 flex gap-2">
              <Link
                href="/ingresar"
                className="flex-1 rounded-full border border-[#d1ddd0] bg-white px-4 py-2.5 text-center text-sm font-bold text-[#18372b]"
              >
                Ingresar
              </Link>
              <Link
                href="/registro"
                className="flex-1 rounded-full bg-[#18372b] px-4 py-2.5 text-center text-sm font-bold text-white"
              >
                Abrir cuenta
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
