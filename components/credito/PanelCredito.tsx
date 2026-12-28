"use client";
import { useT } from "@/lib/idioma/idioma";
// Crédito para cualquier cliente: lo que pide y lo que respalda.
import { useState } from "react";
import PanelEstudiante from "@/components/panel/PanelEstudiante";
import PanelGarante from "@/components/panel/PanelGarante";
import { Encabezado } from "@/components/cuenta/piezas";
import { SECCIONES } from "@/lib/negocio/textos";
import type { Usuario } from "@/lib/sesion/usuario";

const VISTAS = [
  { id: "creditos", txt: "Mis créditos" },
  { id: "respaldos", txt: "Respaldos" },
] as const;

export default function PanelCredito({ user }: { user: Usuario }) {
  const t = useT();
  // Las cuentas de garante anteriores siguen abriendo en sus respaldos.
  const [vista, setVista] = useState<(typeof VISTAS)[number]["id"]>(user.role === "guarantor" ? "respaldos" : "creditos");
  return (
    <>
      <Encabezado titulo={SECCIONES.credito.nombre} detalle={t(SECCIONES.credito.detalle)} />
      <div className="mb-8 inline-flex gap-1 rounded-2xl border border-line bg-white p-1" role="group" aria-label={t("Crédito")}>
        {VISTAS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={vista === v.id}
            onClick={() => setVista(v.id)}
            className={`min-h-11 rounded-xl px-5 text-sm font-bold transition ${vista === v.id ? "bg-brand/10 text-brandink" : "text-ink/60 hover:text-ink"}`}
          >
            {t(v.txt)}
          </button>
        ))}
      </div>
      {vista === "creditos" ? <PanelEstudiante user={user} enCuenta /> : <PanelGarante user={user} />}
    </>
  );
}
