import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Reservation, StudioConfig } from '../types';
import {
  downloadICS,
  formatCurrency,
  formatDuration,
  formatFullDate,
  formatTimeDisplay,
} from '../utils/booking';

interface MyBookingsDrawerProps {
  open: boolean;
  onClose: () => void;
  config: StudioConfig;
  reservations: Reservation[];
  onCancelReservation: (id: string) => void;
  onReschedule: (reservation: Reservation) => void;
  onBookNew: () => void;
}

export function MyBookingsDrawer({
  open,
  onClose,
  config,
  reservations,
  onCancelReservation,
  onReschedule,
  onBookNew,
}: MyBookingsDrawerProps) {
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const sorted = [...reservations].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'confirmed' ? -1 : 1;
    return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
  });

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="My bookings"
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet-in flex h-full w-full max-w-md flex-col bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line bg-white px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">My bookings</h2>
            <p className="text-[12px] text-ink-muted">Saved in this browser</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bookings drawer"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink hover:bg-surface cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div data-lenis-prevent className="flex-1 overflow-y-auto p-5">
          {sorted.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-display text-lg font-semibold text-ink">No bookings yet</p>
              <p className="mt-2 text-[13px] text-ink-muted">
                Confirmed appointments appear here so you can export to calendar, reschedule, or
                cancel anytime.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBookNew();
                }}
                className="mt-6 inline-flex h-10 items-center rounded-full bg-ink px-6 text-[13px] font-medium text-white hover:opacity-88 cursor-pointer"
              >
                Book a chair
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {sorted.map((res) => {
                const service = config.services.find((s) => s.id === res.serviceId);
                const barber = config.barbers.find((b) => b.id === res.assignedBarberId);
                const isCancelled = res.status === 'cancelled' || res.status === 'rejected';
                const confirmingCancel = confirmCancelId === res.id;
                const badgeClass =
                  res.status === 'confirmed'
                    ? 'bg-ok-soft text-ok'
                    : res.status === 'pending'
                      ? 'bg-amber-soft text-amber-warm'
                      : res.status === 'rejected'
                        ? 'bg-danger-soft text-danger'
                        : 'bg-surface-alt text-ink-muted';

                return (
                  <div
                    key={res.id}
                    className={`rounded-2xl border border-line bg-white p-5 ${
                      isCancelled ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="tabular-nums-clean font-semibold text-ink">{res.code}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${badgeClass}`}
                      >
                        {res.status}
                      </span>
                    </div>

                    <h3 className="font-display mt-2.5 text-[17px] font-semibold text-ink">
                      {service?.name ?? 'Appointment'}
                    </h3>
                    <p className="text-[12px] text-ink-soft">
                      with {barber?.name ?? 'barber specialist'}
                    </p>

                    <p className="tabular-nums-clean mt-3 border-t border-line pt-2.5 text-[13px] font-medium text-ink">
                      {formatFullDate(res.date)} · {formatTimeDisplay(res.time)}
                    </p>
                    <p className="tabular-nums-clean mt-0.5 text-[12px] text-ink-muted">
                      {formatDuration(res.durationMin)} · {formatCurrency(res.totalPrice)} at shop
                    </p>

                    {!isCancelled && (
                      <div className="mt-4 border-t border-line pt-3">
                        {confirmingCancel ? (
                          <div className="flex items-center justify-between rounded-xl bg-danger-soft px-3 py-2 text-[12px]">
                            <span className="text-danger">Cancel this slot?</span>
                            <div className="flex gap-3">
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(null)}
                                className="font-medium text-ink hover:underline cursor-pointer"
                              >
                                Keep
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onCancelReservation(res.id);
                                  setConfirmCancelId(null);
                                }}
                                className="font-semibold text-danger hover:underline cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                downloadICS(res, config.services, config.barbers, config.info)
                              }
                              className="rounded-full border border-line px-3.5 py-1.5 text-[12px] font-medium text-ink hover:bg-surface cursor-pointer"
                            >
                              .ics
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onReschedule(res);
                              }}
                              className="rounded-full border border-line px-3.5 py-1.5 text-[12px] font-medium text-ink hover:bg-surface cursor-pointer"
                            >
                              Reschedule
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(res.id)}
                              className="ml-auto rounded-full px-3 py-1.5 text-[12px] text-ink-muted hover:bg-danger-soft hover:text-danger cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {sorted.length > 0 && (
          <div className="border-t border-line bg-white p-5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onBookNew();
              }}
              className="btn-jelly-dark flex h-11 w-full items-center justify-center rounded-full text-[13px] font-medium cursor-pointer"
            >
              New booking
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
