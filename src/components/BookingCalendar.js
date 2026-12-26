"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import {
  properties,
  getStoredProperties,
  formatDateDDMMAAAA,
  CONTRAST_PALETTE,
  getBookingColorMap,
  normalizeBookingPayments,
  getCleanNotes,
  normalizeWhatsAppNumber,
  getStoredSiteSettings,
} from "@/lib/data";
import {
  ChevronLeft,
  ChevronRight,
  X,
  Phone,
  Trash2,
  Calendar,
  Home,
  MapPin,
  Clock,
  Sparkles,
  Edit3,
  MessageCircle,
  Receipt,
  CheckCircle2,
  Wallet,
} from "lucide-react";

const STATUS_THEME = {
  confirmed: { bg: "#1E293B", label: "Confirmada" },
  pending: { bg: "#D97706", label: "Pendiente" },
  checked_in: { bg: "#059669", label: "En Estadía" },
  completed: { bg: "#64748B", label: "Completada" },
  cancelled: { bg: "#DC2626", label: "Cancelada" },
};


const MONTHS_ES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];
const DAYS_ES = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function dateStr(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function BookingModal({ booking, onClose, onDelete, onStatusUpdate, onEditBooking, onPayBalance, bookingColor }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmPayBalance, setConfirmPayBalance] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!booking) return null;

  const prop = properties.find(
    (p) => p.id === (booking.propertyId || booking.property_id)
  );
  const status = STATUS_THEME[booking.status] || STATUS_THEME.pending;
  const guestName = booking.guestName || booking.guest_name;
  const guestPhone = booking.guestPhone || booking.guest_phone;
  const guestResidence =
    booking.guestResidence || booking.guest_residence || "No especificado";
  const checkIn = booking.checkIn || booking.check_in;
  const checkOut = booking.checkOut || booking.check_out;
  const totalAmount = booking.totalAmount || booking.total_amount || 0;
  const depositPaid = booking.depositPaid || booking.deposit_paid || 0;
  const pendingAmount = totalAmount - depositPaid;
  const notes = getCleanNotes(booking.notes || booking.guest_notes || booking.guestNotes || "");
  const payments = normalizeBookingPayments(booking);

  const handleDelete = async () => {
    setLoading(true);
    if (onDelete) await onDelete(booking.id);
    setLoading(false);
    onClose();
  };

  const handleStatusChange = async (newStatus) => {
    setLoading(true);
    if (onStatusUpdate) await onStatusUpdate(booking.id, newStatus);
    setLoading(false);
  };

  const handleConfirmPayBalance = async (selectedMethod) => {
    if (!onPayBalance || pendingAmount <= 0) return;
    setLoading(true);
    try {
      await onPayBalance(booking.id, pendingAmount, selectedMethod);
      setConfirmPayBalance(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-[1.5rem] sm:rounded-[2rem] max-w-md w-full border border-[#D7E0EB] shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden"
      >
        {/* Header Fijo */}
        <div className="shrink-0 px-4 pt-4 pb-3 sm:px-6 sm:pt-6 sm:pb-4 border-b border-[#EFEFEF] bg-white">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2">
              {booking.status === "confirmed" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/90 shadow-2xs">
                  <span className="relative flex size-2 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full size-2 bg-emerald-500" />
                  </span>
                  <span>Confirmada</span>
                </span>
              ) : (
                <span
                  style={{ backgroundColor: status.bg }}
                  className="rounded-full px-3 py-1 text-xs font-bold text-white shadow-2xs"
                >
                  {status.label}
                </span>
              )}
              {bookingColor && (
                <span
                  style={{ backgroundColor: bookingColor.bg }}
                  className="size-3.5 rounded-full inline-block border border-white shadow-2xs"
                  title={`Color asignado en calendario: ${bookingColor.name}`}
                />
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar detalle"
              className="size-8 rounded-full bg-[#EFEFEF] flex items-center justify-center text-[#5A697D] hover:text-[#1E293B] cursor-pointer shrink-0"
            >
              <X className="size-4" />
            </button>
          </div>

          <h2 className="text-xl sm:text-2xl font-semibold text-[#1E293B] leading-tight truncate">
            {guestName}
          </h2>
          <p className="text-xs sm:text-sm text-[#5A697D] flex items-center gap-1.5 mt-1">
            <Home className="size-4 text-[#1E293B] shrink-0" />
            <span className="truncate">
              {prop?.name || booking.propertyId} · {booking.guests || 1} personas
            </span>
          </p>
        </div>

        {/* Cuerpo Scrolleable */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 sm:px-6 sm:py-4 space-y-3.5">
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl bg-[#EFEFEF]/70 p-2.5 sm:p-3 border border-[#D7E0EB]">
              <span className="text-[#5A697D] block font-medium text-[11px]">Check-in (14:00 hs)</span>
              <strong className="text-[#1E293B] text-xs sm:text-sm block mt-0.5">
                {formatDateDDMMAAAA(checkIn)}
              </strong>
            </div>
            <div className="rounded-xl bg-[#EFEFEF]/70 p-2.5 sm:p-3 border border-[#D7E0EB]">
              <span className="text-[#5A697D] block font-medium text-[11px]">Check-out (10:00 hs)</span>
              <strong className="text-[#1E293B] text-xs sm:text-sm block mt-0.5">
                {formatDateDDMMAAAA(checkOut)}
              </strong>
            </div>
            <div className="rounded-xl bg-[#EFEFEF]/70 p-2.5 sm:p-3 border border-[#D7E0EB]">
              <span className="text-[#5A697D] block font-medium text-[11px]">Teléfono</span>
              <strong className="text-[#1E293B] block mt-0.5 truncate">{guestPhone || "—"}</strong>
            </div>
            <div className="rounded-xl bg-[#EFEFEF]/70 p-2.5 sm:p-3 border border-[#D7E0EB] overflow-hidden">
              <span className="text-[#5A697D] block font-medium text-[11px]">Residencia</span>
              <strong className="text-[#1E293B] truncate block mt-0.5" title={guestResidence}>
                {guestResidence}
              </strong>
            </div>
          </div>

          {/* Desglose de Pagos: Total, Seña Abonada y Saldo */}
          <div className="rounded-2xl bg-[#E7EEF5]/70 p-3.5 border border-[#D7E0EB] grid grid-cols-3 gap-2 items-center">
            <div>
              <span className="text-[11px] text-[#5A697D] block font-medium">Total Estadía</span>
              <strong className="text-sm sm:text-base font-bold text-[#1E293B] block mt-0.5 tabular-nums">
                ${totalAmount.toLocaleString("es-AR")}
              </strong>
            </div>
            <div>
              <span className="text-[11px] text-[#5A697D] block font-medium">Abonado / Seña</span>
              <strong className="text-sm sm:text-base font-bold text-emerald-700 block mt-0.5 tabular-nums">
                ${depositPaid.toLocaleString("es-AR")}
              </strong>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-[#5A697D] block font-medium">Saldo Pendiente</span>
              <strong
                className={`text-sm sm:text-base font-bold block mt-0.5 tabular-nums ${
                  pendingAmount > 0 ? "text-amber-700" : "text-emerald-700 font-bold"
                }`}
              >
                {pendingAmount > 0
                  ? `$${pendingAmount.toLocaleString("es-AR")}`
                  : "Pagado ✓"}
              </strong>
            </div>
          </div>

          {/* Historial Detallado de Pagos con Fecha */}
          {payments.length > 0 && (
            <div className="rounded-2xl bg-white border border-[#D7E0EB] p-3 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B] flex items-center gap-1.5">
                  <Receipt className="size-3.5 text-[#1E293B]" />
                  <span>Historial de Pagos ({payments.length})</span>
                </span>
                {pendingAmount <= 0 && totalAmount > 0 && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="size-3" />
                    100% Saldado
                  </span>
                )}
              </div>
              <div className="space-y-1.5">
                {payments.map((p, idx) => (
                  <div
                    key={p.id || idx}
                    className="flex flex-wrap items-center justify-between gap-1.5 p-1.5 rounded-lg bg-[#F8FAFC] border border-slate-200/70 text-xs"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-700 text-[11px] flex items-center gap-1 bg-white border border-slate-200 px-1.5 py-0.5 rounded">
                        <Calendar className="size-2.5 text-slate-500" />
                        {formatDateDDMMAAAA(p.date)}
                      </span>
                      <span className="font-bold text-emerald-700 tabular-nums">
                        +${Number(p.amount).toLocaleString("es-AR")}
                      </span>
                      <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        {p.method || "Transferencia"}
                      </span>
                    </div>
                    {p.notes && (
                      <span className="text-[10px] text-slate-500 font-medium italic">
                        {p.notes}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Observaciones / Comentarios Internos */}
          {notes && (
            <div className="rounded-2xl bg-amber-50/90 border border-amber-200/90 p-3 text-xs">
              <span className="font-bold text-amber-900 block uppercase tracking-wider text-[11px] mb-1 flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-amber-700" />
                Observaciones / Comentarios:
              </span>
              <p className="text-amber-950 font-medium whitespace-pre-wrap">{notes}</p>
            </div>
          )}

          {/* En Admin: Actualizar Estado (en Cuidador, PAGO SALDO va fijo arriba de WhatsApp) */}
          {!onPayBalance && (
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#5A697D] mb-1.5">
                Actualizar Estado
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "pending", label: "Pendiente" },
                  { id: "confirmed", label: "Confirmada" },
                  { id: "checked_in", label: "En Estadía" },
                  { id: "completed", label: "Completada" },
                  { id: "cancelled", label: "Cancelada" },
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handleStatusChange(st.id)}
                    disabled={loading}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      booking.status === st.id
                        ? "bg-[#1E293B] text-white shadow-2xs"
                        : "bg-[#EFEFEF] text-[#5A697D] hover:text-[#1E293B]"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Fijo con Acciones */}
        <div className="shrink-0 px-4 py-3 sm:px-6 sm:py-4 border-t border-[#EFEFEF] bg-white space-y-2">
          {/* Control exclusivo Cuidador fijo encima de WhatsApp: PAGO SALDO -> EFECTIVO / TRANSFERENCIA */}
          {onPayBalance && (
            <div>
              {pendingAmount > 0 ? (
                !confirmPayBalance ? (
                  <button
                    type="button"
                    onClick={() => setConfirmPayBalance(true)}
                    disabled={loading}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-colors"
                  >
                    <Wallet className="size-4" />
                    <span>PAGO SALDO (${pendingAmount.toLocaleString("es-AR")})</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleConfirmPayBalance("cash")}
                      disabled={loading}
                      className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold tracking-wide cursor-pointer shadow-xs transition-colors disabled:opacity-60"
                    >
                      {loading ? "..." : "EFECTIVO"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleConfirmPayBalance("transfer")}
                      disabled={loading}
                      className="flex-1 py-2.5 rounded-xl bg-[#1E293B] hover:bg-[#0F172A] text-white text-xs font-bold tracking-wide cursor-pointer shadow-xs transition-colors disabled:opacity-60"
                    >
                      {loading ? "..." : "TRANSFERENCIA"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmPayBalance(false)}
                      disabled={loading}
                      aria-label="Cancelar cobro"
                      className="size-9 rounded-xl border border-[#D7E0EB] bg-[#EFEFEF] text-[#5A697D] hover:text-[#1E293B] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                )
              ) : (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 py-2 px-3 text-xs font-bold text-emerald-800 flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="size-4 text-emerald-600" />
                  <span>Saldo 100% Cobrado</span>
                </div>
              )}
            </div>
          )}

          {guestPhone && (() => {
            const normalizedPhone = normalizeWhatsAppNumber(guestPhone);
            const settings = getStoredSiteSettings();
            const aliasText = settings?.paymentAlias || "RENE.LASTONINAS";
            const holderText = settings?.paymentHolder || "";
            const waText =
              pendingAmount > 0
                ? `¡Hola ${(guestName || "").trim()}! Te escribo desde Dúplex Las Toninas por tu reserva en ${prop?.name || "el complejo"}. Te paso el alias para abonar el saldo ($${pendingAmount.toLocaleString("es-AR")}):\nAlias: ${aliasText}${holderText ? `\nTitular: ${holderText}` : ""}`
                : `¡Hola ${(guestName || "").trim()}! Te escribo desde Dúplex Las Toninas por tu reserva en ${prop?.name || "el complejo"}.\nAlias de pago: ${aliasText}`;
            return (
              <a
                href={`https://wa.me/${normalizedPhone}?text=${encodeURIComponent(waText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-xs"
              >
                <MessageCircle className="size-4" />
                <span>Contactar por WhatsApp</span>
              </a>
            );
          })()}

          <div className={`grid gap-2 ${onEditBooking ? "grid-cols-2" : "grid-cols-1"}`}>
            {onEditBooking && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditBooking(booking);
                }}
                className="w-full py-2 rounded-xl border border-[#D7E0EB] bg-[#F8FAFC] hover:bg-[#E7EEF5] text-[#1E293B] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
              >
                <Edit3 className="size-3.5 text-[#1E293B]" />
                <span>Editar</span>
              </button>
            )}

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="w-full py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                <span>Eliminar</span>
              </button>
            ) : (
              <div className="rounded-xl bg-red-50 border border-red-200 p-2 flex items-center justify-between gap-1.5 col-span-full">
                <span className="text-[11px] font-bold text-red-800 pl-1">
                  ¿Eliminar reserva?
                </span>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-[#D7E0EB] text-[11px] font-semibold cursor-pointer"
                  >
                    No
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={loading}
                    className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    {loading ? "..." : "Sí"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BookingCalendar({
  bookings = [],
  onDeleteBooking,
  onStatusUpdateBooking,
  onEditBooking,
  onPayBalance = null,
  isFullScreen = false,
  onCloseFullScreen = null,
  hideFooterControls = false,
  seamless = false,
  previewRange = null,
}) {
  const [propertiesList, setPropertiesList] = useState(getStoredProperties);
  const tableContainerRef = useRef(null);
  const [zoomScale, setZoomScale] = useState(1);
  const pinchStartDistRef = useRef(null);
  const pinchStartScaleRef = useRef(1);

  const getTouchDistance = (touches) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      pinchStartDistRef.current = getTouchDistance(e.touches);
      pinchStartScaleRef.current = zoomScale;
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const dist = getTouchDistance(e.touches);
      const ratio = dist / pinchStartDistRef.current;
      const nextScale = Math.min(1.4, Math.max(0.5, pinchStartScaleRef.current * ratio));
      setZoomScale(Number(nextScale.toFixed(2)));
    }
  };

  const handleTouchEnd = () => {
    pinchStartDistRef.current = null;
  };

  useEffect(() => {
    setPropertiesList(getStoredProperties());
    const handleSync = () => setPropertiesList(getStoredProperties());
    window.addEventListener("toninas_properties_changed", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener("toninas_properties_changed", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  const now = new Date();
  // Por defecto arrancamos en Diciembre (si estamos cerca de la temporada) o en el mes actual
  const initialMonth = now.getMonth() === 10 ? 11 : now.getMonth();
  const [startYear, setStartYear] = useState(now.getFullYear());
  const [startMonth, setStartMonth] = useState(initialMonth);
  const [monthsCount, setMonthsCount] = useState(5); // 5 meses correlativos (ej: Dic, Ene, Feb, Mar, Abr)
  const [selectedBooking, setSelectedBooking] = useState(null);

  const todayStr = now.toISOString().split("T")[0];

  // Lista correlativa de meses visibles en scroll continuo
  const monthsList = useMemo(() => {
    const list = [];
    let curY = startYear;
    let curM = startMonth;
    for (let i = 0; i < monthsCount; i++) {
      list.push({ year: curY, month: curM });
      curM++;
      if (curM > 11) {
        curM = 0;
        curY++;
      }
    }
    return list;
  }, [startYear, startMonth, monthsCount]);

  // Lista plana de todos los días correlativos continuos a lo largo de los meses
  const calendarDays = useMemo(() => {
    const days = [];
    monthsList.forEach(({ year, month }, monthIndex) => {
      const numDays = getDaysInMonth(year, month);
      for (let day = 1; day <= numDays; day++) {
        const currentDateStr = dateStr(year, month, day);
        const d = new Date(year, month, day);
        const dow = d.getDay();
        days.push({
          dateStr: currentDateStr,
          year,
          month,
          day,
          dow,
          isFirstDayOfMonth: day === 1,
          isLastDayOfMonth: day === numDays,
          monthName: MONTHS_ES[month],
          monthShort: MONTHS_ES[month].substring(0, 3).toUpperCase(),
          monthIndex,
        });
      }
    });
    return days;
  }, [monthsList]);

  const prevMonth = () => {
    if (startMonth === 0) {
      setStartYear((y) => y - 1);
      setStartMonth(11);
    } else {
      setStartMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (startMonth === 11) {
      setStartYear((y) => y + 1);
      setStartMonth(0);
    } else {
      setStartMonth((m) => m + 1);
    }
  };

  const scrollToMonth = (y, m) => {
    const el = document.getElementById(`cal-month-${y}-${m}`);
    if (el && tableContainerRef.current) {
      const container = tableContainerRef.current;
      const topPos = el.offsetTop - container.offsetTop;
      container.scrollTo({ top: Math.max(0, topPos - 10), behavior: "smooth" });
    }
  };

  const scrollToToday = () => {
    const el = document.getElementById(`cal-row-${todayStr}`);
    if (el && tableContainerRef.current) {
      const container = tableContainerRef.current;
      const topPos = el.offsetTop - container.offsetTop;
      container.scrollTo({ top: Math.max(0, topPos - 50), behavior: "smooth" });
    } else {
      setStartYear(now.getFullYear());
      setStartMonth(now.getMonth());
    }
  };

  // Asignación de colores contrastantes por reserva correlativa sincronizada con el resto de la app
  const bookingColorMap = useMemo(() => {
    return getBookingColorMap(bookings, propertiesList);
  }, [bookings, propertiesList]);

  // Asignación de día para mostrar el nombre: EXACTAMENTE UNA VEZ por cinta continua
  // Ubicado preferentemente en el centro de los días de estadía completa de todo el rango visible
  const bookingNameDayMap = useMemo(() => {
    const map = {};
    const activeBookings = (bookings || []).filter((b) => b.status !== "cancelled");

    activeBookings.forEach((b) => {
      const inDate = b.checkIn || b.check_in || "";
      const outDate = b.checkOut || b.check_out || "";
      if (!inDate || !outDate) return;

      const daysInRange = calendarDays.filter(
        (d) => d.dateStr >= inDate && d.dateStr <= outDate
      );
      if (daysInRange.length === 0) return;

      const stayingDays = daysInRange.filter(
        (d) => d.dateStr > inDate && d.dateStr < outDate
      );

      if (stayingDays.length > 0) {
        const midIndex = Math.floor(stayingDays.length / 2);
        map[b.id] = stayingDays[midIndex].dateStr;
      } else {
        const arrDay = daysInRange.find((d) => d.dateStr === inDate);
        map[b.id] = arrDay ? arrDay.dateStr : daysInRange[0].dateStr;
      }
    });

    return map;
  }, [bookings, calendarDays]);

  // Cuadrícula que gestiona check-in (14:00), check-out (10:00) y superposiciones 50/50 a través de todos los días continuos
  const cellGrid = useMemo(() => {
    const grid = {};
    propertiesList.forEach((prop) => {
      const propBookings = (bookings || []).filter((b) => {
        const pid = b.propertyId || b.property_id;
        return pid === prop.id && b.status !== "cancelled";
      });

      calendarDays.forEach((dayObj) => {
        const currentDate = dayObj.dateStr;

        // Huésped que sale hoy a las 10:00 hs
        const departing = propBookings.find((b) => {
          const checkOut = b.checkOut || b.check_out;
          return checkOut === currentDate;
        });

        // Huésped que entra hoy a las 14:00 hs
        const arriving = propBookings.find((b) => {
          const checkIn = b.checkIn || b.check_in;
          return checkIn === currentDate;
        });

        // Huésped que permanece todo el día (checkIn < currentDate < checkOut)
        const staying = propBookings.find((b) => {
          const checkIn = b.checkIn || b.check_in;
          const checkOut = b.checkOut || b.check_out;
          return checkIn < currentDate && currentDate < checkOut;
        });

        if (departing && arriving) {
          // SUPERPOSICIÓN: Toto sale 10:00 hs y Tito entra 14:00 hs el mismo día (50/50)
          grid[`${prop.id}-${currentDate}`] = {
            type: "overlap",
            departing,
            arriving,
          };
        } else if (departing) {
          // Solo egreso a las 10:00 hs (tarde libre)
          grid[`${prop.id}-${currentDate}`] = {
            type: "departure_only",
            departing,
          };
        } else if (arriving) {
          // Solo ingreso a las 14:00 hs (mañana libre)
          grid[`${prop.id}-${currentDate}`] = {
            type: "arrival_only",
            arriving,
          };
        } else if (staying) {
          // Estadía de día completo
          grid[`${prop.id}-${currentDate}`] = {
            type: "staying",
            booking: staying,
          };
        } else {
          grid[`${prop.id}-${currentDate}`] = null;
        }
      });
    });
    return grid;
  }, [bookings, propertiesList, calendarDays]);

  const startMonthLabel = `${MONTHS_ES[monthsList[0].month]} ${monthsList[0].year}`;
  const endMonthLabel = `${MONTHS_ES[monthsList[monthsList.length - 1].month]} ${monthsList[monthsList.length - 1].year}`;

  // Auto-scroll y ajuste de ventana de meses cuando hay previsualización de cotización
  const previewCheckIn = previewRange?.checkIn || "";
  const previewCheckOut = previewRange?.checkOut || "";
  const previewPropertyId = previewRange?.propertyId || "";

  useEffect(() => {
    if (!previewCheckIn) return;
    const match = String(previewCheckIn).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return;
    const targetY = parseInt(match[1], 10);
    const targetM = parseInt(match[2], 10) - 1;

    const isInVisibleMonths = monthsList.some(
      (m) => m.year === targetY && m.month === targetM
    );
    if (!isInVisibleMonths) {
      setStartYear(targetY);
      setStartMonth(targetM);
    }

    const timer = setTimeout(() => {
      if (!tableContainerRef.current) return;
      const container = tableContainerRef.current;
      const rowEl = container.querySelector(`[data-date="${previewCheckIn}"]`);
      if (rowEl) {
        const topPos = rowEl.offsetTop - container.offsetTop;
        container.scrollTo({ top: Math.max(0, topPos - 64), behavior: "smooth" });
      }
    }, 80);

    return () => clearTimeout(timer);
  }, [previewCheckIn, previewCheckOut, previewPropertyId]);

  const previewMidDate = useMemo(() => {
    if (!previewCheckIn || !previewCheckOut || previewCheckOut <= previewCheckIn) return null;
    const days = calendarDays.filter(
      (d) => d.dateStr > previewCheckIn && d.dateStr < previewCheckOut
    );
    if (days.length > 0) return days[Math.floor(days.length / 2)].dateStr;
    return previewCheckIn;
  }, [previewCheckIn, previewCheckOut, calendarDays]);

  return (
    <div className={isFullScreen ? "fixed inset-0 z-50 bg-white flex flex-col" : ""}>
      {isFullScreen && (
        <div className="px-3 py-2 border-b border-[#D7E0EB] bg-white flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onCloseFullScreen}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1E293B] text-white text-xs font-bold cursor-pointer"
          >
            <ChevronLeft className="size-4" />
            <span>Volver</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoomScale((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
              aria-label="Alejar calendario"
              className="size-8 rounded-lg border border-[#D7E0EB] bg-[#EFEFEF]/60 text-[#1E293B] font-bold text-sm flex items-center justify-center cursor-pointer"
            >
              -
            </button>
            <button
              type="button"
              onClick={() => setZoomScale(1)}
              className="px-2 h-8 rounded-lg border border-[#D7E0EB] bg-white text-[#1E293B] text-[11px] font-bold tabular-nums cursor-pointer"
            >
              {Math.round(zoomScale * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoomScale((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
              aria-label="Acercar calendario"
              className="size-8 rounded-lg border border-[#D7E0EB] bg-[#EFEFEF]/60 text-[#1E293B] font-bold text-sm flex items-center justify-center cursor-pointer"
            >
              +
            </button>
            <button
              type="button"
              onClick={scrollToToday}
              className="px-2.5 h-8 rounded-lg bg-[#1E293B] text-white text-xs font-bold cursor-pointer ml-1"
            >
              Hoy
            </button>
          </div>
        </div>
      )}

      {/* Calendar Table Wrapper con Scroll Continuo (Sin cabecera para máxima limpieza visual) */}
      <div
        ref={tableContainerRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`overflow-auto scroll-smooth ${
          isFullScreen
            ? "flex-1 bg-white"
            : seamless
            ? "max-h-[540px] sm:max-h-[600px] bg-white"
            : "max-h-[72vh] rounded-2xl border border-[#D7E0EB] bg-white shadow-2xs"
        }`}
      >
        <table
          style={{ zoom: zoomScale }}
          className="w-full border-separate border-spacing-0 table-fixed"
        >
          <thead>
            <tr>
              <th className="w-16 sm:w-20 sticky top-0 left-0 z-30 bg-[#1E293B] text-white/90 text-[10px] sm:text-xs font-bold uppercase py-3 sm:py-3.5 px-1.5 sm:px-2 text-center border-r border-white/10">
                Día / Mes
              </th>
              {propertiesList.map((prop) => {
                const isPreviewTargetCol =
                  Boolean(previewCheckIn && previewCheckOut && previewCheckOut > previewCheckIn) &&
                  previewPropertyId === prop.id;
                return (
                  <th
                    key={prop.id}
                    className={`w-32 sm:w-44 sticky top-0 z-20 text-white py-2.5 sm:py-3 px-2 text-center border-l border-white/10 transition-colors ${
                      isPreviewTargetCol ? "bg-sky-700" : "bg-[#1E293B]"
                    }`}
                  >
                    <div className="text-xs sm:text-sm font-bold truncate">{prop.name}</div>
                    <div className="text-[10px] sm:text-[11px] font-normal text-white/75 truncate">
                      Hasta {prop.capacity} pers. · ${(Number(prop.pricePerNight || prop.price_per_night || 0) / 1000).toFixed(0)}k
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {calendarDays.map((dayObj) => {
              const cellDateStr = dayObj.dateStr;
              const dow = dayObj.dow;
              const isWeekend = dow === 0 || dow === 6;
              const isToday = cellDateStr === todayStr;
              const isFirstDay = dayObj.isFirstDayOfMonth;

              return (
                <tr
                  key={cellDateStr}
                  data-date={cellDateStr}
                  id={isFirstDay ? `cal-month-${dayObj.year}-${dayObj.month}` : isToday ? `cal-row-${todayStr}` : undefined}
                  className={`h-12 ${isFirstDay && dayObj.monthIndex > 0 ? "border-t-2 border-[#CBD5E1]" : ""}`}
                >
                  <th
                    scope="row"
                    className={`sticky left-0 z-10 border-r border-b border-[#D7E0EB] text-center p-0 select-none ${
                      isToday
                        ? "bg-[#1E293B] text-white"
                        : isWeekend
                        ? "bg-[#EFEFEF] text-[#1E293B]"
                        : "bg-white text-[#5A697D]"
                    }`}
                  >
                    <div className="flex flex-col items-center justify-center py-1">
                      {isFirstDay ? (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-[#1E293B] text-white mb-0.5 shadow-2xs">
                          {dayObj.monthShort}
                        </span>
                      ) : (
                        <span className="text-[9px] font-extrabold uppercase text-[#5A697D]/80 leading-none mb-0.5">
                          {dayObj.monthShort}
                        </span>
                      )}
                      <span className="text-sm font-bold leading-none">{dayObj.day}</span>
                      <span className="text-[10px] opacity-75 mt-0.5">{DAYS_ES[dow]}</span>
                    </div>
                  </th>

                  {propertiesList.map((prop) => {
                    const info = cellGrid[`${prop.id}-${cellDateStr}`];
                    const hasActivePreview =
                      Boolean(previewCheckIn && previewCheckOut && previewCheckOut > previewCheckIn) &&
                      previewPropertyId === prop.id;
                    const isPrevArrival = hasActivePreview && cellDateStr === previewCheckIn;
                    const isPrevDeparture = hasActivePreview && cellDateStr === previewCheckOut;
                    const isPrevMiddle =
                      hasActivePreview && cellDateStr > previewCheckIn && cellDateStr < previewCheckOut;
                    const inPreview = isPrevArrival || isPrevMiddle || isPrevDeparture;

                    // 1. Día completamente libre (con soporte de previsualización de cotización)
                    if (!info) {
                      if (isPrevArrival) {
                        return (
                          <td
                            key={prop.id}
                            className="border-l border-[#EFEFEF] p-0 h-12 align-top"
                            style={{ borderBottom: "none" }}
                          >
                            <div className="h-full w-[calc(100%-8px)] mx-auto flex flex-col justify-end pt-[2px] pb-0">
                              <div className="h-[24px] w-full flex items-center justify-center px-1.5 rounded-t-lg rounded-b-none border-2 border-b-0 border-dashed border-sky-500 bg-sky-100/90 text-sky-900 text-[9px] font-extrabold uppercase tracking-wide select-none">
                                Cotiz · Entra 14h
                              </div>
                            </div>
                          </td>
                        );
                      }
                      if (isPrevDeparture) {
                        return (
                          <td
                            key={prop.id}
                            className="border-l border-b border-[#EFEFEF] p-0 h-12 align-top"
                          >
                            <div className="h-full w-[calc(100%-8px)] mx-auto flex flex-col justify-start pt-0 pb-[2px]">
                              <div className="h-[22px] w-full flex items-center justify-center px-1.5 rounded-t-none rounded-b-lg border-2 border-t-0 border-dashed border-sky-500 bg-sky-100/90 text-sky-900 text-[9px] font-extrabold uppercase tracking-wide select-none">
                                Cotiz · Sale 10h
                              </div>
                            </div>
                          </td>
                        );
                      }
                      if (isPrevMiddle) {
                        const isMidLabel = previewMidDate === cellDateStr;
                        return (
                          <td
                            key={prop.id}
                            className="border-l border-[#EFEFEF] p-0 h-12 align-middle"
                            style={{ borderBottom: "none" }}
                          >
                            <div className="h-full w-[calc(100%-8px)] mx-auto flex flex-col items-center justify-center px-1 border-x-2 border-dashed border-sky-500 bg-sky-100/85 text-sky-900 select-none">
                              {isMidLabel && (
                                <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-sky-900 bg-white/80 px-2 py-0.5 rounded-full shadow-2xs">
                                  ✓ Libre · Cotiz.
                                </span>
                              )}
                            </div>
                          </td>
                        );
                      }

                      return (
                        <td
                          key={prop.id}
                          className="border-l border-b border-[#EFEFEF] p-0"
                        />
                      );
                    }

                    // 2. SUPERPOSICIÓN: Turnaround día 50/50 (Toto sale 10h y Tito entra 14h)
                    if (info.type === "overlap") {
                      const colDep = bookingColorMap[info.departing.id] || CONTRAST_PALETTE[0];
                      const colArr = bookingColorMap[info.arriving.id] || CONTRAST_PALETTE[1];
                      const isDepNameDay = bookingNameDayMap[info.departing.id] === cellDateStr;
                      const isArrNameDay = bookingNameDayMap[info.arriving.id] === cellDateStr;
                      const nameDep = (info.departing.guestName || info.departing.guest_name || "").trim().split(" ")[0];
                      const nameArr = (info.arriving.guestName || info.arriving.guest_name || "").trim().split(" ")[0];
                      const outDate = info.arriving.checkOut || info.arriving.check_out || "";
                      const continuesToTomorrow = outDate > cellDateStr;

                      return (
                        <td
                          key={prop.id}
                          className={`border-l border-[#EFEFEF] p-0 h-12 align-top relative ${
                            inPreview ? "ring-2 ring-inset ring-red-500 bg-red-500/20" : ""
                          }`}
                          style={{ borderBottom: continuesToTomorrow ? "none" : "1px solid #EFEFEF" }}
                        >
                          {inPreview && (
                            <span className="pointer-events-none absolute top-0.5 right-1 z-10 rounded bg-red-600 px-1 py-0.5 text-[8px] font-black uppercase text-white shadow-xs">
                              ⚠ Choca
                            </span>
                          )}
                          <div className="h-full w-[calc(100%-8px)] mx-auto flex flex-col justify-between pt-[1px] pb-0">
                            {/* Mitad Superior: Huésped saliente hasta 10:00 hs (Termina redondeado) */}
                            <div
                              onClick={() => setSelectedBooking(info.departing)}
                              style={{ backgroundColor: colDep.bg }}
                              className="h-[21px] w-full cursor-pointer flex items-center justify-between px-2 rounded-t-none rounded-b-lg hover:brightness-110 transition-all text-white font-bold text-[11px] shadow-2xs select-none"
                              title={`${info.departing.guestName || info.departing.guest_name} - Sale hoy a las 10:00 hs`}
                            >
                              {isDepNameDay ? (
                                <>
                                  <span className="truncate text-xs font-black uppercase tracking-wide">{nameDep}</span>
                                  <span className="text-[9px] font-semibold opacity-95 shrink-0 ml-1 bg-black/30 px-1 py-0.2 rounded">
                                    Sale 10h
                                  </span>
                                </>
                              ) : (
                                <span className="text-[9px] font-bold text-white/95 uppercase mx-auto">
                                  Sale 10:00 hs
                                </span>
                              )}
                            </div>

                            {/* Mitad Inferior: Huésped entrante desde 14:00 hs (Empieza redondeado y conecta abajo sin cortes) */}
                            <div
                              onClick={() => setSelectedBooking(info.arriving)}
                              style={{ backgroundColor: colArr.bg }}
                              className="h-[23px] w-full cursor-pointer flex items-center justify-between px-2 rounded-t-lg rounded-b-none hover:brightness-110 transition-all text-white font-bold text-[11px] shadow-2xs select-none"
                              title={`${info.arriving.guestName || info.arriving.guest_name} - Entra hoy a las 14:00 hs`}
                            >
                              {isArrNameDay ? (
                                <>
                                  <span className="truncate text-xs font-black uppercase tracking-wide">{nameArr}</span>
                                  <span className="text-[9px] font-semibold opacity-95 shrink-0 ml-1 bg-black/30 px-1 py-0.2 rounded">
                                    Entra 14h
                                  </span>
                                </>
                              ) : (
                                <span className="text-[9px] font-bold text-white/95 uppercase mx-auto">
                                  Entra 14:00 hs
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                      );
                    }

                    // 3. SOLO EGRESO: Huésped sale a las 10:00 hs, tarde disponible
                    if (info.type === "departure_only") {
                      const colDep = bookingColorMap[info.departing.id] || CONTRAST_PALETTE[0];
                      const isDepNameDay = bookingNameDayMap[info.departing.id] === cellDateStr;
                      const nameDep = (info.departing.guestName || info.departing.guest_name || "").trim().split(" ")[0];
                      const hasConflict = isPrevMiddle || isPrevDeparture;

                      return (
                        <td
                          key={prop.id}
                          className={`border-l border-b border-[#EFEFEF] p-0 h-12 align-top relative ${
                            hasConflict ? "ring-2 ring-inset ring-red-500 bg-red-500/20" : ""
                          }`}
                        >
                          {hasConflict && (
                            <span className="pointer-events-none absolute top-0.5 right-1 z-10 rounded bg-red-600 px-1 py-0.5 text-[8px] font-black uppercase text-white shadow-xs">
                              ⚠ Choca
                            </span>
                          )}
                          <div className="h-full w-[calc(100%-8px)] mx-auto flex flex-col justify-between pt-[1px] pb-[2px] gap-[2px]">
                            {/* Mitad Superior: Huésped saliente hasta 10:00 hs (Termina redondeado) */}
                            <div
                              onClick={() => setSelectedBooking(info.departing)}
                              style={{ backgroundColor: colDep.bg }}
                              className="h-[21px] w-full cursor-pointer flex items-center justify-between px-2 rounded-t-none rounded-b-lg hover:brightness-110 transition-all text-white font-bold text-[11px] shadow-2xs select-none"
                              title={`${info.departing.guestName || info.departing.guest_name} - Sale hoy a las 10:00 hs`}
                            >
                              {isDepNameDay ? (
                                <>
                                  <span className="truncate text-xs font-black uppercase tracking-wide">{nameDep}</span>
                                  <span className="text-[9px] font-semibold opacity-95 shrink-0 ml-1 bg-black/30 px-1 py-0.2 rounded">
                                    Sale 10h
                                  </span>
                                </>
                              ) : (
                                <span className="text-[9px] font-bold text-white/95 uppercase mx-auto">
                                  Sale 10:00 hs
                                </span>
                              )}
                            </div>

                            {isPrevArrival ? (
                              <div className="h-[22px] w-full flex items-center justify-center px-1 rounded-t-lg border-2 border-b-0 border-dashed border-sky-500 bg-sky-100/95 text-sky-900 text-[9px] font-extrabold uppercase select-none">
                                Cotiz · Entra 14h
                              </div>
                            ) : (
                              <div className="h-[20px] w-full flex items-center justify-center px-1 text-[9px] font-medium text-emerald-800/80 bg-emerald-50/60 border border-dashed border-emerald-200/80 rounded-md select-none">
                                Libre desde 10h
                              </div>
                            )}
                          </div>
                        </td>
                      );
                    }

                    // 4. SOLO INGRESO: Huésped entra a las 14:00 hs, mañana disponible
                    if (info.type === "arrival_only") {
                      const colArr = bookingColorMap[info.arriving.id] || CONTRAST_PALETTE[0];
                      const isArrNameDay = bookingNameDayMap[info.arriving.id] === cellDateStr;
                      const nameArr = (info.arriving.guestName || info.arriving.guest_name || "").trim().split(" ")[0];
                      const outDate = info.arriving.checkOut || info.arriving.check_out || "";
                      const continuesToTomorrow = outDate > cellDateStr;
                      const hasConflict = isPrevMiddle || isPrevArrival;

                      return (
                        <td
                          key={prop.id}
                          className={`border-l border-[#EFEFEF] p-0 h-12 align-top relative ${
                            hasConflict ? "ring-2 ring-inset ring-red-500 bg-red-500/20" : ""
                          }`}
                          style={{ borderBottom: continuesToTomorrow ? "none" : "1px solid #EFEFEF" }}
                        >
                          {hasConflict && (
                            <span className="pointer-events-none absolute top-0.5 right-1 z-10 rounded bg-red-600 px-1 py-0.5 text-[8px] font-black uppercase text-white shadow-xs">
                              ⚠ Choca
                            </span>
                          )}
                          <div className="h-full w-[calc(100%-8px)] mx-auto flex flex-col justify-between pt-[2px] pb-0">
                            {isPrevDeparture ? (
                              <div className="h-[21px] w-full flex items-center justify-center px-1 rounded-b-lg border-2 border-t-0 border-dashed border-sky-500 bg-sky-100/95 text-sky-900 text-[9px] font-extrabold uppercase select-none mb-[2px]">
                                Cotiz · Sale 10h
                              </div>
                            ) : (
                              <div className="h-[20px] w-full flex items-center justify-center px-1 text-[9px] font-medium text-emerald-800/80 bg-emerald-50/60 border border-dashed border-emerald-200/80 rounded-md select-none mb-[2px]">
                                Libre hasta 14h
                              </div>
                            )}

                            {/* Mitad Inferior: Huésped entrante desde 14:00 hs (Empieza redondeado y conecta abajo sin cortes) */}
                            <div
                              onClick={() => setSelectedBooking(info.arriving)}
                              style={{ backgroundColor: colArr.bg }}
                              className="h-[24px] w-full cursor-pointer flex items-center justify-between px-2 rounded-t-lg rounded-b-none hover:brightness-110 transition-all text-white font-bold text-[11px] shadow-2xs select-none"
                              title={`${info.arriving.guestName || info.arriving.guest_name} - Entra hoy a las 14:00 hs`}
                            >
                              {isArrNameDay ? (
                                <>
                                  <span className="truncate text-xs font-black uppercase tracking-wide">{nameArr}</span>
                                  <span className="text-[9px] font-semibold opacity-95 shrink-0 ml-1 bg-black/30 px-1 py-0.2 rounded">
                                    Entra 14h
                                  </span>
                                </>
                              ) : (
                                <span className="text-[9px] font-bold text-white/95 uppercase mx-auto">
                                  Entra 14:00 hs
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                      );
                    }

                    // 5. ESTADÍA COMPLETA: Bloque continuo de día completo sin cortes entre meses
                    if (info.type === "staying") {
                      const color = bookingColorMap[info.booking.id] || CONTRAST_PALETTE[0];
                      const isNameDay = bookingNameDayMap[info.booking.id] === cellDateStr;
                      const guestName = (info.booking.guestName || info.booking.guest_name || "").trim().split(" ")[0];
                      const guestResidence = (info.booking.guestResidence || info.booking.guest_residence || "").trim();
                      const inDate = info.booking.checkIn || info.booking.check_in || "";
                      const outDate = info.booking.checkOut || info.booking.check_out || "";
                      const continuesFromYesterday = inDate < cellDateStr;
                      const continuesToTomorrow = outDate > cellDateStr;

                      return (
                        <td
                          key={prop.id}
                          className={`border-l border-[#EFEFEF] p-0 h-12 align-middle relative ${
                            inPreview ? "ring-2 ring-inset ring-red-500 bg-red-500/20" : ""
                          }`}
                          style={{ borderBottom: continuesToTomorrow ? "none" : "1px solid #EFEFEF" }}
                        >
                          {inPreview && (
                            <span className="pointer-events-none absolute top-0.5 right-1 z-10 rounded bg-red-600 px-1 py-0.5 text-[8px] font-black uppercase text-white shadow-xs">
                              ⚠ Choca
                            </span>
                          )}
                          <div
                            onClick={() => setSelectedBooking(info.booking)}
                            style={{ backgroundColor: color.bg }}
                            className={`h-full w-[calc(100%-8px)] mx-auto cursor-pointer flex items-center justify-center px-2 hover:brightness-110 transition-all text-white font-bold select-none ${
                              !continuesFromYesterday ? "rounded-t-lg" : "rounded-t-none"
                            } ${
                              !continuesToTomorrow ? "rounded-b-lg" : "rounded-b-none"
                            }`}
                            title={`${info.booking.guestName || info.booking.guest_name}${guestResidence ? ` (${guestResidence})` : ""} - En estadía (${formatDateDDMMAAAA(inDate)} al ${formatDateDDMMAAAA(outDate)})`}
                          >
                            {isNameDay && (
                              <div className="flex flex-col items-center justify-center max-w-full px-1 leading-tight">
                                <span className="text-sm sm:text-base font-black tracking-wider uppercase text-white drop-shadow-md select-none truncate max-w-full">
                                  {guestName}
                                </span>
                                {guestResidence && guestResidence !== "No especificado" && (
                                  <span className="text-[9px] sm:text-[10px] font-semibold tracking-wide uppercase text-white/85 drop-shadow-xs select-none truncate max-w-full">
                                    {guestResidence}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                      );
                    }

                    return (
                      <td
                        key={prop.id}
                        className="border-l border-b border-[#EFEFEF] p-0"
                      />
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Controles y Leyenda al Pie del Calendario (Oculto en pantalla completa o vista limpia) */}
      {!isFullScreen && !hideFooterControls && (
      <div className="mt-4 space-y-3">
        {/* Fila 1: Navegación de Meses, Salto Rápido y Selector de Rango */}
        <div className="p-3.5 rounded-2xl bg-[#EFEFEF]/80 border border-[#D7E0EB] flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Navegación < Rango de Meses > Hoy */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Mes anterior"
              title="Mover ventana de meses un mes hacia atrás"
              className="size-9 rounded-xl border border-[#D7E0EB] bg-white flex items-center justify-center text-[#1E293B] hover:bg-[#E7EEF5] cursor-pointer shadow-2xs transition-colors"
            >
              <ChevronLeft className="size-4" />
            </button>
            <div className="min-w-[170px] text-center text-xs sm:text-sm font-bold text-[#1E293B] bg-white px-3 py-2 rounded-xl border border-[#D7E0EB] shadow-2xs">
              {startMonthLabel} — {endMonthLabel}
            </div>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Mes siguiente"
              title="Mover ventana de meses un mes hacia adelante"
              className="size-9 rounded-xl border border-[#D7E0EB] bg-white flex items-center justify-center text-[#1E293B] hover:bg-[#E7EEF5] cursor-pointer shadow-2xs transition-colors"
            >
              <ChevronRight className="size-4" />
            </button>
            <button
              type="button"
              onClick={scrollToToday}
              className="px-3.5 py-2 rounded-xl bg-[#1E293B] hover:bg-[#0F172A] text-white text-xs font-semibold cursor-pointer shadow-2xs transition-colors"
            >
              Hoy
            </button>
          </div>

          {/* Barra de Acceso Rápido a cada Mes */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A697D] shrink-0 mr-1 flex items-center gap-1">
              <Calendar className="size-3.5 text-[#1E293B]" />
              <span>Ir a:</span>
            </span>
            {monthsList.map((m) => (
              <button
                key={`${m.year}-${m.month}`}
                type="button"
                onClick={() => scrollToMonth(m.year, m.month)}
                className="px-2.5 py-1 rounded-lg border border-[#D7E0EB] bg-white hover:bg-[#1E293B] hover:text-white text-xs font-bold text-[#1E293B] shrink-0 transition-all cursor-pointer shadow-2xs flex items-center gap-1"
              >
                <span>{MONTHS_ES[m.month]}</span>
                <span className="text-[10px] opacity-75 font-normal">{m.year}</span>
              </button>
            ))}
          </div>

          {/* Selector de meses a mostrar */}
          <div className="inline-flex rounded-xl bg-white p-1 border border-[#D7E0EB] text-xs font-semibold shrink-0 shadow-2xs">
            <button
              type="button"
              onClick={() => setMonthsCount(3)}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                monthsCount === 3
                  ? "bg-[#1E293B] text-white shadow-2xs font-bold"
                  : "text-[#5A697D] hover:text-[#1E293B]"
              }`}
            >
              3 Meses
            </button>
            <button
              type="button"
              onClick={() => setMonthsCount(5)}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                monthsCount === 5
                  ? "bg-[#1E293B] text-white shadow-2xs font-bold"
                  : "text-[#5A697D] hover:text-[#1E293B]"
              }`}
            >
              5 Meses
            </button>
            <button
              type="button"
              onClick={() => setMonthsCount(12)}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                monthsCount === 12
                  ? "bg-[#1E293B] text-white shadow-2xs font-bold"
                  : "text-[#5A697D] hover:text-[#1E293B]"
              }`}
            >
              Año Completo
            </button>
          </div>
        </div>

        {/* Fila 2: Leyenda de Turnos de Estadía y Colores Alternados */}
        <div className="p-3.5 rounded-2xl bg-[#EFEFEF]/70 border border-[#D7E0EB] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 font-bold text-[#1E293B]">
              <Clock className="size-3.5 text-[#1E293B]" />
              <span>Turnos de Estadía:</span>
            </div>
            <div className="flex items-center gap-1.5 text-[#5A697D]">
              <span className="inline-block size-3 rounded-xs bg-[#1E293B]" />
              <span>Mitad Sup: <strong>Sale 10:00 hs</strong></span>
            </div>
            <div className="flex items-center gap-1.5 text-[#5A697D]">
              <span className="inline-block size-3 rounded-xs bg-[#D97706]" />
              <span>Mitad Inf: <strong>Entra 14:00 hs</strong></span>
            </div>
            <span className="text-[#5A697D] hidden lg:inline">·</span>
            <span className="text-xs text-[#5A697D] hidden lg:inline">
              Días correlativos sin cortes entre meses · Salida 10:00 hs / Entrada 14:00 hs
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A697D]">
              Colores Alternados:
            </span>
            <div className="flex items-center gap-1">
              {CONTRAST_PALETTE.slice(0, 5).map((c, i) => (
                <span
                  key={i}
                  style={{ backgroundColor: c.bg }}
                  className="size-3 rounded-full inline-block border border-white shadow-2xs"
                  title={c.name}
                />
              ))}
              <span className="text-[11px] text-[#5A697D] ml-1">Distinción inmediata</span>
            </div>
          </div>
        </div>
      </div>
      )}

      {selectedBooking && (() => {
        const liveBooking = bookings.find((b) => b.id === selectedBooking.id) || selectedBooking;
        return (
          <BookingModal
            booking={liveBooking}
            bookingColor={bookingColorMap[liveBooking.id]}
            onClose={() => setSelectedBooking(null)}
            onDelete={onDeleteBooking}
            onStatusUpdate={onStatusUpdateBooking}
            onEditBooking={onEditBooking}
            onPayBalance={onPayBalance}
          />
        );
      })()}
    </div>
  );
}
