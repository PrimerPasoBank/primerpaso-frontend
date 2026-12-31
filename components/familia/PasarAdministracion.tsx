"use client";
// Quien administra la familia elige a otro miembro para que la administre.
// Es el paso que se pide antes de salir si quedan otras personas.
import { useState } from "react";
import { Boton } from "@/components/comun/ui";
import Confirmar from "@/components/comun/Confirmar";
import { api } from "@/lib/comun/cliente";
import { useT } from "@/lib/idioma/idioma";
import { aQuienPasar, type Familia, type MiFamilia } from "@/lib/familia/familia";

type Props = { familia: Familia; alCambiar: (f: MiFamilia) => void; /** Se llama cuando ya se pasó. */ alTerminar: () => void };

export default function PasarAdministracion({ familia, alCambiar, alTerminar }: Props) {
  const t = useT();
  const opciones = aQuienPasar(familia);
  const [elegido, setElegido] = useState(opciones[0]?.id ?? "");
  const [confirmando, setConfirmando] = useState(false);
  const persona = opciones.find((m) => m.id === elegido) ?? opciones[0];
  if (!persona) return null;

  return (
    <div className="rounded-2xl bg-cream p-4">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink">{t("¿Quién va a administrar la familia?")}</legend>
        <div className="flex flex-wrap gap-2">
          {opciones.map((m) => (
            <label
              key={m.id}
              className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand ${
                persona.id === m.id ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:bg-cream"
              }`}
            >
              <input type="radio" name="nuevo-admin" className="sr-only" checked={persona.id === m.id} onChange={() => setElegido(m.id)} />
              {m.nombre}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="mt-3 text-sm text-ink/70">{t("Podrá invitar, quitar y poner límites. Tú sigues en la familia como miembro.")}</p>
      <Boton variant="secondary" className="mt-3 min-h-11" onClick={() => setConfirmando(true)}>
        {t("Pasar la administración a {0}", { 0: persona.nombre })}
      </Boton>
      {confirmando && (
        <Confirmar
          titulo={t("¿Pasar la administración a {0}?", { 0: persona.nombre })}
          texto={t("Solo {0} podrá devolvértela después.", { 0: persona.nombre })}
          confirmar={t("Sí, pasársela")}
          mantener={t("No, seguir administrando")}
          onConfirmar={async () => {
            alCambiar(await api<MiFamilia>("/api/familia/administracion", { perfilId: persona.id }));
            alTerminar();
          }}
          onCerrar={() => setConfirmando(false)}
        />
      )}
    </div>
  );
}
