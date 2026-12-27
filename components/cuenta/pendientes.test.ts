import { describe, expect, it } from "vitest";
import { tareasDe } from "@/components/cuenta/Pendientes";

describe("tareasDe", () => {
  it("sin nada pendiente no hay tarjetas", () => {
    expect(tareasDe({ identidad: null, sinPasskey: false })).toEqual([]);
  });

  it("la passkey va primero y cada tarea con acción lleva a su sección", () => {
    const t = tareasDe({ identidad: "rechazada", sinPasskey: true });
    expect(t.map((x) => [x.id, x.accion?.href])).toEqual([
      ["passkey", "/app/perfil"],
      ["identidad", "/app/credito"],
    ]);
  });

  it("en revisión solo informa, sin botón", () => {
    const [t] = tareasDe({ identidad: "en_revision", sinPasskey: false });
    expect(t.accion).toBeUndefined();
    expect(t.texto).toMatch(/24 horas/);
  });
});
