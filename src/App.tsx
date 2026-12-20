import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { BarbersSection } from './components/BarbersSection';
import { BookingModal } from './components/BookingModal';
import { HeroSection } from './components/HeroSection';
import { LookbookSection } from './components/LookbookSection';
import { AnimatedNumber } from './components/MotionEffects';
import { MyBookingsDrawer } from './components/MyBookingsDrawer';
import { Navbar } from './components/Navbar';
import { ReviewsAndFooter } from './components/ReviewsAndFooter';
import { ServicesSection } from './components/ServicesSection';
import {
  cancelReservationApi,
  checkApiHealth,
  deleteReservationApi,
  fetchBootstrap,
  pushStudioConfig,
  saveReservationApi,
  updateReservationStatusApi,
} from './lib/api';
import { initLenisScroll, setLenisPaused } from './lib/motion';
import type {
  BookingDraft,
  Reservation,
  ReservationStatus,
  ServiceCategory,
  StudioConfig,
} from './types';
import {
  calculateTotals,
  getDefaultReservations,
  getDefaultStudioConfig,
  loadReservations,
  loadStudioConfig,
  saveReservations,
  saveStudioConfig,
  toISODate,
} from './utils/booking';

function createDefaultDraft(config: StudioConfig): BookingDraft {
  return {
    serviceId: config.services[0]?.id ?? null,
    addonIds: [],
    barberId: 'any',
    date: toISODate(new Date()),
    time: null,
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    drink: 'Espresso',
    notes: '',
    smsReminder: true,
    emailReminder: true,
  };
}

export function App() {
  const [config, setConfig] = useState<StudioConfig>(() => loadStudioConfig());
  const [reservations, setReservations] = useState<Reservation[]>(() => loadReservations());
  const [draft, setDraft] = useState<BookingDraft>(() => createDefaultDraft(loadStudioConfig()));
  const [activeCategory, setActiveCategory] = useState<'All' | ServiceCategory>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState<number>(1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.hash === '#/admin',
  );
  const [dbConnected, setDbConnected] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const configReadyForPush = useRef(false);

  // Try connecting to the Hostinger MySQL API on mount; fall back smoothly to localStorage
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const health = await checkApiHealth();
      if (cancelled || !health.ok) return;
      try {
        const data = await fetchBootstrap();
        if (cancelled) return;
        setDbConnected(true);
        if (data.config) {
          setConfig(data.config);
        }
        if (Array.isArray(data.reservations) && data.reservations.length > 0) {
          setReservations(data.reservations);
        }
        configReadyForPush.current = true;
      } catch {
        setDbConnected(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync admin hash route
  useEffect(() => {
    const onHash = () => setAdminOpen(window.location.hash === '#/admin');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Update document title dynamically when admin edits brand name
  useEffect(() => {
    document.title = `${config.info.name.toUpperCase()} — Modern Haircuts & Grooming`;
  }, [config.info.name]);

  // Lenis smooth scroll on storefront only
  useEffect(() => {
    if (adminOpen) return;
    return initLenisScroll();
  }, [adminOpen]);

  useEffect(() => {
    setLenisPaused(modalOpen || drawerOpen || adminOpen);
  }, [modalOpen, drawerOpen, adminOpen]);

  // Always cache locally & push config changes to Hostinger MySQL when connected
  useEffect(() => {
    saveStudioConfig(config);
    if (!dbConnected || !configReadyForPush.current) return;
    const t = window.setTimeout(() => {
      pushStudioConfig(config).catch(() => {
        // Admin auth or network error; local copy remains intact
      });
    }, 400);
    return () => window.clearTimeout(t);
  }, [config, dbConnected]);

  useEffect(() => {
    saveReservations(reservations);
  }, [reservations]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const activeBookingsCount = reservations.filter(
    (r) => r.status === 'confirmed' || r.status === 'pending',
  ).length;
  const pendingCount = reservations.filter((r) => r.status === 'pending').length;
  const quickTotals = useMemo(
    () => calculateTotals(draft.serviceId, draft.addonIds, config.services, config.addons),
    [draft.serviceId, draft.addonIds, config.services, config.addons],
  );

  const openAdmin = useCallback(() => {
    window.location.hash = '#/admin';
    setAdminOpen(true);
    window.scrollTo({ top: 0 });
  }, []);

  const exitAdmin = useCallback(() => {
    if (window.location.hash === '#/admin') {
      window.history.pushState(null, '', window.location.pathname);
    }
    setAdminOpen(false);
    window.scrollTo({ top: 0 });
  }, []);

  const handleConfirmReservation = useCallback(
    (reservation: Reservation) => {
      setReservations((prev) => {
        const exists = prev.some((r) => r.id === reservation.id);
        if (exists) {
          return prev.map((r) => (r.id === reservation.id ? reservation : r));
        }
        return [reservation, ...prev];
      });
      if (dbConnected) {
        saveReservationApi(reservation).catch((err) => {
          showToast(err instanceof Error ? err.message : 'Saved locally.');
        });
      }
      showToast(
        reservation.status === 'confirmed'
          ? `Confirmed · ${reservation.code}`
          : `Request sent · ${reservation.code}`,
      );
    },
    [dbConnected, showToast],
  );

  const handleUpdateStatus = useCallback(
    (id: string, status: ReservationStatus, adminNote?: string) => {
      setReservations((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, status, ...(adminNote ? { adminNote } : {}) } : r,
        ),
      );
      if (dbConnected) {
        updateReservationStatusApi(id, status, adminNote).catch(() => {});
      }
      showToast(`Booking marked ${status}.`);
    },
    [dbConnected, showToast],
  );

  const handleDeleteReservation = useCallback(
    (id: string) => {
      setReservations((prev) => prev.filter((r) => r.id !== id));
      if (dbConnected) {
        deleteReservationApi(id).catch(() => {});
      }
      showToast('Booking deleted.');
    },
    [dbConnected, showToast],
  );

  const handleCancelReservation = useCallback(
    (id: string) => {
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: 'cancelled' } : r)),
      );
      if (dbConnected) {
        cancelReservationApi(id).catch(() => {});
      }
      showToast('Booking cancelled.');
    },
    [dbConnected, showToast],
  );

  const handleResetDefaults = useCallback(() => {
    const freshConfig = getDefaultStudioConfig();
    const freshReservations = getDefaultReservations();
    setConfig(freshConfig);
    setReservations(freshReservations);
    setDraft(createDefaultDraft(freshConfig));
    showToast('Reset to demo defaults.');
  }, [showToast]);

  const handleOpenBookingModal = useCallback(() => {
    setDraft((prev) => ({ ...prev, rescheduleId: undefined }));
    setModalStep(1);
    setModalOpen(true);
  }, []);

  const handlePickService = useCallback((serviceId: string) => {
    setDraft((prev) => ({ ...prev, serviceId, rescheduleId: undefined }));
  }, []);

  const handleToggleAddon = useCallback((addonId: string) => {
    setDraft((prev) => ({
      ...prev,
      addonIds: prev.addonIds.includes(addonId)
        ? prev.addonIds.filter((a) => a !== addonId)
        : [...prev.addonIds, addonId],
    }));
  }, []);

  const handleProceedToSchedule = useCallback(() => {
    setDraft((prev) => ({ ...prev, rescheduleId: undefined }));
    setModalStep(2);
    setModalOpen(true);
  }, []);

  const handleBookBarber = useCallback((barberId: string) => {
    setDraft((prev) => ({ ...prev, barberId, time: null, rescheduleId: undefined }));
    setModalStep(2);
    setModalOpen(true);
  }, []);

  const handleBookLook = useCallback((serviceId: string, barberId: string) => {
    setDraft((prev) => ({
      ...prev,
      serviceId,
      barberId,
      time: null,
      rescheduleId: undefined,
    }));
    setModalStep(2);
    setModalOpen(true);
  }, []);

  const handleReschedule = useCallback((reservation: Reservation) => {
    setDraft({
      serviceId: reservation.serviceId,
      addonIds: [...reservation.addonIds],
      barberId: reservation.assignedBarberId,
      date: reservation.date,
      time: null,
      customerName: reservation.customerName,
      customerPhone: reservation.customerPhone,
      customerEmail: reservation.customerEmail,
      drink: reservation.drink,
      notes: reservation.notes,
      smsReminder: reservation.smsReminder,
      emailReminder: reservation.emailReminder,
      rescheduleId: reservation.id,
    });
    setModalStep(2);
    setModalOpen(true);
  }, []);

  if (adminOpen) {
    return (
      <>
        <AdminPanel
          config={config}
          onChangeConfig={setConfig}
          reservations={reservations}
          onUpdateReservationStatus={handleUpdateStatus}
          onSaveReservation={handleConfirmReservation}
          onDeleteReservation={handleDeleteReservation}
          onResetDefaults={handleResetDefaults}
          onExitAdmin={exitAdmin}
          dbConnected={dbConnected}
        />
        {toast && (
          <div
            className="animate-gentle-in fixed bottom-5 right-5 z-50 rounded-full bg-ink px-5 py-2.5 text-[13px] font-medium text-white shadow-lg"
            role="status"
            aria-live="polite"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-white text-ink">
      <Navbar
        studioName={config.info.name}
        studioAddress={config.info.address}
        activeBookingsCount={activeBookingsCount}
        pendingCount={pendingCount}
        onOpenBookingModal={handleOpenBookingModal}
        onOpenBookingsDrawer={() => setDrawerOpen(true)}
        onOpenAdmin={openAdmin}
      />

      <main className="w-full overflow-x-clip">
        <HeroSection
          config={config}
          onOpenBookingModal={handleOpenBookingModal}
          onQuickBookBarber={handleBookBarber}
        />

        <ServicesSection
          services={config.services}
          addons={config.addons}
          activeCategory={activeCategory}
          onChangeCategory={setActiveCategory}
          selectedServiceId={draft.serviceId}
          selectedAddonIds={draft.addonIds}
          onPickService={handlePickService}
          onToggleAddon={handleToggleAddon}
          onProceedToSchedule={handleProceedToSchedule}
        />

        <BarbersSection barbers={config.barbers} onBookBarber={handleBookBarber} />

        <LookbookSection
          lookbook={config.lookbook}
          barbers={config.barbers}
          services={config.services}
          onBookLook={handleBookLook}
        />

        <ReviewsAndFooter
          info={config.info}
          reviews={config.reviews}
          onOpenBookingModal={handleOpenBookingModal}
          onOpenAdmin={openAdmin}
        />
      </main>

      <BookingModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        config={config}
        draft={draft}
        onChangeDraft={setDraft}
        reservations={reservations}
        onConfirmReservation={handleConfirmReservation}
        onOpenBookingsDrawer={() => setDrawerOpen(true)}
        initialStep={modalStep}
      />

      <MyBookingsDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        config={config}
        reservations={reservations}
        onCancelReservation={handleCancelReservation}
        onReschedule={handleReschedule}
        onBookNew={handleOpenBookingModal}
      />

      {/* Mobile Floating Thumb Quick-Book Bar */}
      {!modalOpen && !drawerOpen && (
        <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/94 px-4 pt-3 backdrop-blur-md lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[11px] text-ink-muted">
                {quickTotals.service ? quickTotals.service.name : 'Book online'}
                {quickTotals.addons.length > 0 ? ` +${quickTotals.addons.length}` : ''}
              </p>
              <p className="font-display text-[16px] font-semibold text-ink">
                <AnimatedNumber value={quickTotals.totalPrice} prefix="₹" duration={360} />
                <span className="ml-1.5 font-sans text-[11px] font-normal text-ink-muted">
                  · {quickTotals.totalDuration}m
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={handleProceedToSchedule}
              className="btn-jelly-dark inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-5 text-[13px] font-medium cursor-pointer"
            >
              Book now
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div
          className="animate-gentle-in fixed bottom-22 right-4 z-50 rounded-full bg-ink px-5 py-2.5 text-[13px] font-medium text-white shadow-lg lg:bottom-5 lg:right-5"
          role="status"
          aria-live="polite"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
