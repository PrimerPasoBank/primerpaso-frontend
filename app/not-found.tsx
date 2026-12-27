import Link from "next/link";
import { MARCA } from "@/lib/negocio/marca";

export const metadata = { title: `No encontramos esa página · ${MARCA}` };

// 404 de todo el sitio: dice qué pasó y ofrece dos caminos de vuelta.
export default function NoEncontrada() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="font-display text-6xl font-bold text-brandink">404</p>
      <h1 className="mt-4 font-display text-2xl font-bold text-ink">No encontramos esa página</h1>
      <p className="mt-2 text-ink/60">Puede que el enlace esté incompleto o que la página ya no exista. Tu dinero no se movió.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/app" className="inline-flex min-h-12 items-center rounded-2xl bg-brandink px-6 font-semibold text-white hover:opacity-90">
          Ir a mi cuenta
        </Link>
        <Link href="/" className="inline-flex min-h-12 items-center rounded-2xl border border-line bg-white px-6 font-semibold text-ink hover:bg-cream">
          Página principal
        </Link>
      </div>
    </main>
  );
}
