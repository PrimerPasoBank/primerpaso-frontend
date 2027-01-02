"use client";
import { useT } from "@/lib/idioma/idioma";

import { useCallback, useEffect, useId, useState } from "react";
import { relacionSolicitud } from "@/lib/creditos/relacion";
import { api } from "@/lib/comun/cliente";
import { Alerta, Boton, Spinner, inputClase } from "@/components/comun/ui";
import { ActivarCredito } from "@/components/credito/Verificacion";
import DetallePrestamo from "@/components/panel/DetallePrestamo";
import { useParametros } from "@/components/comun/SimuladorPrestamo";
import { fmt } from "@/lib/creditos/calculos";
import { SolicitudEnCurso, type Solicitud } from "@/components/panel/PanelEstudiante";
import { Estado, EsqueletoPanel, PROPOSITOS, SaldoHero, Tarjeta, Vacio, dolares } from "@/components/panel/comunes";
import type { Usuario } from "@/lib/sesion/usuario";
import AvisoKycRechazado from "@/components/panel/AvisoKyc";

type Prestamo = { id: string; student_id: string | null; onchain_loan_id: number; status: string; principal: number; depositor_address: string };

export default function PanelGarante({ user }: { user: Usuario }) {
  const t = useT();
  const [solicitudes, setSolicitudes] = useState<Solicitud[] | null>(null);
  const [prestamos, setPrestamos] = useState<Prestamo[]>([]);
  const [saldo, setSaldo] = useState<number | null>(null);
  const [error, setError] = useState("");

  const cargar = useCallback(
    () =>
      Promise.all([
        api<{ solicitudes: Solicitud[] }>("/api/applications"),
        api<{ prestamos: Prestamo[] }>("/api/loans/status"),
        api<{ saldoUsdc: number }>("/api/credit").catch(() => null),
      ]).then(
        ([s, p, c]) => {
          setSolicitudes(s.solicitudes.filter((x) => relacionSolicitud(x, user.id) === "respaldo"));
          setPrestamos(p.prestamos.filter((x) => x.student_id !== user.id));
          setSaldo(c?.saldoUsdc ?? null);
        },
        (e) => setError((e as Error).message),
      ),
    [user.id],
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  if (!solicitudes) return error ? <Alerta tipo="error">{t(error)}</Alerta> : <EsqueletoPanel />;

  const porDepositar = solicitudes.filter((s) => s.status === "approved");
  const activos = prestamos.filter((p) => p.status === "active");
  const cerrados = prestamos.filter((p) => p.status !== "active");
  const enRevision = solicitudes.filter((s) => s.status === "submitted");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">{t("Hola,")}{" "}{user.fullName?.split(" ")[0] ?? `@${user.handle}`}</h1>
        <p className="mt-1 text-sm text-ink/60">{t("Respaldas a estudiantes apartando dólares como garantía. Te vuelven a medida que pagan.")}</p>
      </div>

      <SaldoHero saldo={saldo} wallet={user.wallet} />

      <QueEsRespaldar />

      {user.kycStatus === "rejected" && <AvisoKycRechazado motivo={user.kycMotivo} />}

      {user.kycStatus ? <VincularEstudiante onListo={cargar} /> : <ActivarCredito user={user} para="respaldar" />}

      {porDepositar.map((s) => (
        <SolicitudEnCurso key={s.id} s={s} onCambio={cargar} soloDeposito saldo={saldo} />
      ))}

      {enRevision.length > 0 && (
        <Tarjeta titulo={t("Solicitudes en revisión")}>
          <ul className="divide-y divide-ink/10 text-sm">
            {enRevision.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-ink/80">{t("{0} · {1} · {2} · garantía {3}", { 0: s.student?.full_name, 1: dolares(s.amount_usd), 2: PROPOSITOS[s.purpose], 3: dolares(s.collateral_amount) })}</span>
                <Estado status={s.status} />
              </li>
            ))}
          </ul>
        </Tarjeta>
      )}

      {activos.length === 0 && porDepositar.length === 0 && enRevision.length === 0 && (
        <Vacio>{t("Aún no respaldas ningún préstamo activo.")}</Vacio>
      )}

      {activos.map((p) => (
        <DetallePrestamo key={p.id} loanId={p.onchain_loan_id} wallet={user.wallet} onCambio={cargar} />
      ))}

      {cerrados.length > 0 && (
        <Tarjeta titulo={t("Préstamos finalizados que respaldaste")}>
          <ul className="divide-y divide-ink/10 text-sm">
            {cerrados.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-ink/80">{t("Préstamo #{0} · {1}", { 0: p.onchain_loan_id, 1: dolares(p.principal) })}</span>
                <Estado status={p.status} />
              </li>
            ))}
          </ul>
        </Tarjeta>
      )}
    </div>
  );
}

function VincularEstudiante({ onListo }: { onListo: () => void }) {
  const t = useT();
  const [codigo, setCodigo] = useState("");
  const [msg, setMsg] = useState<{ tipo: "error" | "success"; t: string } | null>(null);
  const [cargando, setCargando] = useState(false);

  async function vincular(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setCargando(true);
    try {
      await api("/api/invitations/accept", { code: codigo });
      setMsg({ tipo: "success", t: "Listo: ahora respaldas a este estudiante." });
      setCodigo("");
      onListo();
    } catch (err) {
      setMsg({ tipo: "error", t: (err as Error).message });
    } finally {
      setCargando(false);
    }
  }

  return (
    <Tarjeta titulo={t("Respaldar a un estudiante")}>
      <form onSubmit={vincular} className="flex flex-wrap gap-2">
        <input
          aria-label={t("Código de invitación")}
          placeholder={t("Código que te compartió el estudiante")}
          className={`${inputClase} max-w-sm font-mono text-sm`}
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.trim())}
          required
        />
        <Boton type="submit" variant="secondary" disabled={cargando}>
          {cargando && <Spinner />}{" "}{t("Vincular")}</Boton>
      </form>
      {msg && (
        <div className="mt-3">
          <Alerta tipo={msg.tipo}>{t(msg.t)}</Alerta>
        </div>
      )}
    </Tarjeta>
  );
}

/** Lo que asume quien respalda, antes de apartar nada. */
function QueEsRespaldar() {
  const t = useT();
  const titulo = useId();
  const { late_fee_bps } = useParametros();
  const puntos = [
    t("Apartas la garantía desde tu saldo. No es un pago: es tu dinero guardado, y vuelve."),
    t("Te vuelve una parte con cada cuota que paga el estudiante."),
    t("Si no paga, pasado el plazo de gracia se cobra de tu garantía lo que debe, más un recargo del {0}%. El resto vuelve a ti.", { 0: fmt(late_fee_bps / 100) }),
    t("Puedes pagar una cuota por el estudiante desde el detalle del préstamo para que no se cobre de tu garantía."),
  ];
  return (
    <section aria-labelledby={titulo} className="rounded-2xl border border-line bg-white p-5">
      <h2 id={titulo} className="font-bold text-ink">{t("Qué significa respaldar")}</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink/80">
        {puntos.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
    </section>
  );
}
