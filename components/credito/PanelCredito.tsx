"use client";
// Crédito para cualquier cliente: lo que pide y lo que respalda.
import { useState } from "react";
import PanelEstudiante from "@/components/panel/PanelEstudiante";
import PanelGarante from "@/components/panel/PanelGarante";
import type { Usuario } from "@/lib/sesion/usuario";

const VISTAS = [
  { id: "creditos", txt: "Mis créditos" },
  { id: "respaldos", txt: "Respaldos" },
] as const;

export default function PanelCredito({ user }: { user: Usuario }) {
  // Las cuentas de garante anteriores siguen abriendo en sus respaldos.
  const [vista, setVista] = useState<(typeof VISTAS)[number]["id"]>(user.role === "guarantor" ? "respaldos" : "creditos");
  return (
    <>
      <div className="mb-6 flex gap-1 rounded-2xl border border-line bg-white p-1" role="group" aria-label="Crédito">
        {VISTAS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={vista === v.id}
            onClick={() => setVista(v.id)}
            className={`min-h-11 flex-1 rounded-xl px-4 text-sm font-bold transition ${vista === v.id ? "bg-brand/10 text-brandink" : "text-ink/60 hover:text-ink"}`}
          >
            {v.txt}
          </button>
        ))}
      </div>
      {vista === "creditos" ? <PanelEstudiante user={user} /> : <PanelGarante user={user} />}
    </>
  );
}
