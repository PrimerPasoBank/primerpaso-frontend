"use client";
// Cobrar: crear un cobro y compartir su enlace o QR; a la derecha, los cobros
// propios, que pasan a "Pagado" solos en cuanto alguien paga.
import { useCallback, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Alerta, Boton, Campo, inputClase, Spinner } from "@/components/comun/ui";
import { BotonCopiar, Encabezado, Vacio } from "@/components/cuenta/piezas";
import { SECCIONES } from "@/lib/negocio/textos";
import { api } from "@/lib/comun/cliente";
import { consultar, enCache } from "@/lib/comun/consulta";
import { useEnVivo } from "@/lib/comun/en-vivo";
import {
  DURACIONES,
  enlaceDeCobro,
  etiquetaDeEstado,
  mensajeParaCompartir,
  montoDeCobro,
  type Cobro,
  type CobroPropio,
} from "@/lib/cobros/cobro";

const TONOS = { brand: "bg-brand/10 text-brandink", lime: "bg-lime/15 text-lime", neutro: "bg-ink/5 text-ink/60" } as const;

const enlace = (codigo: string) => enlaceDeCobro(window.location.origin, codigo);

export default function Cobrar({ perfilId }: { perfilId: string }) {
  const [creado, setCreado] = useState<Cobro | null>(null);
  const [lista, setLista] = useState<CobroPropio[] | null>(() => enCache<{ cobros: CobroPropio[] }>("/api/cobros")?.cobros ?? null);
  const [errorLista, setErrorLista] = useState("");

  const cargar = useCallback(
    () =>
      consultar<{ cobros: CobroPropio[] }>("/api/cobros").then(
        (r) => {
          setLista(r.cobros);
          setErrorLista("");
        },
        (e: Error) => setErrorLista(e.message),
      ),
    [],
  );
  useEnVivo(perfilId, ["payment_requests"], cargar);

  return (
    <>
      <Encabezado titulo={SECCIONES.cobrar.nombre} detalle={SECCIONES.cobrar.detalle} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <section className="nb-card p-6 sm:p-8">
          {creado ? (
            <Compartir cobro={creado} onOtro={() => setCreado(null)} />
          ) : (
            <NuevoCobro
              onCreado={(c) => {
                setCreado(c);
                void cargar();
              }}
            />
          )}
        </section>

        <section className="nb-card p-6 sm:p-8" aria-labelledby="tus-cobros">
          <h2 id="tus-cobros" className="font-display text-lg font-bold text-ink">
            Tus cobros
          </h2>
          {errorLista && (
            <div className="mt-4">
              <Alerta tipo="error">{errorLista}</Alerta>
            </div>
          )}
          {lista === null && !errorLista && (
            <div role="status">
              <Spinner className="mt-6 h-6 w-6 text-ink/40" />
              <span className="sr-only">Cargando tus cobros</span>
            </div>
          )}
          {lista?.length === 0 && (
            <Vacio titulo="Todavía no creaste cobros" texto="Crea uno con el formulario y comparte el link o el QR. Aquí verás si ya te pagaron." />
          )}
          {lista && lista.length > 0 && <ListaCobros lista={lista} onCambio={cargar} />}
        </section>
      </div>
    </>
  );
}

function NuevoCobro({ onCreado }: { onCreado: (c: Cobro) => void }) {
  const [concepto, setConcepto] = useState("");
  const [monto, setMonto] = useState("");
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
      <h2 className="font-display text-lg font-bold text-ink">Nuevo cobro</h2>
      <Campo label="¿Por qué cobras?" htmlFor="concepto" hint="Lo ve quien paga. Ej.: almuerzo del viernes">
        <input
          id="concepto"
          className={`${inputClase} min-h-12`}
          value={concepto}
          maxLength={140}
          onChange={(e) => setConcepto(e.target.value)}
          required
        />
      </Campo>
      <Campo label="Monto (opcional)" htmlFor="monto-cobro" hint="Déjalo vacío para que quien paga elija cuánto.">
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
        <legend className="mb-1.5 text-sm font-semibold text-ink">Se puede pagar durante</legend>
        <div className="flex flex-wrap gap-2">
          {DURACIONES.map((d) => (
            <label
              key={d.dias}
              className={`flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand ${
                dias === d.dias ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:bg-cream"
              }`}
            >
              <input type="radio" name="dias" className="sr-only" checked={dias === d.dias} onChange={() => setDias(d.dias)} />
              {d.txt}
            </label>
          ))}
        </div>
      </fieldset>
      {error && <Alerta tipo="error">{error}</Alerta>}
      <Boton type="submit" className="min-h-12 w-full" disabled={ocupado || !concepto.trim()}>
        {ocupado && <Spinner />} Crear cobro
      </Boton>
    </form>
  );
}

function Compartir({ cobro, onOtro }: { cobro: Cobro; onOtro: () => void }) {
  const url = enlace(cobro.codigo);
  const [compartido, setCompartido] = useState(false);
  const puedeCompartir = typeof navigator !== "undefined" && "share" in navigator;

  async function compartir() {
    try {
      await navigator.share({ title: cobro.concepto, text: mensajeParaCompartir(cobro, url) });
      setCompartido(true);
    } catch {
      /* La persona cerró el menú: no pasa nada. */
    }
  }

  return (
    <div aria-live="polite">
      <h2 className="font-display text-lg font-bold text-ink">Cobro listo</h2>
      <p className="mt-1 text-ink/70">
        {cobro.concepto} · <strong className="text-ink">{montoDeCobro(cobro)}</strong>
      </p>
      <p className="mt-2 text-sm text-ink/60">
        Muestra el QR para que lo escaneen con la cámara, o envía el enlace por WhatsApp. Te avisamos cuando te paguen.
      </p>
      <div className="mt-6 grid place-items-center rounded-2xl bg-cream p-6">
        <QRCodeSVG value={url} size={200} marginSize={2} title={`QR para pagar: ${cobro.concepto}`} className="rounded-xl bg-white" />
      </div>
      <p className="mt-4 break-all rounded-xl border border-line px-3 py-2 font-mono text-sm text-ink">{url}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <BotonCopiar texto={url}>Copiar enlace</BotonCopiar>
        {puedeCompartir && (
          <Boton type="button" variant="secondary" className="min-h-11" onClick={() => void compartir()}>
            {compartido ? "Enlace compartido" : "Compartir enlace"}
          </Boton>
        )}
      </div>
      <Boton type="button" variant="ghost" className="mt-6 min-h-11 px-0" onClick={onOtro}>
        Crear otro cobro
      </Boton>
    </div>
  );
}

function ListaCobros({ lista, onCambio }: { lista: CobroPropio[]; onCambio: () => Promise<void> }) {
  const ahora = new Date();
  return (
    <ul className="mt-4 divide-y divide-line">
      {lista.map((c) => {
        const etiqueta = etiquetaDeEstado(c, ahora);
        return (
          <li key={c.codigo} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
            <div className="min-w-0">
              <p className="truncate font-semibold text-ink">{c.concepto}</p>
              <p className="text-sm text-ink/60">
                {montoDeCobro(c)}
                {c.pagadoPor && ` · pagó ${c.pagadoPor.nombre}`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${TONOS[etiqueta.tono]}`}>{etiqueta.txt}</span>
              {etiqueta.tono === "brand" && <AccionesAbierto codigo={c.codigo} onCambio={onCambio} />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function AccionesAbierto({ codigo, onCambio }: { codigo: string; onCambio: () => Promise<void> }) {
  const [confirmar, setConfirmar] = useState(false);
  const [error, setError] = useState("");

  async function cancelar() {
    setError("");
    try {
      await api(`/api/cobros/${codigo}/cancelar`, {});
      await onCambio();
    } catch (e) {
      setError((e as Error).message);
      setConfirmar(false);
    }
  }

  if (confirmar) {
    return (
      <span className="flex items-center gap-1">
        <Boton type="button" variant="coral" className="min-h-10 px-3" onClick={() => void cancelar()}>
          Sí, cancelar
        </Boton>
        <Boton type="button" variant="ghost" className="min-h-10 px-2" onClick={() => setConfirmar(false)}>
          No
        </Boton>
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1">
      <BotonCopiar texto={enlace(codigo)}>Copiar enlace</BotonCopiar>
      <Boton type="button" variant="ghost" className="min-h-10 px-2" onClick={() => setConfirmar(true)}>
        Cancelar
      </Boton>
      {error && (
        <span role="alert" className="text-xs font-semibold text-coral">
          {error}
        </span>
      )}
    </span>
  );
}
