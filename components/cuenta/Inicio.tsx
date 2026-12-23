"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Notificaciones from "@/components/panel/Notificaciones";
import { Alerta, Boton } from "@/components/comun/ui";
import { Accion, ListaMovimientos } from "@/components/cuenta/piezas";
import { api } from "@/lib/comun/cliente";
import { stroopsATexto } from "@/lib/pagos/montos";
import type { Movimiento } from "@/lib/pagos/describir";

type Resumen = { activa: boolean; saldo: string; movimientos: Movimiento[] };
const CADA_MS = 10_000;

export default function Inicio({ nombre }: { nombre: string }) {
  const [datos, setDatos] = useState<Resumen | null>(null);
  const [error, setError] = useState("");

  const cargar = useCallback(
    () =>
      api<Resumen>("/api/cuenta/resumen").then(
        (d) => {
          setDatos(d);
          setError("");
        },
        (e) => setError((e as Error).message),
      ),
    [],
  );

  // Se actualiza sola mientras se está mirando, y al volver a la pantalla.
  useEffect(() => {
    let cancelado = false;
    let t: ReturnType<typeof setTimeout>;
    const ciclo = async () => {
      clearTimeout(t);
      if (document.visibilityState === "visible") await cargar();
      if (!cancelado) t = setTimeout(ciclo, CADA_MS);
    };
    const alVolver = () => document.visibilityState === "visible" && void ciclo();
    void ciclo();
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      cancelado = true;
      clearTimeout(t);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [cargar]);

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className="truncate text-xl font-bold text-ink">Hola, {nombre}</h1>
        <Notificaciones />
      </header>

      <section aria-label="Tu saldo">
        <p className="text-sm font-medium text-ink/60">Tu saldo</p>
        <p className="mt-1 break-words text-5xl font-bold tracking-tight text-ink tabular-nums">
          {datos ? `$ ${stroopsATexto(BigInt(datos.saldo))}` : <span className="text-ink/30">$ …</span>}
        </p>
        <p className="mt-1 text-sm text-ink/60">Dólares digitales (USDC)</p>
        <div className="mt-5 flex gap-3">
          <Accion href="/app/enviar">Enviar</Accion>
          <Accion href="/app/recibir" secundaria>
            Recibir
          </Accion>
        </div>
      </section>

      {error && (
        <Alerta tipo="error">
          <p>{error}</p>
          <Boton variant="secondary" className="mt-3 min-h-11" onClick={() => void cargar()}>
            Intentar de nuevo
          </Boton>
        </Alerta>
      )}
      {datos && !datos.activa && (
        <div className="rounded-2xl bg-sun/15 p-4 text-sm text-ink">
          <p className="font-bold">Falta activar tu cuenta</p>
          <p className="mt-1">Solo así puedes recibir y enviar dinero.</p>
          <div className="mt-3 flex">
            <Accion href="/app/perfil">Activar mi cuenta</Accion>
          </div>
        </div>
      )}

      {datos && (
        <section aria-label="Movimientos" className="nb-card px-4 py-2">
          <div className="flex items-center justify-between pt-2">
            <h2 className="font-bold text-ink">Movimientos</h2>
            {datos.movimientos.length > 0 && (
              <Link href="/app/movimientos" className="inline-flex min-h-11 items-center text-sm font-semibold text-brandink">
                Ver todos
              </Link>
            )}
          </div>
          {datos.movimientos.length ? (
            <ListaMovimientos lista={datos.movimientos} />
          ) : (
            <p className="pb-4 pt-2 text-sm text-ink/60">Aquí verás lo que envías y recibes.</p>
          )}
        </section>
      )}
    </div>
  );
}
