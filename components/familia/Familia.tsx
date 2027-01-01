"use client";
import { useT } from "@/lib/idioma/idioma";
// Familia: crear el grupo, invitar por @usuario y pedir dinero a un miembro.
// Sin familia, se ve cómo crearla y las invitaciones recibidas.
import Link from "next/link";
import { useCallback, useState } from "react";
import { Alerta, Boton, Campo, inputClase, Spinner } from "@/components/comun/ui";
import { Encabezado } from "@/components/cuenta/piezas";
import { SECCIONES } from "@/lib/negocio/textos";
import Confirmar from "@/components/comun/Confirmar";
import InvitacionesRecibidas from "@/components/familia/InvitacionesRecibidas";
import LimiteMiembro from "@/components/familia/LimiteMiembro";
import ResumenFamilia from "@/components/familia/ResumenFamilia";
import TarjetaPlan from "@/components/familia/TarjetaPlan";
import PasarAdministracion from "@/components/familia/PasarAdministracion";
import PedidosRecibidos from "@/components/familia/PedidosRecibidos";
import { api } from "@/lib/comun/cliente";
import { consultar, enCache } from "@/lib/comun/consulta";
import { useEnVivo } from "@/lib/comun/en-vivo";
import { useSugerencias } from "@/lib/cuenta/sugerencias";
import { normalizarHandle } from "@/lib/cuenta/usuario";
import {
  alSalir,
  PRIVACIDAD_FAMILIA,
  paraInvitar,
  enlaceParaEnviar,
  BENEFICIOS_FAMILIA,
  PERSONAS_POR_FAMILIA,
  PLAN_INICIAL,
  textoDelPlan,
  usoDelLimite,
  aQuienPasar,
  detalleDePedidoHecho,
  aQuienPedir,
  detalleDeMiembro,
  etiquetaDePedido,
  iniciales,
  lugaresLibres,
  montoDePedido,
  type Familia as TFamilia,
  type Invitacion,
  type MiembroFamilia,
  type MiFamilia,
  type MisPedidos,
  type Pedido,
} from "@/lib/familia/familia";

const TONOS = {
  brand: "bg-brand/10 text-brandink",
  lime: "bg-lime/15 text-lime",
  neutro: "bg-ink/5 text-ink/60",
  coral: "bg-coral/10 text-coral",
} as const;

export default function Familia() {
  const t = useT();
  // Lo último visto aparece al instante; los pedidos se comparten con el Inicio.
  const [datos, setDatos] = useState<MiFamilia | null>(() => enCache<MiFamilia>("/api/familia") ?? null);
  const [pedidos, setPedidos] = useState<MisPedidos | null>(() => enCache<MisPedidos>("/api/familia/pedidos") ?? null);
  const [error, setError] = useState("");

  const cargar = useCallback(
    () =>
      Promise.all([consultar<MiFamilia>("/api/familia"), consultar<MisPedidos>("/api/familia/pedidos")]).then(
        ([f, p]) => {
          setDatos(f);
          setPedidos(p);
          setError("");
        },
        (e: Error) => setError(e.message),
      ),
    [],
  );
  useEnVivo(cargar);

  return (
    <>
      <Encabezado
        titulo={SECCIONES.familia.nombre}
        detalle={t(SECCIONES.familia.detalle)}
      />
      {error && (
        <div className="mb-6">
          <Alerta tipo="error">
            <p>{t(error)}</p>
            <Boton variant="secondary" className="mt-3 min-h-11" onClick={() => void cargar()}>{t("Intentar de nuevo")}</Boton>
          </Alerta>
        </div>
      )}
      {datos === null && !error && (
        <div role="status">
          <Spinner className="h-6 w-6 text-ink/40" />
          <span className="sr-only">{t("Cargando tu familia")}</span>
        </div>
      )}
      {datos &&
        (datos.familia ? (
          <ConFamilia familia={datos.familia} pedidos={pedidos} alCambiar={setDatos} recargar={cargar} />
        ) : (
          <SinFamilia invitaciones={datos.invitaciones} sugerido={datos.sugerido ?? ""} alCambiar={setDatos} />
        ))}
    </>
  );
}

/** Acción con su propio estado de carga y error. */
function useAccion() {
  const [ocupado, setOcupado] = useState("");
  const [error, setError] = useState("");
  async function correr(que: string, f: () => Promise<unknown>) {
    setError("");
    setOcupado(que);
    try {
      await f();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado("");
    }
  }
  return { ocupado, error, correr };
}

function SinFamilia({ invitaciones, sugerido, alCambiar }: { invitaciones: Invitacion[]; sugerido: string; alCambiar: (f: MiFamilia) => void }) {
  const t = useT();
  // Se propone "Familia <apellido>"; la persona lo cambia si quiere.
  const [nombre, setNombre] = useState(sugerido);
  const crear = useAccion();

  const plan = textoDelPlan(PLAN_INICIAL, PERSONAS_POR_FAMILIA);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <section className="rounded-3xl bg-brand/10 p-6 sm:p-8 lg:col-span-2" aria-labelledby="para-que">
        <h2 id="para-que" className="font-display text-lg font-bold text-ink">{t("¿Para qué sirve una familia?")}</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {BENEFICIOS_FAMILIA.map((b) => (
            <li key={b} className="flex gap-2 text-ink/80">
              <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brandink" />
              {t(b)}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm font-semibold text-brandink">{t(plan.precio)}. {t(plan.detalle)}</p>
      </section>

      <section className="nb-card p-6 sm:p-8">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void crear.correr("crear", async () => alCambiar(await api<MiFamilia>("/api/familia", { nombre })));
          }}
          className="space-y-5"
        >
          <h2 className="font-display text-lg font-bold text-ink">{t("Crea tu familia")}</h2>
          <p className="text-ink/70">{t("Después invitas a quienes quieras por su @usuario. Cada uno acepta desde su cuenta.")}</p>
          <Campo label={t("Nombre de la familia")} htmlFor="nombre-familia" hint={t("Lo ven quienes invites. Ej.: Los Rojas")}>
            <input
              id="nombre-familia"
              className={`${inputClase} min-h-12`}
              value={nombre}
              maxLength={40}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
          </Campo>
          {crear.error && <Alerta tipo="error">{t(crear.error)}</Alerta>}
          <Boton type="submit" className="min-h-12 w-full" disabled={crear.ocupado !== "" || !nombre.trim()}>
            {crear.ocupado && <Spinner />}{" "}{t("Crear familia")}</Boton>
        </form>
      </section>

      <section className="nb-card p-6 sm:p-8" aria-labelledby="invitaciones">
        <h2 id="invitaciones" className="font-display text-lg font-bold text-ink">{t("Invitaciones")}</h2>
        {invitaciones.length === 0 ? (
          <p className="mt-4 text-ink/60">{t("Nadie te invitó todavía. Si alguien de tu familia ya tiene una, pídele que te invite.")}</p>
        ) : (
          <div className="mt-2">
            <InvitacionesRecibidas lista={invitaciones} alResponder={alCambiar} />
          </div>
        )}
      </section>
    </div>
  );
}

function ConFamilia({
  familia,
  pedidos,
  alCambiar,
  recargar,
}: {
  familia: TFamilia;
  pedidos: MisPedidos | null;
  alCambiar: (f: MiFamilia) => void;
  recargar: () => Promise<void>;
}) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <div className="min-w-0 space-y-6">
        {pedidos && <PedidosRecibidos lista={pedidos.recibidos} alCambiar={recargar} />}
        <Miembros familia={familia} alCambiar={alCambiar} />
        <ResumenFamilia version={pedidos} />
        {pedidos && pedidos.enviados.length > 0 && <PedidosHechos lista={pedidos.enviados} />}
        <QueVeLaFamilia />
      </div>
      <div className="min-w-0 space-y-6">
        <PedirDinero familia={familia} alPedir={recargar} />
        {familia.plan && <TarjetaPlan plan={familia.plan} personas={familia.maximo} />}
      </div>
    </div>
  );
}

/** Ayuda plegable: qué ve la familia de mí y qué no. */
function QueVeLaFamilia() {
  const t = useT();
  return (
    <details className="nb-card group p-6 sm:p-8">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-display text-lg font-bold text-ink">
        {t("¿Qué puede ver mi familia?")}
        <span aria-hidden="true" className="text-ink/40 transition-transform group-open:rotate-45">+</span>
      </summary>
      <div className="mt-4 grid gap-6 sm:grid-cols-2">
        <div>
          <h3 className="text-sm font-semibold text-ink">{t("Ven")}</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-ink/70">
            {PRIVACIDAD_FAMILIA.ven.map((x) => (
              <li key={x}>{t(x)}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-ink">{t("No ven")}</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-ink/70">
            {PRIVACIDAD_FAMILIA.noVen.map((x) => (
              <li key={x}>{t(x)}</li>
            ))}
          </ul>
        </div>
      </div>
    </details>
  );
}

function Avatar({ m }: { m: MiembroFamilia }) {
  const t = useT();
  return (
    <span
      aria-hidden="true"
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-full font-display text-sm font-bold ${
        m.estado === "invitado" ? "border border-dashed border-ink/30 text-ink/50" : "bg-brand/15 text-brandink"
      }`}
    >
      {t(iniciales(m.nombre))}
    </span>
  );
}

/** Lo pedido este mes frente al límite; solo lo ven quien administra y la persona. */
function UsoDelLimite({ m }: { m: MiembroFamilia }) {
  const t = useT();
  const uso = usoDelLimite(m);
  if (!uso) return null;
  return (
    <div className="mt-1.5 max-w-56">
      <div
        className="h-1.5 overflow-hidden rounded-full bg-ink/10"
        role="meter"
        aria-label={t("Lo que pidió {0} este mes", { 0: m.nombre })}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={uso.porcentaje}
        aria-valuetext={t(uso.texto)}
      >
        <div className={`h-full rounded-full ${uso.agotado ? "bg-coral" : "bg-brand"}`} style={{ width: `${uso.porcentaje}%` }} />
      </div>
      <p className={`mt-1 text-xs tabular-nums ${uso.agotado ? "text-coral" : "text-ink/60"}`}>{t(uso.texto)}</p>
    </div>
  );
}

function Miembros({ familia, alCambiar }: { familia: TFamilia; alCambiar: (f: MiFamilia) => void }) {
  const t = useT();
  const [handle, setHandle] = useState("");
  const [panel, setPanel] = useState<"" | "salir" | "pasar">("");
  const [quitando, setQuitando] = useState<MiembroFamilia | null>(null);
  const accion = useAccion();
  const libres = lugaresLibres(familia);
  // Mientras escribe, personas que coinciden (sin las que ya están); al elegir una, se completa el campo.
  const buscado = normalizarHandle(handle);
  const sugeridos = paraInvitar(useSugerencias(buscado), familia).filter((c) => c.handle !== buscado);
  const salida = alSalir(familia);

  return (
    <section className="nb-card p-6 sm:p-8" aria-labelledby="miembros">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="miembros" className="font-display text-lg font-bold text-ink">
          {familia.nombre}
        </h2>
        <p className="text-sm text-ink/60">{t("{0} de {1} personas", { 0: familia.miembros.length, 1: familia.maximo })}</p>
      </div>
      <ul className="mt-4 divide-y divide-line" aria-label={t("Miembros de {0}", { 0: familia.nombre })}>
        {familia.miembros.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center justify-between gap-x-3 py-3">
            <div className="flex min-w-0 flex-1 basis-48 items-center gap-3">
              <Avatar m={m} />
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink">
                  {m.nombre}
                  {m.yo && <span className="font-normal text-ink/50">{" "}{t("(tú)")}</span>}
                </p>
                <p className="truncate text-sm text-ink/60">{t(detalleDeMiembro(m))}</p>
              </div>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-1">
            {enlaceParaEnviar(m) && (
              <Link
                href={enlaceParaEnviar(m)!}
                aria-label={t("Enviar dinero a {0}", { 0: m.nombre })}
                className="inline-flex min-h-11 items-center rounded-full bg-brand/10 px-4 text-sm font-semibold text-brandink hover:bg-brand/20"
              >
                {t("Enviar")}
              </Link>
            )}
            {familia.soyDueno && !m.yo && (
              <Boton
                variant="ghost"
                className="min-h-11 shrink-0"
                disabled={accion.ocupado !== ""}
                aria-label={m.estado === "invitado" ? t("Cancelar la invitación de {0}", { 0: m.nombre }) : t("Quitar a {0} de la familia", { 0: m.nombre })}
                onClick={() =>
                  // Quitar a alguien que ya está se confirma; cancelar una invitación, no.
                  m.estado === "activo"
                    ? setQuitando(m)
                    : void accion.correr(`quitar-${m.id}`, async () =>
                        alCambiar(await api<MiFamilia>(`/api/familia/miembros/${m.id}`, undefined, "DELETE")),
                      )
                }
              >
                {accion.ocupado === `quitar-${m.id}` && <Spinner />}
                {m.estado === "invitado" ? t("Cancelar") : t("Quitar")}
              </Boton>
            )}
            </div>
            {/* El límite ocupa su propia fila para no apretar el nombre en pantallas chicas. */}
            <div className="basis-full pl-14 empty:hidden">
              <UsoDelLimite m={m} />
              {familia.soyDueno && !m.yo && m.estado === "activo" && <LimiteMiembro m={m} alCambiar={alCambiar} />}
            </div>
          </li>
        ))}
      </ul>

      {familia.soyDueno && libres > 0 && (
        <form
          className="mt-6 flex flex-wrap items-end gap-3 border-t border-line pt-6"
          onSubmit={(e) => {
            e.preventDefault();
            void accion.correr("invitar", async () => {
              alCambiar(await api<MiFamilia>("/api/familia/invitaciones", { handle }));
              setHandle("");
            });
          }}
        >
          <div className="min-w-48 flex-1">
            <Campo label={t("Invitar por usuario")} htmlFor="invitar" hint={t("Quedan {0} {1}.", { 0: libres, 1: libres === 1 ? "lugar" : "lugares" })}>
              <input
                id="invitar"
                className={`${inputClase} min-h-12`}
                value={handle}
                autoComplete="off"
                placeholder="@usuario"
                aria-describedby={sugeridos.length > 0 ? "invitar-sugerencias" : undefined}
                onChange={(e) => setHandle(e.target.value)}
                required
              />
            </Campo>
            {sugeridos.length > 0 && (
              <ul id="invitar-sugerencias" aria-label={t("Sugerencias")} className="-mt-3 mb-4 flex flex-wrap gap-2">
                {sugeridos.slice(0, 5).map((c) => (
                  <li key={c.handle}>
                    <button
                      type="button"
                      onClick={() => setHandle(c.handle)}
                      className="min-h-11 rounded-full border border-line bg-white px-4 text-left text-sm hover:bg-cream focus-visible:outline-2 focus-visible:outline-brand"
                    >
                      <span className="font-semibold text-ink">{c.nombre}</span> <span className="text-ink/60">@{c.handle}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Boton type="submit" className="mb-6 min-h-12" disabled={accion.ocupado !== "" || !handle.trim()}>
            {accion.ocupado === "invitar" && <Spinner />}{" "}{t("Invitar")}</Boton>
        </form>
      )}

      {accion.error && (
        <div className="mt-4">
          <Alerta tipo="error">{t(accion.error)}</Alerta>
        </div>
      )}
      {quitando && (
        <Confirmar
          titulo={t("¿Quitar a {0} de la familia?", { 0: quitando.nombre })}
          texto={t("Dejará de ver a la familia y le avisamos. Puedes invitarle otra vez cuando quieras.")}
          confirmar={t("Sí, quitar a {0}", { 0: quitando.nombre })}
          mantener={t("No, dejarlo")}
          onConfirmar={async () => alCambiar(await api<MiFamilia>(`/api/familia/miembros/${quitando.id}`, undefined, "DELETE"))}
          onCerrar={() => setQuitando(null)}
        />
      )}

      <div className="mt-4 space-y-3 border-t border-line pt-4">
        {panel === "salir" && <p className="text-sm text-ink/70">{t(salida.texto)}</p>}
        {(panel === "pasar" || (panel === "salir" && salida.debePasar)) && (
          <PasarAdministracion familia={familia} alCambiar={alCambiar} alTerminar={() => setPanel("")} />
        )}
        {panel !== "" && (
          <div className="flex flex-wrap items-center gap-3">
            {panel === "salir" && !salida.debePasar && (
              <Boton
                variant="coral"
                className="min-h-11"
                disabled={accion.ocupado !== ""}
                onClick={() => void accion.correr("salir", async () => alCambiar(await api<MiFamilia>("/api/familia/salir", {})))}
              >
                {accion.ocupado === "salir" && <Spinner />}{" "}{t("Sí, salir")}</Boton>
            )}
            <Boton variant="ghost" className="min-h-11" onClick={() => setPanel("")}>{t(panel === "salir" ? "No, quedarme" : "Cancelar")}</Boton>
          </div>
        )}
        {panel === "" && (
          <div className="flex flex-wrap gap-x-6">
            {aQuienPasar(familia).length > 0 && (
              <Boton variant="ghost" className="min-h-11 px-0! text-ink/60" onClick={() => setPanel("pasar")}>{t("Pasar la administración")}</Boton>
            )}
            <Boton variant="ghost" className="min-h-11 px-0! text-ink/60" onClick={() => setPanel("salir")}>{t("Salir de la familia")}</Boton>
          </div>
        )}
      </div>
    </section>
  );
}

function PedirDinero({ familia, alPedir }: { familia: TFamilia; alPedir: () => Promise<void> }) {
  const t = useT();
  const opciones = aQuienPedir(familia);
  const [para, setPara] = useState("");
  const [monto, setMonto] = useState("");
  const [concepto, setConcepto] = useState("");
  const [hecho, setHecho] = useState<Pedido | null>(null);
  const accion = useAccion();
  const elegido = opciones.some((m) => m.handle === para) ? para : (opciones[0]?.handle ?? "");

  return (
    <section className="nb-card p-6 sm:p-8" aria-labelledby="pedir">
      <h2 id="pedir" className="font-display text-lg font-bold text-ink">{t("Pedir dinero")}</h2>
      {opciones.length === 0 ? (
        <p className="mt-4 text-ink/60">{t("Cuando alguien acepte tu invitación, podrás pedirle dinero desde aquí.")}</p>
      ) : (
        <form
          className="mt-4 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            void accion.correr("pedir", async () => {
              const { pedido } = await api<{ pedido: Pedido }>("/api/familia/pedidos", { handle: elegido, monto, concepto });
              setHecho(pedido);
              setMonto("");
              setConcepto("");
              await alPedir();
            });
          }}
        >
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold text-ink">{t("A quién")}</legend>
            <div className="flex flex-wrap gap-2">
              {opciones.map((m) => (
                <label
                  key={m.id}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand ${
                    elegido === m.handle ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:bg-cream"
                  }`}
                >
                  <input type="radio" name="para" className="sr-only" checked={elegido === m.handle} onChange={() => setPara(m.handle ?? "")} />
                  {m.nombre}
                </label>
              ))}
            </div>
          </fieldset>
          <Campo label={t("Monto")} htmlFor="monto-pedido">
            <div className="flex items-center gap-2">
              <span className="font-bold text-ink/50" aria-hidden="true">
                $
              </span>
              <input
                id="monto-pedido"
                inputMode="decimal"
                autoComplete="off"
                className={`${inputClase} min-h-12 tabular-nums`}
                value={monto}
                onChange={(e) => setMonto(e.target.value.replace(/[^\d.,]/g, ""))}
                placeholder="0,00"
                required
              />
            </div>
          </Campo>
          <Campo label={t("¿Para qué es?")} htmlFor="concepto-pedido" hint={t("Lo ve a quien le pides. Ej.: pasaje a Cochabamba")}>
            <input
              id="concepto-pedido"
              className={`${inputClase} min-h-12`}
              value={concepto}
              maxLength={140}
              onChange={(e) => setConcepto(e.target.value)}
              required
            />
          </Campo>
          {accion.error && <Alerta tipo="error">{t(accion.error)}</Alerta>}
          {hecho && !accion.error && (
            <Alerta tipo="success">{t("Le pediste {0} a {1}. Te avisamos cuando responda.", { 0: montoDePedido(hecho), 1: hecho.para.nombre })}</Alerta>
          )}
          <Boton type="submit" className="min-h-12 w-full" disabled={accion.ocupado !== "" || !monto.trim() || !concepto.trim()}>
            {accion.ocupado && <Spinner />}{" "}{t("Pedir dinero")}</Boton>
        </form>
      )}
    </section>
  );
}

function PedidosHechos({ lista }: { lista: Pedido[] }) {
  const t = useT();
  const ahora = new Date();
  return (
    <section className="nb-card p-6 sm:p-8" aria-labelledby="pedidos-hechos">
      <h2 id="pedidos-hechos" className="font-display text-lg font-bold text-ink">{t("Lo que pediste")}</h2>
      <ul className="mt-4 divide-y divide-line">
        {lista.map((p) => {
          const e = etiquetaDePedido(p, ahora);
          return (
            <li key={p.codigo} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink">{t(p.concepto)}</p>
                <p className="text-sm text-ink/60">{t(detalleDePedidoHecho(p))}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${TONOS[e.tono]}`}>{t(e.txt)}</span>
                <span className="font-bold tabular-nums text-ink">{t(montoDePedido(p))}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
