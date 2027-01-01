"use client";
import { T, useT } from "@/lib/idioma/idioma";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { esDireccionStellar } from "@/lib/creditos/perfil";

export default function ConsultarHistorial() {
  const router = useRouter();
  const t = useT();
  const [error, setError] = useState(false);

  function consultar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const direccion = String(datos.get("direccion") ?? "").trim().toUpperCase();
    if (!esDireccionStellar(direccion)) {
      setError(true);
      return;
    }
    router.push(`/verificar/${direccion}`);
  }

  return (
    <article className="rounded-[1.75rem] border border-[#dde2f5] bg-white p-6 sm:p-9">
      <h3 className="text-2xl font-bold tracking-tight text-[#0a1030] sm:text-3xl"><T>Historial crediticio público</T></h3>
      <p className="mt-3 max-w-md leading-relaxed text-[#454c6b]">
        <T>Consulta los pagos y la credencial de buen pagador de una cuenta con su dirección pública.</T>
      </p>
      <form onSubmit={consultar} className="mt-6">
        <label htmlFor="direccion-historial" className="block text-sm font-semibold text-[#0a1030]">
          <T>Dirección pública de la cuenta</T>
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            id="direccion-historial"
            name="direccion"
            placeholder={t("Empieza con C o G")}
            autoComplete="off"
            spellCheck={false}
            required
            aria-invalid={error || undefined}
            aria-describedby={error ? "error-direccion-historial" : undefined}
            className="min-h-12 w-full min-w-0 rounded-xl border border-[#c3cae8] bg-[#f7f8fe] px-3 font-mono text-base text-[#0a1030]"
          />
          <button type="submit" className="min-h-12 rounded-full bg-[#ff6458] px-5 font-bold text-[#0a1030] transition hover:bg-[#ff7d73]">
            <T>Verificar</T>
          </button>
        </div>
        {error && (
          <p id="error-direccion-historial" role="alert" className="mt-2 text-sm font-medium text-red-700">
            <T>Revisa que la dirección empiece con C o G y tenga 56 caracteres válidos.</T>
          </p>
        )}
      </form>
    </article>
  );
}
