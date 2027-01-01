import { T } from "@/lib/idioma/idioma";
// Verificador público: cualquiera puede comprobar en la blockchain el
// historial y la credencial de buen pagador de una wallet. Solo datos
// on-chain: ningún dato personal.
import Link from "next/link";
import { connection } from "next/server";
import Logo from "@/components/comun/Logo";
import { Puntaje } from "@/components/panel/TarjetaCredito";
import { esDireccionStellar, type PerfilCrediticio } from "@/lib/creditos/perfil";
import { API_URL } from "@/lib/comun/url-api";

/** Perfil leído por el backend, o null si la red no respondió. */
async function leerPerfil(address: string): Promise<PerfilCrediticio | null> {
  const res = await fetch(`${API_URL}/api/verificar/${address}`, { cache: "no-store" }).catch(() => null);
  if (!res?.ok) return null;
  return ((await res.json()) as { perfil: PerfilCrediticio }).perfil;
}

export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  return { title: `Verificar ${address.slice(0, 6)}…${address.slice(-4)} · PrimerPaso` };
}

export default async function VerificarPage({ params }: { params: Promise<{ address: string }> }) {
  await connection();
  const { address } = await params;
  const valida = esDireccionStellar(address);
  const perfil = valida ? await leerPerfil(address) : null;
  const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-BO", { dateStyle: "long" });

  return (
    <main className="min-h-screen bg-gradient-to-b from-brand/5 to-white px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="inline-block">
          <Logo />
        </Link>
        <h1 className="mt-8 text-2xl font-bold text-ink"><T>{"Verificador de historial crediticio"}</T></h1>
        <p className="mt-1 break-all font-mono text-sm text-ink/60">{address}</p>

        {!valida && (
          <p className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700"><T>{"Esa dirección no es válida. Revisa que empiece con C o G y tenga 56 caracteres."}</T></p>
        )}
        {valida && !perfil && (
          <p className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-700"><T>{"No pudimos leer el registro público en este momento. Intenta de nuevo en unos segundos."}</T></p>
        )}

        {perfil && (
          <div className="mt-6 space-y-4">
            <div
              className={`rounded-3xl border p-6 nb-shadow-sm ${
                perfil.credencial ? "border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50" : "border-line bg-white"
              }`}
            >
              {perfil.credencial ? (
                <>
                  <p className="text-xs font-semibold uppercase tracking-wide text-brandink"><T>{"Credencial verificada en el registro público"}</T></p>
                  <p className="mt-1 text-2xl font-bold text-ink"><T>{"Buen pagador ✓"}</T></p>
                  <p className="mt-2 text-sm text-ink/70">
                    {perfil.credencial.prestamosPagados}{" "}<T>{"préstamo(s) pagado(s) por completo · emitida el"}</T>{" "}
                    {fecha(perfil.credencial.emitida)}
                    {perfil.credencial.actualizada !== perfil.credencial.emitida && <>{" · "}<T>{"actualizada el"}</T>{" "}{fecha(perfil.credencial.actualizada)}</>}
                  </p>
                  <p className="mt-1 text-xs text-ink/60"><T>{"No se puede transferir: está ligada a esta cuenta y nadie puede moverla."}</T></p>
                </>
              ) : (
                <>
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink/50"><T>{"Sin credencial"}</T></p>
                  <p className="mt-1 text-lg font-semibold text-ink"><T>{"Esta cuenta todavía no terminó de pagar un crédito"}</T></p>
                </>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-white p-5 nb-shadow-sm">
                <p className="text-xs font-medium uppercase tracking-wide text-ink/50"><T>{"Puntaje"}</T></p>
                <div className="mt-1">
                  <Puntaje valor={perfil.puntaje} />
                </div>
              </div>
              <dl className="space-y-2 rounded-2xl bg-white p-5 text-sm nb-shadow-sm">
                <div className="flex justify-between"><dt className="text-ink/60"><T>{"Cuotas a tiempo"}</T></dt><dd className="font-semibold text-brandink">{perfil.aTiempo}</dd></div>
                <div className="flex justify-between"><dt className="text-ink/60"><T>{"Cuotas con atraso"}</T></dt><dd className="font-semibold">{perfil.atrasadas}</dd></div>
                <div className="flex justify-between"><dt className="text-ink/60"><T>{"Préstamos pagados"}</T></dt><dd className="font-semibold">{perfil.prestamosPagados}</dd></div>
                <div className="flex justify-between"><dt className="text-ink/60"><T>{"Liquidaciones"}</T></dt><dd className={`font-semibold ${perfil.defaults ? "text-coral" : ""}`}>{perfil.defaults}</dd></div>
              </dl>
            </div>

            <p className="text-xs text-ink/60"><T>{"Leído en este momento del registro público de historial"}</T>{" "}
              <a
                href={`https://stellar.expert/explorer/testnet/contract/${perfil.contrato}`}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-brandink hover:underline"
              >
                {perfil.contrato.slice(0, 8)}…
              </a>{" "}<T>{"en la red de prueba de Stellar. Sin datos personales: solo la dirección y sus contadores."}</T></p>
          </div>
        )}
      </div>
    </main>
  );
}
