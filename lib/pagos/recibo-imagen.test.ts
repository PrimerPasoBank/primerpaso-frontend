import { describe, expect, it } from "vitest";
import { contenidoDeImagen, nombreDeArchivo } from "@/lib/pagos/recibo-imagen";
import type { ReciboEnvio } from "@/lib/pagos/enviar";

const base: ReciboEnvio = {
  codigo: "PP-7K2M9Q",
  rol: "enviado",
  estado: "confirmed",
  stroops: "255000000",
  costoStroops: "0",
  nota: "Almuerzo",
  fecha: "2026-12-30T15:00:00Z",
  de: { nombre: "Carlos Mamani", handle: "carlos" },
  para: { nombre: "Ana Rojas", handle: "ana" },
  link: "https://stellar.expert/explorer/testnet/tx/abc",
} as ReciboEnvio;
const fecha = "30 de diciembre de 2026, 11:00";
const yo = (x: string) => x;

describe("recibo como imagen", () => {
  it("dice cuánto, a quién, la nota, la fecha y el código; sin enlaces ni datos de la red", () => {
    const c = contenidoDeImagen(base, fecha, yo);
    expect(c.titulo).toBe("Enviaste");
    expect(c.monto).toBe("$ 25,50");
    expect(c.filas).toEqual([
      ["Para", "Ana Rojas · @ana"],
      ["Nota", "Almuerzo"],
      ["Fecha", fecha],
      ["Código", "PP-7K2M9Q"],
    ]);
    expect(JSON.stringify(c)).not.toMatch(/stellar|http/i);
  });

  it("un recibo recibido dice de quién, y sin nota no hay fila de nota", () => {
    const c = contenidoDeImagen({ ...base, rol: "recibido", nota: null, de: { nombre: "Luis Paz", handle: null } }, fecha, yo);
    expect(c.titulo).toBe("Recibiste");
    expect(c.filas[0]).toEqual(["De", "Luis Paz"]);
    expect(c.filas.map(([e]) => e)).toEqual(["De", "Fecha", "Código"]);
  });

  it("los textos pasan por el traductor", () => {
    const c = contenidoDeImagen(base, fecha, (x) => `[${x}]`);
    expect(c.titulo).toBe("[Enviaste]");
    expect(c.filas[0][0]).toBe("[Para]");
    expect(c.pie).toBe("[Hecho con PrimerPaso]");
  });

  it("el archivo se llama por su código", () => {
    expect(nombreDeArchivo(base)).toBe("recibo-PP-7K2M9Q.png");
  });
});
