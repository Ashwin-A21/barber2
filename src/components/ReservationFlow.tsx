import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarPlus, Check, Copy, Plus } from 'lucide-react';
import { DRINK_PREFERENCES, TIME_SLOTS } from '../data/studioData';
import type { BookingDraft, Reservation, StudioConfig } from '../types';
import {
  calculateTotals,
  downloadICS,
  formatCurrency,
  formatDuration,
  formatFullDate,
  formatTimeDisplay,
  generateBookingCode,
  getBarberDayUnavailableSlots,
  getNextDays,
  isTimeSlotInPast,
  pickAvailableBarber,
} from '../utils/booking';

interface ReservationFlowProps {
  config: StudioConfig;
  draft: BookingDraft;
  onChangeDraft: (updater: (prev: BookingDraft) => BookingDraft) => void;
  reservations: Reservation[];
  onConfirmReservation: (reservation: Reservation) => void;
  onOpenBookingsDrawer: () => void;
  onCloseModal?: () => void;
  initialStep?: number;
}

const STEPS = [
  { id: 1, label: 'Service', shortLabel: 'Service' },
  { id: 2, label: 'Date & time', shortLabel: 'Time' },
  { id: 3, label: 'Details', shortLabel: 'Details' },
  { id: 4, label: 'Confirm', shortLabel: 'Confirm' },
] as const;

type FormErrors = Partial<Record<'name' | 'phone' | 'email', string>>;

export function ReservationFlow({
  config,
  draft,
  onChangeDraft,
  reservations,
  onConfirmReservation,
  onOpenBookingsDrawer,
  onCloseModal,
  initialStep,
}: ReservationFlowProps) {
  const { services: SERVICES, addons: ADDONS, barbers: BARBERS, info: STUDIO_INFO } = config;
  const [step, setStep] = useState<number>(() => {
    if (initialStep) return initialStep;
    if (draft.rescheduleId && draft.serviceId) return 2;
    return 1;
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [confirmed, setConfirmed] = useState<Reservation | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const days = useMemo(() => getNextDays(14), []);
  const { service, addons, totalPrice, totalDuration } = useMemo(
    () => calculateTotals(draft.serviceId, draft.addonIds, SERVICES, ADDONS),
    [draft.serviceId, draft.addonIds, SERVICES, ADDONS],
  );

  const unavailableSlots = useMemo(
    () =>
      getBarberDayUnavailableSlots(
        draft.barberId,
        draft.date,
        reservations,
        draft.rescheduleId,
        BARBERS,
        config.blockedSlots,
        STUDIO_INFO,
      ),
    [draft.barberId, draft.date, reservations, draft.rescheduleId, BARBERS, config.blockedSlots, STUDIO_INFO],
  );

  useEffect(() => {
    if (
      draft.time &&
      (unavailableSlots.has(draft.time) || isTimeSlotInPast(draft.date, draft.time))
    ) {
      onChangeDraft((prev) => ({ ...prev, time: null }));
    }
  }, [draft.date, draft.barberId, draft.time, unavailableSlots, onChangeDraft]);

  const selectedBarber =
    draft.barberId === 'any'
      ? null
      : BARBERS.find((b) => b.id === draft.barberId) ?? null;

  const selectedDayInfo = days.find((d) => d.iso === draft.date);
  const isBarberOffToday =
    selectedBarber && selectedDayInfo
      ? selectedBarber.offDays.includes(selectedDayInfo.dayOfWeek)
      : false;

  const toggleAddon = (id: string) => {
    onChangeDraft((prev) => ({
      ...prev,
      addonIds: prev.addonIds.includes(id)
        ? prev.addonIds.filter((a) => a !== id)
        : [...prev.addonIds, id],
    }));
  };

  const validateDetails = (): boolean => {
    const next: FormErrors = {};
    if (draft.customerName.trim().length < 2) next.name = 'Please enter your name.';
    if (draft.customerPhone.replace(/\D/g, '').length < 7) {
      next.phone = 'Enter a valid phone number.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.customerEmail.trim())) {
      next.email = 'Enter a valid email address.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const canAdvance = () => {
    if (step === 1) return Boolean(draft.serviceId);
    if (step === 2) return Boolean(draft.date && draft.time && !isBarberOffToday);
    return true;
  };

  const handleNext = () => {
    if (step === 1 && !draft.serviceId) return;
    if (step === 2 && (!draft.date || !draft.time || isBarberOffToday)) return;
    if (step === 3 && !validateDetails()) return;
    if (step < 4) setStep((s) => s + 1);
  };

  const handleConfirm = () => {
    if (!draft.serviceId || !draft.time || !validateDetails()) return;
    const assignedBarberId = pickAvailableBarber(
      draft.barberId,
      draft.date,
      draft.time,
      reservations,
      draft.rescheduleId,
      BARBERS,
      config.blockedSlots,
      STUDIO_INFO,
    );
    const reservation: Reservation = {
      id: draft.rescheduleId ?? crypto.randomUUID(),
      code: generateBookingCode(),
      serviceId: draft.serviceId,
      addonIds: [...draft.addonIds],
      barberId: draft.barberId,
      assignedBarberId,
      date: draft.date,
      time: draft.time,
      durationMin: totalDuration,
      totalPrice,
      customerName: draft.customerName.trim(),
      customerPhone: draft.customerPhone.trim(),
      customerEmail: draft.customerEmail.trim(),
      drink: draft.drink,
      notes: draft.notes.trim(),
      smsReminder: draft.smsReminder,
      emailReminder: draft.emailReminder,
      status: config.settings.autoConfirmBookings ? 'confirmed' : 'pending',
      createdAt: new Date().toISOString(),
    };
    onConfirmReservation(reservation);
    setConfirmed(reservation);
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleBookAnother = () => {
    setConfirmed(null);
    setStep(1);
    setErrors({});
    onChangeDraft((prev) => ({ ...prev, time: null, notes: '', rescheduleId: undefined }));
  };

  if (confirmed) {
    const confirmedService = SERVICES.find((s) => s.id === confirmed.serviceId);
    const confirmedBarber = BARBERS.find((b) => b.id === confirmed.assignedBarberId);
    const confirmedAddons = ADDONS.filter((a) => confirmed.addonIds.includes(a.id));

    return (
      <div className="animate-gentle-in mx-auto max-w-lg rounded-2xl border border-line bg-white p-6 sm:p-8">
        <div
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[12px] font-medium ${
            confirmed.status === 'confirmed'
              ? 'bg-ok-soft text-ok'
              : 'bg-amber-soft text-amber-warm'
          }`}
        >
          <Check className="h-3.5 w-3.5" />
          {confirmed.status === 'confirmed' ? 'Confirmed' : 'Pending approval'}
        </div>

        <h3 className="font-display mt-4 text-2xl font-semibold text-ink sm:text-3xl">
          {confirmed.status === 'confirmed'
            ? `You’re booked, ${confirmed.customerName.split(' ')[0]}.`
            : `Request received, ${confirmed.customerName.split(' ')[0]}.`}
        </h3>
        <p className="mt-1.5 text-[13px] text-ink-soft">
          Reference <span className="tabular-nums-clean font-semibold text-ink">{confirmed.code}</span> ·
          sent to {confirmed.customerEmail}
        </p>

        <dl className="mt-6 divide-y divide-line rounded-xl border border-line bg-surface text-[13px]">
          <div className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-ink-muted">Date &amp; time</dt>
            <dd className="tabular-nums-clean font-medium text-ink">
              {formatFullDate(confirmed.date)} · {formatTimeDisplay(confirmed.time)}
            </dd>
          </div>
          <div className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-ink-muted">Barber</dt>
            <dd className="font-medium text-ink">{confirmedBarber?.name}</dd>
          </div>
          <div className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-ink-muted">Service</dt>
            <dd className="text-right font-medium text-ink">
              {confirmedService?.name}
              {confirmedAddons.length > 0 && (
                <span className="block text-[12px] font-normal text-ink-muted">
                  + {confirmedAddons.map((a) => a.name).join(', ')}
                </span>
              )}
            </dd>
          </div>
          <div className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-ink-muted">Studio</dt>
            <dd className="font-medium text-ink">{STUDIO_INFO.address}</dd>
          </div>
          <div className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-ink-muted">Due in studio</dt>
            <dd className="tabular-nums-clean font-semibold text-ink">
              {formatCurrency(confirmed.totalPrice)} ({formatDuration(confirmed.durationMin)})
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => downloadICS(confirmed, SERVICES, BARBERS, STUDIO_INFO)}
            className="btn-jelly-dark inline-flex h-11 flex-1 min-w-[160px] items-center justify-center gap-2 rounded-full px-5 text-[13px] font-medium cursor-pointer"
          >
            <CalendarPlus className="h-4 w-4" />
            Add to calendar (.ics)
          </button>
          <button
            type="button"
            onClick={() => handleCopyCode(confirmed.code)}
            className="btn-jelly-light inline-flex h-11 items-center gap-1.5 rounded-full px-5 text-[13px] font-medium cursor-pointer"
          >
            {copiedCode ? (
              <>
                <Check className="h-3.5 w-3.5 text-ok" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-ink-muted" />
                Copy
              </>
            )}
          </button>
        </div>

        <div className="mt-5 flex items-center justify-between text-[13px]">
          <button
            type="button"
            onClick={() => {
              onCloseModal?.();
              onOpenBookingsDrawer();
            }}
            className="font-medium text-ink underline underline-offset-4 hover:opacity-70 cursor-pointer"
          >
            Manage bookings
          </button>
          <button
            type="button"
            onClick={handleBookAnother}
            className="text-ink-muted hover:text-ink cursor-pointer"
          >
            Book another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
      <div className="lg:col-span-8">
        {/* Clean Pill Segmented Stepper */}
        <div
          className="mb-7 grid grid-cols-4 gap-1 rounded-full bg-surface-alt p-1"
          role="tablist"
          aria-label="Booking steps"
        >
          {STEPS.map((s) => {
            const isActive = step === s.id;
            const isCompleted = step > s.id;
            const clickable =
              s.id <= step ||
              (s.id === 2 && Boolean(draft.serviceId)) ||
              (s.id === 3 && Boolean(draft.serviceId && draft.time));
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                disabled={!clickable}
                onClick={() => clickable && setStep(s.id)}
                className={`whitespace-nowrap rounded-full px-1.5 py-2 text-[11px] font-medium transition-all sm:px-2 sm:text-[13px] ${
                  isActive
                    ? 'bg-white text-ink shadow-xs'
                    : isCompleted
                      ? 'text-ink-soft hover:text-ink cursor-pointer'
                      : 'text-ink-muted/60'
                }`}
              >
                <span className="sm:hidden">{s.shortLabel}</span>
                <span className="hidden sm:inline">{s.label}</span>
              </button>
            );
          })}
        </div>

        {draft.rescheduleId && (
          <div className="mb-5 rounded-xl bg-amber-soft px-4 py-3 text-[13px] font-medium text-amber-warm">
            Rescheduling your existing booking — pick a new barber or time below.
          </div>
        )}

        <div key={step} className="animate-gentle-in">
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-lg font-semibold text-ink">Select service</h3>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {SERVICES.map((svc) => {
                    const selected = draft.serviceId === svc.id;
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        onClick={() => onChangeDraft((prev) => ({ ...prev, serviceId: svc.id }))}
                        className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-ink bg-surface shadow-xs'
                            : 'border-line bg-white hover:border-line-strong'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[14px] font-semibold text-ink">{svc.name}</span>
                          <span className="tabular-nums-clean shrink-0 text-[14px] font-semibold text-ink">
                            {formatCurrency(svc.price)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[12px] text-ink-muted">
                          {formatDuration(svc.durationMin)} · {svc.category}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[13px] font-medium text-ink-soft">Optional add-ons</p>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {ADDONS.map((addon) => {
                    const active = draft.addonIds.includes(addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        onClick={() => toggleAddon(addon.id)}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-left text-[13px] transition-colors cursor-pointer ${
                          active
                            ? 'border-ink bg-surface text-ink'
                            : 'border-line bg-white text-ink-soft hover:border-line-strong'
                        }`}
                      >
                        <span>
                          {addon.name}{' '}
                          <span className="tabular-nums-clean text-[12px] text-ink-muted">
                            +₹{addon.price.toLocaleString('en-IN')}
                          </span>
                        </span>
                        {active ? (
                          <Check className="h-4 w-4 text-ink" />
                        ) : (
                          <Plus className="h-4 w-4 text-ink-muted" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-7">
              <div>
                <h3 className="font-display text-lg font-semibold text-ink">Barber</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeDraft((prev) => ({ ...prev, barberId: 'any' }))}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                      draft.barberId === 'any'
                        ? 'border-ink bg-ink text-white'
                        : 'border-line bg-white text-ink hover:border-line-strong'
                    }`}
                  >
                    First available
                  </button>
                  {BARBERS.map((b) => {
                    const active = draft.barberId === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onChangeDraft((prev) => ({ ...prev, barberId: b.id }))}
                        className={`inline-flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-4 text-[13px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-ink bg-ink text-white'
                            : 'border-line bg-white text-ink hover:border-line-strong'
                        }`}
                      >
                        <img
                          src={b.image}
                          alt={b.name}
                          className="h-6 w-6 rounded-full object-cover object-top"
                        />
                        {b.name.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display text-lg font-semibold text-ink">Date</h3>
                <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
                  {days.map((day) => {
                    const selected = draft.date === day.iso;
                    const offDay = selectedBarber
                      ? selectedBarber.offDays.includes(day.dayOfWeek)
                      : false;
                    return (
                      <button
                        key={day.iso}
                        type="button"
                        onClick={() => onChangeDraft((prev) => ({ ...prev, date: day.iso }))}
                        className={`flex min-w-[68px] shrink-0 flex-col items-center rounded-xl border px-2.5 py-2.5 transition-all cursor-pointer ${
                          selected
                            ? 'border-ink bg-ink text-white'
                            : offDay
                              ? 'border-line bg-surface-alt/60 text-ink-muted/60'
                              : 'border-line bg-white text-ink hover:border-line-strong'
                        }`}
                      >
                        <span className={`text-[10px] font-medium ${selected ? 'text-white/75' : 'text-ink-muted'}`}>
                          {day.isToday ? 'Today' : day.weekdayShort}
                        </span>
                        <span className="tabular-nums-clean mt-0.5 text-[16px] font-semibold">
                          {day.dayNum}
                        </span>
                        <span className={`text-[10px] ${selected ? 'text-white/75' : 'text-ink-muted'}`}>
                          {day.monthShort}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display text-lg font-semibold text-ink">Time</h3>
                {isBarberOffToday ? (
                  <div className="mt-3 rounded-xl border border-line bg-surface p-5 text-[13px] text-ink-soft">
                    <p>
                      {selectedBarber?.name} is off on {selectedDayInfo?.weekdayShort}s. Pick
                      another day or switch to First available.
                    </p>
                    <button
                      type="button"
                      onClick={() => onChangeDraft((prev) => ({ ...prev, barberId: 'any' }))}
                      className="mt-3 font-medium text-ink underline underline-offset-4 cursor-pointer"
                    >
                      Switch to First available
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 space-y-5">
                    {TIME_SLOTS.map((group) => (
                      <div key={group.period}>
                        <p className="mb-2 text-[12px] font-medium text-ink-muted">{group.period}</p>
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                          {group.slots.map((slot) => {
                            const disabled =
                              unavailableSlots.has(slot) || isTimeSlotInPast(draft.date, slot);
                            const selected = draft.time === slot;
                            return (
                              <button
                                key={slot}
                                type="button"
                                disabled={disabled}
                                onClick={() => onChangeDraft((prev) => ({ ...prev, time: slot }))}
                                className={`tabular-nums-clean h-10 rounded-xl border text-[13px] font-medium transition-all ${
                                  selected
                                    ? 'border-ink bg-ink text-white cursor-pointer'
                                    : disabled
                                      ? 'cursor-not-allowed border-line bg-surface-alt/60 text-ink-muted/45 line-through'
                                      : 'border-line bg-white text-ink hover:border-ink cursor-pointer'
                                }`}
                              >
                                {formatTimeDisplay(slot)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h3 className="font-display text-lg font-semibold text-ink">Your details</h3>
                <p className="mt-0.5 text-[13px] text-ink-soft">
                  Pay in studio after your visit. No card required now.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="guest-name" className="mb-1.5 block text-[12px] font-medium text-ink">
                    Full name
                  </label>
                  <input
                    id="guest-name"
                    type="text"
                    value={draft.customerName}
                    onChange={(e) => {
                      onChangeDraft((prev) => ({ ...prev, customerName: e.target.value }));
                      if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                    placeholder="Jordan Ellis"
                    className={`h-11 w-full rounded-xl border bg-white px-4 text-[14px] text-ink placeholder:text-ink-muted/70 focus:outline-none ${
                      errors.name ? 'border-danger' : 'border-line focus:border-ink'
                    }`}
                  />
                  {errors.name && <p className="mt-1 text-[12px] text-danger">{errors.name}</p>}
                </div>

                <div>
                  <label htmlFor="guest-phone" className="mb-1.5 block text-[12px] font-medium text-ink">
                    Phone
                  </label>
                  <input
                    id="guest-phone"
                    type="tel"
                    value={draft.customerPhone}
                    onChange={(e) => {
                      onChangeDraft((prev) => ({ ...prev, customerPhone: e.target.value }));
                      if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                    }}
                    placeholder="(212) 555-0148"
                    className={`h-11 w-full rounded-xl border bg-white px-4 text-[14px] text-ink placeholder:text-ink-muted/70 focus:outline-none ${
                      errors.phone ? 'border-danger' : 'border-line focus:border-ink'
                    }`}
                  />
                  {errors.phone && <p className="mt-1 text-[12px] text-danger">{errors.phone}</p>}
                </div>

                <div>
                  <label htmlFor="guest-email" className="mb-1.5 block text-[12px] font-medium text-ink">
                    Email
                  </label>
                  <input
                    id="guest-email"
                    type="email"
                    value={draft.customerEmail}
                    onChange={(e) => {
                      onChangeDraft((prev) => ({ ...prev, customerEmail: e.target.value }));
                      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    placeholder="jordan@example.com"
                    className={`h-11 w-full rounded-xl border bg-white px-4 text-[14px] text-ink placeholder:text-ink-muted/70 focus:outline-none ${
                      errors.email ? 'border-danger' : 'border-line focus:border-ink'
                    }`}
                  />
                  {errors.email && <p className="mt-1 text-[12px] text-danger">{errors.email}</p>}
                </div>
              </div>

              <div>
                <p className="mb-2 text-[12px] font-medium text-ink">Drink on arrival</p>
                <div className="flex flex-wrap gap-2">
                  {DRINK_PREFERENCES.map((drink) => {
                    const active = draft.drink === drink.label;
                    return (
                      <button
                        key={drink.id}
                        type="button"
                        onClick={() => onChangeDraft((prev) => ({ ...prev, drink: drink.label }))}
                        className={`rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-ink bg-ink text-white'
                            : 'border-line bg-white text-ink-soft hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        {drink.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="guest-notes" className="mb-1.5 block text-[12px] font-medium text-ink">
                  Notes (optional)
                </label>
                <textarea
                  id="guest-notes"
                  rows={2}
                  value={draft.notes}
                  onChange={(e) => onChangeDraft((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Keep length on top, low fade around ears..."
                  className="w-full rounded-xl border border-line bg-white p-3.5 text-[13px] text-ink placeholder:text-ink-muted/70 focus:border-ink focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-5 text-[12px] text-ink-soft">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={draft.smsReminder}
                    onChange={(e) =>
                      onChangeDraft((prev) => ({ ...prev, smsReminder: e.target.checked }))
                    }
                    className="h-3.5 w-3.5 accent-[#111113]"
                  />
                  SMS reminder 2 hours before
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={draft.emailReminder}
                    onChange={(e) =>
                      onChangeDraft((prev) => ({ ...prev, emailReminder: e.target.checked }))
                    }
                    className="h-3.5 w-3.5 accent-[#111113]"
                  />
                  Email calendar invite
                </label>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h3 className="font-display text-lg font-semibold text-ink">Review booking</h3>

              <dl className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white text-[13px]">
                <div className="flex items-start justify-between gap-4 p-4">
                  <div>
                    <dt className="text-[11px] text-ink-muted">Service</dt>
                    <dd className="mt-0.5 font-semibold text-ink">{service?.name}</dd>
                    {addons.length > 0 && (
                      <dd className="mt-0.5 text-[12px] text-ink-soft">
                        + {addons.map((a) => a.name).join(', ')}
                      </dd>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-[12px] font-medium text-ink underline underline-offset-4 cursor-pointer"
                  >
                    Edit
                  </button>
                </div>

                <div className="flex items-start justify-between gap-4 p-4">
                  <div>
                    <dt className="text-[11px] text-ink-muted">Barber &amp; time</dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {selectedBarber ? selectedBarber.name : 'First available barber'}
                    </dd>
                    <dd className="tabular-nums-clean mt-0.5 text-[12px] text-ink-soft">
                      {formatFullDate(draft.date)} ·{' '}
                      {draft.time ? formatTimeDisplay(draft.time) : '—'} (
                      {formatDuration(totalDuration)})
                    </dd>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-[12px] font-medium text-ink underline underline-offset-4 cursor-pointer"
                  >
                    Edit
                  </button>
                </div>

                <div className="flex items-start justify-between gap-4 p-4">
                  <div>
                    <dt className="text-[11px] text-ink-muted">Guest</dt>
                    <dd className="mt-0.5 font-semibold text-ink">{draft.customerName}</dd>
                    <dd className="mt-0.5 text-[12px] text-ink-soft">
                      {draft.customerPhone} · {draft.customerEmail}
                    </dd>
                    <dd className="mt-0.5 text-[12px] text-ink-muted">
                      Drink: {draft.drink}
                      {draft.notes ? ` · “${draft.notes}”` : ''}
                    </dd>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="text-[12px] font-medium text-ink underline underline-offset-4 cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
              </dl>

              <p className="text-[12px] text-ink-muted">
                Free reschedule or cancellation up to 4 hours before your visit.
              </p>
            </div>
          )}
        </div>

        <div className="mt-7 flex items-center justify-between border-t border-line pt-5">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="btn-jelly-light inline-flex h-11 items-center gap-1.5 rounded-full px-5 text-[13px] font-medium cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>

          {step < 4 ? (
            <button
              type="button"
              disabled={!canAdvance()}
              onClick={handleNext}
              className="btn-jelly-dark inline-flex h-11 items-center gap-2 rounded-full px-6 text-[13px] font-medium cursor-pointer"
            >
              Continue
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConfirm}
              className="btn-jelly-dark inline-flex h-11 items-center gap-2 rounded-full px-6 text-[13px] font-medium cursor-pointer"
            >
              Confirm booking
              <Check className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Live Summary Card */}
      <aside className="rounded-2xl border border-line bg-white p-6 lg:sticky lg:top-24 lg:col-span-4">
        <p className="font-display border-b border-line pb-3 text-[16px] font-semibold text-ink">
          Summary
        </p>

        <div className="mt-4 space-y-3 text-[13px]">
          <div className="flex justify-between gap-3">
            <span className="text-ink-muted">Service</span>
            <span className="text-right font-medium text-ink">
              {service ? service.name : '—'}
            </span>
          </div>

          {addons.length > 0 && (
            <div className="space-y-1.5 border-t border-line pt-3">
              {addons.map((a) => (
                <div key={a.id} className="flex justify-between gap-3 text-[12px] text-ink-soft">
                  <span>{a.name}</span>
                  <span className="tabular-nums-clean">+{formatCurrency(a.price)}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between gap-3 border-t border-line pt-3">
            <span className="text-ink-muted">Barber</span>
            <span className="font-medium text-ink">
              {selectedBarber ? selectedBarber.name : 'First available'}
            </span>
          </div>

          <div className="flex justify-between gap-3">
            <span className="text-ink-muted">Date</span>
            <span className="tabular-nums-clean text-ink">{formatFullDate(draft.date)}</span>
          </div>

          <div className="flex justify-between gap-3">
            <span className="text-ink-muted">Time</span>
            <span className="tabular-nums-clean font-medium text-amber-warm">
              {draft.time ? formatTimeDisplay(draft.time) : 'Select time'}
            </span>
          </div>
        </div>

        <div className="mt-5 border-t border-line pt-4">
          <div className="flex items-baseline justify-between">
            <span className="text-[13px] font-medium text-ink">Total</span>
            <span className="font-display tabular-nums-clean text-2xl font-semibold text-ink">
              {formatCurrency(totalPrice)}
            </span>
          </div>
          <p className="tabular-nums-clean mt-1 flex justify-between text-[12px] text-ink-muted">
            <span>Duration</span>
            <span>{totalDuration > 0 ? formatDuration(totalDuration) : '—'}</span>
          </p>
        </div>
      </aside>
    </div>
  );
}
