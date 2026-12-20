import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { BookingDraft, Reservation, StudioConfig } from '../types';
import { ReservationFlow } from './ReservationFlow';

interface BookingModalProps {
  open: boolean;
  onClose: () => void;
  config: StudioConfig;
  draft: BookingDraft;
  onChangeDraft: (updater: (prev: BookingDraft) => BookingDraft) => void;
  reservations: Reservation[];
  onConfirmReservation: (reservation: Reservation) => void;
  onOpenBookingsDrawer: () => void;
  initialStep?: number;
}

export function BookingModal({
  open,
  onClose,
  config,
  draft,
  onChangeDraft,
  reservations,
  onConfirmReservation,
  onOpenBookingsDrawer,
  initialStep,
}: BookingModalProps) {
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Reserve a chair"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-rise flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl bg-surface shadow-2xl sm:rounded-2xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-line bg-white px-6 py-4">
          <h2 className="font-display text-xl font-semibold text-ink">Reserve a chair</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink hover:bg-surface cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div data-lenis-prevent className="overflow-y-auto p-5 sm:p-7">
          <ReservationFlow
            config={config}
            draft={draft}
            onChangeDraft={onChangeDraft}
            reservations={reservations}
            onConfirmReservation={onConfirmReservation}
            onOpenBookingsDrawer={onOpenBookingsDrawer}
            onCloseModal={onClose}
            initialStep={initialStep}
          />
        </div>
      </div>
    </div>
  );
}
