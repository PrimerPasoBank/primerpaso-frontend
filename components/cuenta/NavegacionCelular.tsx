"use client";
// Navegación de la cuenta en pantallas angostas: arriba, la cuenta de la
// persona; abajo, las secciones y "Pagos", que junta Enviar, Recibir y Cobrar.
import { useEffect, useState } from "react";
import Link from "next/link";
import Logo from "@/components/comun/Logo";
import Icono from "@/components/comun/Icono";
import FilaMenu, { FILA_MENU } from "@/components/comun/FilaMenu";
import { consultar } from "@/lib/comun/consulta";
import { useT } from "@/lib/idioma/idioma";
import { SECCIONES as S } from "@/lib/negocio/textos";

type Yo = { user?: { fullName: string | null; handle: string | null } | null };

const IZQUIERDA = [
  { ...S.inicio, d: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10" },
  { ...S.movimientos, d: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" },
];
const DERECHA = [
  { ...S.credito, d: "M3 6h18v13H3zM3 10.5h18M7 15h3" },
  { ...S.familia, d: "M9 11.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 5a3.3 3.3 0 010 6.2M18 14.5c2 .8 3.2 2.7 3.5 5.5" },
];
const PAGOS = [
  { ...S.enviar, detalle: "Manda dinero a otra persona", d: "M12 19V5M6 11l6-6 6 6" },
  { ...S.recibir, detalle: "Comparte tu usuario o dirección", d: "M12 5v14M6 13l6 6 6-6" },
  { ...S.cobrar, detalle: "Crea un cobro con enlace o QR", d: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.5v2.5H14zM20 14v6h-3" },
];

const iniciales = (nombre: string) => nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");

export default function NavegacionCelular({ ruta, salir }: { ruta: string; salir: () => void }) {
  const t = useT();
  const activa = (href: string) => (href === "/app" ? ruta === "/app" : ruta.startsWith(href));
  // El menú abierto recuerda en qué ruta se abrió: al cambiar de sección se cierra solo.
  const [menu, setMenu] = useState<{ cual: "pagos" | "cuenta"; ruta: string } | null>(null);
  const abierto = menu?.ruta === ruta ? menu.cual : null;
  const alternar = (cual: "pagos" | "cuenta") => setMenu(abierto === cual ? null : { cual, ruta });
  const cerrar = () => setMenu(null);

  const [yo, setYo] = useState<Yo["user"]>(null);
  useEffect(() => {
    consultar<Yo>("/api/auth/me", { frescoMs: 5 * 60_000 }).then(
      (r) => setYo(r.user ?? null),
      () => {},
    );
  }, []);

  useEffect(() => {
    if (!abierto) return;
    const alPulsar = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    window.addEventListener("keydown", alPulsar);
    return () => window.removeEventListener("keydown", alPulsar);
  }, [abierto]);

  const nombre = yo?.fullName?.trim() || yo?.handle || "";
  const enPagos = PAGOS.some((s) => activa(s.href));

  const pestana = (s: { href: string; nombre: string; d: string }) => {
    const es = activa(s.href);
    return (
      <li key={s.href}>
        <Link
          href={s.href}
          onClick={cerrar}
          aria-current={es ? "page" : undefined}
          className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${es ? "text-brandink" : "text-ink/65"}`}
        >
          {es && <span aria-hidden="true" className="absolute inset-x-1 top-0 h-[3px] rounded-full bg-accent" />}
          <Icono d={s.d} />
          {t(s.nombre)}
        </Link>
      </li>
    );
  };

  return (
    <div className="contents lg:hidden">
      {abierto && <button type="button" tabIndex={-1} aria-label={t("Cerrar menú")} onClick={cerrar} className="fixed inset-0 z-20 bg-[#060c34]/40" />}

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white px-3.5 py-2">
        <Link href="/app" aria-label={t("PrimerPaso, ir a Inicio")} onClick={cerrar} className="flex min-h-11 items-center">
          <Logo className="[&_img]:h-6" />
        </Link>
        <button
          type="button"
          onClick={() => alternar("cuenta")}
          aria-expanded={abierto === "cuenta"}
          aria-label={t("Tu cuenta")}
          className="flex min-h-11 items-center gap-1.5 rounded-full bg-cream py-1 pl-1 pr-2.5 text-ink/70"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brandink text-[13px] font-bold text-white">
            {nombre ? iniciales(nombre) : <Icono d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0" size={18} />}
          </span>
          <Icono d="M6 9l6 6 6-6" size={16} />
        </button>
        {abierto === "cuenta" && (
          <div className="absolute inset-x-3 top-full mt-2 rounded-3xl bg-white p-3 shadow-2xl">
            {nombre && (
              <p className="px-3 pb-2 pt-1 font-bold text-ink">
                {nombre}
                {yo?.handle && <span className="block text-[13px] font-medium text-ink/65">@{yo.handle}</span>}
              </p>
            )}
            <Link href={S.perfil.href} onClick={cerrar} aria-current={activa(S.perfil.href) ? "page" : undefined} className={FILA_MENU}>
              <FilaMenu d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0" titulo={t("Perfil y seguridad")} detalle={t("Tus datos y accesos")} />
            </Link>
            <Link href={S.ayuda.href} onClick={cerrar} aria-current={activa(S.ayuda.href) ? "page" : undefined} className={FILA_MENU}>
              <FilaMenu d="M12 17h.01M9.5 9a2.5 2.5 0 115 .5c0 1.5-2.5 2-2.5 4M12 21a9 9 0 100-18 9 9 0 000 18z" titulo={t(S.ayuda.nombre)} detalle={t("Preguntas y contacto")} />
            </Link>
            <button type="button" onClick={salir} className={FILA_MENU}>
              <FilaMenu d="M14 4h4a2 2 0 012 2v12a2 2 0 01-2 2h-4M10 8l-4 4 4 4M6 12h10" titulo={t("Salir")} />
            </button>
          </div>
        )}
      </header>

      <nav aria-label={t("Principal")} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
        {abierto === "pagos" && (
          <div className="absolute inset-x-0 bottom-full rounded-t-[28px] bg-white px-3 pb-7 pt-5 shadow-[0_-20px_50px_rgba(6,12,52,.2)]">
            <p className="px-3 pb-2 font-display text-xl font-bold text-ink">{t("¿Qué quieres hacer?")}</p>
            {PAGOS.map((s) => (
              <Link key={s.href} href={s.href} onClick={cerrar} aria-current={activa(s.href) ? "page" : undefined} className={FILA_MENU}>
                <FilaMenu d={s.d} titulo={t(s.nombre)} detalle={t(s.detalle)} />
              </Link>
            ))}
          </div>
        )}
        <ul className="grid grid-cols-5">
          {IZQUIERDA.map(pestana)}
          <li>
            <button
              type="button"
              onClick={() => alternar("pagos")}
              aria-expanded={abierto === "pagos"}
              className={`relative flex min-h-16 w-full flex-col items-center justify-end gap-1 pb-2.5 text-[11px] font-semibold ${enPagos ? "text-brandink" : "text-ink"}`}
            >
              <span className="absolute -top-5 flex h-[52px] w-[52px] items-center justify-center rounded-full bg-accent text-ink ring-4 ring-white">
                <Icono d="M7 20V5M3.5 8.5L7 5l3.5 3.5M17 4v15M13.5 15.5L17 19l3.5-3.5" />
              </span>
              {t("Pagos")}
            </button>
          </li>
          {DERECHA.map(pestana)}
        </ul>
      </nav>
    </div>
  );
}
