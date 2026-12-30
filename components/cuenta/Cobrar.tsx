"use client";
import { useIdioma, useT } from "@/lib/idioma/idioma";
// Cobrar: crear un cobro y compartir su enlace o QR; a la derecha, los cobros
// propios, que pasan a "Pagado" solos en cuanto alguien paga.
import { useCallback, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Alerta, Boton, Campo, inputClase, Spinner } from "@/components/comun/ui";
import { BotonCopiar, Encabezado, Vacio } from "@/components/cuenta/piezas";
import Confirmar from "@/components/comun/Confirmar";
import ResumenCobros from "@/components/cuenta/cobros/ResumenCobros";
import CartelCobro from "@/components/cuenta/cobros/CartelCobro";
import { SECCIONES } from "@/lib/negocio/textos";
import { api } from "@/lib/comun/cliente";
import { consultar, enCache } from "@/lib/comun/consulta";
import { useEnVivo } from "@/lib/comun/en-vivo";
import {
  DURACIONES,
  enlaceDeCobro,
  enlaceWhatsApp,
  etiquetaDeEstado,
  mensajeParaCompartir,
  montoDeCobro,
  paraRepetir,
  separarCobros,
  type Cobro,
  type CobroPropio,
  type Plantilla,
  type ResumenCobros as Resumen,
} from "@/lib/cobros/cobro";

const TONOS = { brand: "bg-brand/10 text-brandink", lime: "bg-lime/15 text-lime", neutro: "bg-ink/5 text-ink/60" } as const;

const enlace = (codigo: string) => enlaceDeCobro(window.location.origin, codigo);

export default function Cobrar() {
  const t = useT();
  const [creado, setCreado] = useState<Cobro | null>(null);
  const [lista, setLista] = useState<CobroPropio[] | null>(() => enCache<{ cobros: CobroPropio[] }>("/api/cobros")?.cobros ?? null);
  const [errorLista, setErrorLista] = useState("");
  // Lo escrito en el formulario: también lo llenan "Cobrar de nuevo" y el ejemplo.
  const [borrador, setBorrador] = useState<Plantilla>({ concepto: "", monto: "" });
  const [resumen, setResumen] = useState<Resumen | null>(() => enCache<{ resumen: Resumen }>("/api/cobros/resumen")?.resumen ?? null);

  const cargar = useCallback(async () => {
    // El resumen es un extra: si falla, la lista se ve igual.
    void consultar<{ resumen: Resumen }>("/api/cobros/resumen").then((r) => setResumen(r.resumen), () => {});
    await consultar<{ cobros: CobroPropio[] }>("/api/cobros").then(
      (r) => {
        setLista(r.cobros);
        setErrorLista("");
      },
      (e: Error) => setErrorLista(e.message),
    );
  }, []);
  useEnVivo(cargar);

  return (
    <>
      <Encabezado titulo={SECCIONES.cobrar.nombre} detalle={t(SECCIONES.cobrar.detalle)} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <section className="nb-card p-6 sm:p-8">
          {creado ? (
            <Compartir cobro={creado} onOtro={() => setCreado(null)} />
          ) : (
            <NuevoCobro
              borrador={borrador}
              onBorrador={setBorrador}
              plantillas={paraRepetir(lista ?? [])}
              onCreado={(c) => {
                setCreado(c);
                setBorrador({ concepto: "", monto: "" });
                void cargar();
              }}
            />
          )}
        </section>

        <div className="grid gap-6">
          <ResumenCobros resumen={resumen} />
          <section className="nb-card p-6 sm:p-8" aria-labelledby="tus-cobros">
            <h2 id="tus-cobros" className="font-display text-lg font-bold text-ink">{t("Tus cobros")}</h2>
            {errorLista && (
              <div className="mt-4">
                <Alerta tipo="error">{t(errorLista)}</Alerta>
              </div>
            )}
            {lista === null && !errorLista && (
              <div role="status">
                <Spinner className="mt-6 h-6 w-6 text-ink/40" />
                <span className="sr-only">{t("Cargando tus cobros")}</span>
              </div>
            )}
            {lista?.length === 0 && (
              <Vacio
                titulo="Cobra el almuerzo a tus compañeros"
                texto="Crea un cobro, compártelo por WhatsApp y cada uno paga desde su celular. Aquí verás quién ya te pagó."
                accion={{
                  txt: "Usar este ejemplo",
                  onClick: () => {
                    setCreado(null);
                    setBorrador({ ...EJEMPLO, concepto: t(EJEMPLO.concepto) });
                    // Después de que el formulario se vea con el ejemplo.
                    requestAnimationFrame(() => document.getElementById("concepto")?.focus());
                  },
                }}
              />
            )}
            {lista && lista.length > 0 && <ListaCobros lista={lista} onCambio={cargar} />}
          </section>
        </div>
      </div>
    </>
  );
}

/** El ejemplo del estado vacío: un cobro que cualquiera reconoce. */
const EJEMPLO: Plantilla = { concepto: "Almuerzo con compañeros", monto: "25" };

type PropsNuevo = { borrador: Plantilla; onBorrador: (b: Plantilla) => void; plantillas: Plantilla[]; onCreado: (c: Cobro) => void };

function NuevoCobro({ borrador, onBorrador, plantillas, onCreado }: PropsNuevo) {
  const t = useT();
  const { concepto, monto } = borrador;
  const setConcepto = (v: string) => onBorrador({ ...borrador, concepto: v });
  const setMonto = (v: string) => onBorrador({ ...borrador, monto: v });
  const [dias, setDias] = useState<number>(7);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setOcupado(true);
    try {
      const { cobro } = await api<{ cobro: Cobro }>("/api/cobros", { concepto, monto: monto.trim() || undefined, dias });
      onCreado(cobro);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form onSubmit={crear} className="space-y-5">
      <h2 className="font-display text-lg font-bold text-ink">{t("Nuevo cobro")}</h2>
      {plantillas.length > 0 && (
        <div role="group" aria-labelledby="cobrar-de-nuevo">
          <p id="cobrar-de-nuevo" className="mb-2 text-sm font-semibold text-ink/70">
            {t("Cobrar de nuevo")}
          </p>
          <div className="flex flex-wrap gap-2">
            {plantillas.map((p) => (
              <button
                key={`${p.concepto}|${p.monto}`}
                type="button"
                onClick={() => onBorrador(p)}
                className="min-h-10 max-w-full truncate rounded-full border border-line bg-white px-3 text-sm font-semibold text-ink hover:bg-cream"
              >
                {t(p.concepto)} · {p.monto ? `$ ${p.monto}` : t("Monto libre")}
              </button>
            ))}
          </div>
        </div>
      )}
      <Campo label={t("¿Por qué cobras?")} htmlFor="concepto" hint={t("Lo ve quien paga. Ej.: almuerzo del viernes")}>
        <input
          id="concepto"
          className={`${inputClase} min-h-12`}
          value={concepto}
          maxLength={140}
          onChange={(e) => setConcepto(e.target.value)}
          required
        />
      </Campo>
      <Campo label={t("Monto (opcional)")} htmlFor="monto-cobro" hint={t("Déjalo vacío para que quien paga elija cuánto.")}>
        <div className="flex items-center gap-2">
          <span className="font-bold text-ink/50" aria-hidden="true">
            $
          </span>
          <input
            id="monto-cobro"
            inputMode="decimal"
            autoComplete="off"
            className={`${inputClase} min-h-12 tabular-nums`}
            value={monto}
            onChange={(e) => setMonto(e.target.value.replace(/[^\d.,]/g, ""))}
            placeholder="0,00"
          />
        </div>
      </Campo>
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold text-ink">{t("Se puede pagar durante")}</legend>
        <div className="flex flex-wrap gap-2">
          {DURACIONES.map((d) => (
            <label
              key={d.dias}
              className={`flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand ${
                dias === d.dias ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:bg-cream"
              }`}
            >
              <input type="radio" name="dias" className="sr-only" checked={dias === d.dias} onChange={() => setDias(d.dias)} />
              {t(d.txt)}
            </label>
          ))}
        </div>
      </fieldset>
      {error && <Alerta tipo="error">{t(error)}</Alerta>}
      <Boton type="submit" className="min-h-12 w-full" disabled={ocupado || !concepto.trim()}>
        {ocupado && <Spinner />}{" "}{t("Crear cobro")}</Boton>
    </form>
  );
}

function Compartir({ cobro, onOtro }: { cobro: Cobro; onOtro: () => void }) {
  const t = useT();
  const idioma = useIdioma();
  const url = enlace(cobro.codigo);
  const mensaje = mensajeParaCompartir(cobro, url, idioma);
  const [compartido, setCompartido] = useState(false);
  const puedeCompartir = typeof navigator !== "undefined" && "share" in navigator;

  async function compartir() {
    try {
      await navigator.share({ title: cobro.concepto, text: mensaje });
      setCompartido(true);
    } catch {
      /* La persona cerró el menú: no pasa nada. */
    }
  }

  return (
    <div aria-live="polite">
      <h2 className="font-display text-lg font-bold text-ink">{t("Cobro listo")}</h2>
      <p className="mt-1 text-ink/70">
        {t(cobro.concepto)} · <strong className="text-ink">{t(montoDeCobro(cobro))}</strong>
      </p>
      <p className="mt-2 text-sm text-ink/60">{t("Muestra el QR para que lo escaneen con la cámara, o envía el enlace por WhatsApp. Te avisamos cuando te paguen.")}</p>
      <div className="mt-6 grid place-items-center rounded-2xl bg-cream p-6">
        <QRCodeSVG value={url} size={200} marginSize={2} title={t("QR para pagar “{0}”: {1}", { 0: t(cobro.concepto), 1: url })} className="rounded-xl bg-white" />
      </div>
      <p className="mt-4 break-all rounded-xl border border-line px-3 py-2 font-mono text-sm text-ink">{url}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <a
          href={enlaceWhatsApp(mensaje)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brandink px-4 text-sm font-semibold text-white hover:opacity-90"
        >
          {t("Enviar por WhatsApp")}
          <span className="sr-only"> ({t("se abre en otra pestaña")})</span>
        </a>
        <BotonCopiar texto={url} listo="Enlace copiado">Copiar enlace</BotonCopiar>
        {puedeCompartir && (
          <Boton type="button" variant="secondary" className="min-h-11" onClick={() => void compartir()}>
            {compartido ? t("Enlace compartido") : t("Compartir enlace")}
          </Boton>
        )}
        <Boton type="button" variant="secondary" className="min-h-11" onClick={() => window.print()}>
          {t("Imprimir QR")}
        </Boton>
      </div>
      <CartelCobro cobro={cobro} url={url} />
      <Boton type="button" variant="ghost" className="mt-6 min-h-11 px-0" onClick={onOtro}>{t("Crear otro cobro")}</Boton>
    </div>
  );
}

function ListaCobros({ lista, onCambio }: { lista: CobroPropio[]; onCambio: () => Promise<void> }) {
  const t = useT();
  const ahora = new Date();
  const { abiertos, anteriores } = separarCobros(lista, ahora);
  return (
    <div className="mt-4 space-y-6">
      {abiertos.length > 0 && <GrupoCobros titulo={t("Abiertos")} id="cobros-abiertos" lista={abiertos} ahora={ahora} onCambio={onCambio} />}
      {anteriores.length > 0 && <GrupoCobros titulo={t("Anteriores")} id="cobros-anteriores" lista={anteriores} ahora={ahora} onCambio={onCambio} />}
    </div>
  );
}

type PropsGrupo = { titulo: string; id: string; lista: CobroPropio[]; ahora: Date; onCambio: () => Promise<void> };

function GrupoCobros({ titulo, id, lista, ahora, onCambio }: PropsGrupo) {
  const t = useT();
  return (
    <div>
      <h3 id={id} className="text-sm font-semibold text-ink/70">
        {titulo} <span className="tabular-nums text-ink/50">({lista.length})</span>
      </h3>
      <ul aria-labelledby={id} className="divide-y divide-line">
        {lista.map((c) => {
          const etiqueta = etiquetaDeEstado(c, ahora);
          return (
            <li key={c.codigo} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink">{t(c.concepto)}</p>
                <p className="text-sm text-ink/60">
                  {t(montoDeCobro(c))}
                  {c.pagadoPor && <> · {t("pagó {0}", { 0: c.pagadoPor.nombre })}</>}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${TONOS[etiqueta.tono]}`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                  {t(etiqueta.txt)}
                </span>
                {etiqueta.tono === "brand" && <AccionesAbierto cobro={c} onCambio={onCambio} />}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function AccionesAbierto({ cobro, onCambio }: { cobro: CobroPropio; onCambio: () => Promise<void> }) {
  const t = useT();
  const [confirmar, setConfirmar] = useState(false);

  async function cancelar() {
    await api(`/api/cobros/${cobro.codigo}/cancelar`, {});
    await onCambio();
  }

  return (
    <span className="flex flex-wrap items-center gap-1">
      <BotonCopiar texto={enlace(cobro.codigo)} listo="Enlace copiado">Copiar enlace</BotonCopiar>
      <Boton type="button" variant="ghost" className="min-h-10 px-2" onClick={() => setConfirmar(true)}>
        {t("Cancelar")}
      </Boton>
      {confirmar && (
        <Confirmar
          titulo={t("¿Cancelar el cobro “{0}”?", { 0: t(cobro.concepto) })}
          texto={t("Quien tenga el enlace o el QR ya no podrá pagarlo. No se puede deshacer.")}
          confirmar={t("Sí, cancelar el cobro")}
          mantener={t("No, mantenerlo")}
          onConfirmar={cancelar}
          onCerrar={() => setConfirmar(false)}
        />
      )}
    </span>
  );
}
