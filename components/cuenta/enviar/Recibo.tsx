"use client";
// Después de enviar: el recibo (monto, a quién, fecha y código), compartirlo
// como imagen (o como texto si el teléfono no comparte archivos)
// y volver a enviarle a la misma persona. Si la red tarda, se explica qué
// pasa y se sigue preguntando sin que la persona repita el envío.
import { useEffect, useState } from "react";
import { Boton, Spinner } from "@/components/comun/ui";
import { Accion, Avatar } from "@/components/cuenta/piezas";
import { api, copiar } from "@/lib/comun/cliente";
import { fechaCompleta } from "@/lib/comun/tiempo";
import { dinero } from "@/lib/pagos/montos";
import { textoDeRecibo, type ReciboEnvio } from "@/lib/pagos/enviar";
import { contenidoDeImagen, nombreDeArchivo, reciboComoArchivo } from "@/lib/pagos/recibo-imagen";
import type { Envio } from "@/lib/pagos/pagar";
import type { Contacto } from "@/components/cuenta/enviar/ElegirPersona";
import { useT } from "@/lib/idioma/idioma";

/** El recibo del servidor; si no responde, se arma con lo que ya se sabe. */
function useRecibo(envio: Envio) {
  const [recibo, setRecibo] = useState<ReciboEnvio | null>(null);
  useEffect(() => {
    if (envio.estado !== "confirmed") return;
    api<{ recibo: ReciboEnvio }>(`/api/pagos/${envio.id}/recibo`).then(
      (r) => setRecibo(r.recibo),
      () => {},
    );
  }, [envio.id, envio.estado]);
  return recibo;
}

function imagenDelRecibo(recibo: ReciboEnvio, t: (x: string) => string): Promise<File> {
  const fuente = getComputedStyle(document.body).fontFamily || undefined;
  return reciboComoArchivo(contenidoDeImagen(recibo, fechaCompleta(recibo.fecha), t), nombreDeArchivo(recibo), fuente);
}

function Compartir({ recibo }: { recibo: ReciboEnvio }) {
  const t = useT();
  const [hecho, setHecho] = useState("");
  async function compartir() {
    // Cada línea del recibo es una frase con huecos: se traduce por separado.
    const texto = textoDeRecibo(recibo, fechaCompleta(recibo.fecha))
      .split("\n")
      .map((linea) => t(linea))
      .join("\n");
    const titulo = t("Recibo {0}", { 0: recibo.codigo });
    try {
      if (typeof navigator !== "undefined" && "share" in navigator) {
        // Con imagen si el teléfono puede compartir archivos; si no, solo el texto.
        const imagen = await imagenDelRecibo(recibo, t).catch(() => null);
        if (imagen && navigator.canShare?.({ files: [imagen] })) {
          await navigator.share({ title: titulo, text: texto, files: [imagen] });
        } else {
          await navigator.share({ title: titulo, text: texto });
        }
        return;
      }
      setHecho(t((await copiar(texto)) ? "Recibo copiado" : "No se pudo copiar"));
    } catch {
      // La persona cerró el menú de compartir: no es un error.
    }
  }
  return (
    <>
      <Boton variant="secondary" className="min-h-12 w-full" onClick={() => void compartir()}>
        {t("Compartir recibo")}
      </Boton>
      <p aria-live="polite" className="text-center text-sm text-ink/60">
        {hecho}
      </p>
    </>
  );
}

type Props = { envio: Envio; para: Contacto; stroops: bigint; nota: string; onDeNuevo: () => void; onReintentar: () => void };

export default function Recibo({ envio, para, stroops, nota, onDeNuevo, onReintentar }: Props) {
  const t = useT();
  const recibo = useRecibo(envio);

  if (envio.estado === "failed") {
    return (
      <section className="pt-6 text-center" aria-live="polite">
        <h1 className="text-2xl font-bold text-ink">{t("El envío no salió")}</h1>
        <p className="mt-2 text-ink/70">{t("Tu dinero sigue en tu cuenta. Puedes intentarlo de nuevo.")}</p>
        <Boton className="mt-6 min-h-12 w-full" onClick={onReintentar}>
          {t("Intentar de nuevo")}
        </Boton>
        <div className="mt-3 flex">
          <Accion href="/app" secundaria>
            {t("Volver al inicio")}
          </Accion>
        </div>
      </section>
    );
  }

  if (envio.estado === "pending") {
    return (
      <section className="pt-6 text-center" aria-live="polite">
        <Spinner className="mx-auto h-12 w-12 text-brandink" />
        <h1 className="mt-5 text-2xl font-bold text-ink">{t("Tu envío está en camino")}</h1>
        <p className="mt-2 text-ink/70">
          {t("{0} para {1}. Casi siempre llega en segundos; si la red está ocupada puede tardar hasta un minuto.", { 0: dinero(stroops), 1: para.nombre })}
        </p>
        <p className="mt-2 text-sm text-ink/60">{t("No lo repitas. Puedes salir de esta pantalla: lo verás en Movimientos cuando llegue.")}</p>
        <div className="mt-6 flex">
          <Accion href="/app/movimientos" secundaria>
            {t("Ir a Movimientos")}
          </Accion>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="recibo-titulo" className="space-y-6">
      <div className="flex flex-col items-center pt-2 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-lime/15 text-lime" aria-hidden="true">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M5 12l5 5 9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h1 id="recibo-titulo" className="mt-4 font-display text-3xl font-bold text-ink">
          {t("Enviaste {0}", { 0: dinero(stroops) })}
        </h1>
      </div>

      <dl className="nb-card divide-y divide-line px-5">
        <div className="flex items-center justify-between gap-4 py-4">
          <dt className="text-ink/60">{t("Para")}</dt>
          <dd className="flex min-w-0 items-center gap-3 text-right">
            <span className="min-w-0">
              <strong className="block truncate text-ink">{para.nombre}</strong>
              <span className="text-sm text-ink/60">@{para.handle}</span>
            </span>
            <Avatar nombre={para.nombre} />
          </dd>
        </div>
        {nota.trim() && (
          <div className="flex justify-between gap-4 py-4">
            <dt className="text-ink/60">{t("Nota")}</dt>
            <dd className="min-w-0 break-words text-right font-semibold text-ink">{nota.trim()}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4 py-4">
          <dt className="text-ink/60">{t("Fecha")}</dt>
          <dd className="font-semibold text-ink">{recibo ? fechaCompleta(recibo.fecha) : t("Ahora")}</dd>
        </div>
        <div className="flex justify-between gap-4 py-4">
          <dt className="text-ink/60">{t("Código")}</dt>
          <dd className="font-semibold tabular-nums text-ink">{recibo?.codigo ?? "…"}</dd>
        </div>
      </dl>

      <div className="space-y-3">
        {recibo && <Compartir recibo={recibo} />}
        <Boton className="min-h-12 w-full" onClick={onDeNuevo}>
          {t("Enviar de nuevo a {0}", { 0: para.nombre.split(" ")[0] })}
        </Boton>
        {(recibo?.link ?? envio.link) && (
          <a
            href={recibo?.link ?? envio.link}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-11 items-center justify-center text-sm font-semibold text-brandink underline underline-offset-2"
          >
            {t("Ver comprobante en la red")}
          </a>
        )}
        <div className="flex">
          <Accion href="/app" secundaria>
            {t("Volver al inicio")}
          </Accion>
        </div>
      </div>
    </section>
  );
}
