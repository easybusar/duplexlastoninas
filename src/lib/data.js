// ═══════════════════════════════════════════════════════════════════════════════
// CATÁLOGO DE UNIDADES (4 DÚPLEX Y 1 DEPARTAMENTO)
// ═══════════════════════════════════════════════════════════════════════════════

export const FORBIDDEN_AMENITY_PATTERNS = [
  /aire\s*acondicionado/i,
  /calefacci[oó]n/i,
  /cochera/i,
  /estacionamiento\s*cubierto/i,
  /estacionamiento\s*propio/i,
];

export function sanitizeAmenities(list, unitType = "duplex") {
  if (!Array.isArray(list)) return [];
  const cleaned = [];
  for (const raw of list) {
    const item = String(raw || "").trim();
    if (!item) continue;
    if (FORBIDDEN_AMENITY_PATTERNS.some((rx) => rx.test(item))) continue;
    if (/^estacionamiento$/i.test(item)) {
      if (unitType === "duplex" && !cleaned.includes("Espacio al frente")) {
        cleaned.push("Espacio al frente");
      }
      continue;
    }
    if (/^parrilla$/i.test(item) && unitType === "duplex") {
      if (!cleaned.includes("Parrilla Individual")) {
        cleaned.push("Parrilla Individual");
      }
      continue;
    }
    if (!cleaned.includes(item)) {
      cleaned.push(item);
    }
  }
  return cleaned;
}

export const properties = [
  {
    id: "duplex-1",
    name: "Dúplex 1",
    type: "duplex",
    capacity: 6,
    pricePerNight: 80000,
    price_per_night: 80000,
    seasonalRates: [
      {
        id: "rate-d1-ene",
        name: "Temporada Alta Enero",
        startDate: "2025-01-01",
        endDate: "2025-01-31",
        pricePerNight: 95000,
      },
      {
        id: "rate-d1-feb",
        name: "Temporada Alta Febrero",
        startDate: "2025-02-01",
        endDate: "2025-02-28",
        pricePerNight: 85000,
      },
    ],
    images: [
      "/fotos/lt2027/frente/frente-06.jpg",
      "/fotos/lt2027/duplex-1/duplex-1-03.jpg",
      "/fotos/lt2027/duplex-1/duplex-1-02.jpg",
      "/fotos/lt2027/duplex-1/duplex-1-01.jpg",
      "/fotos/lt2027/duplex-1/duplex-1-05.jpg",
      "/fotos/lt2027/duplex-1/duplex-1-07.jpg",
      "/fotos/lt2027/duplex-1/duplex-1-08.jpg",
      "/fotos/lt2027/duplex-1/duplex-1-11.jpg",
      "/fotos/lt2027/duplex-1/duplex-1-10.jpg",
      "/fotos/lt2027/duplex-1/duplex-1-06.jpg",
    ],
    amenities: ["WiFi", "Cocina Equipada", "Microondas", "Heladera con Freezer", "Smart TV", "Parrilla Individual", "Espacio al frente"],
    videoUrl: "/videos/duplex-1.mp4",
    videoPoster: "/videos/posters/duplex-1.jpg",
    description: "Luminoso dúplex de dos plantas completamente equipado en Calle 12 Nº 495. Zona de parrilla individual, espacio para estacionar en la puerta al frente y a solo 400 metros de las playas amplias con escolleras.",
  },
  {
    id: "duplex-2",
    name: "Dúplex 2",
    type: "duplex",
    capacity: 6,
    pricePerNight: 80000,
    price_per_night: 80000,
    seasonalRates: [
      {
        id: "rate-d2-ene",
        name: "Temporada Alta Enero",
        startDate: "2025-01-01",
        endDate: "2025-01-31",
        pricePerNight: 95000,
      },
      {
        id: "rate-d2-feb",
        name: "Temporada Alta Febrero",
        startDate: "2025-02-01",
        endDate: "2025-02-28",
        pricePerNight: 85000,
      },
    ],
    images: [
      "/fotos/lt2027/frente/frente-04.jpg",
      "/fotos/lt2027/duplex-2/duplex-2-02.jpg",
      "/fotos/lt2027/duplex-2/duplex-2-03.jpg",
      "/fotos/lt2027/duplex-2/duplex-2-05.jpg",
      "/fotos/lt2027/duplex-2/duplex-2-07.jpg",
      "/fotos/lt2027/duplex-2/duplex-2-08.jpg",
      "/fotos/lt2027/duplex-2/duplex-2-09.jpg",
      "/fotos/lt2027/duplex-2/duplex-2-12.jpg",
      "/fotos/lt2027/duplex-2/duplex-2-13.jpg",
      "/fotos/lt2027/duplex-2/duplex-2-15.jpg",
      "/fotos/lt2027/duplex-2/duplex-2-06.jpg",
    ],
    amenities: ["WiFi", "Cocina Equipada", "Microondas", "Heladera con Freezer", "Smart TV", "Parrilla Individual", "Espacio al frente"],
    videoUrl: "/videos/duplex-2.mp4",
    videoPoster: "/videos/posters/duplex-2.jpg",
    description: "Dúplex ideal para familias a 400m de la playa. Ambientes amplios, cocina completa, patio propio con parrilla y espacio para estacionar en la puerta al frente.",
  },
  {
    id: "duplex-3",
    name: "Dúplex 3",
    type: "duplex",
    capacity: 6,
    pricePerNight: 80000,
    price_per_night: 80000,
    seasonalRates: [
      {
        id: "rate-d3-ene",
        name: "Temporada Alta Enero",
        startDate: "2025-01-01",
        endDate: "2025-01-31",
        pricePerNight: 95000,
      },
      {
        id: "rate-d3-feb",
        name: "Temporada Alta Febrero",
        startDate: "2025-02-01",
        endDate: "2025-02-28",
        pricePerNight: 85000,
      },
    ],
    images: [
      "/fotos/lt2027/frente/frente-08.jpg",
      "/fotos/lt2027/duplex-3/duplex-3-01.jpg",
      "/fotos/lt2027/duplex-3/duplex-3-03.jpg",
      "/fotos/lt2027/duplex-3/duplex-3-05.jpg",
      "/fotos/lt2027/duplex-3/duplex-3-06.jpg",
      "/fotos/lt2027/duplex-3/duplex-3-08.jpg",
      "/fotos/lt2027/duplex-3/duplex-3-09.jpg",
      "/fotos/lt2027/duplex-3/duplex-3-04.jpg",
      "/fotos/lt2027/duplex-3/duplex-3-10.jpg",
    ],
    amenities: ["WiFi", "Cocina Equipada", "Microondas", "Heladera con Freezer", "Smart TV", "Parrilla Individual", "Espacio al frente"],
    videoUrl: "/videos/duplex-3.mp4",
    videoPoster: "/videos/posters/duplex-3.jpg",
    description: "Cómodo dúplex de dos plantas con dos dormitorios, baño completo, cocina equipada, living-comedor integrado, parrilla individual y espacio para estacionar al frente.",
  },
  {
    id: "duplex-4",
    name: "Dúplex 4",
    type: "duplex",
    capacity: 6,
    pricePerNight: 80000,
    price_per_night: 80000,
    seasonalRates: [
      {
        id: "rate-d4-ene",
        name: "Temporada Alta Enero",
        startDate: "2025-01-01",
        endDate: "2025-01-31",
        pricePerNight: 95000,
      },
      {
        id: "rate-d4-feb",
        name: "Temporada Alta Febrero",
        startDate: "2025-02-01",
        endDate: "2025-02-28",
        pricePerNight: 85000,
      },
    ],
    images: [
      "/fotos/lt2027/frente/frente-09.jpg",
      "/fotos/lt2027/duplex-4/duplex-4-01.jpg",
      "/fotos/lt2027/duplex-4/duplex-4-02.jpg",
      "/fotos/lt2027/duplex-4/duplex-4-03.jpg",
      "/fotos/lt2027/duplex-4/duplex-4-04.jpg",
      "/fotos/lt2027/duplex-4/duplex-4-06.jpg",
      "/fotos/lt2027/duplex-4/duplex-4-07.jpg",
      "/fotos/lt2027/duplex-4/duplex-4-05.jpg",
    ],
    amenities: ["WiFi", "Cocina Equipada", "Microondas", "Heladera con Freezer", "Smart TV", "Parrilla Individual", "Espacio al frente"],
    videoUrl: "/videos/duplex-4.mp4",
    videoPoster: "/videos/posters/duplex-4.jpg",
    description: "Espacioso dúplex con amplias habitaciones, living luminoso, zona de parrilla privada y espacio para estacionar en la puerta al frente. Ideal para descansar cerca del mar.",
  },
  {
    id: "depto-1",
    name: "Departamento",
    type: "departamento",
    capacity: 5,
    pricePerNight: 70000,
    price_per_night: 70000,
    seasonalRates: [
      {
        id: "rate-dep-ene",
        name: "Temporada Alta Enero",
        startDate: "2025-01-01",
        endDate: "2025-01-31",
        pricePerNight: 85000,
      },
      {
        id: "rate-dep-feb",
        name: "Temporada Alta Febrero",
        startDate: "2025-02-01",
        endDate: "2025-02-28",
        pricePerNight: 75000,
      },
    ],
    images: [
      "/fotos/FRENTE/DEPARTAMENTO.jpg",
      "/fotos/DEPARTAMENTO/LT DEPTO 1.jpg",
      "/fotos/DEPARTAMENTO/LT DEPTO 2.jpg",
      "/fotos/DEPARTAMENTO/LT DEPTO 3.jpg",
      "/fotos/DEPARTAMENTO/LT DEPTO 4.jpg",
      "/fotos/DEPARTAMENTO/LT DEPTO 12.jpg",
    ],
    amenities: ["WiFi", "Cocina Equipada", "Microondas", "Heladera con Freezer", "Smart TV"],
    videoUrl: "/videos/DEPARTAMENTO.mp4",
    videoPoster: "/fotos/FRENTE/DEPARTAMENTO.jpg",
    description: "Departamento ubicado en primer piso con acceso por escalera en Calle 12 Nº 495. Cómodo y totalmente equipado para hasta 5 personas.",
    notes: "Acceso por escalera · Primer piso",
  },
];

// ─── Reservas iniciales (vacío para reflejar estado real de Supabase) ────────
export const mockBookings = [];

// ─── LocalStorage Persistence Layer ─────────────────────────────────────────
export const STORAGE_KEY_BOOKINGS = "toninas_bookings_persistent_v2";

export function getStoredBookings() {
  if (typeof window === "undefined") return mockBookings;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BOOKINGS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_BOOKINGS, JSON.stringify(mockBookings));
      return mockBookings;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : mockBookings;
  } catch (e) {
    console.warn("Error leyendo reservas locales:", e);
    return mockBookings;
  }
}

export function saveStoredBookings(bookings, emitEvent = true) {
  if (typeof window === "undefined") return;
  try {
    const nextRaw = JSON.stringify(bookings);
    const prevRaw = localStorage.getItem(STORAGE_KEY_BOOKINGS);
    localStorage.setItem(STORAGE_KEY_BOOKINGS, nextRaw);
    if (emitEvent && prevRaw !== nextRaw) {
      window.dispatchEvent(new Event("toninas_bookings_changed"));
    }
  } catch (e) {
    console.warn("Error guardando reservas locales:", e);
  }
}

// ─── Helpers de Formato DD-MM-AAAA ──────────────────────────────────────────
export function formatDateDDMMAAAA(dateStr) {
  if (!dateStr) return "—";
  // Si ya viene en formato DD-MM-AAAA
  if (/^\d{2}-\d{2}-\d{4}$/.test(dateStr)) return dateStr;
  // Si viene en formato YYYY-MM-DD
  const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const [, yyyy, mm, dd] = match;
    return `${dd}-${mm}-${yyyy}`;
  }
  // Si es un Date object o parseable
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const dd = String(d.getUTCDate()).padStart(2, "0");
      const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
      const yyyy = d.getUTCFullYear();
      return `${dd}-${mm}-${yyyy}`;
    }
  } catch {}
  return String(dateStr);
}

// ─── LocalStorage Persistence Layer for Properties ─────────────────────────
export const STORAGE_KEY_PROPERTIES = "toninas_properties_persistent_v3";

export function getStoredProperties() {
  if (typeof window === "undefined") return properties;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROPERTIES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_PROPERTIES, JSON.stringify(properties));
      return properties;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed
        .filter(
          (p) =>
            p.id !== "site-settings" &&
            p.type !== "config" &&
            p.id !== "site-visits" &&
            p.type !== "analytics"
        )
        .map((p) => {
        const baseFallback = properties.find((base) => base.id === p.id);
        const unitType = p.type || baseFallback?.type || "duplex";
        const rawAmenities =
          Array.isArray(p.amenities) && p.amenities.length > 0
            ? p.amenities
            : baseFallback?.amenities || [];
        const hasLegacyDuplexImages =
          unitType === "duplex" &&
          Array.isArray(p.images) &&
          p.images.some((img) => /\/fotos\/(FRENTE\/DUPLEX|DUPLEX\/)/i.test(String(img)));
        return {
          ...baseFallback,
          ...p,
          images: hasLegacyDuplexImages ? baseFallback.images : (p.images || baseFallback?.images || []),
          amenities: sanitizeAmenities(rawAmenities, unitType),
          pricePerNight: Number(p.price_per_night || p.pricePerNight || baseFallback?.pricePerNight || 80000),
          price_per_night: Number(p.price_per_night || p.pricePerNight || baseFallback?.price_per_night || 80000),
          seasonalRates: Array.isArray(p.seasonalRates || p.seasonal_rates)
            ? (p.seasonalRates || p.seasonal_rates)
            : baseFallback?.seasonalRates || [],
        };
      });
    }
    return properties;
  } catch (e) {
    console.warn("Error leyendo propiedades locales:", e);
    return properties;
  }
}

export function saveStoredProperties(propsList, emitEvent = true) {
  if (typeof window === "undefined") return;
  try {
    const sanitized = (propsList || []).map((p) => ({
      ...p,
      amenities: sanitizeAmenities(p.amenities || [], p.type || "duplex"),
    }));
    const nextRaw = JSON.stringify(sanitized);
    const prevRaw = localStorage.getItem(STORAGE_KEY_PROPERTIES);
    localStorage.setItem(STORAGE_KEY_PROPERTIES, nextRaw);
    if (emitEvent && prevRaw !== nextRaw) {
      window.dispatchEvent(new Event("toninas_properties_changed"));
    }
  } catch (e) {
    console.warn("Error guardando propiedades locales:", e);
  }
}

export function updateStoredProperty(propertyId, updates) {
  const current = getStoredProperties();
  const next = current.map((p) => {
    if (p.id === propertyId) {
      const updated = { ...p, ...updates };
      if (updates.amenities !== undefined) {
        updated.amenities = sanitizeAmenities(updates.amenities, updated.type || "duplex");
      }
      if (updates.price_per_night !== undefined) {
        updated.pricePerNight = Number(updates.price_per_night);
        updated.price_per_night = Number(updates.price_per_night);
      } else if (updates.pricePerNight !== undefined) {
        updated.pricePerNight = Number(updates.pricePerNight);
        updated.price_per_night = Number(updates.pricePerNight);
      }
      if (updates.seasonalRates !== undefined) {
        updated.seasonalRates = updates.seasonalRates;
      }
      return updated;
    }
    return p;
  });
  saveStoredProperties(next);
  return next.find((p) => p.id === propertyId);
}

// ─── Helpers de Disponibilidad y Cálculos ───────────────────────────────────
export function getBookingsForProperty(propertyId) {
  const all = getStoredBookings();
  return all.filter((b) => (b.propertyId || b.property_id) === propertyId);
}

export function isDateRangeAvailable(propertyId, checkIn, checkOut, excludeBookingId = null, bookingsOverride = null) {
  const all = Array.isArray(bookingsOverride) ? bookingsOverride : getStoredBookings();
  const bookings = all.filter((b) => {
    const pid = b.propertyId || b.property_id;
    if (pid !== propertyId) return false;
    if (excludeBookingId && b.id === excludeBookingId) return false;
    return b.status !== "cancelled";
  });

  const startDate = new Date(checkIn);
  const endDate = new Date(checkOut);

  for (const booking of bookings) {
    const bStart = new Date(booking.checkIn || booking.check_in);
    const bEnd = new Date(booking.checkOut || booking.check_out);
    if (startDate < bEnd && endDate > bStart) return false;
  }
  return true;
}

/**
 * Calcula el monto de la estadía contemplando tarifas por temporada / rangos de alta demanda.
 * Acepta tanto un objeto property completo como un número de tarifa base.
 */
export function calculateStayPrice(propertyOrPrice, checkIn, checkOut, customDepositPct = null, promotionsOverride = null) {
  const prop = typeof propertyOrPrice === "object" && propertyOrPrice !== null ? propertyOrPrice : null;
  const propId = prop?.id || null;
  const basePrice = prop
    ? Number(prop.price_per_night || prop.pricePerNight || 45000)
    : Number(propertyOrPrice) || 45000;
  const seasonalRates = prop?.seasonalRates || prop?.seasonal_rates || [];

  const storedSettings = getStoredSiteSettings();
  const pct =
    customDepositPct !== null && customDepositPct !== undefined
      ? Number(customDepositPct)
      : Number(storedSettings?.depositPercentage || 50);
  const depositRatio = (pct > 0 ? pct : 50) / 100;

  const activePromos = Array.isArray(promotionsOverride)
    ? promotionsOverride.filter((pm) => pm && pm.active && Number(pm.discountPercent) > 0)
    : (storedSettings?.promotions || []).filter((pm) => pm && pm.active && Number(pm.discountPercent) > 0);

  if (!checkIn || !checkOut) {
    return {
      days: 1,
      regularTotal: basePrice,
      discountAmount: 0,
      total: basePrice,
      deposit: Math.round(basePrice * depositRatio),
      depositPercentage: pct,
      avgPerNight: basePrice,
      hasSeasonalRate: false,
      hasPromo: false,
      promoSummary: [],
      breakdown: [
        {
          name: "Tarifa Estándar",
          pricePerNight: basePrice,
          nights: 1,
          subtotal: basePrice,
        },
      ],
    };
  }

  const startDate = new Date(checkIn + "T12:00:00");
  const endDate = new Date(checkOut + "T12:00:00");
  const diffTime = endDate.getTime() - startDate.getTime();
  const totalNights = Math.max(1, Math.round(diffTime / (1000 * 60 * 60 * 24)));

  let regularTotal = 0;
  let totalDiscount = 0;
  let hasSeasonalRate = false;
  const ratesMap = {};
  const promoMap = {};

  const cur = new Date(startDate);
  for (let i = 0; i < totalNights; i++) {
    const yyyy = cur.getFullYear();
    const mm = String(cur.getMonth() + 1).padStart(2, "0");
    const dd = String(cur.getDate()).padStart(2, "0");
    const nightStr = `${yyyy}-${mm}-${dd}`;

    // Buscar si alguna tarifa de temporada aplica a esta noche
    const matchedSeason = seasonalRates.find((s) => {
      const sStart = s.startDate || s.start_date;
      const sEnd = s.endDate || s.end_date;
      return nightStr >= sStart && nightStr <= sEnd;
    });

    let nightPrice = basePrice;
    if (matchedSeason) {
      hasSeasonalRate = true;
      nightPrice = Number(matchedSeason.pricePerNight || matchedSeason.price_per_night || basePrice);
      const key = matchedSeason.id || matchedSeason.name || "season";
      if (!ratesMap[key]) {
        ratesMap[key] = {
          name: matchedSeason.name || "Temporada Alta",
          pricePerNight: nightPrice,
          nights: 0,
          subtotal: 0,
        };
      }
      ratesMap[key].nights += 1;
      ratesMap[key].subtotal += nightPrice;
    } else {
      if (!ratesMap["base"]) {
        ratesMap["base"] = {
          name: "Tarifa Estándar",
          pricePerNight: basePrice,
          nights: 0,
          subtotal: 0,
        };
      }
      ratesMap["base"].nights += 1;
      ratesMap["base"].subtotal += basePrice;
    }

    regularTotal += nightPrice;

    // Buscar la mejor promoción activa aplicable a esta noche y unidad (endDate es exclusiva = check-out)
    if (activePromos.length > 0 && propId) {
      const matchingPromos = activePromos.filter((pm) => {
        if (pm.unitId !== "all" && pm.unitId !== propId) return false;
        return nightStr >= pm.startDate && nightStr < pm.endDate;
      });
      if (matchingPromos.length > 0) {
        const best = matchingPromos.reduce((acc, item) =>
          Number(item.discountPercent) > Number(acc.discountPercent) ? item : acc
        );
        const pctOff = Math.min(80, Math.max(0, Number(best.discountPercent) || 0));
        const discVal = Math.round(nightPrice * (pctOff / 100));
        totalDiscount += discVal;
        const pKey = best.id || `${best.label}-${pctOff}`;
        if (!promoMap[pKey]) {
          promoMap[pKey] = {
            id: best.id,
            label: best.label || `Promo -${pctOff}%`,
            pct: pctOff,
            nights: 0,
            savings: 0,
          };
        }
        promoMap[pKey].nights += 1;
        promoMap[pKey].savings += discVal;
      }
    }

    cur.setDate(cur.getDate() + 1);
  }

  const finalTotal = Math.max(0, regularTotal - totalDiscount);
  const breakdown = Object.values(ratesMap);
  const promoSummary = Object.values(promoMap);
  const deposit = Math.round(finalTotal * depositRatio);
  const avgPerNight = Math.round(finalTotal / totalNights);

  return {
    days: totalNights,
    regularTotal,
    discountAmount: totalDiscount,
    total: finalTotal,
    deposit,
    depositPercentage: pct,
    avgPerNight,
    hasSeasonalRate,
    hasPromo: totalDiscount > 0,
    promoSummary,
    breakdown,
  };
}

export function calculateTotal(pricePerNightOrProp, checkIn, checkOut) {
  return calculateStayPrice(pricePerNightOrProp, checkIn, checkOut);
}

export function getStatusLabel(status) {
  const map = {
    confirmed:   { label: "Confirmada",  color: "#065f46", bg: "#d1fae5" },
    pending:     { label: "Pendiente",   color: "#92400e", bg: "#fef3c7" },
    checked_in:  { label: "En Estadía",  color: "#1e40af", bg: "#dbeafe" },
    checked_out: { label: "Check-out",   color: "#374151", bg: "#f3f4f6" },
    completed:   { label: "Completada",  color: "#1E293B", bg: "#E7EEF5" },
    cancelled:   { label: "Cancelada",   color: "#991b1b", bg: "#fee2e2" },
  };
  return map[status] || map.pending;
}

// ─── Configuración General del Sitio (WhatsApp, Alias, Google Ads) ──────────
export const STORAGE_KEY_SETTINGS = "toninas_site_settings_v1";

export const defaultSiteSettings = {
  whatsappNumber: "5491134610085",
  whatsappDefaultMessage:
    "Hola! Vengo desde la web de Dúplex Las Toninas y quiero consultar disponibilidad.",
  paymentAlias: "RENE.LASTONINAS",
  paymentCvu: "0000003100082748753031",
  paymentHolder: "Gregorio Rene Flores Barriga",
  googleAdsId: "AW-787627043",
  googleAdsConversionLabel: "W4wzCKWYlsMdEKP4yPcC",
  depositPercentage: 50,
  adminEmail: "admin@duplexlastoninas.com.ar",
  adminPassword: "admin123",
  caretakerPassword: "toninas2025",
  availabilityNoticeEnabled: true,
  availabilityNoticeDate: "2027-01-12",
  availabilityNoticeText: "Todas las unidades completas",
  availabilityNoticeTone: "amber",
  noticeDisplayMode: "auto_combo",
  promotions: [],
};

export function diffNightsIso(startIso, endIso) {
  if (!startIso || !endIso) return 0;
  const d1 = new Date(startIso + "T12:00:00");
  const d2 = new Date(endIso + "T12:00:00");
  return Math.max(0, Math.round((d2.getTime() - d1.getTime()) / 86400000));
}

export function formatShortDayMonth(isoDate) {
  if (!isoDate || typeof isoDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || "";
  const [, m, d] = isoDate.split("-");
  return `${d}/${m}`;
}

export function detectBookingGaps(bookingsList = [], propertiesList = [], options = {}) {
  const minNights = options.minNights ?? 2;
  const maxNights = options.maxNights ?? 12;
  const todayIso = options.fromDate || new Date().toISOString().split("T")[0];

  const units = Array.isArray(propertiesList) && propertiesList.length > 0 ? propertiesList : properties;
  const activeBookings = (Array.isArray(bookingsList) ? bookingsList : []).filter(
    (b) => b && b.status !== "cancelled" && (b.checkIn || b.check_in) && (b.checkOut || b.check_out)
  );

  const gaps = [];
  for (const unit of units) {
    const unitBookings = activeBookings
      .filter((b) => (b.propertyId || b.property_id) === unit.id)
      .map((b) => ({
        start: (b.checkIn || b.check_in).slice(0, 10),
        end: (b.checkOut || b.check_out).slice(0, 10),
        guest: b.guestName || b.guest_name || "Reserva",
      }))
      .filter((b) => b.end >= todayIso)
      .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));

    if (unitBookings.length === 0) continue;

    // 1. Si hay espacio entre hoy y la primera reserva futura
    const first = unitBookings[0];
    if (first.start > todayIso) {
      const n = diffNightsIso(todayIso, first.start);
      if (n >= minNights && n <= maxNights) {
        gaps.push({
          key: `gap-${unit.id}-${todayIso}-${first.start}`,
          unitId: unit.id,
          unitName: unit.name,
          startDate: todayIso,
          endDate: first.start,
          nights: n,
          between: `Libre antes de ${first.guest}`,
        });
      }
    }

    // 2. Espacios entre reservas consecutivas (merge de solapamientos para exactitud)
    let currentEnd = first.end;
    let prevGuest = first.guest;
    for (let i = 1; i < unitBookings.length; i++) {
      const b = unitBookings[i];
      if (b.start > currentEnd) {
        const n = diffNightsIso(currentEnd, b.start);
        if (n >= minNights && n <= maxNights) {
          gaps.push({
            key: `gap-${unit.id}-${currentEnd}-${b.start}`,
            unitId: unit.id,
            unitName: unit.name,
            startDate: currentEnd,
            endDate: b.start,
            nights: n,
            between: `Entre ${prevGuest} y ${b.guest}`,
          });
        }
      }
      if (b.end > currentEnd) {
        currentEnd = b.end;
        prevGuest = b.guest;
      }
    }
  }

  return gaps.sort((a, b) => (a.startDate < b.startDate ? -1 : a.startDate > b.startDate ? 1 : 0));
}

export function getActivePromotionsForWeb(siteSettings, bookingsList = null) {
  const todayIso = new Date().toISOString().split("T")[0];
  const raw = Array.isArray(siteSettings?.promotions) ? siteSettings.promotions : [];
  return raw
    .filter((pm) => {
      if (!pm || !pm.active) return false;
      if (!pm.startDate || !pm.endDate || pm.endDate <= pm.startDate) return false;
      if (pm.endDate <= todayIso) return false;
      const pct = Number(pm.discountPercent);
      if (isNaN(pct) || pct <= 0 || pct > 80) return false;
      // Si tenemos lista de reservas viva, ocultar promos cuyo hueco ya fue reservado
      if (Array.isArray(bookingsList)) {
        if (pm.unitId === "all") {
          return properties.some((u) =>
            isDateRangeAvailable(u.id, pm.startDate, pm.endDate, null, bookingsList)
          );
        }
        return isDateRangeAvailable(pm.unitId, pm.startDate, pm.endDate, null, bookingsList);
      }
      return true;
    })
    .sort((a, b) => (a.startDate < b.startDate ? -1 : a.startDate > b.startDate ? 1 : 0));
}

const MONTHS_ES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

export function formatAvailabilityNoticeDates(isoDate) {
  if (!isoDate || typeof isoDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return null;
  }
  const [y, m, d] = isoDate.split("-").map(Number);
  const pad = (n) => String(n).padStart(2, "0");
  return {
    iso: isoDate,
    long: `${d} de ${MONTHS_ES[m - 1] || ""}`,
    short: `${pad(d)}/${pad(m)}`,
    dmy: `${pad(d)}-${pad(m)}-${y}`,
  };
}

export function buildAvailabilityNoticeWhatsAppMessage(siteSettings, activePromos = []) {
  const mode = siteSettings?.noticeDisplayMode || "auto_combo";
  const hasPromos = Array.isArray(activePromos) && activePromos.length > 0;
  const maxPct = hasPromos
    ? Math.max(...activePromos.map((p) => Number(p.discountPercent) || 0))
    : 0;
  const showNotice = Boolean(siteSettings?.availabilityNoticeEnabled && siteSettings?.availabilityNoticeDate);
  const f = showNotice ? formatAvailabilityNoticeDates(siteSettings.availabilityNoticeDate) : null;

  if (hasPromos && mode === "auto_combo" && f) {
    return `¡Hola! Vi en la web que están completos hasta el ${f.short} y tienen fechas en promoción (hasta -${maxPct}% OFF). Quería consultar disponibilidad.`;
  }
  if (hasPromos && (mode === "promos_only" || mode === "auto_combo")) {
    return `¡Hola! Vi en la web las fechas en promoción (hasta -${maxPct}% OFF) en Dúplex Las Toninas. Quería consultar disponibilidad.`;
  }
  if (showNotice && f) {
    return `¡Hola! Vi en la web que están completos hasta el ${f.short}. Quería consultar disponibilidad a partir del ${f.long}.`;
  }
  return (
    siteSettings?.whatsappDefaultMessage ||
    defaultSiteSettings.whatsappDefaultMessage
  );
}

export function normalizeWhatsAppNumber(rawPhone) {
  if (!rawPhone) return defaultSiteSettings.whatsappNumber;
  let digits = String(rawPhone).replace(/\D/g, "");
  if (!digits) return defaultSiteSettings.whatsappNumber;
  // Quitar 0 inicial de discado nacional (ej: 01161308494 -> 1161308494)
  if (digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  // Quitar 15 luego de característica 11 (ej: 111561308494 -> 1161308494)
  if (digits.length === 12 && digits.startsWith("1115")) {
    digits = "11" + digits.slice(4);
  }
  // Si el usuario ingresa 10 dígitos de Argentina (ej. 1161308494 o 2246123456), agregamos 549
  if (digits.length === 10) {
    digits = "549" + digits;
  } else if (digits.length === 12 && digits.startsWith("54") && !digits.startsWith("549")) {
    digits = "549" + digits.slice(2);
  }
  return digits;
}

export function getStoredSiteSettings() {
  if (typeof window === "undefined") return defaultSiteSettings;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) return defaultSiteSettings;
    const parsed = JSON.parse(raw);
    // Si en localStorage había quedado un número viejo de prueba o default, reemplazarlo
    if (
      parsed.whatsappNumber === "5491155551111" ||
      parsed.whatsappNumber === "5491100000000" ||
      parsed.whatsappNumber === "5491112345678"
    ) {
      parsed.whatsappNumber = defaultSiteSettings.whatsappNumber;
    }
    return {
      ...defaultSiteSettings,
      ...parsed,
      googleAdsId: (parsed.googleAdsId && parsed.googleAdsId.trim()) ? parsed.googleAdsId.trim() : defaultSiteSettings.googleAdsId,
      googleAdsConversionLabel: (parsed.googleAdsConversionLabel && parsed.googleAdsConversionLabel.trim()) ? parsed.googleAdsConversionLabel.trim() : defaultSiteSettings.googleAdsConversionLabel,
      whatsappNumber: normalizeWhatsAppNumber(parsed.whatsappNumber || defaultSiteSettings.whatsappNumber),
    };
  } catch {
    return defaultSiteSettings;
  }
}

export function saveStoredSiteSettings(newSettings, emitEvent = true) {
  if (typeof window === "undefined") return defaultSiteSettings;
  try {
    const current = getStoredSiteSettings();
    const merged = {
      ...current,
      ...newSettings,
      whatsappNumber: normalizeWhatsAppNumber(
        newSettings.whatsappNumber !== undefined ? newSettings.whatsappNumber : current.whatsappNumber
      ),
    };
    const nextRaw = JSON.stringify(merged);
    const prevRaw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    localStorage.setItem(STORAGE_KEY_SETTINGS, nextRaw);
    if (emitEvent && prevRaw !== nextRaw) {
      window.dispatchEvent(new Event("toninas_settings_changed"));
    }
    return merged;
  } catch {
    return defaultSiteSettings;
  }
}

export function buildWhatsAppUrl(phoneNumber, customMessage) {
  const cleanPhone = normalizeWhatsAppNumber(phoneNumber);
  const message =
    customMessage ||
    defaultSiteSettings.whatsappDefaultMessage;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function formatPhoneForDisplay(rawPhone) {
  if (!rawPhone) return "+54 9 11 3461-0085";
  const digits = String(rawPhone).replace(/\D/g, "");
  if (digits.startsWith("549") && digits.length === 13) {
    const area = digits.slice(3, 5);
    const part1 = digits.slice(5, 9);
    const part2 = digits.slice(9);
    return `+54 9 ${area} ${part1}-${part2}`;
  }
  if (digits.length === 10) {
    const area = digits.slice(0, 2);
    const part1 = digits.slice(2, 6);
    const part2 = digits.slice(6);
    return `+54 9 ${area} ${part1}-${part2}`;
  }
  return rawPhone;
}

// ─── Google Ads, GTM Conversion Tracking & UTM Attribution Helper ───────────
export const STORAGE_KEY_ATTRIBUTION = "toninas_ad_attribution_v1";

export function getStoredAdAttribution() {
  if (typeof window === "undefined") return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get("utm_source");
    const gclid = params.get("gclid");
    const fbclid = params.get("fbclid");
    if (utmSource || gclid || fbclid) {
      const detected = {
        source: utmSource || (gclid ? "google_ads" : fbclid ? "meta_ads" : "campana"),
        medium: params.get("utm_medium") || (gclid || fbclid ? "cpc" : ""),
        campaign: params.get("utm_campaign") || "",
        term: params.get("utm_term") || "",
        gclid: gclid || "",
        fbclid: fbclid || "",
        landedAt: new Date().toISOString(),
      };
      localStorage.setItem(STORAGE_KEY_ATTRIBUTION, JSON.stringify(detected));
      return detected;
    }
    const raw = localStorage.getItem(STORAGE_KEY_ATTRIBUTION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getAttributionLabel(sourceRaw) {
  const s = String(sourceRaw || "web").split("|")[0].toLowerCase();
  if (s.includes("google") || s === "gclid") {
    return { label: "Google Ads", bg: "bg-blue-100 text-blue-900 border-blue-300" };
  }
  if (s.includes("meta") || s.includes("instagram") || s.includes("facebook") || s === "fbclid") {
    return { label: "Meta Ads (IG/FB)", bg: "bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300" };
  }
  if (s.includes("meli") || s.includes("mercado")) {
    return { label: "MercadoLibre", bg: "bg-yellow-100 text-yellow-900 border-yellow-300" };
  }
  if (s.includes("admin")) {
    return { label: "Carga Manual", bg: "bg-slate-200 text-slate-800 border-slate-300" };
  }
  return { label: "Web Orgánico", bg: "bg-emerald-100 text-emerald-900 border-emerald-300" };
}

export function trackAdsConversion(eventName, eventParams = {}) {
  if (typeof window === "undefined") return;
  try {
    const attr = getStoredAdAttribution();
    const settings = getStoredSiteSettings();
    const payload = {
      event: eventName,
      ...eventParams,
      ad_source: attr?.source || "organico",
      ad_campaign: attr?.campaign || "",
      timestamp: new Date().toISOString(),
    };
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, payload);
      if (
        settings?.googleAdsId &&
        settings?.googleAdsConversionLabel &&
        (eventName === "purchase_reservation" || eventName === "whatsapp_click")
      ) {
        window.gtag("event", "conversion", {
          send_to: `${settings.googleAdsId.trim()}/${settings.googleAdsConversionLabel.trim()}`,
          value: Number(eventParams.value || 0),
          currency: "ARS",
        });
      }
    }
  } catch {}
}

// ─── Gestión de Gastos Operativos (Cuidador y Admin) ────────────────────────
export const STORAGE_KEY_EXPENSES = "toninas_expenses_v1";

export const EXPENSE_CATEGORIES = [
  { id: "garrafas", label: "Gas y Garrafas", icon: "Flame", color: "bg-amber-100 text-amber-800 border-amber-300" },
  { id: "limpieza", label: "Limpieza e Insumos", icon: "Sparkles", color: "bg-emerald-100 text-emerald-800 border-emerald-300" },
  { id: "mantenimiento", label: "Mantenimiento y Reparaciones", icon: "Wrench", color: "bg-blue-100 text-blue-800 border-blue-300" },
  { id: "servicios", label: "Servicios (Luz, Wi-Fi, Agua)", icon: "Zap", color: "bg-indigo-100 text-indigo-800 border-indigo-300" },
  { id: "impuestos", label: "Impuestos y Tasas", icon: "Landmark", color: "bg-purple-100 text-purple-800 border-purple-300" },
  { id: "otros", label: "Otros Gastos", icon: "MoreHorizontal", color: "bg-slate-100 text-slate-800 border-slate-300" },
];

export function getStoredExpenses() {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_EXPENSES);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveStoredExpenses(expenses, emitEvent = true) {
  if (typeof window === "undefined") return [];
  try {
    const nextRaw = JSON.stringify(expenses);
    const prevRaw = localStorage.getItem(STORAGE_KEY_EXPENSES);
    localStorage.setItem(STORAGE_KEY_EXPENSES, nextRaw);
    if (emitEvent && prevRaw !== nextRaw) {
      window.dispatchEvent(new Event("toninas_expenses_changed"));
    }
    return expenses;
  } catch {
    return [];
  }
}

// ─── Paleta de Colores Contrastantes para Reservas (Calendario y Tarjetas) ───
export const CONTRAST_PALETTE = [
  { bg: "#D97706", text: "#FFFFFF", name: "Ámbar Cálido", border: "#B45309" },      // 0
  { bg: "#1E293B", text: "#FFFFFF", name: "Azul Pizarra", border: "#0F172A" },      // 1
  { bg: "#059669", text: "#FFFFFF", name: "Verde Esmeralda", border: "#047857" },   // 2
  { bg: "#4338CA", text: "#FFFFFF", name: "Índigo Profundo", border: "#3730A3" },   // 3
  { bg: "#BE123C", text: "#FFFFFF", name: "Rubí Carmesí", border: "#9F1239" },      // 4
  { bg: "#0F766E", text: "#FFFFFF", name: "Verde Azulado", border: "#115E59" },     // 5
  { bg: "#7C3AED", text: "#FFFFFF", name: "Violeta", border: "#6D28D9" },           // 6
  { bg: "#9A3412", text: "#FFFFFF", name: "Óxido Terracota", border: "#7C2D12" },   // 7
  { bg: "#1D4ED8", text: "#FFFFFF", name: "Azul Rey", border: "#1E40AF" },          // 8
  { bg: "#C026D3", text: "#FFFFFF", name: "Fucsia Intenso", border: "#A21CAF" },    // 9
  { bg: "#15803D", text: "#FFFFFF", name: "Verde Bosque", border: "#166534" },      // 10
  { bg: "#0369A1", text: "#FFFFFF", name: "Cian Profundo", border: "#075985" },     // 11
  { bg: "#6B21A8", text: "#FFFFFF", name: "Ciruela Real", border: "#581C87" },      // 12
  { bg: "#BE185D", text: "#FFFFFF", name: "Magenta", border: "#9D174D" },           // 13
  { bg: "#78350F", text: "#FFFFFF", name: "Café Espresso", border: "#451A03" },     // 14
  { bg: "#4D7C0F", text: "#FFFFFF", name: "Oliva Oscuro", border: "#3F6212" },      // 15
  { bg: "#334155", text: "#FFFFFF", name: "Grafito", border: "#1E293B" },           // 16
  { bg: "#DC2626", text: "#FFFFFF", name: "Rojo Coral", border: "#B91C1C" },        // 17
];

export function hexToRgba(hex, alpha = 0.12) {
  if (!hex) return `rgba(30, 41, 59, ${alpha})`;
  const clean = hex.replace("#", "");
  const r = parseInt(clean.substring(0, 2), 16) || 0;
  const g = parseInt(clean.substring(2, 4), 16) || 0;
  const b = parseInt(clean.substring(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function extractBookingColor(bookingOrNotes) {
  if (!bookingOrNotes) return null;
  if (typeof bookingOrNotes === "object") {
    if (bookingOrNotes.color && typeof bookingOrNotes.color === "object" && bookingOrNotes.color.bg) {
      return bookingOrNotes.color;
    }
    const raw = String(
      bookingOrNotes.notes || bookingOrNotes.guest_notes || bookingOrNotes.guestNotes || ""
    );
    return extractBookingColor(raw);
  }
  const match = String(bookingOrNotes).match(/<!--COLOR:([\s\S]*?)-->/);
  if (match && match[1]) {
    try {
      const parsed = JSON.parse(match[1]);
      if (parsed && parsed.bg) {
        return {
          bg: parsed.bg,
          text: parsed.text || "#FFFFFF",
          name: parsed.name || "Personalizado",
          border: parsed.border || parsed.bg,
        };
      }
    } catch {}
  }
  return null;
}

export function getBookingColorMap(bookings = [], propertiesList = []) {
  const map = {};
  const props = propertiesList && propertiesList.length > 0 ? propertiesList : properties;

  props.forEach((prop, propIdx) => {
    const propBookings = (bookings || [])
      .filter((b) => {
        const pid = b.propertyId || b.property_id;
        return pid === prop.id && b.status !== "cancelled";
      })
      .sort((a, b) => {
        const aIn = a.checkIn || a.check_in || "";
        const bIn = b.checkIn || b.check_in || "";
        return aIn.localeCompare(bIn);
      });

    const propOffset = (propIdx * 3) % CONTRAST_PALETTE.length;

    propBookings.forEach((b, idx) => {
      const customColor = extractBookingColor(b);
      if (customColor) {
        map[b.id] = customColor;
      } else {
        const paletteIndex = (propOffset + idx * 2) % CONTRAST_PALETTE.length;
        map[b.id] = CONTRAST_PALETTE[paletteIndex];
      }
    });
  });

  (bookings || []).forEach((b, idx) => {
    if (!map[b.id]) {
      const customColor = extractBookingColor(b);
      map[b.id] = customColor || CONTRAST_PALETTE[idx % CONTRAST_PALETTE.length];
    }
  });

  return map;
}

// ─── Cotización del Dólar del Día (Argentina - DolarAPI) ────────────────────
export const STORAGE_KEY_USD_RATE = "toninas_usd_rate_v1";

export function getCachedUsdRate() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USD_RATE);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && (parsed.blueVenta || parsed.oficialVenta)) {
      return parsed;
    }
  } catch {}
  return null;
}

export async function fetchUsdExchangeRate() {
  const cached = getCachedUsdRate();
  // Reutilizar caché si tiene menos de 15 minutos
  if (cached && cached.fetchedAt && Date.now() - cached.fetchedAt < 15 * 60 * 1000) {
    return cached;
  }

  try {
    const [blueRes, oficialRes] = await Promise.allSettled([
      fetch("https://dolarapi.com/v1/dolares/blue").then((r) => (r.ok ? r.json() : null)),
      fetch("https://dolarapi.com/v1/dolares/oficial").then((r) => (r.ok ? r.json() : null)),
    ]);

    const blue = blueRes.status === "fulfilled" ? blueRes.value : null;
    const oficial = oficialRes.status === "fulfilled" ? oficialRes.value : null;

    if (blue?.venta || oficial?.venta) {
      const rateData = {
        blueCompra: Number(blue?.compra) || null,
        blueVenta: Number(blue?.venta) || null,
        oficialCompra: Number(oficial?.compra) || null,
        oficialVenta: Number(oficial?.venta) || null,
        updatedAt: blue?.fechaActualizacion || oficial?.fechaActualizacion || new Date().toISOString(),
        fetchedAt: Date.now(),
      };
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(STORAGE_KEY_USD_RATE, JSON.stringify(rateData));
        } catch {}
      }
      return rateData;
    }
  } catch {}

  return cached || null;
}

// ─── Helpers de Pagos Parciales, Color y Notas de Reserva ───────────────────
export function getCleanNotes(notes) {
  if (!notes) return "";
  return String(notes)
    .replace(/<!--PAYMENTS:[\s\S]*?-->/g, "")
    .replace(/<!--COLOR:[\s\S]*?-->/g, "")
    .trim();
}

export function packNotesWithPayments(notes, payments, color = null) {
  const clean = getCleanNotes(notes);
  const parts = [];
  if (clean) parts.push(clean);
  if (Array.isArray(payments) && payments.length > 0) {
    parts.push(`<!--PAYMENTS:${JSON.stringify(payments)}-->`);
  }
  if (color && typeof color === "object" && color.bg) {
    parts.push(
      `<!--COLOR:${JSON.stringify({
        bg: color.bg,
        text: color.text || "#FFFFFF",
        name: color.name || "Personalizado",
        border: color.border || color.bg,
      })}-->`
    );
  }
  return parts.join("\n");
}

export function normalizeBookingPayments(booking) {
  if (!booking) return [];

  // 1. Si ya viene un array payments explícito
  if (Array.isArray(booking.payments) && booking.payments.length > 0) {
    return booking.payments.map((p, idx) => ({
      id: p.id || `pay-${idx}-${p.date || "d"}`,
      amount: parseFloat(p.amount || 0),
      date: p.date ? String(p.date).split("T")[0] : new Date().toISOString().split("T")[0],
      method: p.method || p.payment_method || "Transferencia",
      notes: p.notes || p.concept || "",
    }));
  }

  // 2. Si viene codificado en notas / guest_notes
  const rawNotes = String(booking.notes || booking.guest_notes || booking.guestNotes || "");
  const match = rawNotes.match(/<!--PAYMENTS:([\s\S]*?)-->/);
  if (match && match[1]) {
    try {
      const parsed = JSON.parse(match[1]);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((p, idx) => ({
          id: p.id || `pay-${idx}-${p.date || "d"}`,
          amount: parseFloat(p.amount || 0),
          date: p.date ? String(p.date).split("T")[0] : new Date().toISOString().split("T")[0],
          method: p.method || p.payment_method || "Transferencia",
          notes: p.notes || p.concept || "",
        }));
      }
    } catch {}
  }

  // 3. Fallback retrocompatible: si tiene seña cobrada > 0 pero no tiene array de pagos detallado
  const deposit = parseFloat(booking.depositPaid ?? booking.deposit_paid ?? 0);
  if (deposit > 0) {
    const rawDate = booking.createdAt || booking.created_at || booking.checkIn || booking.check_in;
    const date = rawDate ? String(rawDate).split("T")[0] : new Date().toISOString().split("T")[0];
    return [
      {
        id: `init-${booking.id || "deposit"}`,
        amount: deposit,
        date,
        method: booking.paymentMethod || booking.payment_method || "Transferencia",
        notes: "Seña inicial registrada",
      },
    ];
  }

  return [];
}


