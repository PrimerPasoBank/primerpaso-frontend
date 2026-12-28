"use client";
// Paso 3 de Enviar: confirmar. Foto (iniciales) y nombre completo grandes
// para reconocer a la persona antes de firmar: un envío no se deshace.
import { Alerta, Boton, Spinner } from "@/components/comun/ui";
import { Avatar } from "@/components/cuenta/piezas";
import { dinero } from "@/lib/pagos/montos";
import type { Contacto } from "@/components/cuenta/enviar/ElegirPersona";
import { useT } from "@/lib/idioma/idioma";

type Props = {
  para: Contacto;
  stroops: bigint;
  nota: string;
  /** Mientras se prepara y se firma con la passkey: el botón queda bloqueado. */
  firmando: boolean;
  error: string;
  onEnviar: () => void;
  onCambiar: () => void;
};

export default function Revisar({ para, stroops, nota, firmando, error, onEnviar, onCambiar }: Props) {
  const t = useT();
  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center text-center">
        <Avatar nombre={para.nombre} grande />
        <p className="mt-3 text-ink/60">{t("Le envías a")}</p>
        <p className="font-display text-2xl font-bold text-ink">{para.nombre}</p>
        <p className="text-ink/60">@{para.handle}</p>
        <p className="mt-4 font-display text-5xl font-bold tabular-nums text-ink">{dinero(stroops)}</p>
      </div>

      <dl className="nb-card divide-y divide-line px-5">
        {[
          ["Costo", t("Gratis")],
          ["Recibe", dinero(stroops)],
          ...(nota.trim() ? [["Nota", nota.trim()]] : []),
        ].map(([k, v]) => (
          <div key={k} className="flex items-start justify-between gap-4 py-4">
            <dt className="text-ink/60">{t(k)}</dt>
            <dd className="min-w-0 break-words text-right font-semibold text-ink">{v}</dd>
          </div>
        ))}
      </dl>

      <p className="text-sm text-ink/60">{t("Comprueba que sea la persona correcta: un envío no se puede deshacer.")}</p>
      {error && (
        <Alerta tipo="error">
          <p>{error}</p>
        </Alerta>
      )}
      <Boton className="min-h-12 w-full" disabled={firmando} onClick={onEnviar} aria-busy={firmando}>
        {firmando && <Spinner />}
        {firmando ? t("Confirma con tu huella o tu rostro…") : error ? t("Intentar de nuevo") : t("Enviar {0}", { 0: dinero(stroops) })}
      </Boton>
      <Boton variant="ghost" className="min-h-11 w-full" disabled={firmando} onClick={onCambiar}>
        {t("Cambiar monto o nota")}
      </Boton>
    </div>
  );
}
