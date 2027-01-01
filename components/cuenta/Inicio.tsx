"use client";
import { useT } from "@/lib/idioma/idioma";
import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { saludo } from "@/lib/comun/tiempo";
import Notificaciones from "@/components/panel/Notificaciones";
import { Alerta, Boton } from "@/components/comun/ui";
import { Accion, BotonCopiar, ListaMovimientos, Vacio } from "@/components/cuenta/piezas";
import InvitacionesRecibidas from "@/components/familia/InvitacionesRecibidas";
import PedidosRecibidos from "@/components/familia/PedidosRecibidos";
import Pendientes from "@/components/cuenta/Pendientes";
import Bienvenida from "@/components/cuenta/Bienvenida";
import ProximaCuota from "@/components/credito/ProximaCuota";
import { consultar, enCache } from "@/lib/comun/consulta";
import { useEnVivo } from "@/lib/comun/en-vivo";
import { partirMonto, stroopsATexto } from "@/lib/pagos/montos";
import { aproximadoBs, tasaTexto, type Cotizacion } from "@/lib/negocio/cotizacion";
import { useSaldoOculto } from "@/lib/cuenta/privacidad";
import { SECCIONES } from "@/lib/negocio/textos";
import type { Movimiento } from "@/lib/pagos/describir";
import type { Invitacion, Pedido } from "@/lib/familia/familia";
import type { ProximaCuota as TProximaCuota } from "@/lib/creditos/cuota";

/** Lo que la persona tiene que hacer; llega con el resumen, en el mismo pedido. */
export type Pendientes = { pedidos: Pedido[]; invitaciones?: Invitacion[]; identidad: "rechazada" | "en_revision" | null; sinPasskey: boolean };
type Resumen = { activa: boolean; saldo: string; movimientos: Movimiento[]; proximaCuota?: TProximaCuota | null; pendientes?: Pendientes };

const RESUMEN = "/api/cuenta/resumen";
const COTIZACION = "/api/cotizacion";

/** Cotización USD→Bs: cambia pocas veces, se pide una vez cada 5 minutos. Si falla, no se muestra. */
function useCotizacion() {
  const [c, setC] = useState<Cotizacion | null>(() => enCache<{ cotizacion: Cotizacion }>(COTIZACION)?.cotizacion ?? null);
  useEffect(() => {
    consultar<{ cotizacion: Cotizacion }>(COTIZACION, { frescoMs: 5 * 60_000 }).then(
      (r) => setC(r.cotizacion),
      () => {},
    );
  }, []);
  return c;
}

/** Lo que más se usa, en ese orden. Pedir lleva a Familia, donde se pide dinero. */
const ACCESOS = [
  { href: SECCIONES.enviar.href, txt: "Enviar", d: "M5 12h14M13 6l6 6-6 6", principal: true },
  { href: SECCIONES.recibir.href, txt: "Recibir", d: "M19 12H5M11 6l-6 6 6 6" },
  { href: SECCIONES.cobrar.href, txt: "Cobrar", d: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" },
  { href: `${SECCIONES.familia.href}#pedir`, txt: "Pedir", d: "M12 5v14M5 12h14" },
];

function AccesosRapidos() {
  const t = useT();
  return (
    <nav aria-label={t("Accesos rápidos")} className="mt-8 grid grid-cols-4 gap-2 sm:max-w-md sm:gap-3">
      {ACCESOS.map((a) => (
        <Link
          key={a.txt}
          href={a.href}
          className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${
            a.principal ? "bg-accent !text-ink hover:opacity-90" : "bg-white/15 hover:bg-white/25"
          }`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d={a.d} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {t(a.txt)}
        </Link>
      ))}
    </nav>
  );
}

const sinSuscripcion = () => () => {};
/** "Buenos días" con la hora del navegador; en el servidor, "Hola" (no conoce la hora local). */
const useSaludo = () => useSyncExternalStore(sinSuscripcion, () => saludo(), () => "Hola");

export default function Inicio({ nombre, handle }: { nombre: string; handle: string | null }) {
  const t = useT();
  // Al volver al Inicio se ve al instante el último saldo y se actualiza por detrás.
  const [datos, setDatos] = useState<Resumen | null>(() => enCache<Resumen>(RESUMEN) ?? null);
  const [error, setError] = useState("");

  const cargar = useCallback(
    () =>
      consultar<Resumen>(RESUMEN).then(
        (d) => {
          setDatos(d);
          setError("");
        },
        (e) => setError((e as Error).message),
      ),
    [],
  );

  // Se actualiza sola: cada minuto y al volver a la pantalla. Los pedidos por
  // pagar vienen en el resumen.
  useEnVivo(cargar);

  const [enteros, centavos] = datos ? partirMonto(stroopsATexto(BigInt(datos.saldo))) : ["", ""];
  const cotizacion = useCotizacion();
  const hola = useSaludo();
  const [oculto, alternarOculto] = useSaldoOculto();

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {t(hola)}, {nombre}
          </h1>
          {handle ? (
            <div className="mt-1 flex flex-wrap items-center gap-2 text-ink/60">
              <span>{t("Tu usuario es")}{" "}<strong className="text-ink">@{handle}</strong>
              </span>
              <BotonCopiar texto={`@${handle}`}>{t("Copiar")}</BotonCopiar>
            </div>
          ) : (
            <p className="mt-1 text-ink/60">{t(SECCIONES.inicio.detalle)}</p>
          )}
        </div>
        <Notificaciones />
      </header>

      {error && (
        <Alerta tipo="error">
          <p>{t(error)}</p>
          <Boton variant="secondary" className="mt-3 min-h-11" onClick={() => void cargar()}>{t("Intentar de nuevo")}</Boton>
        </Alerta>
      )}

      <Bienvenida />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <section aria-label={t("Tu saldo")} className="rounded-[1.75rem] bg-brand p-6 text-white sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-white/85">{t("Saldo disponible")}</p>
              <button
                type="button"
                onClick={alternarOculto}
                aria-pressed={oculto}
                aria-label={oculto ? t("Mostrar saldo") : t("Ocultar saldo")}
                className="grid h-11 w-11 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                  <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
                  {oculto && <path d="M4 4l16 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
                </svg>
              </button>
            </div>
            {datos && oculto ? (
              <p className="mt-2 font-display text-5xl font-bold tracking-widest sm:text-6xl">
                <span aria-hidden="true">$ ••••</span>
                <span className="sr-only">{t("Saldo oculto")}</span>
              </p>
            ) : datos ? (
              <p className="mt-2 whitespace-nowrap font-display font-bold tracking-tight tabular-nums">
                <span className="text-5xl sm:text-6xl">$ {t(enteros)}</span>
                {centavos && <span className="text-2xl text-white/85 sm:text-3xl">,{t(centavos)}</span>}
              </p>
            ) : (
              <p className="mt-2" role="status">
                <span className="inline-block h-12 w-48 animate-pulse rounded-xl bg-white/10 sm:h-14" aria-hidden="true" />
                <span className="sr-only">{t("Buscando tu saldo…")}</span>
              </p>
            )}
            {datos && cotizacion && !oculto ? (
              <p className="mt-2 text-sm text-white/85">
                <span className="font-semibold tabular-nums">{t(aproximadoBs(BigInt(datos.saldo), cotizacion))}</span>{" "}
                <span className="text-white/85" title={cotizacion.fuente}>{t("a Bs {0} por dólar", { 0: tasaTexto(cotizacion.bobPorUsd) })}</span>
              </p>
            ) : (
              <p className="mt-2 text-sm text-white/85">{t("En dólares, listo para enviar al instante")}</p>
            )}
            <AccesosRapidos />
          </section>

          {/* Lo que hay que hacer va justo después del saldo: el saldo sigue siendo lo primero que se ve. */}
          <PedidosRecibidos lista={datos?.pendientes?.pedidos ?? []} alCambiar={cargar} />
          {(datos?.pendientes?.invitaciones?.length ?? 0) > 0 && (
            <section aria-labelledby="te-invitaron" className="rounded-3xl bg-brand/10 p-6 sm:p-8">
              <h2 id="te-invitaron" className="font-display text-lg font-bold text-ink">{t("Te invitaron a una familia")}</h2>
              <p className="mt-1 text-sm text-ink/70">{t("Juntos se envían y piden dinero al instante, sin costo.")}</p>
              <div className="mt-2">
                <InvitacionesRecibidas lista={datos!.pendientes!.invitaciones!} alResponder={() => cargar()} />
              </div>
            </section>
          )}
          {datos?.pendientes && <Pendientes pendientes={datos.pendientes} />}

          {datos && !datos.activa && (
            <div className="rounded-2xl bg-sun/15 p-5 text-ink">
              <p className="font-bold">{t("Falta activar tu cuenta")}</p>
              <p className="mt-1 text-sm">{t("Solo así puedes recibir y enviar dinero.")}</p>
              <div className="mt-3 flex">
                <Accion href="/app/perfil">{t("Activar mi cuenta")}</Accion>
              </div>
            </div>
          )}

          <section aria-label={t("Movimientos")} className="nb-card px-6 py-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-ink">{t("Últimos movimientos")}</h2>
              {datos && datos.movimientos.length > 0 && (
                <Link href="/app/movimientos" className="inline-flex min-h-11 items-center text-sm font-semibold text-brandink">{t("Ver todos")}</Link>
              )}
            </div>
            {!datos ? (
              <div className="animate-pulse space-y-3 py-3" role="status" aria-label={t("Cargando tus movimientos")}>
                <div className="h-10 rounded-lg bg-ink/5" />
                <div className="h-10 rounded-lg bg-ink/5" />
              </div>
            ) : datos.movimientos.length ? (
              <ListaMovimientos lista={datos.movimientos} />
            ) : (
              <Vacio
                titulo={t("Todavía no tienes movimientos")}
                texto={t("Comparte tu usuario para que te envíen dinero. Cada envío y cobro aparecerá aquí.")}
                accion={{ href: "/app/recibir", txt: "Ver cómo recibir" }}
              />
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <ProximaCuota cuota={datos?.proximaCuota ?? null} />
          <section className="nb-card p-6">
            <h2 className="font-display text-lg font-bold text-ink">{t("Para tener a mano")}</h2>
            <ul className="mt-2 divide-y divide-line text-sm">
              <li>
                <Link href="/app/recibir" className="flex min-h-11 items-center text-ink hover:text-brandink">{t("Compartir mi usuario para recibir")}</Link>
              </li>
              <li>
                <Link href="/app/cobrar" className="flex min-h-11 items-center text-ink hover:text-brandink">{t("Crear un cobro con enlace o QR")}</Link>
              </li>
              <li>
                <Link href="/app/familia" className="flex min-h-11 items-center text-ink hover:text-brandink">{t("Pedir dinero a mi familia")}</Link>
              </li>
              <li>
                <Link href="/app/movimientos" className="flex min-h-11 items-center text-ink hover:text-brandink">{t("Ver todos mis movimientos")}</Link>
              </li>
              <li>
                <Link href="/app/perfil" className="flex min-h-11 items-center text-ink hover:text-brandink">{t("Mis datos y seguridad")}</Link>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
