"use client";
import { useT } from "@/lib/idioma/idioma";
// Quién respalda la solicitud: un familiar que ya aceptó la familia (sin
// código) o, como antes, quien acepte la invitación con código.
import Link from "next/link";
import type { EleccionGarante, GarantePosible } from "@/lib/creditos/garante";

export default function ElegirGarante({
  garantes,
  valor,
  onCambio,
}: {
  garantes: GarantePosible[];
  valor: EleccionGarante;
  onCambio: (v: EleccionGarante) => void;
}) {
  const t = useT();
  const opcion = (activa: boolean, deshabilitada = false) =>
    `flex min-h-12 items-start gap-3 rounded-2xl border px-4 py-3 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand ${
      deshabilitada ? "cursor-not-allowed border-line bg-cream text-ink/50" : activa ? "cursor-pointer border-ink bg-ink/5" : "cursor-pointer border-line bg-white hover:bg-cream"
    }`;

  return (
    <fieldset className="sm:col-span-2">
      <legend className="mb-1.5 text-sm font-semibold text-ink">{t("¿Quién te respalda?")}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {garantes.map((g) => (
          <label key={g.id} className={opcion(valor === g.id, !g.puede)}>
            <input
              type="radio"
              name="garante"
              className="mt-1 accent-brandink"
              checked={valor === g.id}
              disabled={!g.puede}
              onChange={() => onCambio(g.id)}
            />
            <span className="min-w-0">
              <span className="block font-semibold text-ink">{g.nombre}</span>
              <span className="block text-ink/60">{g.puede ? t("De tu familia · sin código") : g.motivo}</span>
            </span>
          </label>
        ))}
        <label className={opcion(valor === "invitacion")}>
          <input type="radio" name="garante" className="mt-1 accent-brandink" checked={valor === "invitacion"} onChange={() => onCambio("invitacion")} />
          <span className="min-w-0">
            <span className="block font-semibold text-ink">{t("Alguien con código")}</span>
            <span className="block text-ink/60">{t("Quien acepte la invitación de “Tu garante”, aunque aún no tenga cuenta")}</span>
          </span>
        </label>
      </div>
      {garantes.length === 0 && (
        <p className="mt-2 text-xs text-ink/60">{t("¿Te respalda alguien de tu familia?")}{" "}<Link href="/app/familia" className="font-semibold text-brandink underline underline-offset-2">{t("Invítalo a tu familia")}</Link>{" "}{t("y podrás elegirlo aquí sin código.")}</p>
      )}
    </fieldset>
  );
}
