import {
  ADDONS,
  BARBERS,
  BASE_BUSY_SLOTS,
  LOOKBOOK,
  REVIEWS,
  SERVICES,
  STUDIO_INFO,
} from '../data/studioData';
import type {
  AddonItem,
  Barber,
  BlockedSlot,
  Reservation,
  ServiceItem,
  StudioConfig,
  StudioInfo,
} from '../types';

export const CONFIG_STORAGE_KEY = 'barber_studio_config_v2';
export const STORAGE_KEY = 'barber_reservations_v2';

export function formatCurrency(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hrs} hr` : `${hrs} hr ${rem}m`;
}

export function formatTimeDisplay(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${suffix}`;
}

export function formatHoursDisplay(open: string, close: string, closed?: boolean): string {
  if (closed) return 'Closed';
  return `${formatTimeDisplay(open)} – ${formatTimeDisplay(close)}`;
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getNextDays(count = 14): {
  iso: string;
  weekdayShort: string;
  dayNum: string;
  monthShort: string;
  dayOfWeek: number;
  isToday: boolean;
}[] {
  const today = new Date();
  return Array.from({ length: count }, (_, i) => {
    const dt = new Date(today);
    dt.setDate(today.getDate() + i);
    return {
      iso: toISODate(dt),
      weekdayShort: dt.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: String(dt.getDate()),
      monthShort: dt.toLocaleDateString('en-US', { month: 'short' }),
      dayOfWeek: dt.getDay(),
      isToday: i === 0,
    };
  });
}

export function formatFullDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getDefaultStudioConfig(): StudioConfig {
  return {
    info: {
      ...STUDIO_INFO,
      heroHeadline: 'Better cuts, without the barbershop chaos.',
      heroSubheadline:
        'A calm second-floor studio on Mercer Street with four master barbers, full 45-minute appointments, and effortless online booking.',
      hours: STUDIO_INFO.hours.map((h) => ({ ...h, closed: false })),
    },
    services: SERVICES.map((s) => ({ ...s, includes: [...s.includes] })),
    addons: ADDONS.map((a) => ({ ...a })),
    barbers: BARBERS.map((b) => ({ ...b, tags: [...b.tags], offDays: [...b.offDays] })),
    lookbook: LOOKBOOK.map((l) => ({ ...l })),
    reviews: REVIEWS.map((r) => ({ ...r })),
    blockedSlots: [],
    settings: {
      autoConfirmBookings: false,
      cancellationHours: 4,
      slotNotice: 'Free reschedule or cancel up to 4 hours before your visit.',
    },
  };
}

export function getDefaultReservations(): Reservation[] {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const twoDaysAgo = new Date(today);
  twoDaysAgo.setDate(today.getDate() - 2);
  const inTwoDays = new Date(today);
  inTwoDays.setDate(today.getDate() + 2);

  return [
    {
      id: 'demo-pending-1',
      code: 'BRB-7K2M',
      serviceId: 'signature-cut',
      addonIds: ['hot-towel-massage'],
      barberId: 'marcus',
      assignedBarberId: 'marcus',
      date: toISODate(today),
      time: '16:15',
      durationMin: 60,
      totalPrice: 850,
      customerName: 'Samir Patel',
      customerPhone: '(212) 555-0132',
      customerEmail: 'samir@example.com',
      drink: 'Espresso',
      notes: 'Keep natural texture on top, low taper.',
      smsReminder: true,
      emailReminder: true,
      status: 'pending',
      createdAt: new Date(Date.now() - 40 * 60000).toISOString(),
    },
    {
      id: 'demo-confirmed-1',
      code: 'BRB-4P9X',
      serviceId: 'executive-duo',
      addonIds: [],
      barberId: 'mateo',
      assignedBarberId: 'mateo',
      date: toISODate(today),
      time: '18:30',
      durationMin: 75,
      totalPrice: 850,
      customerName: 'Noah Alvarez',
      customerPhone: '(212) 555-0167',
      customerEmail: 'noah@example.com',
      drink: 'Cold brew',
      notes: 'Clean cheek line.',
      smsReminder: true,
      emailReminder: true,
      status: 'confirmed',
      createdAt: new Date(Date.now() - 4 * 3600000).toISOString(),
    },
    {
      id: 'demo-confirmed-2',
      code: 'BRB-6R1N',
      serviceId: 'skin-fade',
      addonIds: ['precision-wax'],
      barberId: 'devon',
      assignedBarberId: 'devon',
      date: toISODate(today),
      time: '14:00',
      durationMin: 55,
      totalPrice: 900,
      customerName: 'Ethan Brooks',
      customerPhone: '(212) 555-0192',
      customerEmail: 'ethan@example.com',
      drink: 'Still water',
      notes: 'Mid skin fade.',
      smsReminder: true,
      emailReminder: false,
      status: 'confirmed',
      createdAt: new Date(Date.now() - 8 * 3600000).toISOString(),
    },
    {
      id: 'demo-pending-2',
      code: 'BRB-9D3Q',
      serviceId: 'scissor-restructure',
      addonIds: [],
      barberId: 'kenji',
      assignedBarberId: 'kenji',
      date: toISODate(tomorrow),
      time: '11:30',
      durationMin: 60,
      totalPrice: 900,
      customerName: 'Liam Chen',
      customerPhone: '(212) 555-0188',
      customerEmail: 'liam@example.com',
      drink: 'Sparkling water',
      notes: 'Growing it out slightly.',
      smsReminder: true,
      emailReminder: true,
      status: 'pending',
      createdAt: new Date(Date.now() - 18 * 60000).toISOString(),
    },
    {
      id: 'demo-confirmed-3',
      code: 'BRB-3V8L',
      serviceId: 'kova-full-ritual',
      addonIds: [],
      barberId: 'marcus',
      assignedBarberId: 'marcus',
      date: toISODate(inTwoDays),
      time: '15:30',
      durationMin: 90,
      totalPrice: 1000,
      customerName: 'Julian Reed',
      customerPhone: '(212) 555-0124',
      customerEmail: 'julian@example.com',
      drink: 'Espresso',
      notes: 'Wedding prep cut.',
      smsReminder: true,
      emailReminder: true,
      status: 'confirmed',
      createdAt: new Date(Date.now() - 10 * 3600000).toISOString(),
    },
    {
      id: 'demo-done-1',
      code: 'BRB-5M2W',
      serviceId: 'signature-cut',
      addonIds: [],
      barberId: 'kenji',
      assignedBarberId: 'kenji',
      date: toISODate(yesterday),
      time: '12:30',
      durationMin: 45,
      totalPrice: 600,
      customerName: 'Owen Park',
      customerPhone: '(212) 555-0141',
      customerEmail: 'owen@example.com',
      drink: 'Cold brew',
      notes: '',
      smsReminder: false,
      emailReminder: true,
      status: 'completed',
      createdAt: new Date(Date.now() - 26 * 3600000).toISOString(),
    },
    {
      id: 'demo-done-2',
      code: 'BRB-8T4C',
      serviceId: 'executive-duo',
      addonIds: [],
      barberId: 'marcus',
      assignedBarberId: 'marcus',
      date: toISODate(twoDaysAgo),
      time: '17:00',
      durationMin: 75,
      totalPrice: 850,
      customerName: 'Rafael Silva',
      customerPhone: '(212) 555-0177',
      customerEmail: 'rafael@example.com',
      drink: 'Espresso',
      notes: '',
      smsReminder: true,
      emailReminder: true,
      status: 'completed',
      createdAt: new Date(Date.now() - 52 * 3600000).toISOString(),
    },
  ];
}

export function loadStudioConfig(): StudioConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return getDefaultStudioConfig();
    const parsed = JSON.parse(raw) as Partial<StudioConfig>;
    const defaults = getDefaultStudioConfig();
    return {
      info: parsed.info ?? defaults.info,
      services: Array.isArray(parsed.services) ? parsed.services : defaults.services,
      addons: Array.isArray(parsed.addons) ? parsed.addons : defaults.addons,
      barbers: Array.isArray(parsed.barbers) ? parsed.barbers : defaults.barbers,
      lookbook: Array.isArray(parsed.lookbook) ? parsed.lookbook : defaults.lookbook,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : defaults.reviews,
      blockedSlots: Array.isArray(parsed.blockedSlots) ? parsed.blockedSlots : [],
      settings: parsed.settings ?? defaults.settings,
    };
  } catch {
    return getDefaultStudioConfig();
  }
}

export function saveStudioConfig(config: StudioConfig): void {
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadReservations(): Reservation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultReservations();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : getDefaultReservations();
  } catch {
    return getDefaultReservations();
  }
}

export function saveReservations(reservations: Reservation[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reservations));
  } catch {
    // Ignore storage quota errors
  }
}

const ALL_SLOTS = [
  '09:30', '10:00', '10:45', '11:30',
  '12:30', '13:15', '14:00', '14:45', '15:30', '16:15', '17:00',
  '17:45', '18:30', '19:15', '20:00',
];

export function getBarberDayUnavailableSlots(
  barberId: string,
  dateIso: string,
  reservations: Reservation[],
  excludeReservationId?: string,
  barbersList: Barber[] = BARBERS,
  blockedSlots: BlockedSlot[] = [],
  studioInfo: StudioInfo = STUDIO_INFO,
): Set<string> {
  const busy = new Set<string>();
  const [y, m, d] = dateIso.split('-').map(Number);
  const dayOfWeek = new Date(y, m - 1, d).getDay();

  // Studio completely closed on this weekday
  const dayHours = studioInfo.hours.find((h) => h.dayIndex === dayOfWeek);
  if (dayHours?.closed) {
    return new Set(ALL_SLOTS);
  }

  // Full-day shop block
  const shopFullBlock = blockedSlots.some(
    (b) => b.barberId === 'all' && b.date === dateIso && b.time === 'all',
  );
  if (shopFullBlock) return new Set(ALL_SLOTS);

  // Shop-wide single time blocks
  blockedSlots.forEach((b) => {
    if (b.barberId === 'all' && b.date === dateIso && b.time !== 'all') {
      busy.add(b.time);
    }
  });

  if (barberId === 'any') {
    const workingBarbers = barbersList.filter((b) => !b.offDays.includes(dayOfWeek));
    if (workingBarbers.length === 0) return new Set(ALL_SLOTS);
    const slotCounts = new Map<string, number>();
    workingBarbers.forEach((b) => {
      const bBusy = getBarberDayUnavailableSlots(
        b.id,
        dateIso,
        reservations,
        excludeReservationId,
        barbersList,
        blockedSlots,
        studioInfo,
      );
      bBusy.forEach((slot) => slotCounts.set(slot, (slotCounts.get(slot) ?? 0) + 1));
    });
    slotCounts.forEach((count, slot) => {
      if (count >= workingBarbers.length) busy.add(slot);
    });
    return busy;
  }

  const barber = barbersList.find((b) => b.id === barberId);
  if (!barber || barber.offDays.includes(dayOfWeek)) {
    return new Set(ALL_SLOTS);
  }

  // Barber specific blocks
  for (const block of blockedSlots) {
    if (block.barberId === barber.id && block.date === dateIso) {
      if (block.time === 'all') return new Set(ALL_SLOTS);
      busy.add(block.time);
    }
  }

  // Lightly seed busy slots for realism
  const seed = d + m * 3;
  const base = BASE_BUSY_SLOTS[barber.id]?.default ?? [];
  base.forEach((slot, idx) => {
    if ((seed + idx) % 4 !== 0) busy.add(slot);
  });

  // Include active pending/confirmed user reservations
  reservations.forEach((res) => {
    if (
      (res.status === 'confirmed' || res.status === 'pending') &&
      res.id !== excludeReservationId &&
      res.date === dateIso &&
      res.assignedBarberId === barber.id
    ) {
      busy.add(res.time);
    }
  });

  return busy;
}

export function pickAvailableBarber(
  preferredBarberId: string,
  dateIso: string,
  time: string,
  reservations: Reservation[],
  excludeReservationId?: string,
  barbersList: Barber[] = BARBERS,
  blockedSlots: BlockedSlot[] = [],
  studioInfo: StudioInfo = STUDIO_INFO,
): string {
  if (preferredBarberId !== 'any') return preferredBarberId;
  const [y, m, d] = dateIso.split('-').map(Number);
  const dayOfWeek = new Date(y, m - 1, d).getDay();

  for (const barber of barbersList) {
    if (barber.offDays.includes(dayOfWeek)) continue;
    const busy = getBarberDayUnavailableSlots(
      barber.id,
      dateIso,
      reservations,
      excludeReservationId,
      barbersList,
      blockedSlots,
      studioInfo,
    );
    if (!busy.has(time)) return barber.id;
  }
  return barbersList[0]?.id ?? 'marcus';
}

export function isTimeSlotInPast(dateIso: string, time24: string): boolean {
  const todayIso = toISODate(new Date());
  if (dateIso !== todayIso) return false;
  const [h, m] = time24.split(':').map(Number);
  const now = new Date();
  const slotMinutes = h * 60 + m;
  const nowMinutes = now.getHours() * 60 + now.getMinutes() + 15;
  return slotMinutes <= nowMinutes;
}

export function isStudioOpenNow(studioInfo: StudioInfo = STUDIO_INFO): {
  open: boolean;
  label: string;
} {
  const now = new Date();
  const today = studioInfo.hours.find((h) => h.dayIndex === now.getDay());
  if (!today || today.closed) return { open: false, label: 'Closed today' };
  const [oh, om] = today.open.split(':').map(Number);
  const [ch, cm] = today.close.split(':').map(Number);
  const cur = now.getHours() * 60 + now.getMinutes();
  const open = cur >= oh * 60 + om && cur < ch * 60 + cm;
  if (open) {
    return { open: true, label: `Open · Until ${formatTimeDisplay(today.close)}` };
  }
  return { open: false, label: `Opens ${formatTimeDisplay(today.open)}` };
}

export function calculateTotals(
  serviceId: string | null,
  addonIds: string[],
  servicesList: ServiceItem[] = SERVICES,
  addonsList: AddonItem[] = ADDONS,
) {
  const service = servicesList.find((s) => s.id === serviceId) ?? null;
  const addons = addonsList.filter((a) => addonIds.includes(a.id));
  const totalPrice = (service?.price ?? 0) + addons.reduce((sum, a) => sum + a.price, 0);
  const totalDuration =
    (service?.durationMin ?? 0) + addons.reduce((sum, a) => sum + a.durationMin, 0);
  return { service, addons, totalPrice, totalDuration };
}

export function generateBookingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `BRB-${suffix}`;
}

function padICSDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

export function downloadICS(
  reservation: Reservation,
  servicesList: ServiceItem[] = SERVICES,
  barbersList: Barber[] = BARBERS,
  studioInfo: StudioInfo = STUDIO_INFO,
): void {
  const service = servicesList.find((s) => s.id === reservation.serviceId);
  const barber = barbersList.find((b) => b.id === reservation.assignedBarberId);
  const [y, m, d] = reservation.date.split('-').map(Number);
  const [hh, mm] = reservation.time.split(':').map(Number);
  const start = new Date(y, m - 1, d, hh, mm);
  const end = new Date(start.getTime() + reservation.durationMin * 60000);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//barber Studio//Reservations//EN',
    'BEGIN:VEVENT',
    `UID:${reservation.code}@barber.nyc`,
    `DTSTAMP:${padICSDate(new Date())}`,
    `DTSTART:${padICSDate(start)}`,
    `DTEND:${padICSDate(end)}`,
    `SUMMARY:${studioInfo.name} — ${service?.name ?? 'Appointment'} with ${barber?.name ?? 'Master Barber'}`,
    `LOCATION:${studioInfo.address}, ${studioInfo.city}`,
    `DESCRIPTION:Confirmation ${reservation.code} | Total: ${formatCurrency(reservation.totalPrice)} | Drink: ${reservation.drink}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([lines], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${reservation.code.toLowerCase()}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
