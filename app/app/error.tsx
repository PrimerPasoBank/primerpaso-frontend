"use client";
import { useT } from "@/lib/idioma/idioma";
// Error inesperado dentro de /app: la barra lateral sigue y se ofrece
// reintentar (retry vuelve a pedir la sección) o volver al Inicio.
import Link from "next/link";
import { useEffect } from "react";

export default function ErrorDeSeccion({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";
  return (
    <div role="alert" className="nb-card mx-auto max-w-lg p-8 text-center">
      <h1 className="font-display text-2xl font-bold text-ink">{t("No pudimos mostrar esta sección")}</h1>
      <p className="mt-2 text-ink/60">{t("Fue un problema nuestro y tu dinero no se movió. Intenta de nuevo; si sigue, vuelve al Inicio.")}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => retry()} className="inline-flex min-h-12 items-center rounded-2xl bg-brandink px-6 font-semibold text-white hover:opacity-90">{t("Intentar de nuevo")}</button>
        <Link href="/app" className="inline-flex min-h-12 items-center rounded-2xl border border-line bg-white px-6 font-semibold text-ink hover:bg-cream">{t("Volver al Inicio")}</Link>
      </div>
      {digest && <p className="mt-6 text-xs text-ink/40">{t("Código para soporte: {0}", { 0: digest })}</p>}
    </div>
  );
}
