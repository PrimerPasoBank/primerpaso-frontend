"use client";
// Paso 2 de Enviar: cuánto y, si quiere, para qué. El monto se revisa contra
// el saldo mientras se escribe: el botón solo se activa si el envío puede salir.
import { Boton } from "@/components/comun/ui";
import { Avatar } from "@/components/cuenta/piezas";
import { dinero } from "@/lib/pagos/montos";
import { limpiarMonto, montosRapidos, NOTAS_SUGERIDAS, revisarMonto } from "@/lib/pagos/enviar";
import type { Contacto } from "@/components/cuenta/enviar/ElegirPersona";
import { useT } from "@/lib/idioma/idioma";

type Props = {
  para: Contacto;
  saldo: bigint | null;
  monto: string;
  nota: string;
  onMonto: (m: string) => void;
  onNota: (n: string) => void;
  onSeguir: () => void;
  onCambiarPersona: () => void;
};

export default function ElegirMonto({ para, saldo, monto, nota, onMonto, onNota, onSeguir, onCambiarPersona }: Props) {
  const t = useT();
  const revision = revisarMonto(monto, saldo);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (revision.ok) onSeguir();
      }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3">
        <span className="flex min-w-0 items-center gap-3">
          <Avatar nombre={para.nombre} />
          <span className="min-w-0">
            <span className="block truncate font-semibold text-ink">{para.nombre}</span>
            <span className="block truncate text-sm text-ink/60">@{para.handle}</span>
          </span>
        </span>
        <Boton type="button" variant="ghost" className="min-h-11 shrink-0" onClick={onCambiarPersona}>
          {t("Cambiar")}
        </Boton>
      </div>

      <div className="text-center">
        <label htmlFor="monto" className="text-ink/70">
          {t("¿Cuánto le envías?")}
        </label>
        <div className="mt-3 flex items-baseline justify-center gap-2 text-5xl font-bold text-ink">
          <span aria-hidden="true">$</span>
          <input
            id="monto"
            inputMode="decimal"
            autoComplete="off"
            autoFocus
            placeholder="0"
            value={monto}
            onChange={(e) => onMonto(limpiarMonto(e.target.value))}
            aria-describedby="monto-estado"
            aria-invalid={Boolean(!revision.ok && revision.error)}
            style={{ width: `${Math.max(monto.length, 1) + 0.5}ch` }}
            className="max-w-[75%] bg-transparent font-bold tabular-nums outline-none placeholder:text-ink/25"
          />
        </div>
        <p id="monto-estado" aria-live="polite" className={`mt-3 text-sm ${!revision.ok && revision.error ? "font-semibold text-coral" : "text-ink/60"}`}>
          {!revision.ok && revision.error ? t(revision.error) : saldo === null ? t("En dólares") : t("Tienes {0}", { 0: dinero(saldo) })}
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label={t("Montos rápidos")}>
        {montosRapidos(saldo).map((m) => (
          <button
            key={m.txt}
            type="button"
            onClick={() => onMonto(m.valor)}
            aria-pressed={monto === m.valor}
            className="min-h-11 rounded-full border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-cream focus-visible:outline-2 focus-visible:outline-brand aria-pressed:border-brand aria-pressed:bg-brand/10"
          >
            {t(m.txt)}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor="nota" className="block text-sm font-semibold text-ink">
          {t("Nota")} <span className="font-normal text-ink/60">{t("(opcional)")}</span>
        </label>
        <input
          id="nota"
          className="mt-2 min-h-12 w-full rounded-2xl border border-line bg-white px-4 text-ink outline-none focus:border-brand"
          value={nota}
          maxLength={140}
          onChange={(e) => onNota(e.target.value)}
          placeholder={t("¿Para qué es?")}
        />
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t("Notas sugeridas")}>
          {NOTAS_SUGERIDAS.map((clave) => t(clave)).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onNota(nota === n ? "" : n)}
              aria-pressed={nota === n}
              className="min-h-9 rounded-full bg-white px-3 text-sm text-ink/80 hover:bg-cream focus-visible:outline-2 focus-visible:outline-brand aria-pressed:bg-brand/10 aria-pressed:font-semibold aria-pressed:text-brandink"
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <Boton type="submit" className="min-h-12 w-full" disabled={!revision.ok}>
        {t("Continuar")}
      </Boton>
    </form>
  );
}
