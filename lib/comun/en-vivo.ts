"use client";
// Datos que se actualizan solos. El lector único del backend guarda cada
// movimiento en la base y Supabase Realtime avisa al instante; la RLS hace que
// cada persona reciba solo lo suyo. Una consulta de respaldo cada minuto (solo
// con la pantalla a la vista) cubre una conexión caída.
import { useEffect, useRef } from "react";
import { supabaseNavegador } from "@/lib/supabase/client";

export type TablaEnVivo = "account_movements" | "transfers" | "notifications" | "payment_requests" | "family_members";

/** Columnas que identifican a la persona en cada tabla. */
const COLUMNAS: Record<TablaEnVivo, string[]> = {
  account_movements: ["profile_id"],
  notifications: ["profile_id"],
  transfers: ["sender_id", "recipient_id"],
  // Los cobros propios y los pedidos de dinero que me hicieron.
  payment_requests: ["collector_id", "payer_id"],
  // Mis invitaciones y mi lugar en la familia. Los cambios de los demás
  // miembros llegan por sus avisos (notifications).
  family_members: ["profile_id"],
};

const RESPALDO_MS = 60_000;
/** Varios avisos seguidos (un envío toca dos tablas) se juntan en una sola carga. */
const JUNTAR_MS = 400;

export function useEnVivo(perfilId: string | null | undefined, tablas: TablaEnVivo[], recargar: () => unknown) {
  const ultima = useRef(recargar);
  useEffect(() => {
    ultima.current = recargar;
  });
  const clave = tablas.join(",");

  // Respaldo: carga al montar, cada minuto con la pantalla visible, al volver a
  // ella y al recuperar internet (lo que pasó sin conexión no llegó por Realtime).
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    let cancelado = false;
    const ciclo = async () => {
      clearTimeout(t);
      if (document.visibilityState === "visible") await ultima.current();
      if (!cancelado) t = setTimeout(ciclo, RESPALDO_MS);
    };
    const alVolver = () => document.visibilityState === "visible" && void ciclo();
    const alReconectar = () => void ciclo();
    void ciclo();
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("online", alReconectar);
    return () => {
      cancelado = true;
      clearTimeout(t);
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("online", alReconectar);
    };
  }, []);

  // Avisos al instante.
  useEffect(() => {
    if (!perfilId) return;
    const supabase = supabaseNavegador();
    let t: ReturnType<typeof setTimeout>;
    const avisar = () => {
      clearTimeout(t);
      t = setTimeout(() => void ultima.current(), JUNTAR_MS);
    };
    const canal = supabase.channel(`cuenta:${perfilId}:${clave}`);
    for (const tabla of clave.split(",") as TablaEnVivo[]) {
      for (const columna of COLUMNAS[tabla]) {
        canal.on("postgres_changes", { event: "*", schema: "public", table: tabla, filter: `${columna}=eq.${perfilId}` }, avisar);
      }
    }
    let cerrado = false;
    // Realtime necesita el token de la sesión para aplicar la RLS.
    void supabase.auth.getSession().then(({ data }) => {
      if (cerrado) return;
      if (data.session) supabase.realtime.setAuth(data.session.access_token);
      canal.subscribe();
    });
    return () => {
      cerrado = true;
      clearTimeout(t);
      void supabase.removeChannel(canal);
    };
  }, [perfilId, clave]);
}
