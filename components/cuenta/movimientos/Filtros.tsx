"use client";
// Filtros de Movimientos: un buscador y cuatro chips. Los chips son un grupo
// de botones con aria-pressed, como los montos rápidos de Enviar.
import { useT } from "@/lib/idioma/idioma";
import { FILTROS, type Vista } from "@/lib/pagos/movimientos-vista";

export default function Filtros({ vista, onCambiar }: { vista: Vista; onCambiar: (v: Vista) => void }) {
  const t = useT();
  return (
    <div className="mb-4 space-y-3">
      <div className="relative">
        <svg className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/40" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
          <path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <label htmlFor="buscar-movimientos" className="sr-only">
          {t("Buscar en tus movimientos")}
        </label>
        <input
          id="buscar-movimientos"
          type="search"
          value={vista.q}
          maxLength={40}
          onChange={(e) => onCambiar({ ...vista, q: e.target.value })}
          onKeyDown={(e) => e.key === "Escape" && vista.q && onCambiar({ ...vista, q: "" })}
          placeholder={t("Busca por nombre, nota o monto")}
          autoComplete="off"
          spellCheck={false}
          className="min-h-12 w-full rounded-full border border-line bg-white pl-11 pr-4 text-ink outline-none placeholder:text-ink/40 focus:border-brand"
        />
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("Mostrar")}>
        {FILTROS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={vista.filtro === f.id}
            onClick={() => onCambiar({ ...vista, filtro: f.id })}
            className="min-h-11 rounded-full border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-cream focus-visible:outline-2 focus-visible:outline-brand aria-pressed:border-brandink aria-pressed:bg-brandink aria-pressed:text-white"
          >
            {t(f.nombre)}
          </button>
        ))}
      </div>
    </div>
  );
}
