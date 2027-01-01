"use client";
// Invitaciones a una familia: unirse o rechazar con un toque. Se usa en Familia
// (sin familia) y arriba en el Inicio, junto a lo que hay que hacer.
import { useState } from "react";
import { Alerta, Boton, Spinner } from "@/components/comun/ui";
import { api } from "@/lib/comun/cliente";
import { useT } from "@/lib/idioma/idioma";
import type { Invitacion, MiFamilia } from "@/lib/familia/familia";

export default function InvitacionesRecibidas({ lista, alResponder }: { lista: Invitacion[]; alResponder: (f: MiFamilia) => void | Promise<unknown> }) {
  const t = useT();
  const [ocupado, setOcupado] = useState("");
  const [error, setError] = useState("");

  async function responder(clave: string, url: string) {
    setError("");
    setOcupado(clave);
    try {
      await alResponder(await api<MiFamilia>(url, {}));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado("");
    }
  }

  return (
    <>
      <ul className="divide-y divide-line">
        {lista.map((i) => (
          <li key={i.familiaId} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="min-w-0">
              <p className="truncate font-semibold text-ink">{i.nombre}</p>
              <p className="text-sm text-ink/60">{i.invitadoPor ? t("Te invitó {0}", { 0: i.invitadoPor.nombre }) : t("Te invitaron")}</p>
            </div>
            <div className="flex gap-2">
              <Boton
                className="min-h-11"
                disabled={ocupado !== ""}
                aria-label={t("Unirme a {0}", { 0: i.nombre })}
                onClick={() => void responder(`si-${i.familiaId}`, `/api/familia/invitaciones/${i.familiaId}/aceptar`)}
              >
                {ocupado === `si-${i.familiaId}` && <Spinner />} {t("Unirme")}
              </Boton>
              <Boton
                variant="secondary"
                className="min-h-11"
                disabled={ocupado !== ""}
                aria-label={t("Rechazar la invitación de {0}", { 0: i.nombre })}
                onClick={() => void responder(`no-${i.familiaId}`, `/api/familia/invitaciones/${i.familiaId}/rechazar`)}
              >
                {ocupado === `no-${i.familiaId}` && <Spinner />} {t("Rechazar")}
              </Boton>
            </div>
          </li>
        ))}
      </ul>
      {error && (
        <div className="mt-4">
          <Alerta tipo="error">{t(error)}</Alerta>
        </div>
      )}
    </>
  );
}
