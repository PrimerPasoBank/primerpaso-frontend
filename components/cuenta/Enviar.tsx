"use client";
// Enviar en tres pasos: cuánto, a quién y revisar.
import { useEffect, useRef, useState } from "react";
import { Alerta, Boton, Campo, inputClase, Spinner } from "@/components/comun/ui";
import { Accion, Encabezado } from "@/components/cuenta/piezas";
import { api } from "@/lib/comun/cliente";
import { firmarConPasskey, mensajeDePasskey, type PedidoDeFirma } from "@/lib/cuenta/passkey";
import { normalizarHandle, validarHandle } from "@/lib/cuenta/usuario";
import { stroopsATexto, textoAStroops } from "@/lib/pagos/montos";

type Persona = { handle: string; nombre: string; esTuyo: boolean };
type Envio = { id: string; estado: "pending" | "confirmed" | "failed"; link?: string };
type Paso = "monto" | "persona" | "revisar" | "esperando" | "listo" | "fallo";

export default function Enviar() {
  const [paso, setPaso] = useState<Paso>("monto");
  const [saldo, setSaldo] = useState<bigint | null>(null);
  const [monto, setMonto] = useState("");
  const [handle, setHandle] = useState("");
  const [persona, setPersona] = useState<Persona | null>(null);
  const [nota, setNota] = useState("");
  const [envio, setEnvio] = useState<Envio | null>(null);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  // Identifica este envío: reintentar con la misma clave nunca paga dos veces.
  const clave = useRef("");

  useEffect(() => {
    api<{ saldo: string }>("/api/cuenta/resumen").then((r) => setSaldo(BigInt(r.saldo)), () => {});
  }, []);

  function cerrar(e: Envio) {
    setEnvio(e);
    setPaso(e.estado === "confirmed" ? "listo" : e.estado === "failed" ? "fallo" : "esperando");
  }

  // Sin respuesta de la red: se pregunta por el mismo envío hasta saber qué pasó.
  const pendiente = paso === "esperando" ? envio?.id : undefined;
  useEffect(() => {
    if (!pendiente) return;
    const t = setInterval(() => {
      api<Envio>(`/api/pagos/${pendiente}`).then((e) => e.estado !== "pending" && cerrar(e), () => {});
    }, 4000);
    return () => clearInterval(t);
  }, [pendiente]);

  function confirmarMonto(e: React.FormEvent) {
    e.preventDefault();
    try {
      const n = textoAStroops(monto);
      if (saldo !== null && n > saldo) throw new Error(`Tienes ${stroopsATexto(saldo)} USDC. Escribe un monto menor`);
      setError("");
      setPaso("persona");
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function buscar(e: React.FormEvent) {
    e.preventDefault();
    const v = validarHandle(handle);
    if (!v.ok) return setError("Revisa el usuario: son de 3 a 20 letras, números o guion bajo");
    setError("");
    setOcupado(true);
    try {
      const { usuario } = await api<{ usuario: Persona }>(`/api/usuarios/buscar?handle=${v.handle}`);
      if (usuario.esTuyo) throw new Error("Ese es tu propio usuario");
      setPersona(usuario);
      clave.current = crypto.randomUUID();
      setPaso("revisar");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  async function enviar() {
    setError("");
    setOcupado(true);
    let id = "";
    try {
      const p = await api<Envio & { passkey: PedidoDeFirma | null }>("/api/pagos/preparar", {
        handle: persona!.handle,
        monto,
        nota: nota.trim() || undefined,
        clave: clave.current,
      });
      if (p.estado !== "pending") return cerrar(p);
      if (!p.passkey) throw new Error("Para enviar, primero crea tu cuenta con passkey en Perfil");
      // La passkey firma solo este envío; el servidor lo arma y lo envía.
      let asercion;
      try {
        asercion = await firmarConPasskey(p.passkey);
      } catch (e) {
        throw new Error(mensajeDePasskey(e));
      }
      id = p.id;
      cerrar(await api<Envio>("/api/pagos/enviar", { id, asercion }));
    } catch (err) {
      // Ya firmado: puede haber salido aunque no llegara la respuesta.
      if (id) return cerrar({ id, estado: "pending" });
      setError(`${(err as Error).message.replace(/\.$/, "")}. Tu dinero no se movió.`);
    } finally {
      setOcupado(false);
    }
  }

  function otroEnvio() {
    clave.current = crypto.randomUUID();
    setEnvio(null);
    setError("");
    setPaso("revisar");
  }

  const textoMonto = () => stroopsATexto(textoAStroops(monto));

  if (paso === "listo" || paso === "esperando" || paso === "fallo") {
    return (
      <section className="pt-10 text-center" aria-live="polite">
        {paso === "listo" && (
          <>
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-lime/15 text-lime" aria-hidden="true">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none"><path d="M5 12l5 5 9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
            <h1 className="mt-5 text-2xl font-bold text-ink">Enviaste $ {textoMonto()}</h1>
            <p className="mt-1 text-ink/70">a {persona?.nombre}</p>
            {envio?.link && (
              <a href={envio.link} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-11 items-center font-semibold text-brandink underline underline-offset-2">
                Ver comprobante
              </a>
            )}
          </>
        )}
        {paso === "esperando" && (
          <>
            <Spinner className="mx-auto h-12 w-12 text-brandink" />
            <h1 className="mt-5 text-2xl font-bold text-ink">Estamos confirmando tu envío</h1>
            <p className="mt-2 text-ink/70">No lo repitas. Puedes salir de esta pantalla: aparecerá en tus movimientos cuando se confirme.</p>
          </>
        )}
        {paso === "fallo" && (
          <>
            <h1 className="text-2xl font-bold text-ink">El envío no salió</h1>
            <p className="mt-2 text-ink/70">Tu dinero sigue en tu cuenta.</p>
            <Boton className="mt-6 min-h-12 w-full" onClick={otroEnvio}>Intentar de nuevo</Boton>
          </>
        )}
        <div className="mt-6 flex">
          <Accion href="/app" secundaria>Volver al inicio</Accion>
        </div>
      </section>
    );
  }

  return (
    <>
      <Encabezado titulo="Enviar" />
      {paso === "monto" && (
        <form onSubmit={confirmarMonto} className="space-y-6">
          <div className="text-center">
            <label htmlFor="monto" className="text-ink/70">¿Cuánto envías?</label>
            <div className="mt-3 flex items-baseline justify-center gap-2 text-5xl font-bold text-ink">
              <span aria-hidden="true">$</span>
              <input
                id="monto"
                inputMode="decimal"
                autoComplete="off"
                autoFocus
                placeholder="0"
                value={monto}
                onChange={(e) => { setError(""); setMonto(e.target.value.replace(/[^\d.,]/g, "")); }}
                aria-describedby="saldo"
                style={{ width: `${Math.max(monto.length, 1) + 0.5}ch` }}
                className="max-w-[75%] bg-transparent font-bold tabular-nums outline-none placeholder:text-ink/25"
              />
            </div>
            <p id="saldo" className="mt-3 text-sm text-ink/60">{saldo === null ? "Dólares digitales (USDC)" : `Tienes ${stroopsATexto(saldo)} USDC`}</p>
          </div>
          {error && <Alerta tipo="error">{error}</Alerta>}
          <Boton type="submit" className="min-h-12 w-full" disabled={!monto}>Continuar</Boton>
        </form>
      )}

      {paso === "persona" && (
        <form onSubmit={buscar} className="space-y-5">
          <Campo label="¿A quién?" htmlFor="handle" hint="Pídele su usuario. Ej.: @ana_rojas">
            <input
              id="handle"
              className={`${inputClase} min-h-12 text-lg`}
              value={handle && `@${handle}`}
              onChange={(e) => { setError(""); setHandle(normalizarHandle(e.target.value)); }}
              placeholder="@usuario"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoFocus
              required
            />
          </Campo>
          <Campo label="Nota (opcional)" htmlFor="nota">
            <input id="nota" className={`${inputClase} min-h-12`} value={nota} maxLength={140} onChange={(e) => setNota(e.target.value)} placeholder="Ej.: materiales" />
          </Campo>
          {error && <Alerta tipo="error">{error}</Alerta>}
          <Boton type="submit" className="min-h-12 w-full" disabled={ocupado || !handle}>{ocupado && <Spinner />} Continuar</Boton>
          <Boton type="button" variant="ghost" className="min-h-11 w-full" onClick={() => { setError(""); setPaso("monto"); }}>Cambiar monto</Boton>
        </form>
      )}

      {paso === "revisar" && persona && (
        <div className="space-y-5">
          <dl className="nb-card divide-y divide-line px-5">
            {[
              ["Para", <span key="p"><strong className="block">{persona.nombre}</strong><span className="text-sm text-ink/60">@{persona.handle}</span></span>],
              ["Envías", `$ ${textoMonto()}`],
              ["Costo", "Gratis"],
              ["Recibe", `$ ${textoMonto()}`],
              ...(nota.trim() ? [["Nota", nota.trim()]] : []),
            ].map(([k, v]) => (
              <div key={k as string} className="flex items-start justify-between gap-4 py-4">
                <dt className="text-ink/60">{k}</dt>
                <dd className="min-w-0 break-words text-right font-semibold text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-ink/60">Comprueba el nombre: un envío no se puede deshacer.</p>
          {error && <Alerta tipo="error">{error}</Alerta>}
          <Boton className="min-h-12 w-full" disabled={ocupado} onClick={() => void enviar()}>
            {ocupado && <Spinner />} {ocupado ? "Enviando…" : `Enviar $ ${textoMonto()}`}
          </Boton>
          <Boton variant="ghost" className="min-h-11 w-full" disabled={ocupado} onClick={() => { setError(""); setPaso("persona"); }}>Cambiar datos</Boton>
        </div>
      )}
    </>
  );
}
