"use client";
import { useT } from "@/lib/idioma/idioma";

import { useCallback, useEffect, useState } from "react";
import { api, firmarYEnviar, useRecargarTrasIndexar } from "@/lib/comun/cliente";
import { Alerta, Boton, Spinner } from "@/components/comun/ui";
import { Barra, Dato, Estado, IconoMovimiento, LinkTx, Tarjeta, fecha, dolares } from "@/components/panel/comunes";
import { restante } from "@/lib/comun/tiempo";
import { explicarAtraso } from "@/lib/creditos/atraso";
import PagoAdelantado from "@/components/credito/PagoAdelantado";

type Cotizacion = {
  interes: number;
  capitalProximaCuota: number;
  totalProximaCuota: number;
  saldoCapital: number;
  vence: string;
  vencido: number;
  enMora: boolean;
  liquidable: boolean;
  recargo: number;
  /** Desde cuándo se puede cobrar de la garantía (vencimiento + gracia). */
  cobroDesde?: string | null;
};

type Detalle = {
  prestamo: {
    onchain_loan_id: number;
    principal: number;
    origination_fee: number;
    collateral_initial: number;
    collateral_released: number;
    collateral_locked: number;
    principal_paid: number;
    interest_paid: number;
    outstanding: number;
    installments: number;
    rate_bps: number;
    status: string;
    opened_at: string;
    opened_tx_hash: string | null;
    depositor_address: string;
    borrower_address: string;
  };
  cadena: { capitalPagado: number; garantiaLiberada: number; garantiaInicial: number; cuotasPagadas: number } | null;
  cotizacion: Cotizacion | null;
  cuotas: { id: string; number: number; due_at: string; principal_due: number; interest_due: number; status: string; paid_at: string | null }[];
  pagos: { id: string; principal: number; interest: number; on_time: boolean | null; tx_hash: string; created_at: string }[];
  garantia: { id: string; type: string; amount: number; tx_hash: string; created_at: string }[];
  reclamos: {
    onchain_claim_id: number;
    basis_usd: number;
    status: "pending" | "paid";
    depositor_address: string;
    created_at: string;
    settled_at: string | null;
    depositor_share_usd: number | null;
  }[];
};

/** Solo el día: en el calendario la hora no aporta y no entra en el celular. */
const soloFecha = (iso: string) => new Date(iso).toLocaleDateString("es-BO", { day: "numeric", month: "short", year: "numeric" });
/** En el celular, sin el año: el calendario ya está ordenado y así entra con margen. */
const fechaCorta = (iso: string) => new Date(iso).toLocaleDateString("es-BO", { day: "numeric", month: "short" });

const ICONO_GARANTIA: Record<string, "entra" | "sale" | "alerta"> = {
  deposit: "sale",
  release: "entra",
  liquidation: "alerta",
  return: "entra",
  withdraw: "sale",
  claim_pending: "alerta",
  claim_paid: "entra",
};

const TIPO_GARANTIA: Record<string, string> = {
  deposit: "Depósito",
  release: "Devuelta al pagar",
  liquidation: "Cobrada por falta de pago",
  return: "Remanente devuelto",
  withdraw: "Retirada",
  claim_pending: "Rescate pendiente",
  claim_paid: "Rescate completado",
};

export default function DetallePrestamo({
  loanId,
  wallet,
  onCambio,
}: {
  loanId: number;
  /** Dirección de quien mira: decide si puede rescatar. */
  wallet: string | null;
  onCambio?: () => void;
}) {
  const t = useT();
  const [d, setD] = useState<Detalle | null>(null);
  const [error, setError] = useState("");
  const [pagando, setPagando] = useState(false);
  const [rescatando, setRescatando] = useState<number | null>(null);
  const [ok, setOk] = useState<{ link?: string; kind: "payment" | "claim" } | null>(null);
  const { actualizando, recargarTras } = useRecargarTrasIndexar();

  const cargar = useCallback(
    () => api<Detalle>(`/api/loans/status?loanId=${loanId}`).then(setD, (e) => setError((e as Error).message)),
    [loanId],
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function pagar() {
    setError("");
    setOk(null);
    setPagando(true);
    try {
      const r = await firmarYEnviar("/api/payments/prepare", "/api/payments/submit", { loanId });
      setOk({ link: r.link as string | undefined, kind: "payment" });
      void recargarTras(r.hash, async () => {
        await cargar();
        onCambio?.();
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPagando(false);
    }
  }

  async function rescatar(claimId: number) {
    setError("");
    setOk(null);
    setRescatando(claimId);
    try {
      const r = await firmarYEnviar(
        "/api/yield/claims/prepare",
        "/api/yield/claims/submit",
        { claimId: String(claimId) },
      );
      setOk({ link: r.link as string | undefined, kind: "claim" });
      void recargarTras(r.hash, async () => {
        await cargar();
        onCambio?.();
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRescatando(null);
    }
  }

  if (!d) {
    return (
      <Tarjeta>
        {error ? <Alerta tipo="error">{t(error)}</Alerta> : <Spinner className="h-5 w-5 text-ink/40" />}
      </Tarjeta>
    );
  }

  const p = d.prestamo;
  const q = d.cotizacion;
  const garantiaLiberada = d.cadena?.garantiaLiberada ?? Number(p.collateral_released);
  const pctCapital = (Number(p.principal_paid) / Number(p.principal)) * 100;
  const pctGarantia = (garantiaLiberada / Number(p.collateral_initial)) * 100;
  const atraso = q ? explicarAtraso(q) : null;

  return (
    <div className="space-y-4">
      <Tarjeta
        titulo={t("Préstamo #{0}", { 0: p.onchain_loan_id })}
        accion={<Estado status={q?.enMora ? "mora" : p.status} />}
      >
        <div className="grid gap-5 sm:grid-cols-4">
          <Dato label={t("Monto")} valor={dolares(p.principal)} sub={t("Recibiste {0}", { 0: dolares(Number(p.principal) - Number(p.origination_fee)) })} />
          <Dato label={t("Saldo de capital")} valor={dolares(p.outstanding)} sub={t("{0} cuotas · {1}% anual", { 0: p.installments, 1: p.rate_bps / 100 })} />
          <Dato label={t("Garantía apartada")} valor={dolares(p.collateral_locked)} sub={t("de {0}", { 0: dolares(p.collateral_initial) })} />
          <Dato label={t("Interés pagado")} valor={dolares(p.interest_paid)} />
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 flex justify-between text-xs text-ink/60">
              <span>{t("Capital pagado")}</span>
              <span className="font-semibold text-ink/80">{pctCapital.toFixed(0)}%</span>
            </div>
            <Barra pct={pctCapital} color="from-sky-500 to-brand" />
          </div>
          <div>
            <div className="mb-1.5 flex justify-between text-xs text-ink/60">
              <span>{t("Garantía devuelta o pendiente · {0}", { 0: dolares(garantiaLiberada) })}</span>
              <span className="font-semibold text-brandink">{pctGarantia.toFixed(0)}%</span>
            </div>
            <Barra pct={pctGarantia} />
          </div>
        </div>

        {q && p.status === "active" && (
          <div className={`mt-6 rounded-xl p-4 ${q.enMora ? "bg-rose-50" : "bg-brand/15"}`}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className={`text-sm font-medium ${q.enMora ? "text-rose-700" : "text-brandink"}`}>
                  {q.enMora ? t("Cuota vencida") : t("Próxima cuota")}{" "}{t("· vence {0}", { 0: fecha(q.vence) })}</p>
                <p className="mt-1 text-2xl font-bold text-ink">{t(dolares(q.totalProximaCuota))}</p>
                <p className="text-xs text-ink/60">{t("Capital {0} + interés {1} · libera {2} de garantía", { 0: dolares(q.capitalProximaCuota), 1: dolares(q.interes), 2: dolares((q.capitalProximaCuota / Number(p.principal)) * Number(p.collateral_initial)) })}</p>
                {q.enMora && (
                  <p className="mt-1 text-sm font-semibold text-rose-700">
                    {q.liquidable || !q.cobroDesde ? (
                      t("Pasó el plazo de gracia: si no pagas ahora, se puede cobrar lo que debes de tu garantía.")
                    ) : (
                      <>{t("Te quedan")}{" "}<CuentaRegresiva hasta={q.cobroDesde} />{" "}{t("para pagar antes de que se cobre de tu garantía.")}</>
                    )}
                  </p>
                )}
                {atraso && (
                  <>
                    <p id={`ponerse-al-dia-${p.onchain_loan_id}`} className="mt-3 text-sm font-bold text-ink">{t("Cómo ponerte al día")}</p>
                    <ul aria-labelledby={`ponerse-al-dia-${p.onchain_loan_id}`} className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink/80">
                      {atraso.pasos.map((paso) => (
                        <li key={paso}>{t(paso)}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
              <Boton onClick={pagar} disabled={pagando || actualizando}>
                {pagando && <Spinner />}{" "}{t("Pagar {0}", { 0: dolares(q.totalProximaCuota) })}</Boton>
            </div>
            <PagoAdelantado
              loanId={loanId}
              ocupado={pagando || actualizando}
              onPagado={(r) => {
                setOk({ link: r.link, kind: "payment" });
                void recargarTras(r.hash, async () => {
                  await cargar();
                  onCambio?.();
                });
              }}
            />
          </div>
        )}

        {error && <div className="mt-4"><Alerta tipo="error">{t(error)}</Alerta></div>}
        {ok && (
          <div className="mt-4">
            <Alerta tipo="success">
              {ok.kind === "payment" ? t("Listo, tu pago quedó registrado.") : t("Listo, tu rescate fue enviado.")}{actualizando && t("Actualizando datos…")}{" "}
              {ok.link && (
                <a href={ok.link} target="_blank" rel="noreferrer" className="font-semibold underline">{t("Ver comprobante público")}</a>
              )}
            </Alerta>
          </div>
        )}
      </Tarjeta>

      {d.reclamos.length > 0 && (
        <Tarjeta titulo={t("Rescates de garantía")}>
          <p className="mb-3 text-sm text-ink/60">{t("El rescate puede tardar si la estrategia no tiene liquidez. El monto final puede variar con el valor de las participaciones.")}</p>
          <ul className="divide-y divide-ink/10">
            {d.reclamos.map((claim) => {
              const esDepositante = wallet === claim.depositor_address;
              return (
                <li key={claim.onchain_claim_id} className="flex flex-wrap items-center gap-3 py-3">
                  <IconoMovimiento tipo={claim.status === "pending" ? "alerta" : "entra"} />
                  <div className="min-w-48 flex-1">
                    <p className="font-medium text-ink">
                      {claim.status === "pending" ? t("Pendiente") : t("Rescatado")}{" "}{t("· base {0}", { 0: dolares(claim.basis_usd) })}</p>
                    <p className="text-xs text-ink/60">
                      {claim.status === "paid" && claim.depositor_share_usd !== null
                        ? t("Recibiste {0} · ", { 0: dolares(claim.depositor_share_usd) })
                        : ""}
                      {fecha(claim.settled_at ?? claim.created_at)}
                    </p>
                  </div>
                  {claim.status === "pending" && esDepositante && (
                    <Boton onClick={() => rescatar(claim.onchain_claim_id)} disabled={rescatando !== null || actualizando}>
                      {rescatando === claim.onchain_claim_id && <Spinner />}{" "}{t("Rescatar garantía")}</Boton>
                  )}
                  {claim.status === "pending" && !esDepositante && (
                    <span className="text-xs text-ink/50">{t("Solo puede rescatar quien depositó")}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </Tarjeta>
      )}

      <Tarjeta titulo={t("Calendario de cuotas")}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <caption className="sr-only">{t("Calendario de cuotas del préstamo #{0}", { 0: p.onchain_loan_id })}</caption>
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-ink/50 sm:text-xs">
                <th scope="col" className="pb-2 pr-1.5 sm:pr-3 font-medium">{t("Cuota")}</th>
                <th scope="col" className="pb-2 pr-1.5 sm:pr-3 font-medium">{t("Vence")}</th>
                <th scope="col" className="pb-2 pr-1.5 font-medium sm:hidden">{t("Monto")}</th>
                <th scope="col" className="hidden pb-2 pr-3 font-medium sm:table-cell">{t("Capital")}</th>
                <th scope="col" className="hidden pb-2 pr-3 font-medium sm:table-cell">{t("Interés (est.)")}</th>
                <th scope="col" className="pb-2 font-medium">{t("Estado")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {d.cuotas.map((c) => (
                <tr key={c.id} className="text-ink/80">
                  <th scope="row" className="py-2 pr-1.5 sm:pr-3 text-left font-medium">{t(c.number)}</th>
                  <td className="whitespace-nowrap py-2 pr-1.5 sm:pr-3">
                    <span className="sm:hidden">{fechaCorta(c.due_at)}</span>
                    <span className="hidden sm:inline">{soloFecha(c.due_at)}</span>
                  </td>
                  <td className="py-2 pr-1.5 tabular-nums sm:hidden">{t(dolares(Number(c.principal_due) + Number(c.interest_due)))}</td>
                  <td className="hidden py-2 pr-3 tabular-nums sm:table-cell">{t(dolares(c.principal_due))}</td>
                  <td className="hidden py-2 pr-3 tabular-nums sm:table-cell">{t(dolares(c.interest_due))}</td>
                  <td className="py-2">
                    <Estado status={c.status === "pending" && new Date(c.due_at) < new Date() && p.status === "active" ? "mora" : c.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Tarjeta>

      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta titulo={t("Pagos")}>
          {d.pagos.length === 0 ? (
            <p className="text-sm text-ink/60">{t("Aún no hay pagos.")}</p>
          ) : (
            <ul className="divide-y divide-ink/10 text-sm">
              {d.pagos.map((x) => (
                <li key={x.id} className="flex items-center gap-3 py-2">
                  <IconoMovimiento tipo="sale" />
                  <div className="flex-1">
                    <p className="font-medium text-ink">
                      {t(dolares(Number(x.principal) + Number(x.interest)))}{" "}
                      <span className="text-xs font-normal text-ink/50">{t("(capital {0} + interés {1})", { 0: dolares(x.principal), 1: dolares(x.interest) })}</span>
                    </p>
                    <p className="text-xs text-ink/60">
                      {fecha(x.created_at)} · {x.on_time === false ? t("con atraso") : t("a tiempo")}
                    </p>
                  </div>
                  <LinkTx hash={x.tx_hash} />
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>

        <Tarjeta titulo={t("Movimientos de la garantía")}>
          <ul className="divide-y divide-ink/10 text-sm">
            {d.garantia.map((g) => (
              <li key={g.id} className="flex items-center gap-3 py-2">
                <IconoMovimiento tipo={ICONO_GARANTIA[g.type] ?? "sale"} />
                <div className="flex-1">
                  <p className="font-medium text-ink">
                    {TIPO_GARANTIA[g.type] ?? g.type} · {t(dolares(g.amount))}
                  </p>
                  <p className="text-xs text-ink/60">{fecha(g.created_at)}</p>
                </div>
                <LinkTx hash={g.tx_hash} />
              </li>
            ))}
            {p.opened_tx_hash && (
              <li className="flex items-center gap-3 py-2">
                <IconoMovimiento tipo="entra" />
                <p className="flex-1 text-ink/70">{t("Apertura del préstamo · {0}", { 0: fecha(p.opened_at) })}</p>
                <LinkTx hash={p.opened_tx_hash} />
              </li>
            )}
          </ul>
        </Tarjeta>
      </div>
    </div>
  );
}

/** Tiempo que falta hasta `hasta`, actualizado cada 15 segundos. */
function CuentaRegresiva({ hasta }: { hasta: string }) {
  const t = useT();
  const [ahora, setAhora] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setAhora(Date.now());
    const primero = setTimeout(tick, 0);
    const cada = setInterval(tick, 15_000);
    return () => {
      clearTimeout(primero);
      clearInterval(cada);
    };
  }, []);
  if (ahora === null) return <strong>…</strong>;
  return <strong>{restante(Date.parse(hasta) - ahora) ?? t("unos instantes")}</strong>;
}
