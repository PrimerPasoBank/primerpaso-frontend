"use client";
// Pedir dinero a alguien de la familia, en dos pasos: primero a quién y cuánto,
// después para qué. Así el monto se revisa antes de escribir el motivo, y se ve
// el pedido completo antes de mandarlo.
import { useState } from "react";
import { Alerta, Boton, Campo, inputClase, Spinner } from "@/components/comun/ui";
import { api } from "@/lib/comun/cliente";
import { useT } from "@/lib/idioma/idioma";
import { revisarMonto } from "@/lib/pagos/enviar";
import { dinero } from "@/lib/pagos/montos";
import { aQuienPedir, loQueMeQueda, montoDePedido, type Familia, type Pedido } from "@/lib/familia/familia";

export default function PedirDinero({ familia, alPedir }: { familia: Familia; alPedir: () => Promise<void> }) {
  const t = useT();
  const opciones = aQuienPedir(familia);
  const [paso, setPaso] = useState<1 | 2>(1);
  const [para, setPara] = useState("");
  const [monto, setMonto] = useState("");
  const [concepto, setConcepto] = useState("");
  const [hecho, setHecho] = useState<Pedido | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const elegido = opciones.find((m) => m.handle === para) ?? opciones[0];
  const revision = revisarMonto(monto, null);
  const queda = loQueMeQueda(familia);

  async function pedir() {
    if (!elegido) return;
    setError("");
    setOcupado(true);
    try {
      const { pedido } = await api<{ pedido: Pedido }>("/api/familia/pedidos", { handle: elegido.handle, monto, concepto });
      setHecho(pedido);
      setMonto("");
      setConcepto("");
      setPaso(1);
      await alPedir();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="nb-card p-6 sm:p-8" aria-labelledby="pedir">
      <h2 id="pedir" className="font-display text-lg font-bold text-ink">{t("Pedir dinero")}</h2>
      {!elegido ? (
        <p className="mt-4 text-ink/60">{t("Cuando alguien acepte tu invitación, podrás pedirle dinero desde aquí.")}</p>
      ) : paso === 1 ? (
        <form
          className="mt-4 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!revision.ok) return;
            setHecho(null);
            setError("");
            setPaso(2);
          }}
        >
          {queda && <p className="rounded-2xl bg-brand/10 p-3 text-sm text-brandink">{t(queda)}</p>}
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold text-ink">{t("A quién")}</legend>
            <div className="flex flex-wrap gap-2">
              {opciones.map((m) => (
                <label
                  key={m.id}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand ${
                    elegido.id === m.id ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:bg-cream"
                  }`}
                >
                  <input type="radio" name="para" className="sr-only" checked={elegido.id === m.id} onChange={() => setPara(m.handle ?? "")} />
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
          {!revision.ok && revision.error && <Alerta tipo="error">{t(revision.error)}</Alerta>}
          {hecho && (
            <Alerta tipo="success">{t("Le pediste {0} a {1}. Te avisamos cuando responda.", { 0: montoDePedido(hecho), 1: hecho.para.nombre })}</Alerta>
          )}
          <Boton type="submit" className="min-h-12 w-full" disabled={!revision.ok}>
            {t("Seguir")}
          </Boton>
        </form>
      ) : (
        <form
          className="mt-4 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            void pedir();
          }}
        >
          <p className="rounded-2xl bg-cream p-4 font-semibold text-ink">
            {t("Le pides {0} a {1}", { 0: revision.ok ? dinero(revision.stroops) : "", 1: elegido.nombre })}
          </p>
          <Campo label={t("¿Para qué es?")} htmlFor="concepto-pedido" hint={t("Lo ve a quien le pides. Ej.: pasaje a Cochabamba")}>
            <input
              id="concepto-pedido"
              className={`${inputClase} min-h-12`}
              value={concepto}
              maxLength={140}
              autoFocus
              onChange={(e) => setConcepto(e.target.value)}
              required
            />
          </Campo>
          {error && <Alerta tipo="error">{t(error)}</Alerta>}
          <div className="flex flex-col gap-2">
            <Boton type="submit" className="min-h-12 w-full" disabled={ocupado || !concepto.trim()}>
              {ocupado && <Spinner />} {t("Pedir dinero")}
            </Boton>
            <Boton type="button" variant="ghost" className="min-h-12 w-full" disabled={ocupado} onClick={() => setPaso(1)}>
              {t("Cambiar persona o monto")}
            </Boton>
          </div>
        </form>
      )}
    </section>
  );
}
