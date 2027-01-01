import { describe, expect, it } from "vitest";
import { requisitosParaPedir } from "@/lib/creditos/requisitos";

const base = { kycStatus: "approved", saldo: 2000, garantia: 1250, conGarante: false };

describe("requisitosParaPedir", () => {
  it("con todo listo, cada requisito dice que está listo", () => {
    expect(requisitosParaPedir(base)).toEqual([
      { texto: "Identidad verificada", estado: "listo", ayuda: null },
      { texto: "Garantía de $ 1.250", estado: "listo", ayuda: "Ya la tienes en tu saldo." },
    ]);
  });

  it("la identidad en revisión no frena la solicitud, pero se aprueba después", () => {
    expect(requisitosParaPedir({ ...base, kycStatus: "pending" })[0]).toEqual({
      texto: "Identidad verificada",
      estado: "revision",
      ayuda: "La estamos revisando: puedes enviar la solicitud igual.",
    });
  });

  it("sin saldo suficiente dice cuánto falta y que un garante la puede poner", () => {
    expect(requisitosParaPedir({ ...base, saldo: 1000 })[1]).toEqual({
      texto: "Garantía de $ 1.250",
      estado: "pendiente",
      ayuda: "Te faltan $ 250. Puedes juntarlos hasta que aprueben la solicitud, o que tu garante la ponga.",
    });
  });

  it("con garante elegido, la garantía la puede poner él", () => {
    expect(requisitosParaPedir({ ...base, saldo: 0, conGarante: true })[1]).toMatchObject({
      estado: "listo",
      ayuda: "La puede poner tu garante.",
    });
  });

  it("sin saber el saldo no inventa cuánto falta", () => {
    expect(requisitosParaPedir({ ...base, saldo: null })[1]).toMatchObject({ estado: "pendiente", ayuda: "La apartas cuando aprueben la solicitud." });
  });

  it("con la identidad rechazada pide volver a enviarla", () => {
    expect(requisitosParaPedir({ ...base, kycStatus: "rejected" })[0]).toEqual({
      texto: "Identidad verificada",
      estado: "pendiente",
      ayuda: "La rechazamos: vuelve a enviarla desde el aviso de arriba.",
    });
  });
});
