"use client";
// Enviar en 3 pasos, como en las apps de pagos: a quién → cuánto → confirmar.
// Después, el recibo. Desde un QR o "Enviar de nuevo" se llega con la persona
// (y a veces el monto) ya elegidos.
import { useEffect, useRef, useState } from "react";
import { Alerta } from "@/components/comun/ui";
import { Encabezado } from "@/components/cuenta/piezas";
import ElegirPersona, { type Contacto } from "@/components/cuenta/enviar/ElegirPersona";
import ElegirMonto from "@/components/cuenta/enviar/ElegirMonto";
import Revisar from "@/components/cuenta/enviar/Revisar";
import Recibo from "@/components/cuenta/enviar/Recibo";
import { SECCIONES } from "@/lib/negocio/textos";
import { useT } from "@/lib/idioma/idioma";
import { api } from "@/lib/comun/cliente";
import { consultar } from "@/lib/comun/consulta";
import { validarHandle } from "@/lib/cuenta/usuario";
import { limpiarMonto, revisarMonto } from "@/lib/pagos/enviar";
import { pagarConPasskey, useSeguirEnvio, type Envio, type EnvioPreparado } from "@/lib/pagos/pagar";

type Paso = "persona" | "monto" | "revisar" | "resultado";
const NUMERO: Record<Exclude<Paso, "resultado">, number> = { persona: 1, monto: 2, revisar: 3 };

export default function Enviar({ inicial }: { inicial?: { handle?: string; monto?: string } }) {
  const t = useT();
  const [paso, setPaso] = useState<Paso>("persona");
  const [saldo, setSaldo] = useState<bigint | null>(null);
  const [para, setPara] = useState<Contacto | null>(null);
  const [monto, setMonto] = useState(() => limpiarMonto(inicial?.monto ?? ""));
  const [nota, setNota] = useState("");
  const [envio, setEnvio] = useState<Envio | null>(null);
  const [error, setError] = useState("");
  const [firmando, setFirmando] = useState(false);
  // Una clave por envío: reintentar con la misma nunca paga dos veces.
  const clave = useRef("");

  useEffect(() => {
    // Si se acaba de ver el Inicio, el saldo ya está: no se vuelve a pedir.
    consultar<{ saldo: string }>("/api/cuenta/resumen", { frescoMs: 10_000 }).then((r) => setSaldo(BigInt(r.saldo)), () => {});
  }, []);

  // Con ?a=usuario (QR o "Enviar de nuevo"): se confirma la persona y se va al monto.
  useEffect(() => {
    const v = validarHandle(inicial?.handle ?? "");
    if (!v.ok) return;
    api<{ usuario: Contacto & { esTuyo: boolean } }>(`/api/usuarios/buscar?handle=${v.handle}`).then(
      ({ usuario }) => {
        if (usuario.esTuyo) return setError(t("Ese QR es tuyo: compártelo para que te envíen a ti."));
        setPara({ handle: usuario.handle, nombre: usuario.nombre });
        setPaso("monto");
      },
      (e) => setError(t((e as Error).message)),
    );
  }, [inicial?.handle, t]);

  // Cada paso empieza arriba: si no, el recibo aparece con el título fuera de la pantalla.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [paso]);

  useSeguirEnvio(paso === "resultado" && envio?.estado === "pending" ? envio.id : undefined, setEnvio);

  function elegir(c: Contacto) {
    setPara(c);
    setError("");
    setPaso("monto");
  }

  function aRevisar() {
    clave.current = crypto.randomUUID();
    setError("");
    setPaso("revisar");
  }

  async function enviar() {
    if (firmando || !para) return;
    setError("");
    setFirmando(true);
    try {
      const e = await pagarConPasskey(() =>
        api<EnvioPreparado>("/api/pagos/preparar", { handle: para.handle, monto: monto.replace(/,$/, ""), nota: nota.trim() || undefined, clave: clave.current }),
      );
      setEnvio(e);
      setPaso("resultado");
    } catch (err) {
      setError(t((err as Error).message));
    } finally {
      setFirmando(false);
    }
  }

  function deNuevo() {
    setEnvio(null);
    setMonto("");
    setNota("");
    setPaso("monto");
  }

  if (paso === "resultado" && envio && para) {
    const r = revisarMonto(monto, null);
    return (
      <Recibo
        envio={envio}
        para={para}
        stroops={r.ok ? r.stroops : 0n}
        nota={nota}
        onDeNuevo={deNuevo}
        onReintentar={() => {
          setEnvio(null);
          aRevisar();
        }}
      />
    );
  }

  const revision = revisarMonto(monto, saldo);
  return (
    <>
      <Encabezado titulo={SECCIONES.enviar.nombre} detalle={t(SECCIONES.enviar.detalle)} />
      {paso !== "resultado" && (
        <p className="-mt-4 mb-6 text-sm font-semibold text-brandink" aria-live="polite">
          {t("Paso {0} de {1}", { 0: NUMERO[paso], 1: 3 })}
        </p>
      )}
      {paso === "persona" && error && (
        <div className="mb-4">
          <Alerta tipo="error">{error}</Alerta>
        </div>
      )}
      {paso === "persona" && <ElegirPersona onElegir={elegir} />}
      {paso === "monto" && para && (
        <ElegirMonto
          para={para}
          saldo={saldo}
          monto={monto}
          nota={nota}
          onMonto={setMonto}
          onNota={setNota}
          onSeguir={aRevisar}
          onCambiarPersona={() => setPaso("persona")}
        />
      )}
      {paso === "revisar" && para && revision.ok && (
        <Revisar
          para={para}
          stroops={revision.stroops}
          nota={nota}
          firmando={firmando}
          error={error}
          onEnviar={() => void enviar()}
          onCambiar={() => {
            setError("");
            setPaso("monto");
          }}
        />
      )}
    </>
  );
}
