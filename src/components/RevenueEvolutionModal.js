"use client";

import { useMemo, useState } from "react";
import {
  X,
  TrendingUp,
  Calendar,
  Building2,
  Wallet,
  DollarSign,
  BarChart3,
  CheckCircle2,
  Clock,
  Sparkles,
} from "lucide-react";
import { properties as defaultProperties, getAttributionLabel } from "@/lib/data";

const MONTHS_SHORT = [
  "Ene", "Feb", "Mar", "Abr", "May", "Jun",
  "Jul", "Ago", "Sep", "Oct", "Nov", "Dic",
];

function calcNights(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const diff = (new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24);
  return Math.max(0, Math.round(diff));
}

function formatMonthKey(isoDate) {
  if (!isoDate) return null;
  const match = String(isoDate).match(/^(\d{4})-(\d{2})/);
  if (!match) return null;
  const [, year, month] = match;
  return {
    key: `${year}-${month}`,
    label: `${MONTHS_SHORT[parseInt(month, 10) - 1]} ${year}`,
  };
}

export default function RevenueEvolutionModal({
  isOpen,
  onClose,
  bookings = [],
  propertiesList = [],
  usdRate = null,
}) {
  const [rateType, setRateType] = useState("blue"); // "blue" | "oficial"

  const activeRate = useMemo(() => {
    if (!usdRate) return null;
    if (rateType === "oficial" && usdRate.oficialVenta) return usdRate.oficialVenta;
    return usdRate.blueVenta || usdRate.oficialVenta || null;
  }, [usdRate, rateType]);

  const toUsd = (ars) => {
    if (!activeRate || !ars) return null;
    return Math.round(ars / activeRate);
  };

  const metrics = useMemo(() => {
    const active = (bookings || []).filter((b) => b.status !== "cancelled");
    const props = propertiesList && propertiesList.length > 0 ? propertiesList : defaultProperties;

    let totalRevenue = 0;
    let totalCollected = 0;
    let totalNights = 0;

    // 1. Evolución por Mes de Estadía (Check-in)
    const byStayMonth = {};
    // 2. Evolución de Captación (Cuándo se creó la reserva)
    const byCreatedMonth = {};
    // 3. Desglose por Unidad
    const byUnit = {};
    props.forEach((p) => {
      byUnit[p.id] = {
        id: p.id,
        name: p.name,
        revenue: 0,
        collected: 0,
        nights: 0,
        count: 0,
      };
    });
    // 4. Desglose por Canal de Origen
    const bySource = {};

    active.forEach((b) => {
      const rev = Number(b.totalAmount || b.total_amount || 0);
      const paid = Number(b.depositPaid || b.deposit_paid || 0);
      const checkIn = b.checkIn || b.check_in || "";
      const checkOut = b.checkOut || b.check_out || "";
      const nights = calcNights(checkIn, checkOut);
      const pid = b.propertyId || b.property_id;

      totalRevenue += rev;
      totalCollected += paid;
      totalNights += nights;

      // Por mes de estadía
      const stayM = formatMonthKey(checkIn);
      if (stayM) {
        if (!byStayMonth[stayM.key]) {
          byStayMonth[stayM.key] = {
            key: stayM.key,
            label: stayM.label,
            revenue: 0,
            collected: 0,
            nights: 0,
            count: 0,
          };
        }
        byStayMonth[stayM.key].revenue += rev;
        byStayMonth[stayM.key].collected += paid;
        byStayMonth[stayM.key].nights += nights;
        byStayMonth[stayM.key].count += 1;
      }

      // Por mes de captación (created_at)
      const createdM = formatMonthKey(b.createdAt || b.created_at || checkIn);
      if (createdM) {
        if (!byCreatedMonth[createdM.key]) {
          byCreatedMonth[createdM.key] = {
            key: createdM.key,
            label: createdM.label,
            revenue: 0,
            count: 0,
          };
        }
        byCreatedMonth[createdM.key].revenue += rev;
        byCreatedMonth[createdM.key].count += 1;
      }

      // Por unidad
      if (pid) {
        if (!byUnit[pid]) {
          byUnit[pid] = {
            id: pid,
            name: b.property?.name || pid,
            revenue: 0,
            collected: 0,
            nights: 0,
            count: 0,
          };
        }
        byUnit[pid].revenue += rev;
        byUnit[pid].collected += paid;
        byUnit[pid].nights += nights;
        byUnit[pid].count += 1;
      }

      // Por canal
      const srcInfo = getAttributionLabel(b.source);
      const srcKey = srcInfo.label || "Web Orgánico";
      if (!bySource[srcKey]) {
        bySource[srcKey] = { label: srcKey, badge: srcInfo.badge, count: 0, revenue: 0 };
      }
      bySource[srcKey].count += 1;
      bySource[srcKey].revenue += rev;
    });

    const stayMonths = Object.values(byStayMonth).sort((a, b) => a.key.localeCompare(b.key));
    const maxStayRevenue = Math.max(1, ...stayMonths.map((m) => m.revenue));

    let runningRev = 0;
    let runningCount = 0;
    const createdMonths = Object.values(byCreatedMonth)
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((m) => {
        runningRev += m.revenue;
        runningCount += m.count;
        return { ...m, cumulativeRevenue: runningRev, cumulativeCount: runningCount };
      });
    const maxCreatedRevenue = Math.max(1, ...createdMonths.map((m) => m.revenue));

    const units = Object.values(byUnit).sort((a, b) => b.revenue - a.revenue);
    const maxUnitRevenue = Math.max(1, ...units.map((u) => u.revenue));

    const sources = Object.values(bySource).sort((a, b) => b.count - a.count);

    const pendingAmount = Math.max(0, totalRevenue - totalCollected);
    const collectedPct = totalRevenue > 0 ? Math.min(100, Math.round((totalCollected / totalRevenue) * 100)) : 0;
    const avgPerNight = totalNights > 0 ? Math.round(totalRevenue / totalNights) : 0;
    const avgTicket = active.length > 0 ? Math.round(totalRevenue / active.length) : 0;

    return {
      activeCount: active.length,
      totalRevenue,
      totalCollected,
      pendingAmount,
      collectedPct,
      totalNights,
      avgPerNight,
      avgTicket,
      stayMonths,
      maxStayRevenue,
      createdMonths,
      maxCreatedRevenue,
      units,
      maxUnitRevenue,
      sources,
    };
  }, [bookings, propertiesList]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-[1.5rem] sm:rounded-[2rem] max-w-3xl w-full border border-[#D7E0EB] shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden"
      >
        {/* Header Fijo */}
        <div className="shrink-0 px-5 pt-5 pb-4 sm:px-7 sm:pt-6 sm:pb-4 border-b border-[#EFEFEF] flex items-start justify-between gap-3 bg-white">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#1E293B] text-white shadow-xs">
              <BarChart3 className="size-5" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#1E293B] leading-tight">
                Evolución de Reservas e Ingresos
              </h2>
              <p className="text-xs text-[#5A697D] mt-0.5">
                Métricas de temporada, ritmo de captación y conversión a dólares del día
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar métricas"
            className="size-8 rounded-full bg-[#EFEFEF] hover:bg-[#D7E0EB] flex items-center justify-center text-[#5A697D] hover:text-[#1E293B] cursor-pointer shrink-0 transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Cuerpo Scrolleable */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-7 sm:py-5 space-y-6">
          {/* Selector de Cotización del Dólar */}
          {usdRate && (usdRate.blueVenta || usdRate.oficialVenta) && (
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#D7E0EB] p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[#1E293B]">
                <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                  <DollarSign className="size-4" />
                </span>
                <div>
                  <span className="font-bold block">Cotización del Día (Venta)</span>
                  <span className="text-[11px] text-[#5A697D]">
                    {rateType === "blue" ? "Dólar Blue" : "Dólar Oficial"}:{" "}
                    <strong className="text-[#1E293B]">
                      ${(activeRate || 0).toLocaleString("es-AR")} ARS
                    </strong>
                  </span>
                </div>
              </div>

              <div className="inline-flex rounded-xl bg-white p-1 border border-[#D7E0EB] text-xs font-semibold">
                {usdRate.blueVenta && (
                  <button
                    type="button"
                    onClick={() => setRateType("blue")}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      rateType === "blue"
                        ? "bg-[#1E293B] text-white font-bold shadow-2xs"
                        : "text-[#5A697D] hover:text-[#1E293B]"
                    }`}
                  >
                    Blue (${usdRate.blueVenta.toLocaleString("es-AR")})
                  </button>
                )}
                {usdRate.oficialVenta && (
                  <button
                    type="button"
                    onClick={() => setRateType("oficial")}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      rateType === "oficial"
                        ? "bg-[#1E293B] text-white font-bold shadow-2xs"
                        : "text-[#5A697D] hover:text-[#1E293B]"
                    }`}
                  >
                    Oficial (${usdRate.oficialVenta.toLocaleString("es-AR")})
                  </button>
                )}
              </div>
            </div>
          )}

          {/* KPI Cards Principales */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[#1E293B] text-white p-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                Total Proyectado
              </span>
              <div className="mt-1 text-2xl font-bold tabular-nums">
                ${metrics.totalRevenue.toLocaleString("es-AR")}
              </div>
              {toUsd(metrics.totalRevenue) !== null && (
                <div className="text-xs font-semibold text-emerald-300 mt-0.5 tabular-nums">
                  ≈ US$ {toUsd(metrics.totalRevenue).toLocaleString("es-AR")}
                </div>
              )}
              <div className="text-[11px] text-white/65 mt-2">
                {metrics.activeCount} reservas · {metrics.totalNights} noches
              </div>
            </div>

            <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200 p-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                Cobrado / Señas ({metrics.collectedPct}%)
              </span>
              <div className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
                ${metrics.totalCollected.toLocaleString("es-AR")}
              </div>
              {toUsd(metrics.totalCollected) !== null && (
                <div className="text-xs font-semibold text-emerald-700/80 mt-0.5 tabular-nums">
                  ≈ US$ {toUsd(metrics.totalCollected).toLocaleString("es-AR")}
                </div>
              )}
              <div className="mt-2 h-1.5 w-full rounded-full bg-emerald-200 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all"
                  style={{ width: `${metrics.collectedPct}%` }}
                />
              </div>
            </div>

            <div className="rounded-2xl bg-amber-50/80 border border-amber-200 p-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900">
                Saldo a Cobrar
              </span>
              <div className="mt-1 text-2xl font-bold text-amber-800 tabular-nums">
                ${metrics.pendingAmount.toLocaleString("es-AR")}
              </div>
              {toUsd(metrics.pendingAmount) !== null && (
                <div className="text-xs font-semibold text-amber-800/80 mt-0.5 tabular-nums">
                  ≈ US$ {toUsd(metrics.pendingAmount).toLocaleString("es-AR")}
                </div>
              )}
              <div className="text-[11px] text-amber-900/75 mt-2">
                Prom. ${metrics.avgPerNight.toLocaleString("es-AR")}/noche
              </div>
            </div>
          </div>

          {/* 1. Evolución por Mes de Estadía */}
          <div className="rounded-2xl bg-white border border-[#D7E0EB] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="size-4 text-[#1E293B]" />
                <h3 className="text-sm font-bold text-[#1E293B]">
                  Ingresos y Ocupación por Mes de Estadía
                </h3>
              </div>
              <span className="text-[11px] text-[#5A697D] font-medium">
                Ticket prom.: ${metrics.avgTicket.toLocaleString("es-AR")}
              </span>
            </div>

            {metrics.stayMonths.length === 0 ? (
              <p className="text-xs text-[#5A697D] text-center py-4">
                Todavía no hay reservas activas para graficar.
              </p>
            ) : (
              <div className="space-y-3.5">
                {metrics.stayMonths.map((m) => {
                  const totalWidth = Math.max(6, Math.round((m.revenue / metrics.maxStayRevenue) * 100));
                  const paidRatio = m.revenue > 0 ? Math.min(100, Math.round((m.collected / m.revenue) * 100)) : 0;
                  const mUsd = toUsd(m.revenue);
                  return (
                    <div key={m.key} className="space-y-1.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#1E293B]">{m.label}</span>
                          <span className="text-[11px] text-[#5A697D]">
                            {m.count} {m.count === 1 ? "reserva" : "reservas"} · {m.nights} noches
                          </span>
                        </div>
                        <div className="text-right tabular-nums">
                          <strong className="text-[#1E293B]">
                            ${m.revenue.toLocaleString("es-AR")}
                          </strong>
                          {mUsd !== null && (
                            <span className="text-[11px] text-emerald-700 font-semibold ml-1.5">
                              (US$ {mUsd.toLocaleString("es-AR")})
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="h-3 w-full rounded-full bg-[#EFEFEF] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#1E293B]/25 overflow-hidden transition-all"
                          style={{ width: `${totalWidth}%` }}
                        >
                          <div
                            className="h-full bg-emerald-600 rounded-full"
                            style={{ width: `${paidRatio}%` }}
                            title={`Cobrado: ${paidRatio}%`}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div className="flex items-center gap-4 pt-1 text-[11px] text-[#5A697D]">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-emerald-600 inline-block" />
                    Cobrado / Seña
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-[#1E293B]/25 inline-block" />
                    Saldo pendiente
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 2. Ritmo de Evolución de Ventas (Mes en que reservaron) */}
          {metrics.createdMonths.length > 0 && (
            <div className="rounded-2xl bg-white border border-[#D7E0EB] p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="size-4 text-[#1E293B]" />
                <h3 className="text-sm font-bold text-[#1E293B]">
                  Ritmo de Captación (Evolución por Mes de Reserva)
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {metrics.createdMonths.map((cm) => {
                  const pct = Math.max(8, Math.round((cm.revenue / metrics.maxCreatedRevenue) * 100));
                  return (
                    <div
                      key={cm.key}
                      className="rounded-xl bg-[#F8FAFC] border border-[#D7E0EB] p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#1E293B]">{cm.label}</span>
                        <span className="rounded-full bg-[#E7EEF5] px-2 py-0.5 text-[10px] font-bold text-[#1E293B]">
                          +{cm.count} {cm.count === 1 ? "reserva" : "reservas"}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between text-xs tabular-nums">
                        <strong className="text-emerald-700">
                          +${cm.revenue.toLocaleString("es-AR")}
                        </strong>
                        <span className="text-[11px] text-[#5A697D]">
                          Acum.: ${cm.cumulativeRevenue.toLocaleString("es-AR")}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                        <div
                          className="h-full bg-[#1E293B] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Rendimiento por Unidad + Canales */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white border border-[#D7E0EB] p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-3.5">
                <Building2 className="size-4 text-[#1E293B]" />
                <h3 className="text-sm font-bold text-[#1E293B]">
                  Rendimiento por Unidad
                </h3>
              </div>
              <div className="space-y-2.5">
                {metrics.units.map((u) => {
                  const pct = Math.round((u.revenue / metrics.maxUnitRevenue) * 100);
                  return (
                    <div key={u.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#1E293B]">
                          {u.name}{" "}
                          <span className="text-[11px] font-normal text-[#5A697D]">
                            ({u.count} res · {u.nights}n)
                          </span>
                        </span>
                        <strong className="text-[#1E293B] tabular-nums">
                          ${u.revenue.toLocaleString("es-AR")}
                        </strong>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#EFEFEF] overflow-hidden">
                        <div
                          className="h-full bg-[#1E293B] rounded-full"
                          style={{ width: `${Math.max(u.revenue > 0 ? 5 : 0, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#D7E0EB] p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-3.5">
                <Sparkles className="size-4 text-[#1E293B]" />
                <h3 className="text-sm font-bold text-[#1E293B]">
                  Origen de Reservas
                </h3>
              </div>
              <div className="space-y-2">
                {metrics.sources.map((s) => (
                  <div
                    key={s.label}
                    className="flex items-center justify-between rounded-xl bg-[#F8FAFC] border border-[#D7E0EB]/80 px-3 py-2 text-xs"
                  >
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${s.badge}`}>
                      {s.label}
                    </span>
                    <div className="text-right tabular-nums">
                      <strong className="text-[#1E293B] block">
                        {s.count} {s.count === 1 ? "reserva" : "reservas"}
                      </strong>
                      <span className="text-[11px] text-[#5A697D]">
                        ${s.revenue.toLocaleString("es-AR")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
