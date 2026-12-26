// Próxima cuota del crédito en el Inicio. Sin crédito activo se invita a
// conocer Crédito; con una cuota cerca o atrasada, se avisa con color.
import Link from "next/link";
import { textoProximaCuota, type ProximaCuota as TProximaCuota } from "@/lib/creditos/cuota";

const TONOS = {
  neutro: "nb-card",
  pronto: "rounded-3xl border border-sun/50 bg-sun/10",
  atrasada: "rounded-3xl border border-coral/40 bg-coral/10",
} as const;

export default function ProximaCuota({ cuota }: { cuota: TProximaCuota | null }) {
  if (!cuota) {
    return (
      <section className="nb-card p-6">
        <h2 className="font-display text-lg font-bold text-ink">Tu crédito</h2>
        <p className="mt-2 text-sm text-ink/70">Pide un préstamo para tus estudios con tu saldo como garantía y sigue tus pagos.</p>
        <Link href="/app/credito" className="mt-4 inline-flex min-h-11 items-center font-semibold text-brandink">
          Ir a Crédito
        </Link>
      </section>
    );
  }
  const t = textoProximaCuota(cuota);
  return (
    <section aria-labelledby="proxima-cuota" className={`${TONOS[t.tono]} p-6`}>
      <h2 id="proxima-cuota" className="text-sm font-semibold text-ink/70">
        {cuota.atrasada ? "Cuota atrasada" : "Próxima cuota"}
      </h2>
      <p className={`mt-1 font-display text-3xl font-bold tabular-nums ${cuota.atrasada ? "text-coral" : "text-ink"}`}>{t.titulo}</p>
      <p className="mt-2 text-sm text-ink/70">{t.detalle}</p>
      <Link
        href="/app/credito"
        className="mt-4 inline-flex min-h-11 items-center rounded-2xl bg-brandink px-5 text-sm font-semibold text-white hover:opacity-90"
      >
        Pagar cuota
      </Link>
    </section>
  );
}
