"use client";

import { useT } from "@/lib/idioma/idioma";
// Franja de la cuenta congelada: qué puede y qué no puede hacer, sin alarmar
// sobre el dinero (no se mueve), y cómo resolverlo. El motivo que anota el
// equipo es interno: aquí no se muestra.
import Link from "next/link";
import { CONTACTOS } from "@/lib/negocio/soporte";
import { SECCIONES } from "@/lib/negocio/textos";

export default function AvisoCongelada() {
  const t = useT();
  const [primero] = CONTACTOS;
  return (
    <div role="status" className="mb-8 rounded-2xl border border-coral/30 bg-coral/5 px-5 py-4 text-sm text-ink">
      <p className="font-semibold">{t("Tu cuenta está en revisión")}</p>
      <p className="mt-1 text-ink/70">{t("Mientras la revisamos, no puedes enviar, cobrar ni pedir créditos. Sí puedes ver tu saldo, recibir dinero y pagar tus cuotas. Tu dinero sigue en tu cuenta.")}</p>
      <p className="mt-2">
        {primero ? (
          <a href={primero.href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-semibold text-brandink underline underline-offset-2">
            {t("Escríbenos para resolverlo ({0})", { 0: t(primero.texto) })}
          </a>
        ) : (
          <Link href={`${SECCIONES.ayuda.href}#contacto`} className="inline-flex min-h-11 items-center font-semibold text-brandink underline underline-offset-2">{t("Cómo resolverlo")}</Link>
        )}
      </p>
    </div>
  );
}
