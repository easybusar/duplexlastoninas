"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  mockBookings,
  getStoredBookings,
  properties as staticProperties,
  getStoredProperties,
  getStoredSiteSettings,
  normalizeWhatsAppNumber,
  buildWhatsAppUrl,
  getStatusLabel,
  formatDateDDMMAAAA,
  calculateTotal,
  calculateStayPrice,
  isDateRangeAvailable,
  EXPENSE_CATEGORIES,
  CONTRAST_PALETTE,
  hexToRgba,
  getBookingColorMap,
  extractBookingColor,
  normalizeBookingPayments,
  getCleanNotes,
  getAttributionLabel,
  fetchUsdExchangeRate,
  getCachedUsdRate,
  formatAvailabilityNoticeDates,
  detectBookingGaps,
  formatShortDayMonth,
  diffNightsIso,
} from "@/lib/data";
import { siteContent } from "@/lib/content";
import BookingCalendar from "@/components/BookingCalendar";
import PropiedadesAdmin from "@/components/PropiedadesAdmin";
import RevenueEvolutionModal from "@/components/RevenueEvolutionModal";
import {
  getBookings,
  getProperties,
  getSiteSettings,
  updateSiteSettings,
  updateBookingStatus,
  updateBooking,
  deleteBooking,
  createBooking,
  getExpenses,
  createExpense,
  deleteExpense,
} from "@/lib/supabase";
import {
  LayoutDashboard,
  ClipboardList,
  Calendar,
  Wallet,
  Building2,
  Settings,
  MessageCircle,
  ArrowUpRight,
  LogOut,
  CheckCircle2,
  Clock,
  TrendingUp,
  Trash2,
  Phone,
  Check,
  CreditCard,
  Plus,
  X,
  MapPin,
  AlertCircle,
  Save,
  Edit3,
  Percent,
  Sparkles,
  Receipt,
  Lock,
  Copy,
  Users,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "dashboard", icon: LayoutDashboard, label: "Resumen" },
  { id: "reservas", icon: ClipboardList, label: "Reservas" },
  { id: "calendario", icon: Calendar, label: "Calendario" },
  { id: "pagos", icon: Wallet, label: "Pagos y Señas" },
  { id: "propiedades", icon: Building2, label: "Unidades" },
  { id: "configuracion", icon: Settings, label: "WhatsApp y Config" },
];

// ─── Modal para Cargar Reserva Manual ───────────────────────────────────────
function ManualBookingModal({ isOpen, onClose, onSave, propertiesList, siteSettings, bookings = [] }) {
  const [propertyId, setPropertyId] = useState(propertiesList[0]?.id || "duplex-1");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestResidence, setGuestResidence] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(4);
  const [totalAmount, setTotalAmount] = useState("");
  const [depositPaid, setDepositPaid] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Transferencia");
  const [status, setStatus] = useState("confirmed");
  const [notes, setNotes] = useState("");
  const [seasonalDetails, setSeasonalDetails] = useState(null);
  const [saving, setSaving] = useState(false);
  const [collisionWarning, setCollisionWarning] = useState(false);

  const isUnitAvailable = (pid, cIn, cOut) => {
    if (!cIn || !cOut || cOut <= cIn) return true;
    const startDate = new Date(cIn);
    const endDate = new Date(cOut);
    return !(bookings || []).some((b) => {
      const bPid = b.propertyId || b.property_id;
      if (bPid !== pid) return false;
      if (b.status === "cancelled") return false;
      const bStart = new Date(b.checkIn || b.check_in);
      const bEnd = new Date(b.checkOut || b.check_out);
      return startDate < bEnd && endDate > bStart;
    });
  };

  const hasValidDates = Boolean(checkIn && checkOut && checkOut > checkIn);

  const availableProperties = useMemo(() => {
    if (!hasValidDates) return propertiesList;
    return propertiesList.filter((p) =>
      isUnitAvailable(p.id, checkIn, checkOut)
    );
  }, [hasValidDates, checkIn, checkOut, propertiesList, bookings]);

  useEffect(() => {
    if (hasValidDates && availableProperties.length > 0) {
      const stillAvailable = availableProperties.some((p) => p.id === propertyId);
      if (!stillAvailable) {
        setPropertyId(availableProperties[0].id);
      }
    }
  }, [hasValidDates, availableProperties, propertyId]);

  const selectedProp = propertiesList.find((p) => p.id === propertyId);

  // Recalcular montos automáticamente cuando cambian fechas o propiedad
  useEffect(() => {
    if (checkIn && checkOut && selectedProp) {
      const calc = calculateStayPrice(
        selectedProp,
        checkIn,
        checkOut,
        siteSettings?.depositPercentage || 50
      );
      setTotalAmount(calc.total.toString());
      setDepositPaid(calc.deposit.toString());
      setSeasonalDetails(calc.hasSeasonalRate ? calc : null);

      // Verificar si hay colisión de fechas
      const available = isUnitAvailable(propertyId, checkIn, checkOut);
      setCollisionWarning(!available);
    }
  }, [checkIn, checkOut, propertyId, selectedProp, bookings]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      alert("La fecha de salida debe ser posterior a la de llegada.");
      return;
    }
    if (!isUnitAvailable(propertyId, checkIn, checkOut)) {
      alert("La unidad seleccionada ya está ocupada en esas fechas. Elegí otra unidad disponible.");
      return;
    }
    setSaving(true);
    try {
      const created = await createBooking({
        property_id: propertyId,
        guest_name: guestName,
        guest_phone: guestPhone,
        guest_residence: guestResidence || "Las Toninas",
        check_in: checkIn,
        check_out: checkOut,
        guests: parseInt(guests, 10),
        total_amount: parseFloat(totalAmount || 0),
        deposit_paid: parseFloat(depositPaid || 0),
        payment_method: paymentMethod,
        status,
        guest_notes: notes,
        source: "admin_manual",
      });
      onSave(created);
      onClose();
    } catch (err) {
      alert("Error al guardar reserva: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-[2rem] p-6 sm:p-8 max-w-2xl w-full border border-[#D7E0EB] shadow-2xl my-8">
        <div className="flex items-center justify-between pb-4 border-b border-[#EFEFEF] mb-5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#1E293B] text-white">
              <Plus className="size-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-[#1E293B]">
                Cargar Reserva Manual
              </h2>
              <p className="text-xs text-[#5A697D]">
                Registrá una reserva directa de WhatsApp, llamada o mostrador
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="size-8 rounded-full bg-[#EFEFEF] flex items-center justify-center text-[#5A697D] hover:text-[#1E293B] cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="manual-property"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Unidad *
              </label>
              <select
                id="manual-property"
                value={availableProperties.length === 0 ? "" : propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                required
                disabled={hasValidDates && availableProperties.length === 0}
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-semibold text-[#1E293B] disabled:opacity-60"
              >
                {hasValidDates && availableProperties.length === 0 ? (
                  <option value="">No hay unidades disponibles en estas fechas</option>
                ) : (
                  availableProperties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Hasta {p.capacity} pers.) — ${(p.price_per_night || p.pricePerNight).toLocaleString("es-AR")}/noche
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="manual-guests"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Cantidad de Personas *
              </label>
              <input
                id="manual-guests"
                type="number"
                min={1}
                max={selectedProp?.capacity || 6}
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                required
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-semibold text-[#1E293B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="manual-name"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Nombre Huésped *
              </label>
              <input
                id="manual-name"
                type="text"
                placeholder="Ej: Juan Pérez"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                required
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-medium text-[#1E293B]"
              />
            </div>

            <div>
              <label
                htmlFor="manual-phone"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Teléfono / WhatsApp *
              </label>
              <input
                id="manual-phone"
                type="tel"
                placeholder="+54 9 11 ..."
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                required
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-medium text-[#1E293B]"
              />
            </div>

            <div>
              <label
                htmlFor="manual-residence"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Lugar de Residencia *
              </label>
              <input
                id="manual-residence"
                type="text"
                placeholder="Ej: Rosario, Santa Fe"
                value={guestResidence}
                onChange={(e) => setGuestResidence(e.target.value)}
                required
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-medium text-[#1E293B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="manual-checkin"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Llegada (Check-in) *
              </label>
              <input
                id="manual-checkin"
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                required
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-semibold text-[#1E293B]"
              />
            </div>

            <div>
              <label
                htmlFor="manual-checkout"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Salida (Check-out) *
              </label>
              <input
                id="manual-checkout"
                type="date"
                min={checkIn}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                required
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-semibold text-[#1E293B]"
              />
            </div>
          </div>

          {collisionWarning && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 text-xs font-semibold text-amber-900 flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0 text-amber-700" />
              <span>
                Atención: Ya existe otra reserva activa para esas fechas en esta unidad. Podés continuar si se trata de un ajuste administrativo o cambio de unidad.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label
                htmlFor="manual-total"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Monto Total (ARS) *
              </label>
              <input
                id="manual-total"
                type="number"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                required
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-bold text-[#1E293B]"
              />
              {seasonalDetails && (
                <span className="block mt-1 text-[11px] font-bold text-amber-800">
                  ⭐ Incluye temporada alta (${seasonalDetails.avgPerNight.toLocaleString("es-AR")}/noche prom.)
                </span>
              )}
            </div>

            <div>
              <label
                htmlFor="manual-deposit"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Seña Cobrada ({siteSettings?.depositPercentage || 50}% sugerido - ARS)
              </label>
              <input
                id="manual-deposit"
                type="number"
                value={depositPaid}
                onChange={(e) => setDepositPaid(e.target.value)}
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-bold text-emerald-700"
              />
            </div>

            <div>
              <label
                htmlFor="manual-method"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Medio de Pago
              </label>
              <select
                id="manual-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-semibold text-[#1E293B]"
              >
                <option value="Transferencia">Transferencia</option>
                <option value="MercadoPago">MercadoPago</option>
                <option value="Efectivo">Efectivo</option>
                <option value="Tarjeta">Tarjeta</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="manual-status"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Estado
              </label>
              <select
                id="manual-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-semibold text-[#1E293B]"
              >
                <option value="confirmed">Confirmada</option>
                <option value="pending">Pendiente de seña</option>
                <option value="checked_in">En Estadía</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="manual-notes"
              className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
            >
              Observaciones internas
            </label>
            <input
              id="manual-notes"
              type="text"
              placeholder="Ej: Viene con auto mediano, solicitó cuna para bebé..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2 text-sm text-[#1E293B]"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-[#EFEFEF]">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-[#D7E0EB] bg-white text-xs font-semibold text-[#5A697D] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1E293B] hover:bg-[#0F172A] text-white text-xs font-semibold cursor-pointer shadow-sm"
            >
              <Save className="size-4" />
              <span>{saving ? "Guardando..." : "Guardar Reserva"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Modal para Editar Reserva Existente ───────────────────────────────────
function EditBookingModal({ isOpen, onClose, onSave, booking, propertiesList, siteSettings, bookings = [] }) {
  const [propertyId, setPropertyId] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestResidence, setGuestResidence] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(2);
  const [totalAmount, setTotalAmount] = useState("");
  const [depositPaid, setDepositPaid] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Transferencia");
  const [status, setStatus] = useState("confirmed");
  const [notes, setNotes] = useState("");
  const [selectedColor, setSelectedColor] = useState(null);
  const [saving, setSaving] = useState(false);
  const [collisionWarning, setCollisionWarning] = useState(false);
  const [recalcNotice, setRecalcNotice] = useState("");

  // Control de Pagos Parciales y Cuotas con Fecha
  const [paymentsList, setPaymentsList] = useState([]);
  const [newPayAmount, setNewPayAmount] = useState("");
  const [newPayDate, setNewPayDate] = useState("");
  const [newPayMethod, setNewPayMethod] = useState("Transferencia");
  const [newPayNote, setNewPayNote] = useState("");

  useEffect(() => {
    if (booking) {
      setPropertyId(booking.propertyId || booking.property_id || propertiesList[0]?.id || "duplex-1");
      setGuestName(booking.guestName || booking.guest_name || "");
      setGuestPhone(booking.guestPhone || booking.guest_phone || "");
      setGuestResidence(booking.guestResidence || booking.guest_residence || booking.guestEmail || "Las Toninas");
      setCheckIn(booking.checkIn || booking.check_in || "");
      setCheckOut(booking.checkOut || booking.check_out || "");
      setGuests(booking.guests || 2);
      setTotalAmount(String(booking.totalAmount || booking.total_amount || 0));

      const initialPayments = normalizeBookingPayments(booking);
      setPaymentsList(initialPayments);

      const sumPaid = initialPayments.length > 0
        ? initialPayments.reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0)
        : parseFloat(booking.depositPaid || booking.deposit_paid || 0);

      setDepositPaid(String(sumPaid));
      setPaymentMethod(booking.paymentMethod || booking.payment_method || "Transferencia");
      setStatus(booking.status || "confirmed");
      setNotes(getCleanNotes(booking.notes || booking.guest_notes || ""));
      setSelectedColor(extractBookingColor(booking));
      setCollisionWarning(false);
      setRecalcNotice("");

      setNewPayAmount("");
      setNewPayDate(new Date().toISOString().split("T")[0]);
      setNewPayMethod(booking.paymentMethod || booking.payment_method || "Transferencia");
      setNewPayNote("");
    }
    // Solo reinicializamos al cambiar la reserva seleccionada, evitando que
    // refrescos en segundo plano de propertiesList borren lo que el usuario edita.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booking?.id]);

  const handleAddPayment = () => {
    const amt = parseFloat(newPayAmount);
    if (isNaN(amt) || amt <= 0) {
      alert("Por favor ingresá un monto válido mayor a 0 para el pago.");
      return;
    }
    if (!newPayDate) {
      alert("Por favor seleccioná la fecha del pago.");
      return;
    }

    const defaultConcept =
      paymentsList.length === 0
        ? "Seña inicial"
        : `Pago parcial #${paymentsList.length + 1}`;

    const newPay = {
      id: `pay-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      amount: amt,
      date: newPayDate,
      method: newPayMethod,
      notes: newPayNote.trim() || defaultConcept,
    };

    const nextList = [...paymentsList, newPay];
    setPaymentsList(nextList);
    const sumPaid = nextList.reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);
    setDepositPaid(String(sumPaid));
    setNewPayAmount("");
    setNewPayNote("");
  };

  const handleRemovePayment = (payId) => {
    if (!confirm("¿Deseás eliminar este pago del historial?")) return;
    const nextList = paymentsList.filter((p) => p.id !== payId);
    setPaymentsList(nextList);
    const sumPaid = nextList.reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);
    setDepositPaid(String(sumPaid));
  };

  const selectedProp = propertiesList.find((p) => p.id === propertyId);

  const findConflictForUnit = (pid, cIn, cOut) => {
    if (!pid || !cIn || !cOut || cOut <= cIn) return null;
    const startDate = new Date(cIn);
    const endDate = new Date(cOut);
    const sourceBookings = Array.isArray(bookings) && bookings.length > 0 ? bookings : getStoredBookings();
    return (
      sourceBookings.find((b) => {
        if (!b || b.status === "cancelled") return false;
        if (booking && b.id === booking.id) return false;
        const bPid = b.propertyId || b.property_id;
        if (bPid !== pid) return false;
        const bStart = new Date(b.checkIn || b.check_in);
        const bEnd = new Date(b.checkOut || b.check_out);
        return startDate < bEnd && endDate > bStart;
      }) || null
    );
  };

  const activeConflict =
    checkIn && checkOut && propertyId && booking
      ? findConflictForUnit(propertyId, checkIn, checkOut)
      : null;

  const freeAlternativeUnits =
    checkIn && checkOut && checkOut > checkIn
      ? propertiesList.filter((p) => p.id !== propertyId && !findConflictForUnit(p.id, checkIn, checkOut))
      : [];

  // Comprobar colisión en vivo al cambiar fechas o unidad (excluyendo esta misma reserva)
  useEffect(() => {
    if (checkIn && checkOut && propertyId && booking) {
      setCollisionWarning(Boolean(findConflictForUnit(propertyId, checkIn, checkOut)));
    } else {
      setCollisionWarning(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId, checkIn, checkOut, booking?.id, bookings]);

  const shiftDateDays = (dateStrVal, deltaDays) => {
    if (!dateStrVal) return "";
    const [y, m, d] = dateStrVal.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
    return dt.toISOString().split("T")[0];
  };

  const handleAdjustCheckout = (deltaDays) => {
    if (!checkOut) return;
    const nextOut = shiftDateDays(checkOut, deltaDays);
    if (checkIn && nextOut <= checkIn) return;
    setCheckOut(nextOut);
    if (selectedProp && checkIn) {
      const calc = calculateStayPrice(
        selectedProp,
        checkIn,
        nextOut,
        siteSettings?.depositPercentage || 50
      );
      setRecalcNotice(
        `Estadía ajustada a ${calc.days} noches · Total sugerido: $${calc.total.toLocaleString("es-AR")} (tocá "Recalcular Montos" si querés aplicarlo)`
      );
    }
  };

  if (!isOpen || !booking) return null;

  const handleRecalculate = () => {
    if (!checkIn || !checkOut || !selectedProp) {
      alert("Completá las fechas de Check-in y Check-out primero.");
      return;
    }
    if (checkOut <= checkIn) {
      alert("La fecha de salida debe ser posterior a la de entrada.");
      return;
    }
    const calc = calculateStayPrice(
      selectedProp,
      checkIn,
      checkOut,
      siteSettings?.depositPercentage || 50
    );
    setTotalAmount(calc.total.toString());
    setRecalcNotice(
      `Recalculado: ${calc.days} noches a $${calc.avgPerNight.toLocaleString("es-AR")}/noche`
    );
    setTimeout(() => setRecalcNotice(""), 6000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!guestName.trim()) {
      alert("Por favor ingresá el nombre del huésped.");
      return;
    }
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      alert("La fecha de check-out debe ser posterior al check-in.");
      return;
    }

    if (collisionWarning) {
      const proceed = confirm(
        "Atención: Las fechas seleccionadas se superponen con otra reserva activa en esta unidad. ¿Deseás guardar de todos modos?"
      );
      if (!proceed) return;
    }

    const calculatedDeposit = paymentsList.length > 0
      ? paymentsList.reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0)
      : parseFloat(depositPaid) || 0;

    setSaving(true);
    try {
      const updatedData = {
        propertyId,
        property_id: propertyId,
        guestName: guestName.trim(),
        guest_name: guestName.trim(),
        guestPhone: guestPhone.trim(),
        guest_phone: guestPhone.trim(),
        guestResidence: guestResidence.trim(),
        guest_residence: guestResidence.trim(),
        checkIn,
        check_in: checkIn,
        checkOut,
        check_out: checkOut,
        guests: parseInt(guests, 10),
        totalAmount: parseFloat(totalAmount) || 0,
        total_amount: parseFloat(totalAmount) || 0,
        depositPaid: calculatedDeposit,
        deposit_paid: calculatedDeposit,
        paymentMethod,
        payment_method: paymentMethod,
        status,
        notes: notes.trim(),
        guest_notes: notes.trim(),
        payments: paymentsList,
        color: selectedColor,
      };

      await onSave(booking.id, updatedData);
      onClose();
    } catch (err) {
      alert("Error al actualizar la reserva: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-[1.75rem] sm:rounded-[2rem] max-w-2xl w-full border border-[#D7E0EB] shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="shrink-0 flex items-center justify-between px-5 sm:px-7 py-4 border-b border-[#EFEFEF] bg-white">
          <div className="flex items-center gap-2.5">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#1E293B] text-white shrink-0">
              <Edit3 className="size-5" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#1E293B]">
                Editar Reserva
              </h2>
              <p className="text-xs text-[#5A697D]">
                Modificá fechas, unidad, datos del huésped, montos o estado
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="size-8 rounded-full bg-[#EFEFEF] flex items-center justify-center text-[#5A697D] hover:text-[#1E293B] cursor-pointer shrink-0"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="edit-property"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Unidad (Dúplex / Depto) *
              </label>
              <select
                id="edit-property"
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                required
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-semibold text-[#1E293B]"
              >
                {propertiesList.map((p) => {
                  const conflict =
                    checkIn && checkOut && checkOut > checkIn
                      ? findConflictForUnit(p.id, checkIn, checkOut)
                      : null;
                  const statusTxt =
                    checkIn && checkOut && checkOut > checkIn
                      ? conflict
                        ? `OCUPADO (${conflict.guestName || conflict.guest_name || "Reserva"})`
                        : "LIBRE ✓"
                      : `Hasta ${p.capacity} pers.`;
                  return (
                    <option key={p.id} value={p.id}>
                      {p.name} — {statusTxt} · ${(p.price_per_night || p.pricePerNight).toLocaleString("es-AR")}/noche
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-guests"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Cantidad de Personas *
              </label>
              <input
                id="edit-guests"
                type="number"
                min={1}
                max={selectedProp?.capacity || 6}
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                required
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-semibold text-[#1E293B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="edit-name"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Nombre Huésped *
              </label>
              <input
                id="edit-name"
                type="text"
                placeholder="Ej: Juan Pérez"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                required
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-medium text-[#1E293B]"
              />
            </div>

            <div>
              <label
                htmlFor="edit-phone"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Teléfono / WhatsApp *
              </label>
              <input
                id="edit-phone"
                type="tel"
                placeholder="+54 9 11 ..."
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                required
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-medium text-[#1E293B]"
              />
            </div>

            <div>
              <label
                htmlFor="edit-residence"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Lugar de Residencia *
              </label>
              <input
                id="edit-residence"
                type="text"
                placeholder="Ej: Rosario, Santa Fe"
                value={guestResidence}
                onChange={(e) => setGuestResidence(e.target.value)}
                required
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-medium text-[#1E293B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="edit-checkin"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Llegada (Check-in 14:00 hs) *
              </label>
              <input
                id="edit-checkin"
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                required
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-semibold text-[#1E293B]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label
                  htmlFor="edit-checkout"
                  className="block text-xs font-bold uppercase tracking-wider text-[#1E293B]"
                >
                  Salida (Check-out 10:00 hs) *
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleAdjustCheckout(-1)}
                    className="px-2 py-0.5 rounded-md bg-white border border-[#D7E0EB] hover:bg-[#EFEFEF] text-[11px] font-bold text-[#1E293B] cursor-pointer"
                    title="Restar 1 día a la estadía"
                  >
                    -1 día
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAdjustCheckout(1)}
                    className="px-2 py-0.5 rounded-md bg-[#1E293B] hover:bg-[#0F172A] text-[11px] font-bold text-white cursor-pointer"
                    title="Agregar 1 día más a la estadía"
                  >
                    +1 día
                  </button>
                </div>
              </div>
              <input
                id="edit-checkout"
                type="date"
                min={checkIn}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                required
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-semibold text-[#1E293B]"
              />
            </div>
          </div>

          {collisionWarning && activeConflict && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 text-xs font-semibold text-amber-900 space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="size-4 shrink-0 text-amber-700 mt-0.5" />
                <span>
                  En <strong>{selectedProp?.name || propertyId}</strong> esas fechas se superponen con{" "}
                  <strong>{activeConflict.guestName || activeConflict.guest_name || "otra reserva"}</strong>{" "}
                  ({formatDateDDMMAAAA(activeConflict.checkIn || activeConflict.check_in)} al{" "}
                  {formatDateDDMMAAAA(activeConflict.checkOut || activeConflict.check_out)}).
                  Podés mover esta reserva a una unidad libre con un clic o guardar igual si es deliberado.
                </span>
              </div>
              {freeAlternativeUnits.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-bold text-amber-950">Mover a libre:</span>
                  {freeAlternativeUnits.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setPropertyId(u.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 text-[11px] font-bold cursor-pointer shadow-2xs transition-colors"
                    >
                      <Check className="size-3" />
                      <span>{u.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Botón para recalcular automáticamente montos */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#E7EEF5]/60 border border-[#D7E0EB]">
            <div>
              <span className="text-xs font-bold text-[#1E293B] block">
                Tarifas del Sistema
              </span>
              <span className="text-[11px] text-[#5A697D]">
                Recalculá el Total y la Seña ({siteSettings?.depositPercentage || 50}%) según las noches y tarifas configuradas.
              </span>
              {recalcNotice && (
                <span className="text-xs font-bold text-emerald-700 block mt-1">
                  ✓ {recalcNotice}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleRecalculate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#D7E0EB] hover:bg-[#D7E0EB] text-[#1E293B] text-xs font-semibold cursor-pointer shadow-2xs transition-all shrink-0"
            >
              <Sparkles className="size-3.5 text-amber-600" />
              <span>Recalcular Montos</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label
                htmlFor="edit-total"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Monto Total (ARS) *
              </label>
              <input
                id="edit-total"
                type="number"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                required
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-bold text-[#1E293B]"
              />
            </div>

            <div>
              <label
                htmlFor="edit-deposit"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Seña Cobrada (ARS)
              </label>
              <input
                id="edit-deposit"
                type="number"
                value={depositPaid}
                onChange={(e) => setDepositPaid(e.target.value)}
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-bold text-emerald-700"
              />
            </div>

            <div>
              <label
                htmlFor="edit-method"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Medio de Pago
              </label>
              <select
                id="edit-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-semibold text-[#1E293B]"
              >
                <option value="Transferencia">Transferencia</option>
                <option value="MercadoPago">MercadoPago</option>
                <option value="Efectivo">Efectivo</option>
                <option value="Tarjeta">Tarjeta</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-status"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
              >
                Estado
              </label>
              <select
                id="edit-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-semibold text-[#1E293B]"
              >
                <option value="confirmed">Confirmada</option>
                <option value="pending">Pendiente de seña</option>
                <option value="checked_in">En Estadía</option>
                <option value="completed">Completada</option>
                <option value="cancelled">Cancelada</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-notes"
              className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1"
            >
              Observaciones internas
            </label>
            <input
              id="edit-notes"
              type="text"
              placeholder="Ej: Viene con auto mediano, solicitó cuna para bebé..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl bg-[#EFEFEF]/70 border border-[#D7E0EB] px-3.5 py-2 text-sm text-[#1E293B]"
            />
          </div>

          {/* Selector de Color para Calendario y Tarjetas */}
          <div className="rounded-2xl bg-[#F8FAFC] border border-[#D7E0EB] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  style={{ backgroundColor: selectedColor?.bg || "#64748B" }}
                  className="size-4 rounded-full border-2 border-white shadow-xs shrink-0"
                />
                <span className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
                  Color en Calendario y Tarjetas
                </span>
                <span className="text-[11px] text-[#5A697D] font-medium">
                  ({selectedColor ? selectedColor.name : "Automático"})
                </span>
              </div>

              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#D7E0EB] text-[11px] font-semibold text-[#1E293B] cursor-pointer hover:bg-[#EFEFEF] transition-colors">
                  <span>Libre</span>
                  <input
                    type="color"
                    value={selectedColor?.bg || "#1E293B"}
                    onChange={(e) =>
                      setSelectedColor({
                        bg: e.target.value,
                        text: "#FFFFFF",
                        name: "Personalizado",
                        border: e.target.value,
                      })
                    }
                    className="size-4 cursor-pointer border-0 bg-transparent p-0"
                    title="Elegir cualquier color personalizado"
                  />
                </label>
                {selectedColor && (
                  <button
                    type="button"
                    onClick={() => setSelectedColor(null)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-[#D7E0EB] text-[11px] font-semibold text-[#5A697D] hover:text-[#1E293B] cursor-pointer"
                  >
                    Automático
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {CONTRAST_PALETTE.map((c) => {
                const isActive =
                  selectedColor?.bg?.toLowerCase() === c.bg.toLowerCase();
                return (
                  <button
                    key={c.bg}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    title={c.name}
                    aria-label={`Color ${c.name}`}
                    style={{ backgroundColor: c.bg }}
                    className={`size-7 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                      isActive
                        ? "ring-2 ring-offset-2 ring-[#1E293B] scale-110 shadow-sm"
                        : "hover:scale-110 opacity-90 hover:opacity-100"
                    }`}
                  >
                    {isActive && <Check className="size-3.5 text-white stroke-[3]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* HISTORIAL Y REGISTRO DE PAGOS PARCIALES CON FECHA              */}
          {/* ═══════════════════════════════════════════════════════════════ */}
          <div className="rounded-2xl bg-white border border-[#D7E0EB] p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#EFEFEF]">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                  <Receipt className="size-4.5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#1E293B]">
                    Historial de Pagos y Cuotas de Reserva
                  </h3>
                  <p className="text-[11px] text-[#5A697D]">
                    Agregá pagos parciales con fecha para registrar adelantos hasta cancelar el 100%
                  </p>
                </div>
              </div>

              {/* Badge de Estado del Saldo */}
              {(() => {
                const tot = parseFloat(totalAmount) || 0;
                const paid = parseFloat(depositPaid) || 0;
                const sal = tot - paid;
                if (paid >= tot && tot > 0) {
                  return (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 px-3.5 py-1 text-xs font-bold shadow-2xs">
                      <CheckCircle2 className="size-3.5 text-emerald-600" />
                      ✓ 100% Totalmente Pago ($0 Saldo)
                    </span>
                  );
                }
                return (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 text-amber-900 border border-amber-300 px-3 py-1 text-xs font-semibold shadow-2xs">
                    <span>Saldo Pendiente:</span>
                    <strong className="font-bold text-amber-800 tabular-nums">
                      ${sal > 0 ? sal.toLocaleString("es-AR") : 0}
                    </strong>
                  </span>
                );
              })()}
            </div>

            {/* Listado de Pagos Registrados */}
            {paymentsList.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#5A697D]">
                  <span>Pagos Registrados ({paymentsList.length})</span>
                  <span className="text-emerald-700 font-bold">
                    Total Acumulado: ${Number(depositPaid || 0).toLocaleString("es-AR")}
                  </span>
                </div>
                <div className="divide-y divide-[#EFEFEF] rounded-xl border border-[#D7E0EB] bg-[#F8FAFC] overflow-hidden">
                  {paymentsList.map((p, idx) => (
                    <div
                      key={p.id || idx}
                      className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-white transition-colors"
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex items-center gap-1 font-bold text-[#1E293B] bg-white border border-[#D7E0EB] px-2.5 py-1 rounded-md shadow-2xs">
                          <Calendar className="size-3 text-[#5A697D]" />
                          {formatDateDDMMAAAA(p.date)}
                        </span>
                        <span className="font-bold text-sm text-emerald-700 tabular-nums">
                          +${Number(p.amount).toLocaleString("es-AR")}
                        </span>
                        <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          {p.method || "Transferencia"}
                        </span>
                        {p.notes && (
                          <span className="text-[#5A697D] text-[11px] font-medium">
                            — {p.notes}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemovePayment(p.id)}
                        title="Eliminar este pago del registro"
                        className="self-end sm:self-center size-7 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-3.5 text-center rounded-xl bg-[#F8FAFC] border border-dashed border-[#D7E0EB] text-xs text-[#5A697D]">
                Aún no hay cuotas o pagos detallados cargados. Registrá el primer pago abajo.
              </div>
            )}

            {/* Formulario Inline para Cargar Nuevo Pago */}
            <div className="p-3.5 rounded-xl bg-[#E7EEF5]/50 border border-[#D7E0EB] space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#1E293B] flex items-center gap-1.5">
                <Plus className="size-3.5 text-emerald-700" />
                <span>+ Cargar Nuevo Pago o Adelanto del Huésped</span>
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#5A697D] mb-1">
                    Monto (ARS) *
                  </label>
                  <input
                    type="number"
                    placeholder="Ej: 200000"
                    value={newPayAmount}
                    onChange={(e) => setNewPayAmount(e.target.value)}
                    className="w-full rounded-lg bg-white border border-[#D7E0EB] px-3 py-1.5 text-xs font-bold text-[#1E293B]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#5A697D] mb-1">
                    Fecha del Pago *
                  </label>
                  <input
                    type="date"
                    value={newPayDate}
                    onChange={(e) => setNewPayDate(e.target.value)}
                    className="w-full rounded-lg bg-white border border-[#D7E0EB] px-3 py-1.5 text-xs font-semibold text-[#1E293B]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#5A697D] mb-1">
                    Medio de Cobro
                  </label>
                  <select
                    value={newPayMethod}
                    onChange={(e) => setNewPayMethod(e.target.value)}
                    className="w-full rounded-lg bg-white border border-[#D7E0EB] px-3 py-1.5 text-xs font-semibold text-[#1E293B]"
                  >
                    <option value="Transferencia">Transferencia Bancaria</option>
                    <option value="Efectivo">Efectivo</option>
                    <option value="MercadoPago">MercadoPago / CVU</option>
                    <option value="Tarjeta">Tarjeta</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#5A697D] mb-1">
                    Concepto / Detalle
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: 2do pago, Transferencia..."
                    value={newPayNote}
                    onChange={(e) => setNewPayNote(e.target.value)}
                    className="w-full rounded-lg bg-white border border-[#D7E0EB] px-3 py-1.5 text-xs text-[#1E293B]"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddPayment}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E293B] hover:bg-[#0F172A] text-white text-xs font-semibold cursor-pointer shadow-2xs transition-all"
                >
                  <Plus className="size-3.5" />
                  <span>+ Agregar Pago al Historial</span>
                </button>
              </div>
            </div>
          </div>

          </div>

          <div className="shrink-0 flex justify-end gap-3 px-5 sm:px-7 py-3.5 border-t border-[#EFEFEF] bg-white">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-[#D7E0EB] bg-white text-xs font-semibold text-[#5A697D] cursor-pointer hover:bg-[#EFEFEF]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1E293B] hover:bg-[#0F172A] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer shadow-sm"
            >
              <Save className="size-4" />
              <span>{saving ? "Guardando..." : "Guardar Cambios"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Rivr Sidebar (Desktop) & Top Pill Nav (Mobile) ─────────────────────────
function Sidebar({ activeSection, setActiveSection, onOpenManualModal }) {
  const { brand } = siteContent;

  return (
    <>
      {/* Desktop Rivr Canvas Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between rounded-[2.25rem] bg-[#1E293B] text-white p-6 sticky top-5 h-[calc(100dvh-2.5rem)]">
        <div>
          <div className="flex items-center gap-3 pb-6 border-b border-white/10 mb-6">
            <img
              src={brand.logo}
              alt={brand.fullName}
              className="size-10 object-contain"
            />
            <div>
              <div className="text-sm font-bold tracking-tight">{brand.shortName}</div>
              <div className="text-xs text-white/60">Administración</div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenManualModal}
            className="w-full mb-6 py-3 px-4 rounded-2xl bg-white text-[#1E293B] hover:bg-[#E7EEF5] text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
          >
            <Plus className="size-4" />
            <span>+ Reserva Manual</span>
          </button>

          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-white text-[#1E293B] shadow-xs"
                      : "text-white/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="size-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-6 border-t border-white/10 space-y-2">
          <Link
            href="/"
            className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors"
          >
            <span>Ver Sitio Público</span>
            <ArrowUpRight className="size-4" />
          </Link>
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem("admin_session");
              window.location.href = "/admin/login";
            }}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-red-300 hover:bg-red-500/15 transition-colors cursor-pointer"
          >
            <LogOut className="size-4" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header & Pill Nav */}
      <div className="lg:hidden rounded-[1.5rem] bg-[#1E293B] text-white p-5 mb-4">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <img src={brand.logo} alt={brand.fullName} className="size-8 object-contain" />
            <div>
              <div className="text-sm font-bold">{brand.shortName}</div>
              <div className="text-[11px] text-white/65">Panel Admin</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenManualModal}
              className="rounded-full bg-white text-[#1E293B] px-3 py-1.5 text-xs font-bold flex items-center gap-1 shadow-xs"
            >
              <Plus className="size-3.5" />
              <span>Reserva</span>
            </button>
            <Link
              href="/"
              className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Sitio ↗
            </Link>
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-white text-[#1E293B]"
                    : "bg-white/10 text-white/80"
                }`}
              >
                <Icon className="size-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

// ─── Dashboard Overview (Rivr Layout) ───────────────────────────────────────
function DashboardSection({
  bookings,
  propertiesList,
  siteSettings,
  onSaveSiteSettings,
  onOpenManualModal,
  onEditBooking,
  onDeleteBooking,
  onStatusUpdateBooking,
  onGoToReservas,
}) {
  const [editingDepositModal, setEditingDepositModal] = useState(false);
  const [depositInput, setDepositInput] = useState(siteSettings?.depositPercentage || 50);
  const [savingDeposit, setSavingDeposit] = useState(false);
  const [savedDepositOk, setSavedDepositOk] = useState(false);
  const [evolutionModalOpen, setEvolutionModalOpen] = useState(false);
  const [usdRate, setUsdRate] = useState(() => getCachedUsdRate());
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState(null);

  // Cotizador Rápido para Consultas por WhatsApp + Previsualización en vivo en el Calendario
  const [quoteCheckIn, setQuoteCheckIn] = useState("");
  const [quoteCheckOut, setQuoteCheckOut] = useState("");
  const [quotePropertyId, setQuotePropertyId] = useState(
    propertiesList[0]?.id || "duplex-1"
  );
  const [quoteGuests, setQuoteGuests] = useState(4);
  const [quoteClientPhone, setQuoteClientPhone] = useState("");
  const [copiedQuote, setCopiedQuote] = useState(false);

  const quoteHasValidDates = Boolean(
    quoteCheckIn && quoteCheckOut && quoteCheckOut > quoteCheckIn
  );

  // Evaluar conflictos y disponibilidad por unidad en vivo contra bookings reales
  const quoteAvailability = useMemo(() => {
    if (!quoteHasValidDates) return { byProp: {}, availableProps: [], conflict: null };
    const start = new Date(quoteCheckIn);
    const end = new Date(quoteCheckOut);
    const active = (bookings || []).filter((b) => b.status !== "cancelled");

    const byProp = {};
    const availableProps = [];

    propertiesList.forEach((p) => {
      const colliding = active.find((b) => {
        const pid = b.propertyId || b.property_id;
        if (pid !== p.id) return false;
        const bStart = new Date(b.checkIn || b.check_in);
        const bEnd = new Date(b.checkOut || b.check_out);
        return start < bEnd && end > bStart;
      });
      byProp[p.id] = { available: !colliding, colliding: colliding || null };
      if (!colliding && p.capacity >= quoteGuests) {
        availableProps.push(p);
      }
    });

    return {
      byProp,
      availableProps,
      conflict: byProp[quotePropertyId]?.colliding || null,
    };
  }, [quoteHasValidDates, quoteCheckIn, quoteCheckOut, quotePropertyId, quoteGuests, bookings, propertiesList]);

  const quoteSelectedProp = propertiesList.find((p) => p.id === quotePropertyId) || propertiesList[0];

  const quotePricing = useMemo(() => {
    if (!quoteHasValidDates || !quoteSelectedProp) return null;
    return calculateStayPrice(
      quoteSelectedProp,
      quoteCheckIn,
      quoteCheckOut,
      siteSettings?.depositPercentage || 50
    );
  }, [quoteHasValidDates, quoteSelectedProp, quoteCheckIn, quoteCheckOut, siteSettings]);

  const quoteMessage = useMemo(() => {
    if (!quotePricing || !quoteSelectedProp) return "";
    const alias = siteSettings?.paymentAlias || siteContent.brand.paymentAlias || "RENE.LASTONINAS";
    const cvu = siteSettings?.paymentCvu || siteContent.brand.paymentCvu || "";
    const holder = siteSettings?.paymentHolder || siteContent.brand.paymentHolder || "";
    const balance = Math.max(0, quotePricing.total - quotePricing.deposit);
    const directPayUrl = `https://duplexlastoninas.com.ar/reservar/?checkIn=${encodeURIComponent(
      quoteCheckIn
    )}&checkOut=${encodeURIComponent(quoteCheckOut)}&guests=${quoteGuests}&property=${encodeURIComponent(
      quoteSelectedProp.id
    )}`;

    return [
      `¡Hola! Te paso la cotización para *Dúplex Las Toninas* (Calle 12 Nº 495, a 400m del mar):`,
      ``,
      `🏠 *Unidad:* ${quoteSelectedProp.name} (hasta ${quoteSelectedProp.capacity} pers.)`,
      `📅 *Check-in:* ${formatDateDDMMAAAA(quoteCheckIn)} (desde las 14:00 hs)`,
      `📅 *Check-out:* ${formatDateDDMMAAAA(quoteCheckOut)} (hasta las 10:00 hs)`,
      `🌙 *Estadía:* ${quotePricing.days} ${quotePricing.days === 1 ? "noche" : "noches"} · ${quoteGuests} personas`,
      ``,
      `💰 *Total Estadía:* $${quotePricing.total.toLocaleString("es-AR")}`,
      `✅ *Seña (${quotePricing.depositPercentage || siteSettings?.depositPercentage || 50}%) para congelar tarifa:* $${quotePricing.deposit.toLocaleString("es-AR")}`,
      `💵 *Saldo al ingresar:* $${balance.toLocaleString("es-AR")}`,
      ``,
      `🏦 *Datos para transferir la seña:*`,
      `• Alias: ${alias}`,
      cvu ? `• CVU: ${cvu}` : null,
      holder ? `• Titular: ${holder}` : null,
      ``,
      `📲 *Reservá online y abrí tu billetera (Mercado Pago / MODO / Ualá) directo desde tu teléfono acá:*`,
      directPayUrl,
    ]
      .filter((line) => line !== null)
      .join("\n");
  }, [quotePricing, quoteSelectedProp, quoteCheckIn, quoteCheckOut, quoteGuests, siteSettings]);

  const quoteWhatsappUrl = useMemo(() => {
    if (!quoteMessage) return "#";
    const cleaned = quoteClientPhone.replace(/\D/g, "");
    if (cleaned.length >= 8) {
      return `https://api.whatsapp.com/send?phone=${normalizeWhatsAppNumber(quoteClientPhone)}&text=${encodeURIComponent(
        quoteMessage
      )}`;
    }
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(quoteMessage)}`;
  }, [quoteMessage, quoteClientPhone]);

  const handleCopyQuote = () => {
    if (!quoteMessage) return;
    navigator.clipboard.writeText(quoteMessage);
    setCopiedQuote(true);
    setTimeout(() => setCopiedQuote(false), 2500);
  };

  const handleClearQuote = () => {
    setQuoteCheckIn("");
    setQuoteCheckOut("");
    setQuoteClientPhone("");
  };

  useEffect(() => {
    fetchUsdExchangeRate().then((rate) => {
      if (rate) setUsdRate(rate);
    });
  }, []);

  useEffect(() => {
    if (siteSettings?.depositPercentage) {
      setDepositInput(siteSettings.depositPercentage);
    }
  }, [siteSettings?.depositPercentage]);

  const handleSaveDeposit = async (newPct) => {
    const val = Number(newPct);
    if (!val || val <= 0 || val > 100) return;
    setSavingDeposit(true);
    try {
      await onSaveSiteSettings({
        ...siteSettings,
        depositPercentage: val,
      });
      setDepositInput(val);
      setSavedDepositOk(true);
      setTimeout(() => {
        setSavedDepositOk(false);
        setEditingDepositModal(false);
      }, 1200);
    } finally {
      setSavingDeposit(false);
    }
  };

  const bookingColorMap = useMemo(
    () => getBookingColorMap(bookings, propertiesList),
    [bookings, propertiesList]
  );

  // Datos reales mensuales para la Curva de Rendimiento moderna (Nov → Abr)
  const curveSeries = useMemo(() => {
    const active = (bookings || []).filter((b) => b.status !== "cancelled");
    const now = new Date();
    const seasonStartYear = now.getMonth() >= 9 ? now.getFullYear() : now.getFullYear() - 1;
    const monthsDef = [
      { year: seasonStartYear, month: 10, short: "Nov", full: `Nov ${seasonStartYear}` },
      { year: seasonStartYear, month: 11, short: "Dic", full: `Dic ${seasonStartYear}` },
      { year: seasonStartYear + 1, month: 0, short: "Ene", full: `Ene ${seasonStartYear + 1}` },
      { year: seasonStartYear + 1, month: 1, short: "Feb", full: `Feb ${seasonStartYear + 1}` },
      { year: seasonStartYear + 1, month: 2, short: "Mar", full: `Mar ${seasonStartYear + 1}` },
      { year: seasonStartYear + 1, month: 3, short: "Abr", full: `Abr ${seasonStartYear + 1}` },
    ];

    const unitsCount = Math.max(1, propertiesList.length || 5);

    const points = monthsDef.map((m) => {
      const daysInMonth = new Date(m.year, m.month + 1, 0).getDate();
      const monthStart = new Date(m.year, m.month, 1);
      const monthEnd = new Date(m.year, m.month + 1, 1);
      const maxCapacityNights = daysInMonth * unitsCount;

      let revenue = 0;
      let collected = 0;
      let nights = 0;
      let count = 0;

      active.forEach((b) => {
        const cInStr = b.checkIn || b.check_in;
        const cOutStr = b.checkOut || b.check_out;
        if (!cInStr || !cOutStr) return;
        const bStart = new Date(cInStr + "T00:00:00");
        const bEnd = new Date(cOutStr + "T00:00:00");
        const totalNights = Math.max(1, Math.round((bEnd - bStart) / 86400000));

        // Noches que caen dentro de este mes
        const overlapStart = bStart > monthStart ? bStart : monthStart;
        const overlapEnd = bEnd < monthEnd ? bEnd : monthEnd;
        const overlapNights = Math.max(0, Math.round((overlapEnd - overlapStart) / 86400000));

        if (overlapNights > 0) {
          const share = overlapNights / totalNights;
          revenue += Math.round((Number(b.totalAmount || b.total_amount || 0)) * share);
          collected += Math.round((Number(b.depositPaid || b.deposit_paid || 0)) * share);
          nights += overlapNights;
          count += 1;
        }
      });

      const occupancyPct = Math.min(100, Math.round((nights / maxCapacityNights) * 100));
      return { ...m, revenue, collected, nights, count, occupancyPct };
    });

    const maxRev = Math.max(100000, ...points.map((p) => p.revenue));
    return { points, maxRev };
  }, [bookings, propertiesList]);

  const sortedBookings = useMemo(() => {
    return [...(bookings || [])].sort((a, b) => {
      const aIn = a.checkIn || a.check_in || "";
      const bIn = b.checkIn || b.check_in || "";
      return aIn.localeCompare(bIn);
    });
  }, [bookings]);

  const totalRevenue = bookings
    .filter((b) => b.status !== "cancelled")
    .reduce((s, b) => s + (b.totalAmount || b.total_amount || 0), 0);
  const totalDeposits = bookings
    .filter((b) => (b.depositPaid || b.deposit_paid || 0) > 0)
    .reduce((s, b) => s + (b.depositPaid || b.deposit_paid || 0), 0);
  const pendingCount = bookings.filter((b) => b.status === "pending").length;
  const confirmedCount = bookings.filter(
    (b) => b.status === "confirmed" || b.status === "checked_in"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#5A697D]">
            {siteContent.brand.address} · {siteContent.brand.city}
          </span>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-[#1E293B]">
            Resumen General de Temporada
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenManualModal}
          className="inline-flex items-center gap-2 rounded-full bg-[#1E293B] hover:bg-[#0F172A] text-white px-5 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-xs w-fit"
        >
          <Plus className="size-4" />
          <span>Cargar Reserva Manual</span>
        </button>
      </div>

      {/* Top Banner Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Hero Balance Card (Click para ver Modal de Evolución de Reservas) */}
        {(() => {
          const activeUsdRate = usdRate?.blueVenta || usdRate?.oficialVenta || null;
          const usdLabel = usdRate?.blueVenta ? "Dólar Blue" : "Dólar Oficial";
          const totalRevenueUsd = activeUsdRate ? Math.round(totalRevenue / activeUsdRate) : null;
          return (
            <div
              role="button"
              tabIndex={0}
              onClick={() => setEvolutionModalOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setEvolutionModalOpen(true);
                }
              }}
              className="xl:col-span-5 rounded-[1.75rem] md:rounded-[2.25rem] bg-[#1E293B] hover:bg-[#0F172A] text-white p-7 sm:p-8 flex flex-col justify-between min-h-[210px] cursor-pointer transition-all group shadow-xs hover:shadow-lg ring-1 ring-white/10 hover:ring-white/25"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-widest text-white/70">
                    Ingresos Totales Proyectados
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 group-hover:bg-white/20 px-2.5 py-1 text-[10px] font-bold text-white/90 transition-colors">
                    <span>Ver evolución</span>
                    <ArrowUpRight className="size-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
                <div className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums">
                  ${totalRevenue.toLocaleString("es-AR")}
                </div>
                {totalRevenueUsd !== null && (
                  <div className="mt-1 text-xs sm:text-sm font-medium text-emerald-300/90 tabular-nums">
                    ≈ US$ {totalRevenueUsd.toLocaleString("es-AR")}{" "}
                    <span className="text-[11px] text-white/55 font-normal">
                      ({usdLabel} ${activeUsdRate.toLocaleString("es-AR")})
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                  <TrendingUp className="size-3.5" />
                  <span>Temporada Activa</span>
                </span>
                <span className="text-xs sm:text-sm text-white/85 font-medium">
                  Señas cobradas: <strong>${totalDeposits.toLocaleString("es-AR")}</strong>
                </span>
              </div>
            </div>
          );
        })()}

        {/* 4 Metric Cards */}
        <div className="xl:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            {
              icon: CheckCircle2,
              value: confirmedCount,
              label: "Confirmadas",
              sub: "Con seña",
            },
            {
              icon: Clock,
              value: pendingCount,
              label: "Pendientes",
              sub: "A confirmar",
            },
            {
              icon: Building2,
              value: propertiesList.length,
              label: "Unidades",
              sub: "4 Dúplex + 1 Depto",
            },
            {
              icon: CreditCard,
              value: `${siteSettings?.depositPercentage || 50}%`,
              label: "Seña Base",
              sub: "Click para editar %",
              isEditable: true,
              onClick: () => setEditingDepositModal(true),
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                onClick={stat.onClick}
                className={`rounded-[1.5rem] bg-white p-5 border flex flex-col justify-between transition-all ${
                  stat.isEditable
                    ? "border-[#1E293B]/40 hover:border-[#1E293B] shadow-2xs hover:shadow-md cursor-pointer group bg-gradient-to-br from-white to-[#E7EEF5]/25"
                    : "border-[#D7E0EB]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-[#E7EEF5] text-[#1E293B]">
                    <Icon className="size-5" />
                  </span>
                  {stat.isEditable && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#1E293B] text-white px-2 py-0.5 text-[10px] font-bold shadow-2xs group-hover:bg-[#0F172A] transition-all">
                      <Edit3 className="size-3" />
                      <span>Editar</span>
                    </span>
                  )}
                </div>
                <div className="mt-4">
                  <div className="text-2xl sm:text-3xl font-semibold text-[#1E293B] tabular-nums">
                    {stat.value}
                  </div>
                  <div className="text-xs font-bold text-[#1E293B] mt-1">
                    {stat.label}
                  </div>
                  <div className="text-[11px] text-[#5A697D]">{stat.sub}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tarjeta de Cotizador Rápido para Consultas WhatsApp + Previsualización en Calendario */}
      <div className="rounded-[1.75rem] md:rounded-[2.25rem] bg-white p-5 sm:p-6 border border-[#D7E0EB] shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
              <MessageCircle className="size-5" />
            </span>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#1E293B] leading-tight">
                Cotizador Rápido · Consulta WhatsApp
              </h3>
              <p className="text-[11px] sm:text-xs text-[#5A697D]">
                Cargá las fechas consultadas para previsualizar en el calendario y enviar el presupuesto listo con Alias y link directo
              </p>
            </div>
          </div>

          {quoteHasValidDates && (
            <button
              type="button"
              onClick={handleClearQuote}
              className="inline-flex items-center gap-1 rounded-full bg-[#EFEFEF] hover:bg-[#D7E0EB] px-3 py-1.5 text-xs font-bold text-[#5A697D] hover:text-[#1E293B] cursor-pointer transition-colors"
            >
              <X className="size-3.5" />
              <span>Limpiar</span>
            </button>
          )}
        </div>

        {/* Inputs Responsive (100% cómodos en celular) */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="col-span-1 lg:col-span-3">
            <label
              htmlFor="quote-checkin"
              className="block text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#5A697D] mb-1"
            >
              Entrada (14:00 hs)
            </label>
            <input
              id="quote-checkin"
              type="date"
              value={quoteCheckIn}
              onChange={(e) => {
                const nextIn = e.target.value;
                setQuoteCheckIn(nextIn);
                if (quoteCheckOut && quoteCheckOut <= nextIn) {
                  setQuoteCheckOut("");
                }
              }}
              className="w-full rounded-xl bg-[#F8FAFC] border border-[#D7E0EB] px-3 py-2.5 text-xs sm:text-sm font-bold text-[#1E293B]"
            />
          </div>

          <div className="col-span-1 lg:col-span-3">
            <label
              htmlFor="quote-checkout"
              className="block text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#5A697D] mb-1"
            >
              Salida (10:00 hs)
            </label>
            <input
              id="quote-checkout"
              type="date"
              min={quoteCheckIn || undefined}
              value={quoteCheckOut}
              onChange={(e) => setQuoteCheckOut(e.target.value)}
              className="w-full rounded-xl bg-[#F8FAFC] border border-[#D7E0EB] px-3 py-2.5 text-xs sm:text-sm font-bold text-[#1E293B]"
            />
          </div>

          <div className="col-span-2 sm:col-span-1 lg:col-span-3">
            <label
              htmlFor="quote-property"
              className="block text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#5A697D] mb-1"
            >
              Unidad a Previsualizar
            </label>
            <select
              id="quote-property"
              value={quotePropertyId}
              onChange={(e) => setQuotePropertyId(e.target.value)}
              className="w-full rounded-xl bg-[#F8FAFC] border border-[#D7E0EB] px-3 py-2.5 text-xs sm:text-sm font-bold text-[#1E293B]"
            >
              {propertiesList.map((p) => {
                const availInfo = quoteHasValidDates ? quoteAvailability.byProp[p.id] : null;
                const statusSuffix = availInfo
                  ? availInfo.available
                    ? " — ✓ Libre"
                    : " — ⚠ Ocupado"
                  : "";
                return (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.capacity} pers.){statusSuffix}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="col-span-1 lg:col-span-1">
            <label
              htmlFor="quote-guests"
              className="block text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#5A697D] mb-1"
            >
              Pers.
            </label>
            <select
              id="quote-guests"
              value={quoteGuests}
              onChange={(e) => setQuoteGuests(parseInt(e.target.value, 10))}
              className="w-full rounded-xl bg-[#F8FAFC] border border-[#D7E0EB] px-2.5 py-2.5 text-xs sm:text-sm font-bold text-[#1E293B]"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-1 lg:col-span-2">
            <label
              htmlFor="quote-phone"
              className="block text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#5A697D] mb-1"
            >
              WhatsApp (opc.)
            </label>
            <input
              id="quote-phone"
              type="tel"
              placeholder="Ej: 116130..."
              value={quoteClientPhone}
              onChange={(e) => setQuoteClientPhone(e.target.value)}
              className="w-full rounded-xl bg-[#F8FAFC] border border-[#D7E0EB] px-3 py-2.5 text-xs sm:text-sm font-medium text-[#1E293B]"
            />
          </div>
        </div>

        {/* Panel de Resultado en Tiempo Real */}
        {quoteHasValidDates && quotePricing && quoteSelectedProp && (
          <div className="space-y-3 pt-1">
            {/* Estado de Disponibilidad / Superposición */}
            {quoteAvailability.conflict ? (
              <div className="rounded-2xl bg-red-50 border border-red-200 p-3.5 space-y-2">
                <div className="flex items-start gap-2 text-xs font-bold text-red-800">
                  <AlertCircle className="size-4 shrink-0 mt-0.5 text-red-600" />
                  <span>
                    Superposición en {quoteSelectedProp.name}: ya está reservado por{" "}
                    <strong>
                      {quoteAvailability.conflict.guestName || quoteAvailability.conflict.guest_name}
                    </strong>{" "}
                    ({formatDateDDMMAAAA(quoteAvailability.conflict.checkIn || quoteAvailability.conflict.check_in)} al{" "}
                    {formatDateDDMMAAAA(quoteAvailability.conflict.checkOut || quoteAvailability.conflict.check_out)}).
                  </span>
                </div>
                {quoteAvailability.availableProps.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] font-semibold text-red-900 mr-1">
                      Unidades libres en estas fechas:
                    </span>
                    {quoteAvailability.availableProps.map((freeProp) => (
                      <button
                        key={freeProp.id}
                        type="button"
                        onClick={() => setQuotePropertyId(freeProp.id)}
                        className="rounded-full bg-white hover:bg-emerald-600 hover:text-white border border-emerald-300 text-emerald-800 px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer shadow-2xs"
                      >
                        Usar {freeProp.name} ✓
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] font-semibold text-red-700">
                    No hay otras unidades disponibles para {quoteGuests} personas en estas fechas.
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-2xl bg-emerald-50/90 border border-emerald-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                  <span>
                    {quoteSelectedProp.name} disponible · Previsualizando en el calendario de abajo
                  </span>
                </span>
                <span className="text-[11px] font-semibold text-emerald-800">
                  {quotePricing.days} {quotePricing.days === 1 ? "noche" : "noches"} · ${quotePricing.avgPerNight.toLocaleString("es-AR")}/noche
                </span>
              </div>
            )}

            {/* Resumen de Montos + Botones de Compartir */}
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#D7E0EB] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="grid grid-cols-3 gap-3 sm:gap-5">
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#5A697D]">
                    Total ({quotePricing.days}n)
                  </span>
                  <strong className="text-base sm:text-lg font-extrabold text-[#1E293B] tabular-nums block">
                    ${quotePricing.total.toLocaleString("es-AR")}
                  </strong>
                  {(usdRate?.blueVenta || usdRate?.oficialVenta) && (
                    <span className="text-[10px] font-semibold text-emerald-700 tabular-nums">
                      ≈ US$ {Math.round(quotePricing.total / (usdRate.blueVenta || usdRate.oficialVenta)).toLocaleString("es-AR")}
                    </span>
                  )}
                </div>

                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#5A697D]">
                    Seña ({quotePricing.depositPercentage || siteSettings?.depositPercentage || 50}%)
                  </span>
                  <strong className="text-base sm:text-lg font-extrabold text-emerald-700 tabular-nums block">
                    ${quotePricing.deposit.toLocaleString("es-AR")}
                  </strong>
                  <span className="text-[10px] text-[#5A697D] font-mono truncate block">
                    {siteSettings?.paymentAlias || "RENE.LASTONINAS"}
                  </span>
                </div>

                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#5A697D]">
                    Al ingresar
                  </span>
                  <strong className="text-base sm:text-lg font-extrabold text-amber-800 tabular-nums block">
                    ${Math.max(0, quotePricing.total - quotePricing.deposit).toLocaleString("es-AR")}
                  </strong>
                  <span className="text-[10px] text-[#5A697D]">Saldo restante</span>
                </div>
              </div>

              {/* Botones WhatsApp + Copiar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                <a
                  href={quoteWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white px-5 py-3 text-xs sm:text-sm font-bold shadow-xs transition-colors"
                >
                  <MessageCircle className="size-4 shrink-0" />
                  <span>Compartir por WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyQuote}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white hover:bg-[#1E293B] text-[#1E293B] hover:text-white border border-[#D7E0EB] px-4 py-3 text-xs font-bold transition-colors cursor-pointer"
                >
                  {copiedQuote ? <Check className="size-4 text-emerald-500" /> : <Copy className="size-4" />}
                  <span>{copiedQuote ? "¡Copiado!" : "Copiar texto"}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Calendario Limpio Full-Bleed (Sin filtros ni comandos, scroll directo, modal y previsualización en vivo) */}
      <div className="rounded-[1.75rem] md:rounded-[2.25rem] bg-white border border-[#D7E0EB] overflow-hidden shadow-2xs">
        <BookingCalendar
          bookings={bookings}
          onDeleteBooking={onDeleteBooking}
          onStatusUpdateBooking={onStatusUpdateBooking}
          onEditBooking={onEditBooking}
          hideFooterControls={true}
          seamless={true}
          previewRange={
            quoteHasValidDates
              ? {
                  propertyId: quotePropertyId,
                  checkIn: quoteCheckIn,
                  checkOut: quoteCheckOut,
                }
              : null
          }
        />
      </div>

      {/* Curva de Rendimiento Moderna con Datos Reales */}
      {(() => {
        const { points, maxRev } = curveSeries;
        const W = 640;
        const H = 190;
        const padX = 28;
        const padTop = 22;
        const padBottom = 18;
        const chartH = H - padTop - padBottom;
        const stepX = points.length > 1 ? (W - padX * 2) / (points.length - 1) : 0;

        const mapY = (val) => padTop + chartH - (val / maxRev) * chartH;

        const revCoords = points.map((p, i) => [padX + i * stepX, mapY(p.revenue)]);
        const colCoords = points.map((p, i) => [padX + i * stepX, mapY(p.collected)]);

        const buildSmoothPath = (coords) => {
          if (coords.length === 0) return "";
          if (coords.length === 1) return `M ${coords[0][0]} ${coords[0][1]}`;
          let d = `M ${coords[0][0]} ${coords[0][1]}`;
          for (let i = 0; i < coords.length - 1; i++) {
            const [x0, y0] = coords[i];
            const [x1, y1] = coords[i + 1];
            const cx = (x0 + x1) / 2;
            d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
          }
          return d;
        };

        const revLine = buildSmoothPath(revCoords);
        const revArea = `${revLine} L ${revCoords[revCoords.length - 1][0]} ${H - padBottom} L ${revCoords[0][0]} ${H - padBottom} Z`;
        const colLine = buildSmoothPath(colCoords);
        const colArea = `${colLine} L ${colCoords[colCoords.length - 1][0]} ${H - padBottom} L ${colCoords[0][0]} ${H - padBottom} Z`;

        const peakIdx = points.reduce(
          (best, p, i) => (p.revenue > points[best].revenue ? i : best),
          0
        );
        const activeIdx = hoveredMonthIdx !== null ? hoveredMonthIdx : peakIdx;
        const activePoint = points[activeIdx] || points[0];

        return (
          <div className="rounded-[1.75rem] md:rounded-[2.25rem] bg-white p-6 sm:p-8 border border-[#D7E0EB] shadow-2xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E7EEF5] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1E293B]">
                    <TrendingUp className="size-3" />
                    Datos en Tiempo Real
                  </span>
                </div>
                <h3 className="mt-1.5 text-lg sm:text-xl font-bold text-[#1E293B]">
                  Curva de Rendimiento y Ocupación
                </h3>
                <p className="text-xs text-[#5A697D]">
                  Evolución mensual real de ingresos proyectados vs. señas cobradas en las {propertiesList.length} unidades
                </p>
              </div>

              {/* Pill de detalle interactivo del mes seleccionado / pico */}
              {activePoint && (
                <div className="rounded-2xl bg-[#F8FAFC] border border-[#D7E0EB] px-4 py-2.5 flex flex-wrap items-center gap-4 text-xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#5A697D] block">
                      {activePoint.full}
                    </span>
                    <strong className="text-sm sm:text-base font-extrabold text-[#1E293B] tabular-nums">
                      ${activePoint.revenue.toLocaleString("es-AR")}
                    </strong>
                  </div>
                  <div className="h-7 w-px bg-[#D7E0EB]" />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
                      Cobrado
                    </span>
                    <strong className="text-sm font-bold text-emerald-700 tabular-nums">
                      ${activePoint.collected.toLocaleString("es-AR")}
                    </strong>
                  </div>
                  <div className="h-7 w-px bg-[#D7E0EB]" />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#5A697D] block">
                      Ocupación
                    </span>
                    <strong className="text-sm font-bold text-[#1E293B] tabular-nums">
                      {activePoint.occupancyPct}% ({activePoint.nights}n)
                    </strong>
                  </div>
                </div>
              )}
            </div>

            {/* Leyenda limpia */}
            <div className="flex items-center justify-end gap-5 text-[11px] font-bold text-[#5A697D] mb-2">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-[#2563EB]" />
                Proyectado
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-[#059669]" />
                Cobrado / Señas
              </span>
            </div>

            {/* Área SVG Moderna */}
            <div className="w-full h-48 sm:h-52 relative">
              <svg
                viewBox={`0 0 ${W} ${H}`}
                preserveAspectRatio="none"
                className="w-full h-full overflow-visible"
              >
                <defs>
                  <linearGradient id="revGradModern" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563EB" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
                  </linearGradient>
                  <linearGradient id="colGradModern" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#059669" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#059669" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Líneas horizontales sutiles */}
                {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
                  const y = padTop + chartH * t;
                  return (
                    <line
                      key={idx}
                      x1={padX}
                      y1={y}
                      x2={W - padX}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                      strokeDasharray={t === 1 ? "0" : "4 4"}
                    />
                  );
                })}

                {/* Línea guía vertical del mes activo */}
                {revCoords[activeIdx] && (
                  <line
                    x1={revCoords[activeIdx][0]}
                    y1={padTop}
                    x2={revCoords[activeIdx][0]}
                    y2={H - padBottom}
                    stroke="#94A3B8"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                  />
                )}

                {/* Áreas degradadas */}
                <path d={revArea} fill="url(#revGradModern)" />
                <path d={colArea} fill="url(#colGradModern)" />

                {/* Curvas suaves */}
                <path
                  d={revLine}
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={colLine}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Puntos interactivos */}
                {revCoords.map(([x, y], idx) => {
                  const isCurrent = idx === activeIdx;
                  const [cx, cy] = colCoords[idx];
                  return (
                    <g
                      key={idx}
                      onMouseEnter={() => setHoveredMonthIdx(idx)}
                      onClick={() => setHoveredMonthIdx(idx)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={x - 32}
                        y={0}
                        width={64}
                        height={H}
                        fill="transparent"
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isCurrent ? 5 : 3.5}
                        fill="#059669"
                        stroke="white"
                        strokeWidth="2"
                      />
                      <circle
                        cx={x}
                        cy={y}
                        r={isCurrent ? 6.5 : 4.5}
                        fill="#2563EB"
                        stroke="white"
                        strokeWidth="2.5"
                      />
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Etiquetas interactivas por mes al pie de la curva */}
            <div className="grid grid-cols-6 gap-1.5 mt-3">
              {points.map((p, idx) => {
                const isCurrent = idx === activeIdx;
                return (
                  <button
                    key={p.full}
                    type="button"
                    onMouseEnter={() => setHoveredMonthIdx(idx)}
                    onClick={() => setHoveredMonthIdx(idx)}
                    className={`rounded-xl py-2 px-1.5 text-center transition-all cursor-pointer border ${
                      isCurrent
                        ? "bg-[#1E293B] text-white border-[#1E293B] shadow-2xs"
                        : "bg-[#F8FAFC] text-[#5A697D] border-transparent hover:border-[#D7E0EB] hover:text-[#1E293B]"
                    }`}
                  >
                    <div className="text-xs font-bold">{p.short}</div>
                    <div
                      className={`text-[10px] font-semibold tabular-nums mt-0.5 ${
                        isCurrent ? "text-emerald-300" : "text-[#5A697D]"
                      }`}
                    >
                      {p.revenue > 0
                        ? `$${Math.round(p.revenue / 1000).toLocaleString("es-AR")}k`
                        : "$0"}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Listado de Reservas Mejorado con Colores del Calendario y Botón Editar */}
      <div className="rounded-[1.75rem] md:rounded-[2.25rem] bg-white p-5 sm:p-7 border border-[#D7E0EB] shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-lg font-bold text-[#1E293B]">
              Reservas de la Temporada ({sortedBookings.length})
            </h3>
            <p className="text-xs text-[#5A697D]">
              Colores sincronizados con el calendario · Tocá Editar para modificar datos, pagos o color
            </p>
          </div>
          {onGoToReservas && (
            <button
              type="button"
              onClick={onGoToReservas}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D7E0EB] bg-[#F8FAFC] hover:bg-[#1E293B] hover:text-white px-4 py-2 text-xs font-bold text-[#1E293B] transition-colors cursor-pointer"
            >
              <span>Ver gestión completa</span>
              <ArrowUpRight className="size-3.5" />
            </button>
          )}
        </div>

        {sortedBookings.length === 0 ? (
          <div className="rounded-2xl bg-[#F8FAFC] border border-dashed border-[#D7E0EB] p-8 text-center text-xs text-[#5A697D]">
            Todavía no hay reservas registradas.
          </div>
        ) : (
          <div className="space-y-2.5">
            {sortedBookings.map((b) => {
              const propId = b.propertyId || b.property_id;
              const prop =
                propertiesList.find((p) => p.id === propId) || b.property;
              const { label, color, bg } = getStatusLabel(b.status);
              const guestName = b.guestName || b.guest_name;
              const guestPhone = b.guestPhone || b.guest_phone || "";
              const guestResidence =
                b.guestResidence || b.guest_residence || b.guestEmail || "Las Toninas";
              const checkIn = b.checkIn || b.check_in;
              const checkOut = b.checkOut || b.check_out;
              const totalAmount = Number(b.totalAmount || b.total_amount || 0);
              const depositPaid = Number(b.depositPaid || b.deposit_paid || 0);
              const pending = Math.max(0, totalAmount - depositPaid);
              const bColor = bookingColorMap[b.id] || CONTRAST_PALETTE[0];

              return (
                <div
                  key={b.id}
                  style={{
                    backgroundColor: hexToRgba(bColor.bg, 0.08),
                    borderColor: hexToRgba(bColor.bg, 0.25),
                    borderLeftWidth: "5px",
                    borderLeftColor: bColor.bg,
                  }}
                  className="rounded-2xl border p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-all hover:shadow-xs"
                >
                  {/* Columna 1: Color + Huésped + Residencia + Teléfono */}
                  <div className="flex items-start sm:items-center gap-3 min-w-0 lg:w-[28%]">
                    <span
                      style={{ backgroundColor: bColor.bg }}
                      className="size-3.5 rounded-full shrink-0 mt-1 sm:mt-0 border-2 border-white shadow-2xs"
                      title={bColor.name}
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-sm sm:text-base text-[#1E293B] truncate">
                        {guestName}
                      </div>
                      <div className="text-xs text-[#5A697D] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-medium truncate">{guestResidence}</span>
                        {guestPhone && (
                          <>
                            <span>·</span>
                            <span className="tabular-nums">{guestPhone}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Columna 2: Unidad y Fechas */}
                  <div className="flex flex-wrap items-center gap-2 lg:w-[30%]">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-white/90 border border-white px-2.5 py-1 text-xs font-bold text-[#1E293B] shadow-2xs">
                      <Building2 className="size-3 text-[#5A697D]" />
                      {prop?.name || propId}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-xs font-semibold text-[#1E293B] tabular-nums">
                      <Calendar className="size-3 text-[#5A697D]" />
                      {formatDateDDMMAAAA(checkIn)} → {formatDateDDMMAAAA(checkOut)}
                    </span>
                  </div>

                  {/* Columna 3: Montos (Total y Saldo) */}
                  <div className="flex items-center justify-between lg:justify-end gap-4 lg:w-[22%]">
                    <div className="text-left lg:text-right tabular-nums">
                      <div className="text-sm font-extrabold text-[#1E293B]">
                        ${totalAmount.toLocaleString("es-AR")}
                      </div>
                      <div
                        className={`text-[11px] font-bold ${
                          pending > 0 ? "text-amber-800" : "text-emerald-700"
                        }`}
                      >
                        {pending > 0
                          ? `Resta $${pending.toLocaleString("es-AR")}`
                          : "100% Saldado ✓"}
                      </div>
                    </div>
                  </div>

                  {/* Columna 4: Estado + Botón Editar */}
                  <div className="flex items-center justify-between lg:justify-end gap-2 shrink-0">
                    <span
                      style={{ backgroundColor: bg, color }}
                      className="inline-flex rounded-full px-3 py-1 text-xs font-bold shadow-2xs"
                    >
                      {label}
                    </span>
                    {onEditBooking && (
                      <button
                        type="button"
                        onClick={() => onEditBooking(b)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-[#1E293B] text-[#1E293B] hover:text-white border border-[#D7E0EB] px-3.5 py-1.5 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                      >
                        <Edit3 className="size-3.5" />
                        <span>Editar</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal de Evolución de Reservas e Ingresos */}
      <RevenueEvolutionModal
        isOpen={evolutionModalOpen}
        onClose={() => setEvolutionModalOpen(false)}
        bookings={bookings}
        propertiesList={propertiesList}
        usdRate={usdRate}
      />

      {/* Modal para Editar Porcentaje de Seña Base */}
      {editingDepositModal && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-[2rem] p-6 sm:p-8 max-w-md w-full border border-[#D7E0EB] shadow-2xl my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#EFEFEF] mb-5">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-[#E7EEF5] text-[#1E293B]">
                  <Percent className="size-5" />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-[#1E293B]">
                    Editar Porcentaje de Seña
                  </h3>
                  <p className="text-xs text-[#5A697D]">
                    Seña requerida para congelar la tarifa
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingDepositModal(false)}
                className="size-8 rounded-full bg-[#EFEFEF] hover:bg-[#D7E0EB] flex items-center justify-center text-[#5A697D] cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-xs sm:text-sm text-[#5A697D] leading-relaxed">
                Seleccioná o escribí el porcentaje de seña. Este valor se aplicará de forma automática en <strong>todo el sitio</strong>: cálculos de reservas, textos explicativos, resumen y saldo al ingresar.
              </p>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-2">
                  Valores sugeridos
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[30, 40, 50, 60].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setDepositInput(pct)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        Number(depositInput) === pct
                          ? "bg-[#1E293B] text-white border-[#1E293B] shadow-xs"
                          : "bg-[#EFEFEF]/70 text-[#1E293B] border-[#D7E0EB] hover:bg-[#D7E0EB]"
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="deposit-custom-input"
                  className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1.5"
                >
                  Porcentaje personalizado (%)
                </label>
                <div className="relative">
                  <input
                    id="deposit-custom-input"
                    type="number"
                    min="1"
                    max="100"
                    value={depositInput}
                    onChange={(e) => setDepositInput(e.target.value)}
                    className="w-full rounded-xl bg-[#EFEFEF]/60 border border-[#D7E0EB] px-4 py-2.5 text-base font-bold text-[#1E293B] outline-none focus:border-[#1E293B] focus:bg-white transition-all"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-[#5A697D]">
                    %
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-[#E7EEF5] p-3 text-xs text-[#1E293B] space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5 text-emerald-600" />
                  <span>Distribución calculada:</span>
                </div>
                <div className="flex justify-between text-[#5A697D]">
                  <span>Seña para reservar:</span>
                  <strong className="text-[#1E293B]">{depositInput || 0}%</strong>
                </div>
                <div className="flex justify-between text-[#5A697D]">
                  <span>Saldo a pagar al ingresar:</span>
                  <strong className="text-[#1E293B]">{100 - (Number(depositInput) || 0)}%</strong>
                </div>
              </div>

              {savedDepositOk && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                  <span>¡Porcentaje actualizado y aplicado a todo el sitio!</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingDepositModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#5A697D] hover:bg-[#EFEFEF] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={savingDeposit}
                  onClick={() => handleSaveDeposit(depositInput)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1E293B] hover:bg-[#0F172A] disabled:opacity-50 text-white px-5 py-2.5 text-xs font-bold cursor-pointer transition-all shadow-xs"
                >
                  <Save className="size-3.5" />
                  <span>{savingDeposit ? "Guardando..." : "Guardar Porcentaje"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Reservas Section ──────────────────────────────────────────────────────
function ReservasSection({
  bookings,
  propertiesList,
  onStatusChange,
  onDelete,
  onOpenManualModal,
  onEditBooking,
}) {
  const [filterStatus, setFilterStatus] = useState("all");
  const filtered =
    filterStatus === "all"
      ? bookings
      : bookings.filter((b) => b.status === filterStatus);

  const bookingColorMap = useMemo(() => {
    return getBookingColorMap(bookings, propertiesList);
  }, [bookings, propertiesList]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#5A697D]">
            Administración de Estadías
          </span>
          <h2 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-[#1E293B]">
            Gestión de Reservas
          </h2>
        </div>
        <button
          type="button"
          onClick={onOpenManualModal}
          className="inline-flex items-center gap-2 rounded-full bg-[#1E293B] hover:bg-[#0F172A] text-white px-5 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-xs w-fit"
        >
          <Plus className="size-4" />
          <span>+ Cargar Reserva Manual</span>
        </button>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { value: "all", label: "Todas" },
          { value: "pending", label: "Pendientes" },
          { value: "confirmed", label: "Confirmadas" },
          { value: "checked_in", label: "En Estadía" },
          { value: "completed", label: "Completadas" },
          { value: "cancelled", label: "Canceladas" },
        ].map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setFilterStatus(f.value)}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              filterStatus === f.value
                ? "bg-[#1E293B] text-white"
                : "bg-white border border-[#D7E0EB] text-[#5A697D] hover:text-[#1E293B]"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Cards List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-[2rem] bg-white p-12 text-center border border-[#D7E0EB]">
            <p className="text-sm font-semibold text-[#5A697D]">
              No hay reservas para el filtro seleccionado.
            </p>
          </div>
        ) : (
          filtered.map((b) => {
            const propId = b.propertyId || b.property_id;
            const prop =
              propertiesList.find((p) => p.id === propId) || b.property;
            const { label, color, bg } = getStatusLabel(b.status);
            const guestName = b.guestName || b.guest_name;
            const guestPhone = b.guestPhone || b.guest_phone;
            const guestResidence =
              b.guestResidence || b.guest_residence || b.guestEmail || "Las Toninas";
            const checkIn = b.checkIn || b.check_in;
            const checkOut = b.checkOut || b.check_out;
            const totalAmount = b.totalAmount || b.total_amount || 0;
            const depositPaid = b.depositPaid || b.deposit_paid || 0;
            const pending = totalAmount - depositPaid;

            const bookingColor = bookingColorMap[b.id] || { bg: "#1E293B", text: "#FFFFFF", name: "Azul Pizarra" };
            const bgTransparent = hexToRgba(bookingColor.bg, 0.12);
            const borderTransparent = hexToRgba(bookingColor.bg, 0.35);

            return (
              <div
                key={b.id}
                style={{
                  backgroundColor: bgTransparent,
                  borderColor: borderTransparent,
                  borderLeftWidth: "6px",
                  borderLeftColor: bookingColor.bg,
                }}
                className="rounded-[1.5rem] p-5 sm:p-6 border flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs backdrop-blur-xs transition-all relative overflow-hidden"
              >
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#5A697D]">
                      Huésped
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span
                        style={{ backgroundColor: bookingColor.bg }}
                        className="size-3.5 rounded-full inline-block border-2 border-white shadow-2xs shrink-0"
                        title={`Color asignado en calendario: ${bookingColor.name}`}
                      />
                      <div className="font-bold text-sm sm:text-base text-[#1E293B]">
                        {guestName}
                      </div>
                    </div>
                    <div className="text-xs text-[#5A697D] flex flex-wrap items-center gap-1.5 mt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3 text-[#1E293B]" />
                        <span>{guestResidence}</span>
                      </span>
                      {(() => {
                        const attrInfo = getAttributionLabel(b.source);
                        return (
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.2 text-[10px] font-bold ${attrInfo.bg}`}
                            title={`Canal de origen: ${b.source || "web"}`}
                          >
                            {attrInfo.label}
                          </span>
                        );
                      })()}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#5A697D]">
                      Unidad
                    </div>
                    <div className="font-semibold text-sm text-[#1E293B] mt-0.5">
                      {prop?.name || propId}
                    </div>
                    <div className="text-xs text-[#5A697D]">
                      {b.guests || 1} personas · {guestPhone}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#5A697D]">
                      Fechas (DD-MM-AAAA)
                    </div>
                    <div className="font-semibold text-xs sm:text-sm text-[#1E293B] mt-0.5">
                      {formatDateDDMMAAAA(checkIn)}
                    </div>
                    <div className="text-xs text-[#5A697D]">
                      → {formatDateDDMMAAAA(checkOut)}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#5A697D]">
                      Total Estadía
                    </div>
                    <div className="font-bold text-base text-[#1E293B] mt-0.5 tabular-nums">
                      ${totalAmount.toLocaleString("es-AR")}
                    </div>
                    <div
                      className={`text-xs font-semibold ${
                        pending > 0 ? "text-amber-700" : "text-emerald-700 font-bold"
                      }`}
                    >
                      {pending > 0
                        ? `Saldo: $${pending.toLocaleString("es-AR")}`
                        : "✓ 100% Totalmente Pago"}
                    </div>
                  </div>

                  {/* Historial de Pagos con Fecha */}
                  {(() => {
                    const pList = normalizeBookingPayments(b);
                    if (!pList || pList.length === 0) return null;
                    return (
                      <div className="col-span-2 sm:col-span-4 mt-1 pt-2 border-t border-slate-200/60 flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A697D] flex items-center gap-1">
                          <Receipt className="size-3 text-[#1E293B]" />
                          <span>Pagos con Fecha ({pList.length}):</span>
                        </span>
                        {pList.map((p, idx) => (
                          <span
                            key={p.id || idx}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-white/90 border border-[#D7E0EB] px-2.5 py-1 text-xs shadow-2xs"
                          >
                            <span className="font-bold text-emerald-700">
                              +${Number(p.amount).toLocaleString("es-AR")}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-700 font-semibold flex items-center gap-1">
                              <Calendar className="size-3 text-slate-400" />
                              {formatDateDDMMAAAA(p.date)}
                            </span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                              {p.method || "Transferencia"}
                            </span>
                            {p.notes && (
                              <span className="text-slate-500 text-[11px] italic">
                                ({p.notes})
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#EFEFEF]">
                  <span
                    style={{ backgroundColor: bg, color }}
                    className="rounded-full px-3 py-1 text-xs font-bold"
                  >
                    {label}
                  </span>

                  {b.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => onStatusChange(b.id, "confirmed")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E293B] hover:bg-[#0F172A] text-white px-3.5 py-2 text-xs font-semibold cursor-pointer"
                    >
                      <Check className="size-3.5" />
                      <span>Confirmar</span>
                    </button>
                  )}

                  {onEditBooking && (
                    <button
                      type="button"
                      onClick={() => onEditBooking(b)}
                      aria-label="Editar reserva"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7E0EB] bg-white hover:bg-[#E7EEF5] text-[#1E293B] px-3.5 py-2 text-xs font-semibold cursor-pointer shadow-2xs transition-colors"
                    >
                      <Edit3 className="size-3.5 text-[#1E293B]" />
                      <span>Editar</span>
                    </button>
                  )}

                  {guestPhone && (
                    <a
                      href={`https://wa.me/${guestPhone.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#E7EEF5] hover:bg-[#D7E0EB] text-[#1E293B] px-3.5 py-2 text-xs font-semibold"
                    >
                      <Phone className="size-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`¿Eliminar definitivamente la reserva de ${guestName}?`)) {
                        onDelete(b.id);
                      }
                    }}
                    aria-label="Eliminar reserva"
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 px-3 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// ─── Pagos Section con Gastos Operativos y Balance ─────────────────────────
function PagosSection({ bookings, siteSettings, expenses = [], onAddExpense, onDeleteExpense }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [concept, setConcept] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("mantenimiento");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const totalRevenue = bookings.reduce(
    (s, b) => s + (b.totalAmount || b.total_amount || 0),
    0
  );
  const totalCollected = bookings.reduce(
    (s, b) => s + (b.depositPaid || b.deposit_paid || 0),
    0
  );
  const totalPending = totalRevenue - totalCollected;
  const totalExpenses = expenses.reduce(
    (s, e) => s + (Number(e.amount) || 0),
    0
  );
  const netProfit = totalCollected - totalExpenses;

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    if (!concept.trim() || !amount || Number(amount) <= 0) return;
    setSaving(true);
    try {
      if (onAddExpense) {
        await onAddExpense({
          concept: concept.trim(),
          amount: Number(amount),
          category,
          date,
          notes: notes.trim(),
          registeredBy: "admin",
        });
      }
      setIsModalOpen(false);
      setConcept("");
      setAmount("");
      setNotes("");
    } finally {
      setSaving(false);
    }
  };

  const getCategoryInfo = (catId) => {
    return (
      EXPENSE_CATEGORIES?.find((c) => c.id === catId) || {
        label: "General",
        color: "bg-slate-100 text-slate-800 border-slate-300",
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#5A697D]">
            Finanzas, Señas ({siteSettings?.depositPercentage || 50}%) y Gastos
          </span>
          <h2 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-[#1E293B]">
            Control de Caja, Pagos y Gastos
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[#1E293B] hover:bg-[#0F172A] text-white px-5 py-2.5 text-xs sm:text-sm font-bold shadow-xs cursor-pointer transition-colors"
        >
          <Plus className="size-4" />
          <span>+ Cargar Gasto Operativo</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="rounded-[1.5rem] bg-white p-5 border border-[#D7E0EB] shadow-2xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#5A697D]">
            Facturación Total
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-[#1E293B] tabular-nums">
            ${totalRevenue.toLocaleString("es-AR")}
          </div>
          <div className="text-[10px] text-[#5A697D] mt-1">100% de reservas</div>
        </div>

        <div className="rounded-[1.5rem] bg-white p-5 border border-[#D7E0EB] shadow-2xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#5A697D]">
            Señas y Cobros Recibidos
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-emerald-700 tabular-nums">
            ${totalCollected.toLocaleString("es-AR")}
          </div>
          <div className="text-[10px] text-emerald-700 mt-1 font-semibold">Total ingresado</div>
        </div>

        <div className="rounded-[1.5rem] bg-white p-5 border border-[#D7E0EB] shadow-2xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#5A697D]">
            Gastos Operativos
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-rose-700 tabular-nums">
            -${totalExpenses.toLocaleString("es-AR")}
          </div>
          <div className="text-[10px] text-rose-700 mt-1 font-medium">{expenses.length} gastos registrados</div>
        </div>

        <div className="rounded-[1.5rem] bg-gradient-to-br from-[#1E293B] to-[#0F172A] text-white p-5 shadow-2xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-white/70">
            Ganancia Neta en Caja
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-white tabular-nums">
            ${netProfit.toLocaleString("es-AR")}
          </div>
          <div className="text-[10px] text-white/70 mt-1">Cobrado − Gastos</div>
        </div>

        <div className="rounded-[1.5rem] bg-white p-5 border border-[#D7E0EB] shadow-2xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#5A697D]">
            Saldo Pendiente al Check-in
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-amber-700 tabular-nums">
            ${totalPending.toLocaleString("es-AR")}
          </div>
          <div className="text-[10px] text-amber-700 mt-1 font-medium">A cobrar en recepción</div>
        </div>
      </div>

      {/* Historial de Gastos Operativos Auditables */}
      <div className="rounded-[1.75rem] bg-white p-6 border border-[#D7E0EB] shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-bold text-[#1E293B]">
              Gastos Operativos Registrados (Cuidador y Admin)
            </h3>
            <p className="text-xs text-[#5A697D]">
              Control de salidas de dinero: garrafas, mantenimiento, productos de limpieza y servicios
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="text-xs font-bold text-[#1E293B] hover:underline cursor-pointer"
          >
            + Cargar gasto
          </button>
        </div>

        {expenses.length === 0 ? (
          <div className="rounded-2xl bg-[#EFEFEF]/50 border border-dashed border-[#D7E0EB] p-8 text-center text-[#5A697D]">
            <p className="text-sm font-semibold">No hay gastos operativos registrados aún.</p>
            <p className="text-xs mt-1">Los gastos cargados por el cuidador o desde este panel se listarán aquí para balance general.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 text-left text-sm">
              <thead>
                <tr>
                  {["Fecha", "Concepto", "Categoría", "Registrado Por", "Notas", "Monto", "Acción"].map((h) => (
                    <th
                      key={h}
                      className="sticky top-0 z-10 bg-white border-b border-[#D7E0EB] py-3 px-3 text-xs font-bold uppercase tracking-wider text-[#5A697D]"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {expenses.map((exp) => {
                  const cat = getCategoryInfo(exp.category);
                  return (
                    <tr key={exp.id} className="hover:bg-[#EFEFEF]/40">
                      <td className="border-b border-[#EFEFEF] py-3 px-3 text-xs font-semibold text-[#5A697D] whitespace-nowrap">
                        {formatDateDDMMAAAA(exp.date)}
                      </td>
                      <td className="border-b border-[#EFEFEF] py-3 px-3 font-bold text-[#1E293B]">
                        {exp.concept}
                      </td>
                      <td className="border-b border-[#EFEFEF] py-3 px-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${cat.color}`}>
                          {cat.label}
                        </span>
                      </td>
                      <td className="border-b border-[#EFEFEF] py-3 px-3 text-xs capitalize text-[#5A697D]">
                        {exp.registeredBy || "cuidador"}
                      </td>
                      <td className="border-b border-[#EFEFEF] py-3 px-3 text-xs text-[#5A697D] max-w-[200px] truncate" title={exp.notes}>
                        {exp.notes || "—"}
                      </td>
                      <td className="border-b border-[#EFEFEF] py-3 px-3 font-bold text-rose-700 tabular-nums whitespace-nowrap">
                        -${Number(exp.amount).toLocaleString("es-AR")}
                      </td>
                      <td className="border-b border-[#EFEFEF] py-3 px-3">
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`¿Eliminar gasto "${exp.concept}"?`)) {
                              if (onDeleteExpense) onDeleteExpense(exp.id);
                            }
                          }}
                          className="size-8 rounded-full bg-[#EFEFEF] hover:bg-rose-50 hover:text-rose-700 flex items-center justify-center text-[#5A697D] cursor-pointer transition-colors"
                          title="Eliminar gasto"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Table con Residencia y DD-MM-AAAA */}
      <div className="rounded-[1.75rem] bg-white p-6 border border-[#D7E0EB] overflow-x-auto shadow-xs">
        <div className="mb-4">
          <h3 className="text-lg font-bold text-[#1E293B]">Detalle de Reservas y Cobranzas</h3>
          <p className="text-xs text-[#5A697D]">Estado de señas abonadas y saldos pendientes por huésped</p>
        </div>
        <table className="w-full border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr>
              {["Huésped", "Residencia", "Total", "Cobrado", "Saldo", "Medio"].map((h) => (
                <th
                  key={h}
                  className="sticky top-0 z-10 bg-white border-b border-[#D7E0EB] py-3 px-4 text-xs font-bold uppercase tracking-wider text-[#5A697D]"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => {
              const guestName = b.guestName || b.guest_name;
              const guestResidence =
                b.guestResidence || b.guest_residence || b.guestEmail || "Las Toninas";
              const totalAmount = b.totalAmount || b.total_amount || 0;
              const depositPaid = b.depositPaid || b.deposit_paid || 0;
              const pending = totalAmount - depositPaid;
              const method = b.paymentMethod || b.payment_method || "A confirmar";

              return (
                <tr key={b.id} className="hover:bg-[#EFEFEF]/40">
                  <th
                    scope="row"
                    className="sticky left-0 bg-white border-b border-[#EFEFEF] py-3.5 px-4 font-semibold text-[#1E293B]"
                  >
                    {guestName}
                  </th>
                  <td className="border-b border-[#EFEFEF] py-3.5 px-4 text-xs text-[#5A697D]">
                    {guestResidence}
                  </td>
                  <td className="border-b border-[#EFEFEF] py-3.5 px-4 font-bold text-[#1E293B] tabular-nums">
                    ${totalAmount.toLocaleString("es-AR")}
                  </td>
                  <td className="border-b border-[#EFEFEF] py-3.5 px-4 font-semibold text-emerald-700 tabular-nums">
                    ${depositPaid.toLocaleString("es-AR")}
                  </td>
                  <td className="border-b border-[#EFEFEF] py-3.5 px-4 font-semibold tabular-nums">
                    <span className={pending > 0 ? "text-amber-700" : "text-emerald-700"}>
                      {pending > 0 ? `$${pending.toLocaleString("es-AR")}` : "Completo"}
                    </span>
                  </td>
                  <td className="border-b border-[#EFEFEF] py-3.5 px-4">
                    <span className="rounded-full bg-[#E7EEF5] px-3 py-1 text-xs font-semibold text-[#1E293B]">
                      {method}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal Cargar Gasto Admin */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[2rem] p-6 sm:p-8 max-w-md w-full border border-[#D7E0EB] shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="size-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-800">
                  <Plus className="size-4" />
                </span>
                <h3 className="text-xl font-semibold text-[#1E293B]">
                  Cargar Gasto Operativo
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="size-8 rounded-full bg-[#EFEFEF] flex items-center justify-center text-[#5A697D] hover:text-[#1E293B] cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateExpense} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#1E293B] mb-1">
                  Concepto / Detalle del Gasto *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Garrafa 10kg, Insumos de limpieza, Factura luz"
                  value={concept}
                  onChange={(e) => setConcept(e.target.value)}
                  className="w-full rounded-xl border border-[#D7E0EB] bg-[#EFEFEF]/50 px-3.5 py-2.5 text-sm font-semibold text-[#1E293B] focus:outline-hidden focus:border-[#1E293B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#1E293B] mb-1">
                    Monto ($ ARS) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="Ej: 15000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-xl border border-[#D7E0EB] bg-[#EFEFEF]/50 px-3.5 py-2.5 text-sm font-bold text-[#1E293B] focus:outline-hidden focus:border-[#1E293B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1E293B] mb-1">
                    Fecha del Gasto
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-xl border border-[#D7E0EB] bg-[#EFEFEF]/50 px-3 py-2 text-xs font-semibold text-[#1E293B] focus:outline-hidden focus:border-[#1E293B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1E293B] mb-1">
                  Categoría
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-[#D7E0EB] bg-[#EFEFEF]/50 px-3 py-2.5 text-sm font-semibold text-[#1E293B] focus:outline-hidden focus:border-[#1E293B]"
                >
                  {EXPENSE_CATEGORIES?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1E293B] mb-1">
                  Notas adicionales (opcional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Proveedor, factura, o motivo del gasto..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-[#D7E0EB] bg-[#EFEFEF]/50 px-3.5 py-2 text-xs font-medium text-[#1E293B] focus:outline-hidden focus:border-[#1E293B]"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 rounded-full border border-[#D7E0EB] py-2.5 text-xs font-bold text-[#5A697D] hover:bg-[#EFEFEF] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-full bg-[#1E293B] hover:bg-[#0F172A] disabled:opacity-50 text-white py-2.5 text-xs font-bold cursor-pointer transition-colors"
                >
                  {saving ? "Guardando..." : "Guardar Gasto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Configuración General (WhatsApp, Alias, Promos, Google Ads) ───────────
function ConfiguracionSection({ siteSettings, onSave, bookings = [], propertiesList = [] }) {
  const [whatsappNumber, setWhatsappNumber] = useState(
    siteSettings?.whatsappNumber || "5491134610085"
  );
  const [whatsappDefaultMessage, setWhatsappDefaultMessage] = useState(
    siteSettings?.whatsappDefaultMessage ||
      "Hola! Vengo desde la web de Dúplex Las Toninas y quiero consultar disponibilidad."
  );
  const [paymentAlias, setPaymentAlias] = useState(
    siteSettings?.paymentAlias || "RENE.LASTONINAS"
  );
  const [paymentCvu, setPaymentCvu] = useState(
    siteSettings?.paymentCvu || "0000003100082748753031"
  );
  const [paymentHolder, setPaymentHolder] = useState(
    siteSettings?.paymentHolder || "Gregorio Rene Flores Barriga"
  );
  const [googleAdsId, setGoogleAdsId] = useState(siteSettings?.googleAdsId || "");
  const [googleAdsConversionLabel, setGoogleAdsConversionLabel] = useState(
    siteSettings?.googleAdsConversionLabel || ""
  );
  const [depositPercentage, setDepositPercentage] = useState(
    siteSettings?.depositPercentage || 50
  );
  const [adminEmail, setAdminEmail] = useState(
    siteSettings?.adminEmail || "admin@duplexlastoninas.com.ar"
  );
  const [adminPassword, setAdminPassword] = useState(
    siteSettings?.adminPassword || "admin123"
  );
  const [caretakerPassword, setCaretakerPassword] = useState(
    siteSettings?.caretakerPassword || "toninas2025"
  );
  const [availabilityNoticeEnabled, setAvailabilityNoticeEnabled] = useState(
    siteSettings?.availabilityNoticeEnabled ?? true
  );
  const [availabilityNoticeDate, setAvailabilityNoticeDate] = useState(
    siteSettings?.availabilityNoticeDate || "2027-01-12"
  );
  const [availabilityNoticeText, setAvailabilityNoticeText] = useState(
    siteSettings?.availabilityNoticeText || "Todas las unidades completas"
  );
  const [availabilityNoticeTone, setAvailabilityNoticeTone] = useState(
    siteSettings?.availabilityNoticeTone || "amber"
  );
  const [noticeDisplayMode, setNoticeDisplayMode] = useState(
    siteSettings?.noticeDisplayMode || "auto_combo"
  );
  const [promotions, setPromotions] = useState(
    Array.isArray(siteSettings?.promotions) ? siteSettings.promotions : []
  );
  const [newPromoUnit, setNewPromoUnit] = useState("duplex-1");
  const [newPromoStart, setNewPromoStart] = useState("");
  const [newPromoEnd, setNewPromoEnd] = useState("");
  const [newPromoPct, setNewPromoPct] = useState(10);
  const [newPromoLabel, setNewPromoLabel] = useState("Promo Hueco Libre");
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (siteSettings) {
      setWhatsappNumber(siteSettings.whatsappNumber || "5491134610085");
      setWhatsappDefaultMessage(
        siteSettings.whatsappDefaultMessage ||
          "Hola! Vengo desde la web de Dúplex Las Toninas y quiero consultar disponibilidad."
      );
      setPaymentAlias(siteSettings.paymentAlias || "RENE.LASTONINAS");
      setPaymentCvu(siteSettings.paymentCvu || "0000003100082748753031");
      setPaymentHolder(siteSettings.paymentHolder || "Gregorio Rene Flores Barriga");
      setGoogleAdsId(siteSettings.googleAdsId || "");
      setGoogleAdsConversionLabel(siteSettings.googleAdsConversionLabel || "");
      setDepositPercentage(siteSettings.depositPercentage || 50);
      setAdminEmail(siteSettings.adminEmail || "admin@duplexlastoninas.com.ar");
      setAdminPassword(siteSettings.adminPassword || "admin123");
      setCaretakerPassword(siteSettings.caretakerPassword || "toninas2025");
      setAvailabilityNoticeEnabled(siteSettings.availabilityNoticeEnabled ?? true);
      setAvailabilityNoticeDate(siteSettings.availabilityNoticeDate || "2027-01-12");
      setAvailabilityNoticeText(siteSettings.availabilityNoticeText || "Todas las unidades completas");
      setAvailabilityNoticeTone(siteSettings.availabilityNoticeTone || "amber");
      setNoticeDisplayMode(siteSettings.noticeDisplayMode || "auto_combo");
      setPromotions(Array.isArray(siteSettings.promotions) ? siteSettings.promotions : []);
    }
  }, [siteSettings]);

  const detectedGaps = useMemo(
    () => detectBookingGaps(bookings, propertiesList, { minNights: 2, maxNights: 12 }),
    [bookings, propertiesList]
  );

  const handleActivateGapPromo = (gap) => {
    const exists = promotions.some(
      (p) => p.unitId === gap.unitId && p.startDate === gap.startDate && p.endDate === gap.endDate
    );
    if (exists) return;
    const newPromo = {
      id: `promo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      unitId: gap.unitId,
      startDate: gap.startDate,
      endDate: gap.endDate,
      discountPercent: 10,
      label: `Promo ${gap.nights} noches`,
      active: true,
      source: "auto",
    };
    setPromotions((prev) => [newPromo, ...prev]);
  };

  const handleAddManualPromo = () => {
    if (!newPromoStart || !newPromoEnd || newPromoEnd <= newPromoStart) {
      alert("Elegí una fecha de inicio y fin válidas para la promoción.");
      return;
    }
    const pct = Math.min(80, Math.max(1, Number(newPromoPct) || 10));
    const newPromo = {
      id: `promo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      unitId: newPromoUnit,
      startDate: newPromoStart,
      endDate: newPromoEnd,
      discountPercent: pct,
      label: newPromoLabel.trim() || `Promo -${pct}% OFF`,
      active: true,
      source: "manual",
    };
    setPromotions((prev) => [newPromo, ...prev]);
    setNewPromoStart("");
    setNewPromoEnd("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);
    try {
      const normalized = normalizeWhatsAppNumber(whatsappNumber);
      setWhatsappNumber(normalized);
      await onSave({
        whatsappNumber: normalized,
        whatsappDefaultMessage: whatsappDefaultMessage.trim(),
        paymentAlias: paymentAlias.trim(),
        paymentCvu: paymentCvu.trim(),
        paymentHolder: paymentHolder.trim(),
        googleAdsId: googleAdsId.trim(),
        googleAdsConversionLabel: googleAdsConversionLabel.trim(),
        depositPercentage: Number(depositPercentage) || 50,
        adminEmail: adminEmail.trim(),
        adminPassword: adminPassword.trim(),
        caretakerPassword: caretakerPassword.trim(),
        availabilityNoticeEnabled: Boolean(availabilityNoticeEnabled),
        availabilityNoticeDate: availabilityNoticeDate || "2027-01-12",
        availabilityNoticeText: availabilityNoticeText.trim() || "Todas las unidades completas",
        availabilityNoticeTone: availabilityNoticeTone === "navy" ? "navy" : "amber",
        noticeDisplayMode,
        promotions,
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 4000);
    } finally {
      setSaving(false);
    }
  };

  const previewCleanPhone = normalizeWhatsAppNumber(whatsappNumber);
  const previewNoticeDates = formatAvailabilityNoticeDates(availabilityNoticeDate);

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-[#5A697D]">
          Atención al Cliente, Pagos y Marketing
        </span>
        <h2 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-[#1E293B]">
          Configuración de WhatsApp y Sitio Web
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-[#5A697D]">
          Cambiá el teléfono receptor de WhatsApp cuando quieras. El cambio impacta en vivo en el botón flotante, tarjetas de unidades, pie de página y envío de comprobantes.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-[1.75rem] md:rounded-[2.25rem] bg-white p-6 sm:p-8 border border-[#D7E0EB] space-y-6 max-w-3xl"
      >
        {/* Aviso de Ocupación Completa / Próxima Disponibilidad */}
        <div className="rounded-2xl bg-[#EFEFEF]/60 p-5 border border-[#D7E0EB] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-amber-500 text-white shrink-0">
                <Calendar className="size-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-[#1E293B]">
                  Aviso de Ocupación Completa en la Web
                </h3>
                <p className="text-xs text-[#5A697D]">
                  Mostrá una barra superior, píldora en portada, aviso en /reservar y filtrá el mensaje de WhatsApp hasta la próxima fecha libre.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAvailabilityNoticeEnabled((v) => !v)}
              role="switch"
              aria-checked={availabilityNoticeEnabled}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold cursor-pointer transition-colors shrink-0 self-start sm:self-center ${
                availabilityNoticeEnabled
                  ? "bg-amber-500 hover:bg-amber-600 text-[#0F172A]"
                  : "bg-white border border-[#D7E0EB] text-[#5A697D] hover:text-[#1E293B]"
              }`}
            >
              <span
                className={`size-2 rounded-full ${
                  availabilityNoticeEnabled ? "bg-[#0F172A]" : "bg-slate-400"
                }`}
              />
              <span>{availabilityNoticeEnabled ? "ACTIVO" : "DESACTIVADO"}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="config-notice-mode"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1.5"
              >
                Cómo mostrar la barra superior
              </label>
              <select
                id="config-notice-mode"
                value={noticeDisplayMode}
                onChange={(e) => setNoticeDisplayMode(e.target.value)}
                className="w-full rounded-xl bg-white border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-semibold text-[#1E293B]"
              >
                <option value="auto_combo">Combinado (Fecha libre + Promos activas)</option>
                <option value="promos_only">Solo Promociones (reemplaza la advertencia)</option>
                <option value="notice_only">Solo Advertencia de Fecha Disponible</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="config-notice-tone"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1.5"
              >
                Estilo Visual
              </label>
              <select
                id="config-notice-tone"
                value={availabilityNoticeTone}
                onChange={(e) => setAvailabilityNoticeTone(e.target.value)}
                className="w-full rounded-xl bg-white border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-semibold text-[#1E293B]"
              >
                <option value="amber">Elegante Ámbar</option>
                <option value="navy">Sutil Azul Marino</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="config-notice-date"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1.5"
              >
                Disponible desde *
              </label>
              <input
                id="config-notice-date"
                type="date"
                value={availabilityNoticeDate}
                onChange={(e) => setAvailabilityNoticeDate(e.target.value)}
                className="w-full rounded-xl bg-white border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-semibold text-[#1E293B]"
              />
            </div>

            <div>
              <label
                htmlFor="config-notice-text"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1.5"
              >
                Texto Corto
              </label>
              <input
                id="config-notice-text"
                type="text"
                value={availabilityNoticeText}
                onChange={(e) => setAvailabilityNoticeText(e.target.value)}
                placeholder="Todas las unidades completas"
                className="w-full rounded-xl bg-white border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-medium text-[#1E293B]"
              />
            </div>
          </div>

          {availabilityNoticeEnabled && previewNoticeDates && (
            <div
              className="rounded-xl px-4 py-2.5 text-xs font-semibold flex flex-wrap items-center justify-between gap-2"
              style={{
                backgroundColor: availabilityNoticeTone === "amber" ? "#0F172A" : "#1E293B",
                color: "#FFFFFF",
              }}
            >
              <span className="inline-flex items-center gap-2">
                <span
                  className="size-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: availabilityNoticeTone === "amber" ? "#F59E0B" : "#93C5FD",
                  }}
                />
                <span>
                  {availabilityNoticeText.trim() || "Todas las unidades completas"} hasta el {previewNoticeDates.long} · Próxima disponibilidad: {previewNoticeDates.short}
                </span>
              </span>
              <span
                className="rounded-full px-3 py-0.5 text-[11px] font-bold"
                style={{
                  backgroundColor: availabilityNoticeTone === "amber" ? "#D98A3C" : "#FFFFFF",
                  color: "#0F172A",
                }}
              >
                Reservar desde el {previewNoticeDates.short} →
              </span>
            </div>
          )}
        </div>

        {/* Detector Automático de Huecos y Promociones Editables */}
        <div className="rounded-2xl bg-[#EFEFEF]/60 p-5 border border-[#D7E0EB] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#D98A3C] text-[#0F172A] shrink-0">
                <Sparkles className="size-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-[#1E293B]">
                  Promociones y Huecos Libres entre Reservas
                </h3>
                <p className="text-xs text-[#5A697D]">
                  Detectamos automáticamente días libres (2 a 12 noches) entre reservas. Activá cualquiera en promo o cargá tus propios períodos. Recordá tocar <strong>Guardar Configuración</strong> al final.
                </p>
              </div>
            </div>
            <span className="rounded-full bg-white border border-[#D7E0EB] px-3 py-1 text-xs font-bold text-[#1E293B]">
              {promotions.filter((p) => p.active).length} activas
            </span>
          </div>

          {/* Huecos detectados automáticamente */}
          <div className="rounded-xl bg-white border border-[#D7E0EB] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
                Huecos detectados automáticamente ({detectedGaps.length})
              </span>
            </div>
            {detectedGaps.length === 0 ? (
              <p className="text-xs text-[#5A697D]">
                No se detectaron huecos libres de 2 a 12 noches entre las reservas cargadas.
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {detectedGaps.map((gap) => {
                  const alreadyAdded = promotions.some(
                    (p) => p.unitId === gap.unitId && p.startDate === gap.startDate && p.endDate === gap.endDate
                  );
                  return (
                    <div
                      key={gap.key}
                      className="rounded-lg bg-[#F8FAFC] border border-[#D7E0EB] px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#1E293B]">{gap.unitName}</span>{" "}
                        <span className="font-semibold text-amber-800">
                          {formatShortDayMonth(gap.startDate)} → {formatShortDayMonth(gap.endDate)} ({gap.nights} noches)
                        </span>
                        <span className="block text-[11px] text-[#5A697D]">{gap.between}</span>
                      </div>
                      <button
                        type="button"
                        disabled={alreadyAdded}
                        onClick={() => handleActivateGapPromo(gap)}
                        className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors shrink-0 ${
                          alreadyAdded
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default"
                            : "bg-[#D98A3C] hover:bg-amber-600 text-[#0F172A] cursor-pointer"
                        }`}
                      >
                        {alreadyAdded ? "Ya agregada ✓" : "+ Poner en Promo 10%"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Lista de Promociones Cargadas */}
          {promotions.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#1E293B] block">
                Promociones configuradas ({promotions.length})
              </span>
              {promotions.map((pm) => {
                const uName =
                  pm.unitId === "all"
                    ? "Todas las unidades"
                    : propertiesList.find((u) => u.id === pm.unitId)?.name || pm.unitId;
                const n = diffNightsIso(pm.startDate, pm.endDate);
                return (
                  <div
                    key={pm.id}
                    className="rounded-xl bg-white border border-[#D7E0EB] p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-[#1E293B]">{uName}</span>
                        <span className="rounded-full bg-[#EFEFEF] px-2 py-0.5 text-[10px] font-bold text-[#5A697D]">
                          {pm.source === "auto" ? "Hueco auto" : "Manual"}
                        </span>
                        <span className="font-semibold text-[#5A697D]">
                          {formatShortDayMonth(pm.startDate)} → {formatShortDayMonth(pm.endDate)} ({n} noches)
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={pm.label || ""}
                        onChange={(e) =>
                          setPromotions((prev) =>
                            prev.map((x) => (x.id === pm.id ? { ...x, label: e.target.value } : x))
                          )
                        }
                        placeholder="Etiqueta"
                        className="w-36 rounded-lg bg-[#F8FAFC] border border-[#D7E0EB] px-2.5 py-1.5 text-xs font-medium text-[#1E293B]"
                      />
                      <label className="inline-flex items-center gap-1 font-bold text-[#1E293B]">
                        <input
                          type="number"
                          min={1}
                          max={80}
                          value={pm.discountPercent}
                          onChange={(e) =>
                            setPromotions((prev) =>
                              prev.map((x) =>
                                x.id === pm.id
                                  ? { ...x, discountPercent: Math.min(80, Math.max(1, Number(e.target.value) || 0)) }
                                  : x
                              )
                            )
                          }
                          className="w-16 rounded-lg bg-[#F8FAFC] border border-[#D7E0EB] px-2 py-1.5 text-xs font-bold text-center text-[#1E293B]"
                        />
                        <span>%</span>
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setPromotions((prev) =>
                            prev.map((x) => (x.id === pm.id ? { ...x, active: !x.active } : x))
                          )
                        }
                        className={`rounded-full px-3 py-1.5 text-[11px] font-bold cursor-pointer ${
                          pm.active
                            ? "bg-amber-500 text-[#0F172A]"
                            : "bg-[#EFEFEF] text-[#5A697D]"
                        }`}
                      >
                        {pm.active ? "Activa" : "Pausada"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPromotions((prev) => prev.filter((x) => x.id !== pm.id))}
                        aria-label="Eliminar promoción"
                        className="size-7 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Agregar Promo Manual */}
          <div className="rounded-xl bg-white border border-dashed border-[#D7E0EB] p-3.5 space-y-2.5">
            <span className="text-xs font-bold text-[#1E293B] block">
              + Crear promoción manual para cualquier fecha o período
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
              <select
                value={newPromoUnit}
                onChange={(e) => setNewPromoUnit(e.target.value)}
                className="rounded-lg bg-[#F8FAFC] border border-[#D7E0EB] px-2.5 py-2 font-semibold text-[#1E293B]"
              >
                {propertiesList.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
                <option value="all">Todas las unidades</option>
              </select>
              <input
                type="date"
                value={newPromoStart}
                onChange={(e) => setNewPromoStart(e.target.value)}
                className="rounded-lg bg-[#F8FAFC] border border-[#D7E0EB] px-2.5 py-2 font-semibold text-[#1E293B]"
              />
              <input
                type="date"
                min={newPromoStart}
                value={newPromoEnd}
                onChange={(e) => setNewPromoEnd(e.target.value)}
                className="rounded-lg bg-[#F8FAFC] border border-[#D7E0EB] px-2.5 py-2 font-semibold text-[#1E293B]"
              />
              <input
                type="number"
                min={1}
                max={80}
                value={newPromoPct}
                onChange={(e) => setNewPromoPct(e.target.value)}
                placeholder="% OFF"
                className="rounded-lg bg-[#F8FAFC] border border-[#D7E0EB] px-2.5 py-2 font-bold text-center text-[#1E293B]"
              />
              <input
                type="text"
                value={newPromoLabel}
                onChange={(e) => setNewPromoLabel(e.target.value)}
                placeholder="Etiqueta"
                className="rounded-lg bg-[#F8FAFC] border border-[#D7E0EB] px-2.5 py-2 font-medium text-[#1E293B]"
              />
              <button
                type="button"
                onClick={handleAddManualPromo}
                className="rounded-lg bg-[#1E293B] hover:bg-[#0F172A] text-white px-3 py-2 font-bold cursor-pointer"
              >
                + Agregar
              </button>
            </div>
          </div>
        </div>

        {/* Número de WhatsApp */}
        <div className="rounded-2xl bg-[#EFEFEF]/60 p-5 border border-[#D7E0EB] space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#25D366] text-white">
              <MessageCircle className="size-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-[#1E293B]">
                Teléfono de WhatsApp para Contestar Consultas
              </h3>
              <p className="text-xs text-[#5A697D]">
                Podés ingresar tu número con código de área (ej: 1123456789 o 5491123456789). El sistema lo formatea automáticamente para WhatsApp Internacional.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-8">
              <label
                htmlFor="config-whatsapp-number"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1.5"
              >
                Número de Teléfono (WhatsApp) *
              </label>
              <input
                id="config-whatsapp-number"
                type="tel"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="Ej: 5491123456789"
                required
                className="w-full rounded-xl bg-white border border-[#D7E0EB] px-4 py-3 text-base font-bold text-[#1E293B]"
              />
            </div>
            <div className="sm:col-span-4">
              <a
                href={buildWhatsAppUrl(previewCleanPhone, whatsappDefaultMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white px-4 py-3 text-xs font-bold transition-all shadow-2xs"
              >
                <Phone className="size-4" />
                <span>Probar WhatsApp</span>
                <ArrowUpRight className="size-3.5" />
              </a>
            </div>
          </div>

          <div className="text-xs text-[#5A697D] flex items-center justify-between bg-white rounded-xl px-3.5 py-2 border border-[#D7E0EB]">
            <span>Enlace activo que verán los clientes:</span>
            <strong className="text-[#1E293B] font-mono">
              wa.me/{previewCleanPhone}
            </strong>
          </div>
        </div>

        {/* Mensaje predeterminado */}
        <div>
          <label
            htmlFor="config-whatsapp-msg"
            className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1.5"
          >
            Mensaje predeterminado del Botón Flotante de WhatsApp
          </label>
          <textarea
            id="config-whatsapp-msg"
            rows={3}
            value={whatsappDefaultMessage}
            onChange={(e) => setWhatsappDefaultMessage(e.target.value)}
            className="w-full rounded-xl bg-[#EFEFEF]/60 border border-[#D7E0EB] px-4 py-3 text-sm font-medium text-[#1E293B]"
          />
          <p className="mt-1.5 text-xs text-[#5A697D]">
            Además de este mensaje general, cada unidad (Dúplex 1 al 4 y Depto) envía automáticamente su propio nombre y capacidad en el texto para que sepas exactamente por cuál te escriben.
          </p>
        </div>

        {/* Datos Bancarios de Transferencia Oficial */}
        <div className="rounded-2xl bg-[#EFEFEF]/60 p-5 border border-[#D7E0EB] space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#1E293B] text-white">
              <Building2 className="size-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-[#1E293B]">
                Datos Oficiales de Transferencia Bancaria (Señas)
              </h3>
              <p className="text-xs text-[#5A697D]">
                Estos datos se muestran en la pantalla de reserva para que los huéspedes transfieran la seña ({depositPercentage}%).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="config-payment-holder"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1.5"
              >
                Titular de la Cuenta
              </label>
              <input
                id="config-payment-holder"
                type="text"
                value={paymentHolder}
                onChange={(e) => setPaymentHolder(e.target.value)}
                placeholder="Gregorio Rene Flores Barriga"
                className="w-full rounded-xl bg-white border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-semibold text-[#1E293B]"
              />
            </div>

            <div>
              <label
                htmlFor="config-payment-alias"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1.5"
              >
                Alias Oficial
              </label>
              <input
                id="config-payment-alias"
                type="text"
                value={paymentAlias}
                onChange={(e) => setPaymentAlias(e.target.value)}
                placeholder="RENE.LASTONINAS"
                className="w-full rounded-xl bg-white border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-bold font-mono text-[#1E293B]"
              />
            </div>

            <div>
              <label
                htmlFor="config-payment-cvu"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1.5"
              >
                CVU Oficial
              </label>
              <input
                id="config-payment-cvu"
                type="text"
                value={paymentCvu}
                onChange={(e) => setPaymentCvu(e.target.value)}
                placeholder="0000003100082748753031"
                className="w-full rounded-xl bg-white border border-[#D7E0EB] px-3.5 py-2.5 text-sm font-bold font-mono text-[#1E293B]"
              />
            </div>
          </div>
        </div>

        {/* Google Ads, Trazabilidad UTM y Kit de Campaña de Bajo Coste (Estilo EasyBus) */}
        <div className="rounded-2xl bg-[#EFEFEF]/60 p-5 border border-[#D7E0EB] space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#1E293B] text-white">
              <TrendingUp className="size-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-[#1E293B]">
                Google Ads, Trazabilidad UTM y Ecosistema SEO / GEO
              </h3>
              <p className="text-xs text-[#5A697D]">
                Configurá tu ID de Google Ads y utilizá las URLs con seguimiento automático para saber qué anuncio genera cada reserva.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="config-google-ads"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1.5"
              >
                ID de Google Ads / Analytics (Opcional)
              </label>
              <input
                id="config-google-ads"
                type="text"
                value={googleAdsId}
                onChange={(e) => setGoogleAdsId(e.target.value)}
                placeholder="Ej: AW-123456789 o G-XXXXXXXX"
                className="w-full rounded-xl bg-white border border-[#D7E0EB] px-4 py-2.5 text-sm font-semibold text-[#1E293B]"
              />
            </div>

            <div>
              <label
                htmlFor="config-google-ads-label"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1.5"
              >
                Etiqueta de Conversión (Opcional)
              </label>
              <input
                id="config-google-ads-label"
                type="text"
                value={googleAdsConversionLabel}
                onChange={(e) => setGoogleAdsConversionLabel(e.target.value)}
                placeholder="Ej: AbCdEfGhIjKlMnOpQr"
                className="w-full rounded-xl bg-white border border-[#D7E0EB] px-4 py-2.5 text-sm font-semibold text-[#1E293B]"
              />
            </div>
          </div>

          {/* Enlaces listos para campañas con atribución automática en Reservas */}
          <div className="rounded-xl bg-white p-4 border border-[#D7E0EB] space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
              URLs de Destino con Trazabilidad Automática (Pegar en tus anuncios)
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 p-2 rounded-lg bg-[#F8FAFC] border border-slate-200">
                <div>
                  <span className="font-bold text-blue-900">Google Ads (Búsqueda): </span>
                  <code className="text-[11px] text-slate-700 break-all">
                    https://duplexlastoninas.com.ar/?utm_source=google_ads&amp;utm_medium=cpc&amp;utm_campaign=verano_toninas
                  </code>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 p-2 rounded-lg bg-[#F8FAFC] border border-slate-200">
                <div>
                  <span className="font-bold text-fuchsia-900">Meta Ads (Instagram / Facebook): </span>
                  <code className="text-[11px] text-slate-700 break-all">
                    https://duplexlastoninas.com.ar/?utm_source=meta_ads&amp;utm_medium=social&amp;utm_campaign=reels_toninas
                  </code>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 p-2 rounded-lg bg-[#F8FAFC] border border-slate-200">
                <div>
                  <span className="font-bold text-amber-900">MercadoLibre / Marketplace: </span>
                  <code className="text-[11px] text-slate-700 break-all">
                    https://duplexlastoninas.com.ar/reservar?utm_source=mercadolibre&amp;utm_medium=clasificado
                  </code>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#5A697D] mb-1">
                Palabras Clave Negativas Recomendadas en Google Ads (Ahorro 40% presupuesto):
              </div>
              <p className="text-[11px] font-mono text-slate-700 bg-slate-100 p-2 rounded-lg select-all">
                -venta -comprar -lote -terreno -inmobiliaria -anual -permanente -gratis -trabajo -empleo -camping -carpa -hotel -pasajes -micro -san clemente -santa teresita -mar del tuyu -san bernardo -mar de ajo -pinamar -villa gesell -mar del plata
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-bold text-[#1E293B]">Archivos SEO &amp; GEO Activos:</span>
              <a href="/llms.txt" target="_blank" rel="noopener noreferrer" className="underline text-emerald-700 font-semibold">/llms.txt</a>
              <span>·</span>
              <a href="/llms-full.txt" target="_blank" rel="noopener noreferrer" className="underline text-emerald-700 font-semibold">/llms-full.txt</a>
              <span>·</span>
              <a href="/pricing.md" target="_blank" rel="noopener noreferrer" className="underline text-emerald-700 font-semibold">/pricing.md</a>
              <span>·</span>
              <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="underline text-emerald-700 font-semibold">/sitemap.xml</a>
            </div>
          </div>
        </div>

        {/* Porcentaje de Seña Base */}
        <div className="rounded-2xl bg-[#EFEFEF]/60 p-5 border border-[#D7E0EB] space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#1E293B] text-white">
              <Percent className="size-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-[#1E293B]">
                Porcentaje de Seña Requerido ({depositPercentage}%)
              </h3>
              <p className="text-xs text-[#5A697D]">
                Porcentaje del total de la estadía que el huésped abona para congelar su reserva
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[#5A697D]">Accesos rápidos:</span>
              {[30, 40, 50, 60, 70].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setDepositPercentage(pct)}
                  className={`py-1.5 px-3 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    Number(depositPercentage) === pct
                      ? "bg-[#1E293B] text-white border-[#1E293B]"
                      : "bg-white text-[#1E293B] border-[#D7E0EB] hover:bg-[#D7E0EB]"
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 max-w-xs">
              <div className="relative flex-1">
                <input
                  id="config-deposit-pct"
                  type="number"
                  min="1"
                  max="100"
                  value={depositPercentage}
                  onChange={(e) => setDepositPercentage(e.target.value)}
                  className="w-full rounded-xl bg-white border border-[#D7E0EB] px-4 py-2 text-sm font-bold text-[#1E293B]"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-[#5A697D]">
                  %
                </span>
              </div>
              <span className="text-xs text-[#5A697D]">
                Saldo al entrar: <strong>{100 - (Number(depositPercentage) || 0)}%</strong>
              </span>
            </div>
            <p className="text-xs text-[#5A697D]">
              Este porcentaje se aplica de forma automática a todo el sitio web: cálculo de señas en el proceso de reserva, textos explicativos, resumen de condiciones y saldo al ingresar.
            </p>
          </div>
        </div>

        {/* Seguridad y Claves de Acceso Privadas */}
        <div className="rounded-2xl bg-[#EFEFEF]/60 p-5 border border-[#D7E0EB] space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#1E293B] text-white">
              <Lock className="size-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-[#1E293B]">
                Seguridad y Contraseñas de Acceso al Panel
              </h3>
              <p className="text-xs text-[#5A697D]">
                Modificá las credenciales privadas para Administrador y Cuidador. Solo vos y quienes autorices podrán acceder a los paneles de gestión.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="config-admin-email"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1.5"
              >
                Email de Administrador *
              </label>
              <input
                id="config-admin-email"
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                required
                className="w-full rounded-xl bg-white border border-[#D7E0EB] px-4 py-2.5 text-sm font-semibold text-[#1E293B]"
              />
            </div>

            <div>
              <label
                htmlFor="config-admin-password"
                className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1.5"
              >
                Contraseña de Administrador *
              </label>
              <input
                id="config-admin-password"
                type="text"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                required
                placeholder="Nueva contraseña privada"
                className="w-full rounded-xl bg-white border border-[#D7E0EB] px-4 py-2.5 text-sm font-semibold text-[#1E293B]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="config-caretaker-password"
              className="block text-xs font-bold uppercase tracking-wider text-[#1E293B] mb-1.5"
            >
              Contraseña de Acceso para el Cuidador (Recepción / Check-in) *
            </label>
            <input
              id="config-caretaker-password"
              type="text"
              value={caretakerPassword}
              onChange={(e) => setCaretakerPassword(e.target.value)}
              required
              placeholder="Contraseña del cuidador"
              className="w-full sm:max-w-md rounded-xl bg-white border border-[#D7E0EB] px-4 py-2.5 text-sm font-semibold text-[#1E293B]"
            />
            <p className="mt-1 text-[11px] text-[#5A697D]">
              Esta es la contraseña que usará el cuidador para ingresar en /cuidador. Podés cambiarla en cualquier momento si cambia el personal o por seguridad.
            </p>
          </div>
        </div>

        {savedSuccess && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs font-bold text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
            <span>
              ¡Configuración guardada y sincronizada! Todos los enlaces de WhatsApp del sitio ya dirigen al número {previewCleanPhone}.
            </span>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-[#1E293B] hover:bg-[#0F172A] disabled:opacity-50 text-white px-6 py-3 text-sm font-semibold cursor-pointer transition-all shadow-xs"
          >
            <Save className="size-4" />
            <span>{saving ? "Guardando cambios..." : "Guardar Configuración"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

// ─── Main Admin Page ───────────────────────────────────────────────────────
export default function AdminPage() {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState("dashboard");
  const [bookingsList, setBookingsList] = useState(getStoredBookings);
  const [propertiesList, setPropertiesList] = useState(getStoredProperties);
  const [siteSettings, setSiteSettings] = useState(getStoredSiteSettings);
  const [expensesList, setExpensesList] = useState([]);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [bData, pData, sData, eData] = await Promise.all([
        getBookings().catch(() => null),
        getProperties().catch(() => null),
        getSiteSettings().catch(() => null),
        getExpenses().catch(() => []),
      ]);

      if (Array.isArray(bData)) {
        setBookingsList(bData);
      }

      if (sData) {
        setSiteSettings(sData);
      }

      if (Array.isArray(eData)) {
        setExpensesList(eData);
      }

      const currentProps = pData && pData.length > 0 ? pData : getStoredProperties();
      setPropertiesList(
        currentProps.map((p) => ({
          ...p,
          pricePerNight: p.price_per_night || p.pricePerNight,
        }))
      );
    } catch {
      // fallback
    }
  }, []);

  useEffect(() => {
    const session = localStorage.getItem("admin_session");
    if (!session) router.push("/admin/login");
    loadData();

    // Escuchar cambios de reservas, propiedades, gastos y ajustes entre pestañas
    const handleStorageChange = () => {
      loadData();
    };
    window.addEventListener("toninas_bookings_changed", handleStorageChange);
    window.addEventListener("toninas_properties_changed", handleStorageChange);
    window.addEventListener("toninas_settings_changed", handleStorageChange);
    window.addEventListener("toninas_expenses_changed", handleStorageChange);
    window.addEventListener("storage", handleStorageChange);
    return () => {
      window.removeEventListener("toninas_bookings_changed", handleStorageChange);
      window.removeEventListener("toninas_properties_changed", handleStorageChange);
      window.removeEventListener("toninas_settings_changed", handleStorageChange);
      window.removeEventListener("toninas_expenses_changed", handleStorageChange);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [router, loadData]);

  const handleSaveSiteSettings = async (newSettings) => {
    const updated = await updateSiteSettings(newSettings);
    setSiteSettings(updated);
    return updated;
  };

  const handleAddExpense = async (expenseData) => {
    const created = await createExpense({ ...expenseData, registeredBy: "admin" });
    setExpensesList((prev) => [created, ...prev]);
  };

  const handleDeleteExpense = async (expenseId) => {
    await deleteExpense(expenseId);
    setExpensesList((prev) => prev.filter((e) => e.id !== expenseId));
  };

  const handleStatusChange = async (bookingId, newStatus) => {
    try {
      await updateBookingStatus(bookingId, newStatus);
    } catch {}
    setBookingsList((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: newStatus } : b))
    );
  };

  const handleDeleteBooking = async (bookingId) => {
    try {
      await deleteBooking(bookingId);
    } catch {}
    setBookingsList((prev) => prev.filter((b) => b.id !== bookingId));
  };

  const handleManualBookingSaved = (newBooking) => {
    setBookingsList((prev) => [newBooking, ...prev.filter((b) => b.id !== newBooking.id)]);
  };

  const handleUpdateBooking = async (bookingId, updatedData) => {
    const saved = await updateBooking(bookingId, updatedData);
    setBookingsList((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, ...saved } : b))
    );
  };

  return (
    <div className="min-h-dvh bg-[#EFEFEF] text-[#1E293B] p-3 md:p-5 antialiased">
      <div className="mx-auto max-w-[1536px] flex flex-col lg:flex-row gap-6">
        <Sidebar
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          onOpenManualModal={() => setManualModalOpen(true)}
        />

        <main className="flex-1 min-w-0 py-2 lg:py-4">
          {activeSection === "dashboard" && (
            <DashboardSection
              bookings={bookingsList}
              propertiesList={propertiesList}
              siteSettings={siteSettings}
              onSaveSiteSettings={handleSaveSiteSettings}
              onOpenManualModal={() => setManualModalOpen(true)}
              onEditBooking={(b) => setEditingBooking(b)}
              onDeleteBooking={handleDeleteBooking}
              onStatusUpdateBooking={handleStatusChange}
              onGoToReservas={() => setActiveSection("reservas")}
            />
          )}
          {activeSection === "reservas" && (
            <ReservasSection
              bookings={bookingsList}
              propertiesList={propertiesList}
              onStatusChange={handleStatusChange}
              onDelete={handleDeleteBooking}
              onOpenManualModal={() => setManualModalOpen(true)}
              onEditBooking={(b) => setEditingBooking(b)}
            />
          )}
          {activeSection === "pagos" && (
            <PagosSection
              bookings={bookingsList}
              siteSettings={siteSettings}
              expenses={expensesList}
              onAddExpense={handleAddExpense}
              onDeleteExpense={handleDeleteExpense}
            />
          )}
          {activeSection === "calendario" && (
            <div className="rounded-[1.75rem] md:rounded-[2.25rem] bg-white p-5 sm:p-8 border border-[#D7E0EB]">
              <BookingCalendar
                bookings={bookingsList}
                onDeleteBooking={handleDeleteBooking}
                onStatusUpdateBooking={handleStatusChange}
                onEditBooking={(b) => setEditingBooking(b)}
              />
            </div>
          )}
          {activeSection === "propiedades" && <PropiedadesAdmin />}
          {activeSection === "configuracion" && (
            <ConfiguracionSection
              siteSettings={siteSettings}
              onSave={handleSaveSiteSettings}
              bookings={bookingsList}
              propertiesList={propertiesList}
            />
          )}
        </main>
      </div>

      {manualModalOpen && (
        <ManualBookingModal
          isOpen={manualModalOpen}
          onClose={() => setManualModalOpen(false)}
          onSave={handleManualBookingSaved}
          propertiesList={propertiesList}
          siteSettings={siteSettings}
          bookings={bookingsList}
        />
      )}

      {editingBooking && (
        <EditBookingModal
          isOpen={Boolean(editingBooking)}
          onClose={() => setEditingBooking(null)}
          onSave={handleUpdateBooking}
          booking={editingBooking}
          propertiesList={propertiesList}
          siteSettings={siteSettings}
          bookings={bookingsList}
        />
      )}
    </div>
  );
}
