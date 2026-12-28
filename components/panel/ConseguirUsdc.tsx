"use client";
import { useT } from "@/lib/idioma/idioma";
// Si el saldo no alcanza para la garantía, ofrece USDC de prueba (solo testnet).
import { useState } from "react";
import { api, ES_TESTNET } from "@/lib/comun/cliente";
import { Alerta, Boton, Spinner } from "@/components/comun/ui";
import { dolares } from "@/components/panel/comunes";

export default function ConseguirUsdc({
  saldo,
  necesario,
  onListo,
}: {
  saldo: number;
  necesario: number;
  onListo: () => void;
}) {
  const t = useT();
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  if (saldo >= necesario) return null;

  async function conseguir() {
    setError("");
    setCargando(true);
    try {
      await api("/api/faucet", { action: "usdc" });
      onListo();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="mt-3 space-y-2">
      <Alerta tipo="info">{t("Necesitas {0} y en tu cuenta tienes {1}.", { 0: dolares(necesario), 1: dolares(saldo) })}{ES_TESTNET ? t("Como es una versión de prueba, puedes conseguir dinero de prueba gratis, sin valor real.") : ""}
      </Alerta>
      {ES_TESTNET && (
        <div className="flex flex-wrap items-center gap-3">
          <Boton variant="sun" onClick={conseguir} disabled={cargando}>
            {cargando && <Spinner />}{" "}{t("Conseguir dinero de prueba")}</Boton>
          {cargando && <span className="text-sm text-ink/70">{t("Enviando $ 1.500 de prueba…")}</span>}
        </div>
      )}
      {error && <Alerta tipo="error">{t(error)}</Alerta>}
    </div>
  );
}
