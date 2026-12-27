"use client";
// Navegación de la cuenta en la web: barra lateral fija en escritorio y una
// fila desplazable arriba en pantallas angostas. La app del celular es aparte
// (primerpaso-mobile).
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Logo from "@/components/comun/Logo";
import { pedirApi } from "@/lib/comun/url-api";
import { olvidarConsultas } from "@/lib/comun/consulta";
import { SECCIONES as S } from "@/lib/negocio/textos";

type Seccion = { href: string; txt: string; d: string };

// Nombres y rutas salen del glosario; aquí solo se agrega el ícono.
const SECCIONES: Seccion[] = [
  { href: S.inicio.href, txt: S.inicio.nombre, d: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10" },
  { href: S.enviar.href, txt: S.enviar.nombre, d: "M5 12h14M13 6l6 6-6 6" },
  { href: S.recibir.href, txt: S.recibir.nombre, d: "M19 12H5M11 6l-6 6 6 6" },
  { href: S.cobrar.href, txt: S.cobrar.nombre, d: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2v2h-2zM18 14h2v2h-2z" },
  { href: S.familia.href, txt: S.familia.nombre, d: "M9 11a3 3 0 100-6 3 3 0 000 6zM17 11a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM3 20a6 6 0 0112 0M14 20a5 5 0 017-4.6" },
  { href: S.movimientos.href, txt: S.movimientos.nombre, d: "M4 6h16M4 12h16M4 18h10" },
  { href: S.credito.href, txt: S.credito.nombre, d: "M4 18h5v-5h5V8h6" },
  { href: S.perfil.href, txt: S.perfil.nombre, d: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0" },
];

const activa = (ruta: string, href: string) => (href === "/app" ? ruta === "/app" : ruta.startsWith(href));

function Icono({ d }: { d: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
      <path d={d} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Navegacion() {
  const ruta = usePathname();
  const router = useRouter();

  async function salir() {
    await pedirApi("/api/auth/logout", { method: "POST" }).catch(() => {});
    olvidarConsultas();
    router.replace("/ingresar");
  }

  return (
    <>
      {/* Escritorio */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-line bg-white px-4 py-6 lg:flex">
        <Link href="/app" className="px-2" aria-label="PrimerPaso, ir a Inicio">
          <Logo />
        </Link>
        <nav aria-label="Principal" className="mt-10 flex-1">
          <ul className="space-y-1">
            {SECCIONES.map((s) => {
              const es = activa(ruta, s.href);
              return (
                <li key={s.href}>
                  <Link
                    href={s.href}
                    aria-current={es ? "page" : undefined}
                    className={`relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                      es
                        ? "bg-brand/10 text-brandink before:absolute before:inset-y-2 before:-left-4 before:w-1 before:rounded-r-full before:bg-brand"
                        : "text-ink/70 hover:bg-cream hover:text-ink"
                    }`}
                  >
                    <Icono d={s.d} />
                    {s.txt}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <Link
          href={S.ayuda.href}
          aria-current={activa(ruta, S.ayuda.href) ? "page" : undefined}
          className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold text-ink/60 hover:bg-cream hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-[current=page]:text-brandink"
        >
          <Icono d="M12 17h.01M9.5 9a2.5 2.5 0 115 .5c0 1.5-2.5 2-2.5 4M12 21a9 9 0 100-18 9 9 0 000 18z" />
          {S.ayuda.nombre}
        </Link>
        <button
          type="button"
          onClick={() => void salir()}
          className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold text-ink/60 hover:bg-cream hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <Icono d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />
          Salir
        </button>
      </aside>

      {/* Pantallas angostas */}
      <header className="sticky top-0 z-20 border-b border-line bg-white lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/app" aria-label="PrimerPaso, ir a Inicio">
            <Logo />
          </Link>
          <button type="button" onClick={() => void salir()} className="min-h-11 px-2 text-sm font-semibold text-ink/60">
            Salir
          </button>
        </div>
        <nav aria-label="Principal" className="overflow-x-auto">
          <ul className="flex gap-1 px-3 pb-2">
            {SECCIONES.map((s) => {
              const es = activa(ruta, s.href);
              return (
                <li key={s.href} className="shrink-0">
                  <Link
                    href={s.href}
                    aria-current={es ? "page" : undefined}
                    className={`flex min-h-10 items-center rounded-full px-3 text-sm font-semibold ${
                      es ? "bg-ink text-white" : "text-ink/70 hover:bg-cream"
                    }`}
                  >
                    {s.txt}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>
    </>
  );
}
