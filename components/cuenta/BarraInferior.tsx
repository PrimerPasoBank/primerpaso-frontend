"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const PESTANAS = [
  { href: "/app", txt: "Inicio", d: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10" },
  { href: "/app/credito", txt: "Crédito", d: "M4 18h5v-5h5V8h6" },
  { href: "/app/perfil", txt: "Yo", d: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0" },
];

export default function BarraInferior() {
  const ruta = usePathname();
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-lg">
        {PESTANAS.map((p) => {
          // Enviar, Recibir y Movimientos son parte de Inicio.
          const activa = p.href === "/app" ? !PESTANAS.slice(1).some((x) => ruta.startsWith(x.href)) : ruta.startsWith(p.href);
          return (
            <li key={p.href} className="flex-1">
              <Link
                href={p.href}
                aria-current={activa ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${activa ? "text-brandink" : "text-ink/60"}`}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d={p.d} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {p.txt}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
