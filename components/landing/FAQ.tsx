"use client";

import { T, useT } from "@/lib/idioma/idioma";
import { PREGUNTAS } from "@/lib/negocio/preguntas";



export default function FAQ() {
  const t = useT();
  return (
    <section id="faq" className="scroll-mt-20 border-t border-[#dde2f5] py-14 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="text-center">
          <h2 className="text-4xl font-bold leading-none tracking-[-0.05em] text-[#0a1030] sm:text-5xl">
            <T>Preguntas frecuentes</T>
          </h2>
        </div>

        <div className="mt-10 space-y-3">
          {PREGUNTAS.map((p) => (
            <details
              key={p.q}
              className="group rounded-2xl border border-[#dde2f5] bg-white p-5 [&_svg]:open:rotate-45"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-bold text-ink">
                <T>{t(p.q)}</T>
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="shrink-0 rounded-md bg-sun/20 p-0.5 text-sun transition-transform"
                >
                  <path
                    d="M12 5v14M5 12h14"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </summary>
              <p className="mt-3 text-sm font-medium leading-relaxed text-ink/70">
                <T>{t(p.a)}</T>
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
