// Familia en el navegador: la forma que devuelve la API (docs/api-familia.md
// del backend) y cómo se muestra.
import { restante } from "@/lib/comun/tiempo";
import { stroopsATexto } from "@/lib/pagos/montos";

export type MiembroFamilia = {
  id: string;
  nombre: string;
  handle: string | null;
  rol: "dueno" | "miembro";
  estado: "activo" | "invitado";
  desde: string;
  yo: boolean;
  /** Cuánto puede pedir al mes (stroops) y cuánto pidió este mes. Solo los ven quien administra y la propia persona. */
  limite?: string | null;
  usado?: string | null;
};
/** El plan de quien está en una familia (docs/negocio-precios.md del backend). */
export type PlanFamilia = { nombre: string; precioCentavos: number; enPiloto: boolean; cobroMensual: number };
export type Familia = {
  id: string;
  nombre: string;
  creada: string;
  soyDueno: boolean;
  maximo: number;
  miembros: MiembroFamilia[];
  plan?: PlanFamilia;
};
export type Invitacion = { familiaId: string; nombre: string; invitadoPor: { nombre: string; handle: string | null } | null; creada: string };
/** `sugerido`: nombre para la familia que se propone al crearla ("Familia Rojas"), si no hay familia. */
export type MiFamilia = { familia: Familia | null; invitaciones: Invitacion[]; sugerido?: string | null };

export type EstadoPedido = "abierto" | "pagado" | "rechazado" | "cancelado" | "vencido";
export type Pedido = {
  codigo: string;
  concepto: string;
  stroops: string;
  estado: EstadoPedido;
  vence: string;
  creado: string;
  de: { nombre: string; handle: string | null };
  para: { nombre: string; handle: string | null };
  /** Lo que dijo quien lo rechazó, si dijo algo. */
  motivo?: string | null;
};
export type MisPedidos = { recibidos: Pedido[]; enviados: Pedido[] };

/** Lugares que quedan: las invitaciones pendientes también ocupan uno. */
export const lugaresLibres = (f: Pick<Familia, "maximo" | "miembros">) => Math.max(0, f.maximo - f.miembros.length);

/** Quién es cada miembro, por partes (cada una se traduce sola). */
export function partesDeMiembro(m: MiembroFamilia): string[] {
  const partes = [m.handle ? `@${m.handle}` : null, m.rol === "dueno" ? "Administra la familia" : null, m.estado === "invitado" ? "Invitación enviada" : null];
  return partes.filter((p): p is string => Boolean(p));
}

/** Quién es cada miembro, en una línea. */
export const detalleDeMiembro = (m: MiembroFamilia) => partesDeMiembro(m).join(" · ");

/** Iniciales para el avatar: "Ana Rojas" → "AR". */
export function iniciales(nombre: string): string {
  const letras = nombre
    .replace(/^@/, "")
    .split(/[\s_]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "");
  return letras.join("") || "?";
}

export const montoDePedido = (p: Pick<Pedido, "stroops">) => `$ ${stroopsATexto(BigInt(p.stroops))}`;

/** Texto y color de la etiqueta de un pedido. */
export function etiquetaDePedido(p: Pick<Pedido, "estado" | "vence">, ahora: Date): { txt: string; tono: "brand" | "lime" | "neutro" | "coral" } {
  switch (p.estado) {
    case "pagado":
      return { txt: "Pagado", tono: "lime" };
    case "rechazado":
      return { txt: "Rechazado", tono: "coral" };
    case "cancelado":
      return { txt: "Cancelado", tono: "neutro" };
    case "vencido":
      return { txt: "Vencido", tono: "neutro" };
    default: {
      const falta = restante(new Date(p.vence).getTime() - ahora.getTime());
      return falta ? { txt: `Esperando · vence en ${falta}`, tono: "brand" } : { txt: "Vencido", tono: "neutro" };
    }
  }
}

/** Pedidos que me hicieron y siguen por pagar. */
export const porPagar = (lista: Pedido[], ahora: Date) =>
  lista.filter((p) => p.estado === "abierto" && new Date(p.vence).getTime() > ahora.getTime());

/** Miembros activos a los que puedo pedir dinero (todos menos yo). */
export const aQuienPedir = (f: Familia | null) => (f ? f.miembros.filter((m) => m.estado === "activo" && !m.yo && m.handle) : []);

/** Qué pasa si salgo: quien administra y tiene a otros debe pasar la administración antes. */
export function alSalir(f: Pick<Familia, "soyDueno" | "miembros">): { debePasar: boolean; texto: string } {
  if (!f.soyDueno) return { debePasar: false, texto: "Dejarás de ver a tu familia y sus pedidos. Puedes volver si te invitan otra vez." };
  if (f.miembros.some((m) => !m.yo && m.estado === "activo")) {
    return { debePasar: true, texto: "Antes de salir, elige quién va a administrar la familia." };
  }
  return { debePasar: false, texto: "Eres la única persona: al salir, la familia se borra." };
}

/** A quién puede pasarle la administración quien la tiene: miembros que ya aceptaron. */
export const aQuienPasar = (f: Pick<Familia, "soyDueno" | "miembros">) =>
  f.soyDueno ? f.miembros.filter((m) => !m.yo && m.estado === "activo") : [];

/** Hasta cuántas letras acepta el motivo de un rechazo (igual que la API). */
export const MAXIMO_MOTIVO = 140;
/** Motivos que se ofrecen con un toque al rechazar un pedido. */
export const MOTIVOS_SUGERIDOS = ["Ya te lo pasé en efectivo", "Ahora no puedo", "Hablemos primero"] as const;

/** El motivo que se manda: sin espacios de más, o nada si quedó vacío. */
export function motivoParaEnviar(texto: string): string | undefined {
  const limpio = texto.trim().slice(0, MAXIMO_MOTIVO);
  return limpio || undefined;
}

/** Segunda línea de un pedido que hice: a quién, y el motivo si me lo rechazaron. */
export function detalleDePedidoHecho(p: Pick<Pedido, "para" | "estado" | "motivo">): string {
  const a = `A ${p.para.nombre}`;
  return p.estado === "rechazado" && p.motivo ? `${a} · “${p.motivo}”` : a;
}

/** Lo pedido este mes frente al límite, o null si no tiene límite. */
export function usoDelLimite(m: Pick<MiembroFamilia, "limite" | "usado">): { texto: string; porcentaje: number; agotado: boolean } | null {
  if (!m.limite) return null;
  const limite = BigInt(m.limite);
  const usado = BigInt(m.usado ?? "0");
  const porcentaje = limite > 0n ? Math.min(100, Number((usado * 100n) / limite)) : 100;
  return {
    texto: `$ ${stroopsATexto(usado)} de $ ${stroopsATexto(limite)} este mes`,
    porcentaje,
    agotado: usado >= limite,
  };
}

const usd = (centavos: number) => `US$ ${(centavos / 100).toFixed(2).replace(".", ",")}`;

/** Precio del plan en palabras: gratis en el piloto, y cuánto costará después. */
export function textoDelPlan(plan: PlanFamilia, personas: number): { precio: string; detalle: string } {
  const detalle = `Después, ${usd(plan.precioCentavos)} al mes para toda la familia, hasta ${personas} personas.`;
  if (plan.enPiloto) return { precio: "Gratis durante el piloto", detalle };
  return { precio: `${usd(plan.cobroMensual)} al mes`, detalle: `Para toda la familia, hasta ${personas} personas.` };
}

/**
 * El plan para quien todavía no tiene familia (la API lo manda recién al
 * crearla). Igual que PLAN_FAMILIA en lib/negocio/planes.ts del backend.
 */
export const PLAN_INICIAL: PlanFamilia = { nombre: "Familia", precioCentavos: 299, enPiloto: true, cobroMensual: 0 };
export const PERSONAS_POR_FAMILIA = 5;

/** Lo que trae el plan Familia, para mostrarlo junto al precio. */
export const BENEFICIOS_FAMILIA = [
  "Envíos gratis e instantáneos entre la familia",
  "Pedir dinero con un toque, y límites por persona",
  "Cambio a bolivianos al 0,6% en vez de 1%, cuando esté disponible",
  "Un familiar puede ser tu garante en Crédito",
] as const;

/** Resumen del mes de la familia (GET /api/familia/resumen): solo entre sus miembros. */
export type ResumenFamilia = { mes: string; envios: number; movido: string; pedidos: number; pagados: number; rechazados: number };

/** Las cifras del resumen en palabras; un mes sin movimiento no tiene ninguna. */
export function cifrasDelResumen(r: ResumenFamilia): { valor: string; etiqueta: string }[] {
  const cifras: { valor: string; etiqueta: string }[] = [];
  if (r.envios > 0) {
    cifras.push({ valor: `$ ${stroopsATexto(BigInt(r.movido))}`, etiqueta: `enviados entre ustedes en ${r.envios} ${r.envios === 1 ? "envío" : "envíos"}` });
  }
  if (r.pedidos > 0) cifras.push({ valor: String(r.pagados), etiqueta: r.pedidos === 1 ? "pagado de 1 pedido" : `pagados de ${r.pedidos} pedidos` });
  if (r.rechazados > 0) cifras.push({ valor: String(r.rechazados), etiqueta: "pedidos rechazados" });
  return cifras;
}

/** Enlace a Enviar con la persona ya elegida; null si no se le puede enviar desde aquí. */
export const enlaceParaEnviar = (m: Pick<MiembroFamilia, "yo" | "estado" | "handle">) =>
  !m.yo && m.estado === "activo" && m.handle ? `/app/enviar?a=${encodeURIComponent(m.handle)}` : null;

/** Sugerencias para invitar, sin quienes ya están en la familia o ya fueron invitados. */
export function paraInvitar<C extends { handle: string }>(sugerencias: C[], f: Pick<Familia, "miembros">): C[] {
  const ya = new Set(f.miembros.map((m) => m.handle).filter(Boolean));
  return sugerencias.filter((s) => !ya.has(s.handle));
}

/** Lo que ve la familia de cada miembro y lo que no (igual que la API y sus permisos). */
export const PRIVACIDAD_FAMILIA = {
  ven: [
    "Tu nombre y tu @usuario",
    "Quién administra y desde cuándo estás",
    "Los pedidos de dinero entre ustedes",
    "Cuánto se enviaron entre ustedes en el mes, en total",
  ],
  noVen: [
    "Tu saldo y tus movimientos",
    "Lo que envías o recibes de personas fuera de la familia",
    "Tu correo y tu cuenta",
    "Tu límite: solo lo ven tú y quien administra",
  ],
} as const;

/** Si tengo límite para pedir: cuánto me queda este mes, en una línea. */
export function loQueMeQueda(f: Pick<Familia, "miembros">): string | null {
  const yo = f.miembros.find((m) => m.yo);
  if (!yo?.limite) return null;
  const limite = BigInt(yo.limite);
  const queda = limite - BigInt(yo.usado ?? "0");
  if (queda <= 0n) return `Ya usaste tu límite de $ ${stroopsATexto(limite)} de este mes. Se renueva el 1 del mes que viene.`;
  return `Este mes te quedan $ ${stroopsATexto(queda)} para pedir, de tu límite de $ ${stroopsATexto(limite)}.`;
}
