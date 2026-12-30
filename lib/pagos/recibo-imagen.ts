// El recibo de un envío como imagen (PNG) para compartir en WhatsApp: lo mismo
// que se ve en pantalla, sin enlaces ni datos de la red.
import { dinero } from "@/lib/pagos/montos";
import type { ReciboEnvio } from "@/lib/pagos/enviar";

export type ContenidoDeImagen = { titulo: string; monto: string; filas: [string, string][]; pie: string };

const persona = (p: ReciboEnvio["de"]) => (p.handle ? `${p.nombre} · @${p.handle}` : p.nombre);

export function contenidoDeImagen(r: ReciboEnvio, fecha: string, t: (texto: string) => string): ContenidoDeImagen {
  const enviado = r.rol === "enviado";
  const filas: [string, string][] = [[t(enviado ? "Para" : "De"), persona(enviado ? r.para : r.de)]];
  if (r.nota) filas.push([t("Nota"), r.nota]);
  filas.push([t("Fecha"), fecha], [t("Código"), r.codigo]);
  return { titulo: t(enviado ? "Enviaste" : "Recibiste"), monto: dinero(r.stroops), filas, pie: t("Hecho con PrimerPaso") };
}

export const nombreDeArchivo = (r: Pick<ReciboEnvio, "codigo">) => `recibo-${r.codigo}.png`;

// Colores de la marca (app/globals.css), en claro: la imagen se ve igual en cualquier chat.
const COLOR = { fondo: "#f0f2fc", tarjeta: "#ffffff", tinta: "#0a1030", suave: "#5b6283", linea: "#dde2f5", marca: "#2449f0", ok: "#4fb87a" };
const ANCHO = 1080;
const ALTO = 1350;

/** Corta un texto largo con "…" para que entre en el ancho. */
function cortar(ctx: CanvasRenderingContext2D, texto: string, ancho: number): string {
  if (ctx.measureText(texto).width <= ancho) return texto;
  let s = texto;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > ancho) s = s.slice(0, -1);
  return `${s.trimEnd()}…`;
}

/** Dibuja el recibo en un canvas de 1080 × 1350 (el formato vertical de los chats). */
export function dibujarRecibo(canvas: HTMLCanvasElement, c: ContenidoDeImagen, fuente = "system-ui, sans-serif"): void {
  canvas.width = ANCHO;
  canvas.height = ALTO;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo dibujar el recibo");

  ctx.fillStyle = COLOR.fondo;
  ctx.fillRect(0, 0, ANCHO, ALTO);
  ctx.fillStyle = COLOR.tarjeta;
  ctx.beginPath();
  ctx.roundRect(80, 120, ANCHO - 160, ALTO - 300, 48);
  ctx.fill();

  // Visto verde, título y monto.
  ctx.fillStyle = COLOR.ok;
  ctx.beginPath();
  ctx.arc(ANCHO / 2, 260, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLOR.tarjeta;
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(ANCHO / 2 - 24, 262);
  ctx.lineTo(ANCHO / 2 - 6, 280);
  ctx.lineTo(ANCHO / 2 + 26, 244);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = COLOR.suave;
  ctx.font = `500 44px ${fuente}`;
  ctx.fillText(c.titulo, ANCHO / 2, 400);
  ctx.fillStyle = COLOR.tinta;
  ctx.font = `700 120px ${fuente}`;
  ctx.fillText(cortar(ctx, c.monto, ANCHO - 240), ANCHO / 2, 530);

  // Filas: etiqueta a la izquierda, valor a la derecha.
  const x0 = 150;
  const x1 = ANCHO - 150;
  let y = 640;
  for (const [etiqueta, valor] of c.filas) {
    ctx.strokeStyle = COLOR.linea;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, y - 60);
    ctx.lineTo(x1, y - 60);
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = COLOR.suave;
    ctx.font = `400 38px ${fuente}`;
    ctx.fillText(etiqueta, x0, y);
    const anchoEtiqueta = ctx.measureText(etiqueta).width;
    ctx.textAlign = "right";
    ctx.fillStyle = COLOR.tinta;
    ctx.font = `600 38px ${fuente}`;
    ctx.fillText(cortar(ctx, valor, x1 - x0 - anchoEtiqueta - 40), x1, y);
    y += 120;
  }

  ctx.textAlign = "center";
  ctx.fillStyle = COLOR.marca;
  ctx.font = `700 40px ${fuente}`;
  ctx.fillText(c.pie, ANCHO / 2, ALTO - 90);
}

/** El recibo como archivo PNG, listo para navigator.share. */
export async function reciboComoArchivo(c: ContenidoDeImagen, nombre: string, fuente?: string): Promise<File> {
  const canvas = document.createElement("canvas");
  dibujarRecibo(canvas, c, fuente);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/png"));
  if (!blob) throw new Error("No se pudo crear la imagen del recibo");
  return new File([blob], nombre, { type: "image/png" });
}
