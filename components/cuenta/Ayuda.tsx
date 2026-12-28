"use client";

import { useT } from "@/lib/idioma/idioma";
// Ayuda dentro de la app: preguntas frecuentes y cómo hablar con el equipo.
import { Encabezado, Migas } from "@/components/cuenta/piezas";
import { PREGUNTAS } from "@/lib/negocio/preguntas";
import { CONTACTOS } from "@/lib/negocio/soporte";
import { SECCIONES } from "@/lib/negocio/textos";

export default function Ayuda() {
  const t = useT();
  return (
    <>
      <Migas camino={[{ href: SECCIONES.inicio.href, txt: SECCIONES.inicio.nombre }, { txt: SECCIONES.ayuda.nombre }]} />
      <Encabezado titulo={SECCIONES.ayuda.nombre} detalle={t(SECCIONES.ayuda.detalle)} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="preguntas" className="nb-card p-6 sm:p-8">
          <h2 id="preguntas" className="font-display text-lg font-bold text-ink">{t("Preguntas frecuentes")}</h2>
          <div className="mt-4 divide-y divide-line">
            {PREGUNTAS.map((p) => (
              <details key={p.q} className="group py-2">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {t(p.q)}
                  <span aria-hidden="true" className="text-xl text-brandink transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="pb-3 text-sm leading-relaxed text-ink/70">{t(p.a)}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="contacto" aria-labelledby="hablar" className="nb-card p-6 sm:p-8">
          <h2 id="hablar" className="font-display text-lg font-bold text-ink">{t("Habla con nosotros")}</h2>
          {CONTACTOS.length ? (
            <>
              <p className="mt-2 text-sm text-ink/70">{t("Cuéntanos tu @usuario y qué pasó. Nunca te pediremos tu passkey ni códigos.")}</p>
              <ul className="mt-4 space-y-2">
                {CONTACTOS.map((c) => (
                  <li key={c.tipo}>
                    <a href={c.href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-semibold text-brandink underline underline-offset-2">
                      {t(c.texto)}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-2 text-sm text-ink/70">{t("Muy pronto podrás escribirnos desde aquí. Mientras tanto, revisa las preguntas frecuentes.")}</p>
          )}
        </section>
      </div>
    </>
  );
}
