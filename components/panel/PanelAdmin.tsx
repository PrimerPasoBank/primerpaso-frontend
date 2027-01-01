"use client";
import { useT } from "@/lib/idioma/idioma";

import { useCallback, useEffect, useState } from "react";
import { api, useRecargarTrasIndexar } from "@/lib/comun/cliente";
import { paraContrato, paraEditar } from "@/lib/creditos/parametros";
import { Alerta, Boton, Campo, Spinner, inputClase } from "@/components/comun/ui";
import { RevisionKyc, RevisionSolicitudes } from "@/components/panel/PanelOperador";
import { Dato, Estado, LinkTx, Tarjeta, Vacio, fecha, usdc } from "@/components/panel/comunes";
import Clientes from "@/components/panel/admin/Clientes";
import Cotizacion from "@/components/panel/admin/Cotizacion";
import LimiteDiario from "@/components/panel/admin/LimiteDiario";
import MaximoCobros from "@/components/panel/admin/MaximoCobros";
import Metricas from "@/components/panel/admin/Metricas";
import Operacion from "@/components/panel/admin/Operacion";
import PlanFamilia from "@/components/panel/admin/PlanFamilia";

const PESTANAS = [
  { id: "metricas", txt: "Métricas" },
  { id: "clientes", txt: "Clientes" },
  { id: "operacion", txt: "Operación" },
  { id: "resumen", txt: "Pool e ingresos" },
  { id: "rendimiento", txt: "Rendimiento" },
  { id: "mora", txt: "Mora y liquidación" },
  { id: "parametros", txt: "Parámetros" },
  { id: "kyc", txt: "KYC" },
  { id: "solicitudes", txt: "Solicitudes" },
  { id: "equipo", txt: "Equipo" },
  { id: "auditoria", txt: "Auditoría" },
] as const;
type Pestana = (typeof PESTANAS)[number]["id"];

export default function PanelAdmin({ nombre, adminId }: { nombre: string; adminId: string }) {
  const t = useT();
  const [tab, setTab] = useState<Pestana>("metricas");
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">{t("Administración")}</h1>
        <p className="mt-1 text-sm text-ink/60">{t("Hola,")}{" "}{t(nombre.split(" ")[0])}{t(". Todo el dinero vive on-chain; aquí ves la caché del indexador y la cadena en vivo.")}</p>
      </div>
      <nav className="flex gap-1 overflow-x-auto rounded-full bg-cream p-1 text-sm font-semibold">
        {PESTANAS.map((p) => (
          <button
            key={p.id}
            onClick={() => setTab(p.id)}
            aria-current={tab === p.id ? "page" : undefined}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 transition ${tab === p.id ? "bg-white text-brandink nb-shadow-sm" : "text-ink/60 hover:text-ink/80"}`}
          >
            {t(p.txt)}
          </button>
        ))}
      </nav>
      {tab === "metricas" && (
        <div className="space-y-6">
          <Metricas />
          <PlanFamilia />
        </div>
      )}
      {tab === "clientes" && <Clientes esAdmin />}
      {tab === "operacion" && <Operacion />}
      {tab === "resumen" && <Resumen />}
      {tab === "rendimiento" && <Rendimiento />}
      {tab === "mora" && <Mora />}
      {tab === "parametros" && (
        <div className="space-y-6">
          <Parametros />
          <Cotizacion />
          <LimiteDiario />
          <MaximoCobros />
        </div>
      )}
      {tab === "kyc" && <RevisionKyc />}
      {tab === "solicitudes" && <RevisionSolicitudes />}
      {tab === "equipo" && <Equipo adminId={adminId} />}
      {tab === "auditoria" && <Auditoria />}
    </div>
  );
}

/* ---------------- Monitor DeFindex (solo lectura) ---------------- */
type EstadoDeFindex = {
  configurado: boolean;
  red: string;
  mensaje?: string;
  vaultId?: string;
  activoPrestamo?: string;
  compatibleConPrestamo?: boolean;
  bovedaConfiguradaEnContrato?: string | null;
  coincideBovedaContrato?: boolean;
  consultadoEn?: string;
  activos?: {
    activo: string;
    compatibleConPrestamo: boolean;
    estrategias: { direccion: string; nombre: string; pausada: boolean | null }[];
    liquidoUsdc: string;
    invertidoUsdc: string;
    totalUsdc: string;
  }[];
  resumen?: {
    realizedUsdc: number;
    depositorUsdc: number;
    platformUsdc: number;
    liquidReserveUsdc: number;
    pendingCount: number;
    pendingBasisUsdc: number;
    pendingClaims: { claimId: number; loanId: number; basisUsd: number; depositorAddress: string; createdAt: string }[];
  };
};

function Rendimiento() {
  const t = useT();
  const [estado, setEstado] = useState<EstadoDeFindex | null>(null);
  const [error, setError] = useState("");

  const cargar = useCallback(() => {
    api<EstadoDeFindex>("/api/admin/yield")
      .then((data) => {
        setError("");
        setEstado(data);
      })
      .catch((e) => {
        setEstado(null);
        setError((e as Error).message);
      });
  }, []);
  useEffect(() => {
    cargar();
  }, [cargar]);

  return (
    <div className="space-y-4">
      <Tarjeta titulo={t("Bóveda DeFindex · solo lectura")} accion={<Boton variant="ghost" onClick={() => { setError(""); cargar(); }}>{t("Actualizar")}</Boton>}>
        {error ? (
          <Alerta tipo="error">{t(error)}</Alerta>
        ) : !estado ? (
          <Spinner className="h-5 w-5 text-ink/40" />
        ) : !estado.configurado ? (
          <Alerta tipo="info">{t(estado.mensaje)}</Alerta>
        ) : (
          <div className="space-y-4">
            {estado.compatibleConPrestamo ? (
              <Alerta tipo="success">{t("El activo de la bóveda coincide con el USDC configurado para los préstamos.")}</Alerta>
            ) : (
              <Alerta tipo="error">{t("El activo de la bóveda no coincide con el USDC del préstamo. Esta bóveda no puede recibir las garantías actuales.")}</Alerta>
            )}
            {estado.coincideBovedaContrato === true ? (
              <Alerta tipo="success">{t("La bóveda del monitor también coincide con la dirección fijada en el contrato de préstamos.")}</Alerta>
            ) : estado.coincideBovedaContrato === false && estado.bovedaConfiguradaEnContrato === null ? (
              <Alerta tipo="info">{t("El contrato de préstamos aún no tiene una bóveda DeFindex configurada.")}</Alerta>
            ) : estado.coincideBovedaContrato === false ? (
              <Alerta tipo="error">{t("La dirección del monitor no coincide con la bóveda inmutable configurada en el contrato.")}</Alerta>
            ) : (
              <Alerta tipo="info">{t("No se pudo confirmar la dirección de bóveda configurada en el contrato.")}</Alerta>
            )}
            <div className="grid gap-4 md:grid-cols-2">
              <Dato label={t("Red")} valor={estado.red} />
              <Dato label={t("Contrato de la bóveda")} valor={<span className="break-all font-mono text-sm">{t(estado.vaultId)}</span>} />
              <Dato label={t("USDC del préstamo")} valor={<span className="break-all font-mono text-sm">{t(estado.activoPrestamo)}</span>} />
              {estado.consultadoEn && <Dato label={t("Última lectura")} valor={new Date(estado.consultadoEn).toLocaleString("es-BO")} />}
            </div>
          </div>
        )}
      </Tarjeta>

      {estado?.resumen && (
        <Tarjeta titulo={t("Rendimiento realizado y rescates pendientes")}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Dato label={t("Reserva líquida registrada")} valor={usdc(estado.resumen.liquidReserveUsdc)} destacado />
            <Dato label={t("Rendimiento realizado")} valor={usdc(estado.resumen.realizedUsdc)} />
            <Dato label={t("Asignado a depositantes")} valor={usdc(estado.resumen.depositorUsdc)} />
            <Dato label={t("Ingreso de la plataforma")} valor={usdc(estado.resumen.platformUsdc)} />
            <Dato label={t("Reclamos pendientes")} valor={estado.resumen.pendingCount} />
            <Dato label={t("Base pendiente de rescate")} valor={usdc(estado.resumen.pendingBasisUsdc)} />
          </div>
          {estado.resumen.pendingClaims.length > 0 && (
            <ul className="mt-4 divide-y divide-ink/10">
              {estado.resumen.pendingClaims.map((claim) => (
                <li key={claim.claimId} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                  <span className="font-semibold">{t("Reclamo #{0} · préstamo #{1}", { 0: claim.claimId, 1: claim.loanId })}</span>
                  <span className="text-ink/60">{t("Base {0}", { 0: usdc(claim.basisUsd) })}</span>
                  <span className="break-all font-mono text-xs text-ink/50">{t(claim.depositorAddress)}</span>
                  <span className="ml-auto text-xs text-ink/50">{fecha(claim.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-ink/50">{t("El valor pendiente es la base nominal de las participaciones; el rescate puede devolver una cantidad distinta.")}</p>
        </Tarjeta>
      )}

      {estado?.configurado && (
        <>
          {(estado.activos ?? []).map((activo) => (
            <Tarjeta key={activo.activo} titulo={t("Activo y saldos de la bóveda")}>
              <div className="space-y-5">
                <Dato
                  label={t("Activo {0}", { 0: activo.compatibleConPrestamo ? "· compatible" : "· incompatible" })}
                  valor={<span className="break-all font-mono text-sm">{t(activo.activo)}</span>}
                />
                <div className="grid gap-4 sm:grid-cols-3">
                  <Dato label={t("Saldo líquido")} valor={usdc(activo.liquidoUsdc)} destacado />
                  <Dato label={t("Saldo invertido")} valor={usdc(activo.invertidoUsdc)} />
                  <Dato label={t("Total administrado")} valor={usdc(activo.totalUsdc)} />
                </div>
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-ink/50">{t("Estrategias")}</h3>
                  {activo.estrategias.length === 0 ? (
                    <p className="text-sm text-ink/60">{t("No hay estrategias registradas para este activo.")}</p>
                  ) : (
                    <ul className="divide-y divide-ink/10">
                      {activo.estrategias.map((estrategia) => (
                        <li key={estrategia.direccion} className="flex flex-col gap-1 py-2 text-sm sm:flex-row sm:items-center sm:justify-between">
                          <span className="font-medium">{estrategia.nombre}</span>
                          <span className="break-all font-mono text-xs text-ink/60">{estrategia.direccion}</span>
                          <span className="text-xs text-ink/60">{estrategia.pausada === null ? t("Estado no disponible") : estrategia.pausada ? t("Pausada") : t("Activa")}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </Tarjeta>
          ))}
          <Alerta tipo="info">{t("Los saldos son una lectura simulada de la cadena. No representan APY ni garantizan rescate inmediato. Este panel no deposita ni invierte garantías.")}</Alerta>
        </>
      )}
    </div>
  );
}

/* ---------------- Pool e ingresos ---------------- */
type Overview = {
  pool: { treasury: string; saldoTreasury: number; disponibleParaPrestar: number; capitalDisponibleCache: number };
  ingresos: { total: number; interes: number; originacion: number; recargos: number; porMes: { month: string; type: string; total_usd: number }[] };
  cartera: { activos: number; pagados: number; liquidados: number; capitalPrestado: number; saldoPorCobrar: number };
  movimientos: { id: string; type: string; amount: number; tx_hash: string | null; note: string | null; created_at: string }[];
};

const MOVIMIENTO: Record<string, string> = { fund: "Fondeo", withdraw: "Retiro", disburse: "Desembolso", repay_principal: "Capital recuperado" };
const INGRESO: Record<string, string> = { interest: "Interés", origination: "Comisión de apertura", late_fee: "Recargo por mora", yield_share: "Rendimiento" };

function Resumen() {
  const t = useT();
  const [d, setD] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [sync, setSync] = useState("");

  const cargar = useCallback(() => {
    api<Overview>("/api/admin/overview").then(setD).catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    cargar();
  }, [cargar]);

  if (error) return <Alerta tipo="error">{t(error)}</Alerta>;
  if (!d) return <Spinner className="h-6 w-6 text-ink/40" />;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <Tarjeta titulo={t("Pool (on-chain)")}>
          <div className="space-y-4">
            <Dato label={t("Disponible para prestar")} valor={usdc(d.pool.disponibleParaPrestar)} destacado sub={t("mín. entre saldo y allowance de la treasury")} />
            <Dato label={t("Saldo de la treasury")} valor={usdc(d.pool.saldoTreasury)} />
            <a
              href={`https://stellar.expert/explorer/testnet/account/${d.pool.treasury}`}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-brandink hover:underline"
            >{t("Treasury en stellar.expert ↗")}</a>
          </div>
        </Tarjeta>
        <Tarjeta titulo={t("Ingresos de la plataforma")}>
          <div className="space-y-3">
            <Dato label={t("Total")} valor={usdc(d.ingresos.total)} destacado />
            <div className="space-y-1 text-sm">
              <p className="flex justify-between"><span className="text-ink/60">{t("Interés")}</span><strong>{t(usdc(d.ingresos.interes))}</strong></p>
              <p className="flex justify-between"><span className="text-ink/60">{t("Comisiones de apertura")}</span><strong>{t(usdc(d.ingresos.originacion))}</strong></p>
              <p className="flex justify-between"><span className="text-ink/60">{t("Recargos por mora")}</span><strong>{t(usdc(d.ingresos.recargos))}</strong></p>
            </div>
          </div>
        </Tarjeta>
        <Tarjeta titulo={t("Cartera")}>
          <div className="space-y-3">
            <Dato label={t("Saldo por cobrar")} valor={usdc(d.cartera.saldoPorCobrar)} destacado sub={t("{0} préstamo(s) activo(s)", { 0: d.cartera.activos })} />
            <div className="space-y-1 text-sm">
              <p className="flex justify-between"><span className="text-ink/60">{t("Capital prestado (histórico)")}</span><strong>{t(usdc(d.cartera.capitalPrestado))}</strong></p>
              <p className="flex justify-between"><span className="text-ink/60">{t("Pagados")}</span><strong>{t(d.cartera.pagados)}</strong></p>
              <p className="flex justify-between"><span className="text-ink/60">{t("Liquidados")}</span><strong>{t(d.cartera.liquidados)}</strong></p>
            </div>
          </div>
        </Tarjeta>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta titulo={t("Ingresos por mes")}>
          {d.ingresos.porMes.length === 0 ? (
            <Vacio>{t("Sin ingresos todavía.")}</Vacio>
          ) : (
            <table className="w-full text-sm">
              <tbody className="divide-y divide-ink/10">
                {d.ingresos.porMes.map((r) => (
                  <tr key={`${r.month}-${r.type}`}>
                    <td className="py-2 text-ink/60">{new Date(r.month).toLocaleDateString("es-BO", { month: "long", year: "numeric" })}</td>
                    <td className="py-2 text-ink/80">{INGRESO[r.type] ?? r.type}</td>
                    <td className="py-2 text-right font-semibold">{t(usdc(r.total_usd))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Tarjeta>
        <Tarjeta
          titulo={t("Movimientos del pool")}
          accion={
            <Boton
              variant="ghost"
              onClick={async () => {
                setSync("…");
                try {
                  await api("/api/admin/sync", {});
                  setSync("✓");
                  cargar();
                } catch (e) {
                  setSync((e as Error).message);
                }
              }}
            >{t("Sincronizar {0}", { 0: sync })}</Boton>
          }
        >
          <ul className="divide-y divide-ink/10 text-sm">
            {d.movimientos.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 py-2">
                <div>
                  <p className="font-medium text-ink">
                    {MOVIMIENTO[m.type] ?? m.type} · {t(usdc(m.amount))}
                  </p>
                  <p className="text-xs text-ink/60">{m.note ?? fecha(m.created_at)}</p>
                </div>
                <LinkTx hash={m.tx_hash} />
              </li>
            ))}
          </ul>
        </Tarjeta>
      </div>
    </div>
  );
}

/* ---------------- Mora y liquidación ---------------- */
type EnCartera = {
  id: string;
  onchain_loan_id: number;
  principal: number;
  outstanding: number;
  collateral_locked: number;
  enMora: boolean;
  liquidable: boolean;
  vence: string | null;
  vencido: number;
  recargo: number;
  student: { full_name: string | null } | null;
};

function Mora() {
  const t = useT();
  const [lista, setLista] = useState<EnCartera[] | null>(null);
  const [error, setError] = useState("");
  const [ok, setOk] = useState<{ id: number; link?: string } | null>(null);
  const [ocupado, setOcupado] = useState<number | null>(null);
  const { actualizando, recargarTras } = useRecargarTrasIndexar();

  const cargar = useCallback(() => {
    api<{ prestamos: EnCartera[] }>("/api/liquidations").then((d) => setLista(d.prestamos)).catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    cargar();
  }, [cargar]);

  async function liquidar(id: number) {
    if (!window.confirm(`¿Liquidar el préstamo #${id}? Se cobra la deuda de la garantía y el resto vuelve al depositante.`)) return;
    setError("");
    setOcupado(id);
    try {
      const r = await api<{ link?: string; hash?: string }>("/api/liquidations", { loanId: id });
      setOk({ id, link: r.link });
      void recargarTras(r.hash, cargar);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(null);
    }
  }

  return (
    <Tarjeta titulo={t("Préstamos activos")} accion={<Boton variant="ghost" onClick={cargar}>{t("Actualizar")}</Boton>}>
      {error && <Alerta tipo="error">{t(error)}</Alerta>}
      {ok && (
        <div className="mb-3">
          <Alerta tipo="success">{t("Préstamo #{0} cobrado de la garantía.", { 0: ok.id })}{actualizando && t("Actualizando datos…")}{" "}
            {ok.link && (
              <a href={ok.link} target="_blank" rel="noreferrer" className="font-semibold underline">{t("Ver comprobante público")}</a>
            )}
          </Alerta>
        </div>
      )}
      {!lista ? (
        <Spinner className="h-5 w-5 text-ink/40" />
      ) : lista.length === 0 ? (
        <Vacio>{t("No hay préstamos activos.")}</Vacio>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-ink/50">
                <th className="pb-2 font-medium">{t("Préstamo")}</th>
                <th className="pb-2 font-medium">{t("Saldo")}</th>
                <th className="pb-2 font-medium">{t("Garantía")}</th>
                <th className="pb-2 font-medium">{t("Vence")}</th>
                <th className="pb-2 font-medium">{t("Vencido + recargo")}</th>
                <th className="pb-2 font-medium">{t("Estado")}</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {lista.map((l) => (
                <tr key={l.id} className="text-ink/80">
                  <td className="py-2.5">
                    #{t(l.onchain_loan_id)} <span className="text-ink/50">· {l.student?.full_name ?? "—"}</span>
                  </td>
                  <td className="py-2.5">{t(usdc(l.outstanding))}</td>
                  <td className="py-2.5">{t(usdc(l.collateral_locked))}</td>
                  <td className="py-2.5">{fecha(l.vence)}</td>
                  <td className="py-2.5">{l.enMora ? `${usdc(l.vencido)} + ${usdc(l.recargo)}` : "—"}</td>
                  <td className="py-2.5">
                    <Estado status={l.enMora ? "mora" : "active"} />
                  </td>
                  <td className="py-2.5 text-right">
                    {l.liquidable && (
                      <Boton className="px-3 py-1.5" onClick={() => liquidar(l.onchain_loan_id)} disabled={ocupado !== null || actualizando}>
                        {ocupado === l.onchain_loan_id && <Spinner />}{" "}{t("Liquidar")}</Boton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-ink/50">{t("Solo se puede liquidar después del vencimiento + el periodo de gracia. El contrato toma capital + interés + recargo y devuelve el resto al depositante.")}</p>
    </Tarjeta>
  );
}

/* ---------------- Parámetros ---------------- */
type Ajustes = Record<
  | "max_ltv_bps"
  | "rate_bps"
  | "origination_fee_bps"
  | "late_fee_bps"
  | "yield_share_platform_bps"
  | "grace_seconds"
  | "min_amount_usd"
  | "max_amount_usd"
  | "max_installments",
  number
>;

/** Se editan en % y minutos; la conversión al contrato está en lib/parametros. */
const CAMPOS: { k: keyof Ajustes; t: string; hint: string }[] = [
  { k: "max_ltv_bps", t: "Préstamo máximo (% de la garantía)", hint: "80 = se presta hasta el 80% de lo bloqueado" },
  { k: "rate_bps", t: "Tasa anual (%)", hint: "Interés simple sobre el saldo" },
  { k: "origination_fee_bps", t: "Comisión de apertura (%)", hint: "Se descuenta del desembolso" },
  { k: "late_fee_bps", t: "Recargo por mora (% de lo vencido)", hint: "Se cobra solo al liquidar" },
  { k: "yield_share_platform_bps", t: "Rendimiento para la plataforma (%)", hint: "Fase 2, aún sin uso" },
  { k: "grace_seconds", t: "Gracia antes de cobrar la garantía (minutos)", hint: "1 día = 1.440 · 30 días = 43.200" },
  { k: "min_amount_usd", t: "Monto mínimo (USDC)", hint: "" },
  { k: "max_amount_usd", t: "Monto máximo (USDC)", hint: "" },
  { k: "max_installments", t: "Máximo de cuotas", hint: "" },
];

function Parametros() {
  const t = useT();
  const [form, setForm] = useState<Ajustes | null>(null);
  const [estado, setEstado] = useState<{ sincronizado: boolean; poolDisponible: number } | null>(null);
  const [msg, setMsg] = useState<{ tipo: "error" | "success"; t: string; link?: string } | null>(null);
  const [guardando, setGuardando] = useState(false);
  const { actualizando, recargarTras } = useRecargarTrasIndexar();

  const cargar = useCallback(() => {
    api<{ settings: Ajustes; cadena: Ajustes; sincronizado: boolean; poolDisponible: number }>("/api/settings").then((d) => {
      const base = d.cadena ?? d.settings;
      setForm(paraEditar(base));
      setEstado({ sincronizado: d.sincronizado, poolDisponible: d.poolDisponible });
    });
  }, []);
  useEffect(() => {
    cargar();
  }, [cargar]);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setMsg(null);
    setGuardando(true);
    try {
      const r = await api<{ link?: string; hash?: string }>("/api/settings", paraContrato(form), "PUT");
      setMsg({ tipo: "success", t: "Parámetros actualizados en el contrato y en la base.", link: r.link });
      void recargarTras(r.hash, cargar);
    } catch (err) {
      setMsg({ tipo: "error", t: (err as Error).message });
    } finally {
      setGuardando(false);
    }
  }

  if (!form) return <Spinner className="h-6 w-6 text-ink/40" />;

  return (
    <Tarjeta
      titulo={t("Parámetros del negocio")}
      accion={
        estado && (
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${estado.sincronizado ? "bg-lime/30 text-brandink" : "bg-amber-50 text-amber-700"}`}>
            {estado.sincronizado ? t("Base = contrato") : t("Base distinta del contrato")}
          </span>
        )
      }
    >
      <form onSubmit={guardar} className="grid gap-4 sm:grid-cols-3">
        {CAMPOS.map(({ k, t, hint }) => (
          <Campo key={k} label={t} htmlFor={k} hint={hint || undefined}>
            <input
              id={k}
              type="number"
              step="any"
              className={inputClase}
              value={form[k]}
              onChange={(e) => setForm({ ...form, [k]: Number(e.target.value) })}
            />
          </Campo>
        ))}
        {msg && (
          <div className="sm:col-span-3">
            <Alerta tipo={msg.tipo}>
              {t(msg.t)}
              {msg.tipo === "success" && actualizando && t("Actualizando datos…")}{" "}
              {msg.link && (
                <a href={msg.link} target="_blank" rel="noreferrer" className="font-semibold underline">{t("Ver transacción")}</a>
              )}
            </Alerta>
          </div>
        )}
        <div className="sm:col-span-3">
          <Boton type="submit" disabled={guardando || actualizando}>
            {guardando && <Spinner />}{" "}{t("Guardar en el contrato")}</Boton>
          <p className="mt-2 text-xs text-ink/50">{t("Se guardan en el contrato. Los préstamos ya abiertos conservan sus condiciones.")}</p>
        </div>
      </form>
    </Tarjeta>
  );
}

/* ---------------- Equipo (staff) ---------------- */
type MiembroStaff = {
  id: string;
  nombre: string | null;
  email: string;
  rol: "operator" | "admin";
  activo: boolean;
  mfa: boolean;
  ultimoIngreso: string | null;
  invitacionPendiente: boolean;
};

function Equipo({ adminId }: { adminId: string }) {
  const t = useT();
  const [lista, setLista] = useState<MiembroStaff[] | null>(null);
  const [form, setForm] = useState({ email: "", fullName: "" });
  const [msg, setMsg] = useState<{ tipo: "error" | "success"; t: string } | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);

  const cargar = useCallback(() => {
    api<{ staff: MiembroStaff[] }>("/api/admin/staff").then(
      (d) => setLista(d.staff),
      (e) => setMsg({ tipo: "error", t: (e as Error).message }),
    );
  }, []);
  useEffect(() => {
    cargar();
  }, [cargar]);

  async function invitar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setOcupado("invitar");
    try {
      await api("/api/admin/staff", form);
      setMsg({ tipo: "success", t: `Invitación enviada a ${form.email}. Entrará como operador.` });
      setForm({ email: "", fullName: "" });
      cargar();
    } catch (err) {
      setMsg({ tipo: "error", t: (err as Error).message });
    } finally {
      setOcupado(null);
    }
  }

  async function cambiarEstado(m: MiembroStaff) {
    const accion = m.activo ? "desactivar" : "reactivar";
    if (!window.confirm(`¿${accion[0].toUpperCase() + accion.slice(1)} a ${m.nombre ?? m.email}?`)) return;
    setMsg(null);
    setOcupado(m.id);
    try {
      await api("/api/admin/staff", { id: m.id, activo: !m.activo }, "PATCH");
      cargar();
    } catch (err) {
      setMsg({ tipo: "error", t: (err as Error).message });
    } finally {
      setOcupado(null);
    }
  }

  return (
    <div className="space-y-6">
      <Tarjeta titulo={t("Invitar operador")}>
        <form onSubmit={invitar} className="grid gap-4 sm:grid-cols-3 sm:items-end">
          <Campo label={t("Nombre completo")} htmlFor="staff-nombre">
            <input id="staff-nombre" className={inputClase} value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} required minLength={3} />
          </Campo>
          <Campo label={t("Correo")} htmlFor="staff-email">
            <input id="staff-email" type="email" className={inputClase} value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required />
          </Campo>
          <Boton type="submit" disabled={ocupado === "invitar"}>
            {ocupado === "invitar" && <Spinner />}{" "}{t("Enviar invitación")}</Boton>
        </form>
        <p className="mt-3 text-xs text-ink/50">{t("Le llega un correo de Supabase. Después ingresa con \"Con código\" y, si el MFA es obligatorio, configura su TOTP.")}</p>
      </Tarjeta>

      {msg && <Alerta tipo={msg.tipo}>{t(msg.t)}</Alerta>}

      <Tarjeta titulo={t("Equipo")} accion={<Boton variant="ghost" onClick={cargar}>{t("Actualizar")}</Boton>}>
        {!lista ? (
          <Spinner className="h-5 w-5" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-ink/50">
                  <th className="pb-2 font-medium">{t("Nombre")}</th>
                  <th className="pb-2 font-medium">{t("Rol")}</th>
                  <th className="pb-2 font-medium">{t("MFA")}</th>
                  <th className="pb-2 font-medium">{t("Último ingreso")}</th>
                  <th className="pb-2 font-medium">{t("Estado")}</th>
                  <th />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {lista.map((m) => (
                  <tr key={m.id} className="text-ink/80">
                    <td className="py-2.5">
                      {m.nombre ?? "—"} <span className="text-ink/50">· {m.email}</span>
                    </td>
                    <td className="py-2.5">{m.rol === "admin" ? t("Administrador") : t("Operador")}</td>
                    <td className="py-2.5">{m.mfa ? t("Sí") : t("No")}</td>
                    <td className="py-2.5">{m.ultimoIngreso ? fecha(m.ultimoIngreso) : m.invitacionPendiente ? t("Invitado") : "—"}</td>
                    <td className="py-2.5">{m.activo ? t("Activo") : t("Desactivado")}</td>
                    <td className="py-2.5 text-right">
                      {m.rol === "operator" && m.id !== adminId && (
                        <Boton variant={m.activo ? "coral" : "secondary"} className="px-3 py-1.5" onClick={() => cambiarEstado(m)} disabled={ocupado !== null}>
                          {ocupado === m.id && <Spinner />} {m.activo ? t("Desactivar") : t("Reactivar")}
                        </Boton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>
    </div>
  );
}

/* ---------------- Auditoría ---------------- */
type Registro = {
  id: number;
  action: string;
  entity: string;
  entity_id: string | null;
  created_at: string;
  actor: { full_name: string | null; role: string } | null;
};

const ACCIONES: Record<string, string> = {
  staff_login: "Ingreso del equipo",
  staff_invited: "Invitó a un operador",
  staff_deactivated: "Desactivó a un operador",
  staff_reactivated: "Reactivó a un operador",
  kyc_approved: "Aprobó un KYC",
  kyc_rejected: "Rechazó un KYC",
  application_approved: "Aprobó una solicitud",
  application_rejected: "Rechazó una solicitud",
  application_submitted: "Envió una solicitud",
  loan_liquidated: "Liquidó un préstamo",
  settings_updated: "Cambió los parámetros",
  collateral_deposited: "Depositó garantía",
  loan_opened: "Abrió un préstamo",
  payment_submitted: "Pagó una cuota",
};

function Auditoria() {
  const t = useT();
  const [lista, setLista] = useState<Registro[] | null>(null);
  const [error, setError] = useState("");
  const cargar = useCallback(() => {
    api<{ registros: Registro[] }>("/api/admin/audit").then(
      (d) => setLista(d.registros),
      (e) => setError((e as Error).message),
    );
  }, []);
  useEffect(() => {
    cargar();
  }, [cargar]);

  return (
    <Tarjeta titulo={t("Últimas 50 acciones")} accion={<Boton variant="ghost" onClick={cargar}>{t("Actualizar")}</Boton>}>
      {error && <Alerta tipo="error">{t(error)}</Alerta>}
      {!lista ? (
        !error && <Spinner className="h-5 w-5" />
      ) : lista.length === 0 ? (
        <Vacio>{t("Todavía no hay acciones registradas.")}</Vacio>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-ink/50">
                <th className="pb-2 font-medium">{t("Fecha")}</th>
                <th className="pb-2 font-medium">{t("Quién")}</th>
                <th className="pb-2 font-medium">{t("Acción")}</th>
                <th className="pb-2 font-medium">{t("Sobre")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {lista.map((r) => (
                <tr key={r.id} className="text-ink/80">
                  <td className="whitespace-nowrap py-2.5">{new Date(r.created_at).toLocaleString("es-BO")}</td>
                  <td className="py-2.5">
                    {r.actor?.full_name ?? t("Sistema")}
                    {r.actor && <span className="text-ink/50"> · {ROLES[r.actor.role] ?? r.actor.role}</span>}
                  </td>
                  <td className="py-2.5">{ACCIONES[r.action] ?? r.action}</td>
                  <td className="py-2.5 font-mono text-xs text-ink/60">
                    {t(r.entity)}
                    {r.entity_id ? ` · ${r.entity_id.length > 12 ? r.entity_id.slice(0, 8) + "…" : r.entity_id}` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Tarjeta>
  );
}

const ROLES: Record<string, string> = { student: "Estudiante", guarantor: "Garante", operator: "Operador", admin: "Admin" };
