"use client";
// Recibir: un QR grande que abre Enviar con tu @usuario (y el monto, si lo
// pones), tu usuario para dictarlo, el enlace para compartir y el QR como
// imagen. Abajo, cómo recibir desde otra app.
import { useRef, useState, useSyncExternalStore } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Boton } from "@/components/comun/ui";
import { BotonCopiar, Encabezado } from "@/components/cuenta/piezas";
import { SECCIONES } from "@/lib/negocio/textos";
import { useT } from "@/lib/idioma/idioma";
import { copiar } from "@/lib/comun/cliente";
import { limpiarMonto } from "@/lib/pagos/enviar";
import { archivoQr, enlaceParaRecibir, mensajeParaRecibir } from "@/lib/pagos/recibir";

const sinSuscripcion = () => () => {};
/** El origen de la web: en el servidor no se conoce, así que el QR se dibuja en el navegador. */
const useOrigen = () => useSyncExternalStore(sinSuscripcion, () => window.location.origin, () => "");

export default function Recibir({ handle, direccion }: { handle: string; direccion: string }) {
  const t = useT();
  const origen = useOrigen();
  const [monto, setMonto] = useState("");
  const [aviso, setAviso] = useState("");
  const lienzo = useRef<HTMLCanvasElement>(null);
  const enlace = origen ? enlaceParaRecibir(origen, handle, monto) : "";

  async function compartir() {
    const texto = t(mensajeParaRecibir(handle, enlace, monto));
    try {
      if ("share" in navigator) return void (await navigator.share({ title: t("Envíame a @{0}", { 0: handle }), text: texto }));
      setAviso((await copiar(texto)) ? t("Enlace copiado") : t("No se pudo copiar"));
    } catch {
      // Cerró el menú de compartir.
    }
  }

  function descargar() {
    const c = lienzo.current;
    if (!c) return;
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = archivoQr(handle, monto);
    a.click();
    setAviso(t("QR descargado"));
  }

  return (
    <>
      <Encabezado titulo={SECCIONES.recibir.nombre} detalle={t(SECCIONES.recibir.detalle)} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section aria-labelledby="qr-titulo" className="nb-card flex min-w-0 flex-col items-center p-6 text-center sm:p-8">
          <h2 id="qr-titulo" className="font-display text-lg font-bold text-ink">
            {t("Muestra tu QR")}
          </h2>
          <p className="mt-1 text-sm text-ink/60">{t("Quien te paga lo escanea con la cámara y llega directo a enviarte.")}</p>
          <div className="mt-6 grid aspect-square w-full max-w-64 grid-cols-1 place-items-center rounded-3xl bg-white p-3 ring-1 ring-line">
            {enlace ? (
              <QRCodeCanvas
                ref={lienzo}
                value={enlace}
                size={480}
                marginSize={2}
                title={t("QR para enviarle a @{0}", { 0: handle })}
                style={{ width: "100%", height: "100%" }}
              />
            ) : (
              <span className="h-full w-full animate-pulse rounded-2xl bg-cream" aria-hidden="true" />
            )}
          </div>
          <p className="mt-5 break-all font-display text-3xl font-bold text-ink">@{handle}</p>

          <div className="mt-6 w-full max-w-xs text-left">
            <label htmlFor="monto-qr" className="block text-sm font-semibold text-ink">
              {t("Monto")} <span className="font-normal text-ink/60">{t("(opcional)")}</span>
            </label>
            <div className="mt-2 flex items-center gap-2 rounded-2xl border border-line bg-white px-4 focus-within:border-brand">
              <span className="text-ink/60" aria-hidden="true">
                $
              </span>
              <input
                id="monto-qr"
                inputMode="decimal"
                autoComplete="off"
                placeholder={t("Lo elige quien paga")}
                value={monto}
                onChange={(e) => setMonto(limpiarMonto(e.target.value))}
                className="min-h-12 w-full min-w-0 bg-transparent tabular-nums text-ink outline-none"
              />
            </div>
          </div>

          <div className="mt-6 grid w-full max-w-xs gap-2">
            <Boton className="min-h-12" onClick={() => void compartir()} disabled={!enlace}>
              {t("Compartir enlace")}
            </Boton>
            <Boton variant="secondary" className="min-h-12" onClick={descargar} disabled={!enlace}>
              {t("Descargar QR")}
            </Boton>
            <BotonCopiar texto={`@${handle}`}>{t("Copiar mi usuario")}</BotonCopiar>
          </div>
          <p aria-live="polite" className="mt-2 min-h-5 text-sm text-ink/60">
            {aviso}
          </p>
        </section>

        <section className="nb-card min-w-0 p-6 sm:p-8">
          <h2 className="font-display text-lg font-bold text-ink">{t("Desde otra app")}</h2>
          <p className="mt-1 text-sm text-ink/70">
            {t("En la otra app, elige la moneda")} <strong>USDC</strong> {t("y la red")} <strong>Stellar</strong>
            {t(": así se llaman allí los dólares que recibes aquí. Con otra moneda o red, el dinero se puede perder.")}
          </p>
          <p className="mt-6 break-all rounded-xl bg-cream p-4 font-mono text-sm text-ink">{direccion}</p>
          <div className="mt-4 flex">
            <BotonCopiar texto={direccion}>{t("Copiar mi dirección")}</BotonCopiar>
          </div>
        </section>
      </div>
    </>
  );
}
