"use client";
// Resumen del mes en Movimientos: cuánto entró, cuánto salió y la diferencia,
// con flechas para ir a otros meses y la descarga del mes en CSV.
import { useEffect, useState } from "react";
import { useIdioma, useT } from "@/lib/idioma/idioma";
import { Boton, Spinner } from "@/components/comun/ui";
import { api, descargar } from "@/lib/comun/cliente";
import { dinero } from "@/lib/pagos/montos";
import { mesDe, moverMes, nombreDelMes } from "@/lib/pagos/movimientos-vista";

type Resumen = { mes: string; entro: string; salio: string; diferencia: string; cantidad: number };
/** Hasta dónde se puede ir hacia atrás: dos años. */
const MESES_ATRAS = 24;

function Cifra({ nombre, stroops, signo }: { nombre: string; stroops?: bigint; signo: "+" | "−" | "±" }) {
  const t = useT();
  const s = stroops ?? 0n;
  const simbolo = signo === "±" ? (s < 0n ? "− " : "+ ") : `${signo} `;
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-3 sm:block">
      <dt className="text-sm text-ink/60">{t(nombre)}</dt>
      <dd className="font-display text-lg font-bold tabular-nums text-ink sm:mt-1 sm:truncate sm:text-xl">
        {stroops === undefined ? <span className="inline-block h-6 w-20 animate-pulse rounded bg-ink/5" /> : `${simbolo}${dinero(s < 0n ? -s : s)}`}
      </dd>
    </div>
  );
}

export default function ResumenMes() {
  const t = useT();
  const idioma = useIdioma();
  const actual = mesDe(new Date());
  const [mes, setMes] = useState(actual);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [error, setError] = useState("");
  const [bajando, setBajando] = useState(false);
  const [aviso, setAviso] = useState("");
  const delMes = resumen?.mes === mes ? resumen : null;

  useEffect(() => {
    let vigente = true;
    api<{ resumen: Resumen }>(`/api/movimientos/resumen?mes=${mes}`).then(
      (r) => {
        if (!vigente) return;
        setResumen(r.resumen);
        setError("");
      },
      (e) => {
        if (vigente) setError((e as Error).message);
      },
    );
    return () => {
      vigente = false;
    };
  }, [mes]);

  function ir(pasos: number) {
    setMes((m) => moverMes(m, pasos));
    setAviso("");
    setError("");
  }

  async function exportar() {
    setBajando(true);
    setAviso("");
    try {
      const h = await descargar(`/api/movimientos/exportar?mes=${mes}`, `primerpaso-movimientos-${mes}.csv`);
      const filas = Number(h.get("X-Filas") ?? 0);
      setAviso(
        h.get("X-Recortado")
          ? t("El mes tiene más de {0} movimientos: el archivo trae los {0} más recientes.", { 0: filas })
          : t("Descargaste {0} movimientos de {1}.", { 0: filas, 1: nombreDelMes(mes, idioma) }),
      );
    } catch (e) {
      setAviso(t((e as Error).message));
    } finally {
      setBajando(false);
    }
  }

  const nombre = nombreDelMes(mes, idioma);
  return (
    <section className="nb-card mb-6 p-5" aria-labelledby="resumen-mes">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => ir(-1)}
          disabled={mes <= moverMes(actual, -MESES_ATRAS)}
          aria-label={t("Mes anterior")}
          className="grid h-11 w-11 place-items-center rounded-full hover:bg-cream focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-30"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h2 id="resumen-mes" className="text-center font-semibold text-ink" aria-live="polite">
          {nombre}
        </h2>
        <button
          type="button"
          onClick={() => ir(1)}
          disabled={mes >= actual}
          aria-label={t("Mes siguiente")}
          className="grid h-11 w-11 place-items-center rounded-full hover:bg-cream focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-30"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      {error && !delMes ? (
        <p className="mt-4 text-center text-sm text-coral">{t(error)}</p>
      ) : (
        <dl className="mt-4 grid gap-2 sm:grid-cols-3 sm:gap-3 sm:text-center">
          <Cifra nombre="Entró" stroops={delMes ? BigInt(delMes.entro) : undefined} signo="+" />
          <Cifra nombre="Salió" stroops={delMes ? BigInt(delMes.salio) : undefined} signo="−" />
          <Cifra nombre="Diferencia" stroops={delMes ? BigInt(delMes.diferencia) : undefined} signo="±" />
        </dl>
      )}

      <div className="mt-4 flex flex-col items-center gap-2">
        <Boton variant="secondary" className="min-h-11" onClick={() => void exportar()} disabled={bajando || delMes?.cantidad === 0}>
          {bajando && <Spinner />} {t("Descargar el mes en CSV")}
        </Boton>
        <p aria-live="polite" className="text-center text-sm text-ink/60">
          {aviso || (delMes?.cantidad === 0 ? t("No hubo movimientos este mes.") : "")}
        </p>
      </div>
    </section>
  );
}
