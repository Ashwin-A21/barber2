import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Download,
  LayoutDashboard,
  Plus,
  RotateCcw,
  Scissors,
  Search,
  Settings,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { TIME_SLOTS } from '../data/studioData';
import type {
  AddonItem,
  Barber,
  BlockedSlot,
  Reservation,
  ReservationStatus,
  ServiceCategory,
  ServiceItem,
  StudioConfig,
} from '../types';
import {
  formatCurrency,
  formatDuration,
  formatFullDate,
  formatHoursDisplay,
  formatTimeDisplay,
  generateBookingCode,
  toISODate,
} from '../utils/booking';

interface AdminPanelProps {
  config: StudioConfig;
  onChangeConfig: (updater: (prev: StudioConfig) => StudioConfig) => void;
  reservations: Reservation[];
  onUpdateReservationStatus: (
    id: string,
    status: ReservationStatus,
    adminNote?: string,
  ) => void;
  onAddReservation: (reservation: Reservation) => void;
  onDeleteReservation: (id: string) => void;
  onResetDefaults: () => void;
  onExitAdmin: () => void;
  dbConnected: boolean;
}

type AdminTab = 'overview' | 'bookings' | 'schedule' | 'services' | 'barbers' | 'settings';

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ALL_SLOTS = TIME_SLOTS.flatMap((g) => g.slots);
const SERVICE_CATEGORIES: ServiceCategory[] = [
  'Haircuts',
  'Beard & Shave',
  'Rituals',
  'Packages',
];

const STATUS_BADGE: Record<ReservationStatus, string> = {
  pending: 'bg-amber-soft text-amber-warm',
  confirmed: 'bg-ok-soft text-ok',
  rejected: 'bg-danger-soft text-danger',
  completed: 'bg-surface-alt text-ink-soft',
  cancelled: 'bg-surface-alt text-ink-muted',
};

export function AdminPanel({
  config,
  onChangeConfig,
  reservations,
  onUpdateReservationStatus,
  onAddReservation,
  onDeleteReservation,
  onResetDefaults,
  onExitAdmin,
  dbConnected,
}: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [statusFilter, setStatusFilter] = useState<'all' | ReservationStatus>('all');
  const [query, setQuery] = useState('');
  const [walkInOpen, setWalkInOpen] = useState(false);

  // Walk-in form state
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInEmail, setWalkInEmail] = useState('');
  const [walkInServiceId, setWalkInServiceId] = useState(config.services[0]?.id ?? '');
  const [walkInBarberId, setWalkInBarberId] = useState(config.barbers[0]?.id ?? '');
  const [walkInDate, setWalkInDate] = useState(toISODate(new Date()));
  const [walkInTime, setWalkInTime] = useState('14:00');

  // Block slot form state
  const [blockBarberId, setBlockBarberId] = useState('all');
  const [blockDate, setBlockDate] = useState(toISODate(new Date()));
  const [blockTime, setBlockTime] = useState('all');
  const [blockReason, setBlockReason] = useState('');

  // Service editor state
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [editingAddon, setEditingAddon] = useState<AddonItem | null>(null);
  const [editingBarber, setEditingBarber] = useState<Barber | null>(null);

  const pendingBookings = useMemo(
    () => reservations.filter((r) => r.status === 'pending'),
    [reservations],
  );

  const stats = useMemo(() => {
    const todayIso = toISODate(new Date());
    const confirmed = reservations.filter((r) => r.status === 'confirmed');
    const todayActive = reservations.filter(
      (r) =>
        r.date === todayIso && (r.status === 'confirmed' || r.status === 'pending'),
    );
    const revenue = reservations
      .filter((r) => r.status === 'confirmed' || r.status === 'completed')
      .reduce((sum, r) => sum + r.totalPrice, 0);
    return {
      pendingCount: pendingBookings.length,
      confirmedCount: confirmed.length,
      todayCount: todayActive.length,
      revenue,
    };
  }, [reservations, pendingBookings.length]);

  const filteredBookings = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...reservations]
      .sort((a, b) => {
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (b.status === 'pending' && a.status !== 'pending') return 1;
        return `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`);
      })
      .filter((r) => (statusFilter === 'all' ? true : r.status === statusFilter))
      .filter((r) => {
        if (!q) return true;
        return (
          r.customerName.toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q) ||
          r.customerPhone.toLowerCase().includes(q) ||
          r.customerEmail.toLowerCase().includes(q)
        );
      });
  }, [reservations, statusFilter, query]);

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, badge: stats.pendingCount },
    { id: 'bookings', label: 'Bookings', icon: Calendar, badge: stats.pendingCount },
    { id: 'schedule', label: 'Schedule', icon: Clock },
    { id: 'services', label: 'Services', icon: Scissors },
    { id: 'barbers', label: 'Barbers', icon: Users },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleCreateWalkIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!walkInName.trim() || !walkInServiceId || !walkInBarberId) return;
    const svc = config.services.find((s) => s.id === walkInServiceId);
    const res: Reservation = {
      id: crypto.randomUUID(),
      code: generateBookingCode(),
      serviceId: walkInServiceId,
      addonIds: [],
      barberId: walkInBarberId,
      assignedBarberId: walkInBarberId,
      date: walkInDate,
      time: walkInTime,
      durationMin: svc?.durationMin ?? 45,
      totalPrice: svc?.price ?? 0,
      customerName: walkInName.trim(),
      customerPhone: walkInPhone.trim() || 'Walk-in',
      customerEmail: walkInEmail.trim() || 'walkin@barber.local',
      drink: 'Espresso',
      notes: 'Added from admin panel',
      smsReminder: false,
      emailReminder: false,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    };
    onAddReservation(res);
    setWalkInName('');
    setWalkInPhone('');
    setWalkInEmail('');
    setWalkInOpen(false);
  };

  const handleAddBlock = (e: React.FormEvent) => {
    e.preventDefault();
    const block: BlockedSlot = {
      id: crypto.randomUUID(),
      barberId: blockBarberId,
      date: blockDate,
      time: blockTime,
      reason: blockReason.trim() || 'Blocked by admin',
    };
    onChangeConfig((prev) => ({
      ...prev,
      blockedSlots: [block, ...prev.blockedSlots],
    }));
    setBlockReason('');
  };

  const handleExportJSON = () => {
    const payload = { exportedAt: new Date().toISOString(), config, reservations };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `barber-backup-${toISODate(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleBarberOffDay = (barberId: string, dayIdx: number) => {
    onChangeConfig((prev) => ({
      ...prev,
      barbers: prev.barbers.map((b) =>
        b.id !== barberId
          ? b
          : {
              ...b,
              offDays: b.offDays.includes(dayIdx)
                ? b.offDays.filter((d) => d !== dayIdx)
                : [...b.offDays, dayIdx].sort(),
            },
      ),
    }));
  };

  return (
    <div className="min-h-screen bg-surface text-ink">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur-md">
        <div className="flex h-15 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="font-display text-lg font-bold lowercase tracking-[-0.04em] text-ink">
              {config.info.name}
            </span>
            <span className="rounded-full bg-surface-alt px-2.5 py-0.5 text-[11px] font-semibold text-ink-soft">
              Admin
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWalkInOpen(true)}
              className="btn-jelly-dark inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-medium cursor-pointer sm:px-4"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Walk-in</span>
            </button>
            <button
              type="button"
              onClick={onExitAdmin}
              className="btn-jelly-light inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-medium cursor-pointer sm:px-4"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Live site</span>
            </button>
          </div>
        </div>

        {/* Mobile horizontal scrollable tab strip */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-line px-4 py-2 lg:hidden">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium cursor-pointer ${
                  active ? 'jelly-tab-active' : 'jelly-tab-idle'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
                {item.badge ? (
                  <span className="tabular-nums-clean rounded-full bg-amber-warm px-1.5 text-[10px] font-semibold text-white">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px]">
        {/* Desktop Sidebar */}
        <aside className="sticky top-15 hidden h-[calc(100vh-3.75rem)] w-60 shrink-0 flex-col justify-between border-r border-line bg-white p-4 lg:flex">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] font-medium transition-colors cursor-pointer ${
                    active ? 'bg-ink text-white' : 'text-ink-soft hover:bg-surface hover:text-ink'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span
                      className={`tabular-nums-clean rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        active ? 'bg-white text-ink' : 'bg-amber-soft text-amber-warm'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          <div className="px-3 text-[11px] leading-relaxed text-ink-muted">
            <p className="mb-1 flex items-center gap-1.5 font-medium text-ink">
              <span
                className={`h-2 w-2 rounded-full ${dbConnected ? 'bg-ok' : 'bg-amber-warm'}`}
              />
              {dbConnected ? 'Hostinger MySQL live' : 'Local storage mode'}
            </p>
            {dbConnected
              ? 'All edits and bookings sync straight to your MySQL database.'
              : 'Add Hostinger credentials to .env and run npm run server to sync live.'}
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 p-4 pb-16 sm:p-6 lg:p-8">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
                  Dashboard
                </h1>
                <p className="mt-1 text-[13px] text-ink-soft">
                  Approve requests, manage daily schedules, and customize your storefront.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
                  <p className="text-[12px] text-ink-muted">Pending approval</p>
                  <p className="font-display tabular-nums-clean mt-1 text-2xl font-semibold text-amber-warm sm:text-3xl">
                    {stats.pendingCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
                  <p className="text-[12px] text-ink-muted">Confirmed</p>
                  <p className="font-display tabular-nums-clean mt-1 text-2xl font-semibold text-ink sm:text-3xl">
                    {stats.confirmedCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
                  <p className="text-[12px] text-ink-muted">Today’s chairs</p>
                  <p className="font-display tabular-nums-clean mt-1 text-2xl font-semibold text-ink sm:text-3xl">
                    {stats.todayCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
                  <p className="text-[12px] text-ink-muted">Booked revenue</p>
                  <p className="font-display tabular-nums-clean mt-1 text-2xl font-semibold text-ok sm:text-3xl">
                    {formatCurrency(stats.revenue)}
                  </p>
                </div>
              </div>

              <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold text-ink">
                    Pending requests
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('bookings')}
                    className="text-[12px] font-medium text-ink-soft hover:text-ink cursor-pointer"
                  >
                    View all →
                  </button>
                </div>

                {pendingBookings.length === 0 ? (
                  <p className="mt-4 text-[13px] text-ink-muted">
                    All caught up — no bookings waiting for approval.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {pendingBookings.map((res) => {
                      const svc = config.services.find((s) => s.id === res.serviceId);
                      const barber = config.barbers.find((b) => b.id === res.assignedBarberId);
                      return (
                        <div
                          key={res.id}
                          className="flex flex-col justify-between gap-4 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-center"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-ink">{res.customerName}</span>
                              <span className="tabular-nums-clean text-[11px] text-ink-muted">
                                {res.code}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[13px] text-ink-soft">
                              {svc?.name ?? 'Service'} with {barber?.name ?? 'Barber'} ·{' '}
                              {formatCurrency(res.totalPrice)}
                            </p>
                            <p className="tabular-nums-clean mt-1 text-[12px] font-medium text-ink">
                              {formatFullDate(res.date)} · {formatTimeDisplay(res.time)}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => onUpdateReservationStatus(res.id, 'confirmed')}
                              className="btn-jelly-dark inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12px] font-medium cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateReservationStatus(
                                  res.id,
                                  'rejected',
                                  'Requested slot unavailable.',
                                )
                              }
                              className="btn-jelly-light inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12px] font-medium text-danger cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* BOOKINGS */}
          {tab === 'bookings' && (
            <div className="space-y-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
                    Bookings
                  </h1>
                  <p className="mt-1 text-[13px] text-ink-soft">
                    Accept, reject, complete, cancel, or remove appointments.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search name, code, phone..."
                    className="h-10 w-full rounded-full border border-line bg-white pl-9 pr-4 text-[13px] focus:border-ink focus:outline-none"
                  />
                </div>
              </div>

              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                {(['all', 'pending', 'confirmed', 'rejected', 'completed', 'cancelled'] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-medium capitalize cursor-pointer ${
                        statusFilter === st ? 'jelly-tab-active' : 'jelly-tab-idle'
                      }`}
                    >
                      {st}
                    </button>
                  ),
                )}
              </div>

              {filteredBookings.length === 0 ? (
                <div className="rounded-2xl border border-line bg-white p-10 text-center text-[13px] text-ink-muted">
                  No bookings match this filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredBookings.map((res) => {
                    const svc = config.services.find((s) => s.id === res.serviceId);
                    const barber = config.barbers.find((b) => b.id === res.assignedBarberId);
                    return (
                      <div
                        key={res.id}
                        className="rounded-2xl border border-line bg-white p-4 sm:p-5"
                      >
                        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-[16px] font-semibold text-ink">
                                {res.customerName}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${STATUS_BADGE[res.status]}`}
                              >
                                {res.status}
                              </span>
                              <span className="tabular-nums-clean text-[11px] text-ink-muted">
                                {res.code}
                              </span>
                            </div>
                            <p className="text-[13px] text-ink-soft">
                              {svc?.name ?? 'Service'} · {barber?.name ?? 'Barber'} ·{' '}
                              <span className="tabular-nums-clean font-medium text-ink">
                                {formatCurrency(res.totalPrice)}
                              </span>{' '}
                              ({formatDuration(res.durationMin)})
                            </p>
                            <p className="tabular-nums-clean text-[12px] text-ink-muted">
                              {formatFullDate(res.date)} at {formatTimeDisplay(res.time)} ·{' '}
                              {res.customerPhone} · {res.customerEmail}
                            </p>
                            {res.notes && (
                              <p className="text-[12px] italic text-ink-soft">“{res.notes}”</p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {res.status === 'pending' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onUpdateReservationStatus(res.id, 'confirmed')}
                                  className="btn-jelly-dark inline-flex h-9 items-center gap-1 rounded-full px-4 text-[12px] font-medium cursor-pointer"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateReservationStatus(
                                      res.id,
                                      'rejected',
                                      'Unavailable at requested time.',
                                    )
                                  }
                                  className="btn-jelly-light inline-flex h-9 items-center gap-1 rounded-full px-4 text-[12px] font-medium text-danger cursor-pointer"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  Reject
                                </button>
                              </>
                            )}
                            {res.status === 'confirmed' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onUpdateReservationStatus(res.id, 'completed')}
                                  className="btn-jelly-light inline-flex h-9 items-center gap-1 rounded-full px-3.5 text-[12px] font-medium cursor-pointer"
                                >
                                  Mark done
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onUpdateReservationStatus(res.id, 'cancelled')}
                                  className="btn-jelly-light inline-flex h-9 items-center gap-1 rounded-full px-3.5 text-[12px] font-medium text-ink-soft cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </>
                            )}
                            {(res.status === 'rejected' || res.status === 'cancelled') && (
                              <button
                                type="button"
                                onClick={() => onUpdateReservationStatus(res.id, 'confirmed')}
                                className="btn-jelly-light inline-flex h-9 items-center rounded-full px-3.5 text-[12px] font-medium cursor-pointer"
                              >
                                Re-approve
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteReservation(res.id)}
                              aria-label="Delete booking"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-muted hover:border-danger hover:bg-danger-soft hover:text-danger cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SCHEDULE & BLOCKS */}
          {tab === 'schedule' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
                  Schedule &amp; availability
                </h1>
                <p className="mt-1 text-[13px] text-ink-soft">
                  Control shop hours, barber off-days, and block specific time slots immediately.
                </p>
              </div>

              {/* Approval Policy */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-display text-[16px] font-semibold text-ink">
                    Booking approval mode
                  </h2>
                  <p className="text-[13px] text-ink-soft">
                    When off, every new booking enters Pending until you click Accept or Reject.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        autoConfirmBookings: !prev.settings.autoConfirmBookings,
                      },
                    }))
                  }
                  className={`rounded-full px-4 py-2 text-[12px] font-semibold cursor-pointer ${
                    config.settings.autoConfirmBookings ? 'jelly-tab-active' : 'jelly-tab-idle'
                  }`}
                >
                  {config.settings.autoConfirmBookings ? 'Auto-confirm ON' : 'Manual approval ON'}
                </button>
              </div>

              {/* Weekly Hours */}
              <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
                <h2 className="font-display text-lg font-semibold text-ink">Weekly shop hours</h2>
                <div className="mt-4 divide-y divide-line">
                  {config.info.hours.map((h) => (
                    <div
                      key={h.day}
                      className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-24 text-[14px] font-medium text-ink">{h.day}</span>
                        <label className="inline-flex items-center gap-1.5 text-[12px] text-ink-soft cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!h.closed}
                            onChange={(e) => {
                              const closed = !e.target.checked;
                              onChangeConfig((prev) => ({
                                ...prev,
                                info: {
                                  ...prev.info,
                                  hours: prev.info.hours.map((item) =>
                                    item.dayIndex !== h.dayIndex
                                      ? item
                                      : {
                                          ...item,
                                          closed,
                                          display: formatHoursDisplay(
                                            item.open,
                                            item.close,
                                            closed,
                                          ),
                                        },
                                  ),
                                },
                              }));
                            }}
                            className="h-3.5 w-3.5 accent-[#111113]"
                          />
                          {h.closed ? 'Closed' : 'Open'}
                        </label>
                      </div>

                      {!h.closed && (
                        <div className="flex flex-wrap items-center gap-2 text-[12px]">
                          <input
                            type="time"
                            value={h.open}
                            onChange={(e) =>
                              onChangeConfig((prev) => ({
                                ...prev,
                                info: {
                                  ...prev.info,
                                  hours: prev.info.hours.map((item) =>
                                    item.dayIndex !== h.dayIndex
                                      ? item
                                      : {
                                          ...item,
                                          open: e.target.value,
                                          display: formatHoursDisplay(
                                            e.target.value,
                                            item.close,
                                            item.closed,
                                          ),
                                        },
                                  ),
                                },
                              }))
                            }
                            className="h-9 rounded-lg border border-line bg-surface px-2.5 text-ink"
                          />
                          <span className="text-ink-muted">to</span>
                          <input
                            type="time"
                            value={h.close}
                            onChange={(e) =>
                              onChangeConfig((prev) => ({
                                ...prev,
                                info: {
                                  ...prev.info,
                                  hours: prev.info.hours.map((item) =>
                                    item.dayIndex !== h.dayIndex
                                      ? item
                                      : {
                                          ...item,
                                          close: e.target.value,
                                          display: formatHoursDisplay(
                                            item.open,
                                            e.target.value,
                                            item.closed,
                                          ),
                                        },
                                  ),
                                },
                              }))
                            }
                            className="h-9 rounded-lg border border-line bg-surface px-2.5 text-ink"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Barber Off-Days */}
              <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
                <h2 className="font-display text-lg font-semibold text-ink">
                  Barber regular off-days
                </h2>
                <div className="mt-4 space-y-4">
                  {config.barbers.map((b) => (
                    <div
                      key={b.id}
                      className="flex flex-col gap-2.5 border-b border-line pb-4 last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <span className="text-[14px] font-medium text-ink">{b.name}</span>
                      <div className="flex flex-wrap gap-1.5">
                        {DAYS_SHORT.map((label, idx) => {
                          const isOff = b.offDays.includes(idx);
                          return (
                            <button
                              key={label}
                              type="button"
                              onClick={() => toggleBarberOffDay(b.id, idx)}
                              className={`h-8 w-11 rounded-full text-[11px] font-medium cursor-pointer ${
                                isOff
                                  ? 'bg-danger-soft text-danger border border-danger/30'
                                  : 'bg-surface text-ink-soft border border-line'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Block Specific Date / Time */}
              <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
                <h2 className="font-display text-lg font-semibold text-ink">
                  Block dates or time slots
                </h2>
                <form
                  onSubmit={handleAddBlock}
                  className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
                >
                  <select
                    value={blockBarberId}
                    onChange={(e) => setBlockBarberId(e.target.value)}
                    className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
                  >
                    <option value="all">Entire shop</option>
                    {config.barbers.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={blockDate}
                    onChange={(e) => setBlockDate(e.target.value)}
                    className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
                  />
                  <select
                    value={blockTime}
                    onChange={(e) => setBlockTime(e.target.value)}
                    className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
                  >
                    <option value="all">Full day</option>
                    {ALL_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {formatTimeDisplay(slot)}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    placeholder="Reason (e.g. Lunch)"
                    className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
                  />
                  <button
                    type="submit"
                    className="btn-jelly-dark h-10 rounded-full text-[12px] font-medium cursor-pointer"
                  >
                    Block slot
                  </button>
                </form>

                {config.blockedSlots.length > 0 && (
                  <ul className="mt-5 divide-y divide-line border-t border-line">
                    {config.blockedSlots.map((blk) => {
                      const target =
                        blk.barberId === 'all'
                          ? 'Entire shop'
                          : config.barbers.find((b) => b.id === blk.barberId)?.name ?? 'Barber';
                      return (
                        <li
                          key={blk.id}
                          className="flex items-center justify-between gap-3 py-3 text-[13px]"
                        >
                          <div>
                            <p className="font-medium text-ink">
                              {target} · {formatFullDate(blk.date)} ·{' '}
                              {blk.time === 'all' ? 'Full day' : formatTimeDisplay(blk.time)}
                            </p>
                            <p className="text-[12px] text-ink-muted">{blk.reason}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onChangeConfig((prev) => ({
                                ...prev,
                                blockedSlots: prev.blockedSlots.filter((x) => x.id !== blk.id),
                              }))
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink-muted hover:text-danger cursor-pointer"
                            aria-label="Remove block"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* SERVICES CRUD */}
          {tab === 'services' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
                    Services &amp; add-ons
                  </h1>
                  <p className="mt-1 text-[13px] text-ink-soft">
                    Add, edit, or delete services and prices shown on the live site.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingService({
                        id: '',
                        name: '',
                        category: 'Haircuts',
                        durationMin: 45,
                        price: 65,
                        description: '',
                        includes: ['Consultation', 'Rinse & finish'],
                      })
                    }
                    className="btn-jelly-dark inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12px] font-medium cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add service
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingAddon({
                        id: '',
                        name: '',
                        durationMin: 15,
                        price: 20,
                        description: '',
                      })
                    }
                    className="btn-jelly-light inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12px] font-medium cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add add-on
                  </button>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {config.services.map((svc) => (
                  <div
                    key={svc.id}
                    className="flex flex-col justify-between rounded-2xl border border-line bg-white p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-display text-[16px] font-semibold text-ink">
                            {svc.name}
                          </h3>
                          <p className="text-[12px] text-ink-muted">
                            {svc.category} · {formatDuration(svc.durationMin)}
                          </p>
                        </div>
                        <span className="font-display tabular-nums-clean text-lg font-semibold text-ink">
                          {formatCurrency(svc.price)}
                        </span>
                      </div>
                      <p className="mt-2 text-[13px] text-ink-soft">{svc.description}</p>
                    </div>
                    <div className="mt-4 flex gap-2 border-t border-line pt-3">
                      <button
                        type="button"
                        onClick={() => setEditingService({ ...svc, includes: [...svc.includes] })}
                        className="btn-jelly-light h-8 rounded-full px-3.5 text-[12px] font-medium cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            services: prev.services.filter((s) => s.id !== svc.id),
                          }))
                        }
                        className="inline-flex h-8 items-center gap-1 rounded-full px-3 text-[12px] text-ink-muted hover:bg-danger-soft hover:text-danger cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <h2 className="font-display text-lg font-semibold text-ink">Add-ons</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {config.addons.map((addon) => (
                    <div
                      key={addon.id}
                      className="flex flex-col justify-between rounded-2xl border border-line bg-white p-4"
                    >
                      <div>
                        <p className="font-medium text-ink">{addon.name}</p>
                        <p className="tabular-nums-clean mt-0.5 text-[12px] text-ink-muted">
                          +{formatCurrency(addon.price)} · {addon.durationMin}m
                        </p>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingAddon({ ...addon })}
                          className="text-[12px] font-medium text-ink underline cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeConfig((prev) => ({
                              ...prev,
                              addons: prev.addons.filter((a) => a.id !== addon.id),
                            }))
                          }
                          className="text-[12px] text-ink-muted hover:text-danger cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* BARBERS CRUD */}
          {tab === 'barbers' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
                    Barbers
                  </h1>
                  <p className="mt-1 text-[13px] text-ink-soft">
                    Manage your team profiles, specialties, and availability.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditingBarber({
                      id: '',
                      name: '',
                      role: 'Barber',
                      experienceYears: 5,
                      specialty: 'Cuts & fades',
                      tags: ['Haircuts', 'Fades'],
                      bio: '',
                      image: '/images/light-barber-marcus.jpg',
                      rating: 5.0,
                      reviewsCount: 0,
                      offDays: [0],
                      nextSlot: 'Tomorrow, 10:00 AM',
                      instagram: '@barber.nyc',
                    })
                  }
                  className="btn-jelly-dark inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12px] font-medium cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add barber
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {config.barbers.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white"
                  >
                    <img
                      src={b.image}
                      alt={b.name}
                      className="aspect-[3/4] w-full object-cover object-top"
                    />
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <h3 className="font-display text-[16px] font-semibold text-ink">
                          {b.name}
                        </h3>
                        <p className="text-[12px] text-amber-warm">{b.specialty}</p>
                        <p className="mt-1 text-[12px] text-ink-muted">
                          Next: {b.nextSlot}
                        </p>
                      </div>
                      <div className="mt-4 flex gap-2 border-t border-line pt-3">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingBarber({ ...b, tags: [...b.tags], offDays: [...b.offDays] })
                          }
                          className="btn-jelly-light h-8 rounded-full px-3.5 text-[12px] font-medium cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeConfig((prev) => ({
                              ...prev,
                              barbers: prev.barbers.filter((x) => x.id !== b.id),
                            }))
                          }
                          className="h-8 rounded-full px-3 text-[12px] text-ink-muted hover:bg-danger-soft hover:text-danger cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {tab === 'settings' && (
            <div className="max-w-2xl space-y-6">
              <div>
                <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
                  Studio settings
                </h1>
                <p className="mt-1 text-[13px] text-ink-soft">
                  Customize brand identity, contact details, and backup data.
                </p>
              </div>

              <div className="space-y-4 rounded-2xl border border-line bg-white p-5 sm:p-6">
                {(
                  [
                    ['name', 'Brand name'],
                    ['address', 'Street address'],
                    ['city', 'City / ZIP'],
                    ['phone', 'Phone'],
                    ['email', 'Email'],
                    ['instagram', 'Instagram handle'],
                    ['subway', 'Transit directions'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-1 block text-[12px] font-medium text-ink">{label}</label>
                    <input
                      type="text"
                      value={config.info[key]}
                      onChange={(e) =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          info: { ...prev.info, [key]: e.target.value },
                        }))
                      }
                      className="h-10 w-full rounded-xl border border-line bg-surface px-3.5 text-[13px] focus:border-ink focus:outline-none"
                    />
                  </div>
                ))}

                <div>
                  <label className="mb-1 block text-[12px] font-medium text-ink">
                    Cancellation policy notice
                  </label>
                  <input
                    type="text"
                    value={config.settings.slotNotice}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        settings: { ...prev.settings, slotNotice: e.target.value },
                      }))
                    }
                    className="h-10 w-full rounded-xl border border-line bg-surface px-3.5 text-[13px] focus:border-ink focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleExportJSON}
                  className="btn-jelly-light inline-flex h-10 items-center gap-2 rounded-full px-5 text-[13px] font-medium cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  Export JSON backup
                </button>
                <button
                  type="button"
                  onClick={onResetDefaults}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-danger/30 bg-danger-soft px-5 text-[13px] font-medium text-danger cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset to defaults
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* WALK-IN MODAL */}
      {walkInOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setWalkInOpen(false)}
        >
          <form
            onSubmit={handleCreateWalkIn}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-t-3xl bg-white p-6 sm:rounded-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Add walk-in / phone booking</h3>
              <button type="button" onClick={() => setWalkInOpen(false)} className="cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              required
              placeholder="Client name"
              value={walkInName}
              onChange={(e) => setWalkInName(e.target.value)}
              className="h-10 w-full rounded-xl border border-line bg-surface px-3.5 text-[13px]"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                placeholder="Phone"
                value={walkInPhone}
                onChange={(e) => setWalkInPhone(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
              />
              <input
                type="email"
                placeholder="Email (optional)"
                value={walkInEmail}
                onChange={(e) => setWalkInEmail(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={walkInServiceId}
                onChange={(e) => setWalkInServiceId(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
              >
                {config.services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (${s.price})
                  </option>
                ))}
              </select>
              <select
                value={walkInBarberId}
                onChange={(e) => setWalkInBarberId(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
              >
                {config.barbers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                value={walkInDate}
                onChange={(e) => setWalkInDate(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
              />
              <select
                value={walkInTime}
                onChange={(e) => setWalkInTime(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
              >
                {ALL_SLOTS.map((s) => (
                  <option key={s} value={s}>
                    {formatTimeDisplay(s)}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="btn-jelly-dark h-11 w-full rounded-full text-[13px] font-medium cursor-pointer"
            >
              Confirm walk-in
            </button>
          </form>
        </div>
      )}

      {/* SERVICE EDIT MODAL */}
      {editingService && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setEditingService(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              if (!editingService.name.trim()) return;
              const nextItem: ServiceItem = {
                ...editingService,
                id: editingService.id || `svc-${crypto.randomUUID().slice(0, 6)}`,
              };
              onChangeConfig((prev) => ({
                ...prev,
                services: prev.services.some((s) => s.id === nextItem.id)
                  ? prev.services.map((s) => (s.id === nextItem.id ? nextItem : s))
                  : [...prev.services, nextItem],
              }));
              setEditingService(null);
            }}
            className="max-h-[90vh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl bg-white p-6 sm:rounded-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">
                {editingService.id ? 'Edit service' : 'New service'}
              </h3>
              <button type="button" onClick={() => setEditingService(null)} className="cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              required
              placeholder="Service name"
              value={editingService.name}
              onChange={(e) => setEditingService({ ...editingService, name: e.target.value })}
              className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-[13px]"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={editingService.category}
                onChange={(e) =>
                  setEditingService({
                    ...editingService,
                    category: e.target.value as ServiceCategory,
                  })
                }
                className="h-10 rounded-xl border border-line bg-surface px-2 text-[12px]"
              >
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                value={editingService.price}
                onChange={(e) =>
                  setEditingService({ ...editingService, price: Number(e.target.value) })
                }
                placeholder="Price"
                className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
              />
              <input
                type="number"
                min={5}
                step={5}
                value={editingService.durationMin}
                onChange={(e) =>
                  setEditingService({ ...editingService, durationMin: Number(e.target.value) })
                }
                placeholder="Min"
                className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Description"
              value={editingService.description}
              onChange={(e) =>
                setEditingService({ ...editingService, description: e.target.value })
              }
              className="w-full rounded-xl border border-line bg-surface p-3 text-[13px]"
            />
            <button
              type="submit"
              className="btn-jelly-dark h-11 w-full rounded-full text-[13px] font-medium cursor-pointer"
            >
              Save service
            </button>
          </form>
        </div>
      )}

      {/* ADDON EDIT MODAL */}
      {editingAddon && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setEditingAddon(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              if (!editingAddon.name.trim()) return;
              const nextAddon: AddonItem = {
                ...editingAddon,
                id: editingAddon.id || `add-${crypto.randomUUID().slice(0, 6)}`,
              };
              onChangeConfig((prev) => ({
                ...prev,
                addons: prev.addons.some((a) => a.id === nextAddon.id)
                  ? prev.addons.map((a) => (a.id === nextAddon.id ? nextAddon : a))
                  : [...prev.addons, nextAddon],
              }));
              setEditingAddon(null);
            }}
            className="w-full max-w-sm space-y-3 rounded-t-3xl bg-white p-6 sm:rounded-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">
                {editingAddon.id ? 'Edit add-on' : 'New add-on'}
              </h3>
              <button type="button" onClick={() => setEditingAddon(null)} className="cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              required
              placeholder="Add-on name"
              value={editingAddon.name}
              onChange={(e) => setEditingAddon({ ...editingAddon, name: e.target.value })}
              className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-[13px]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={editingAddon.price}
                onChange={(e) =>
                  setEditingAddon({ ...editingAddon, price: Number(e.target.value) })
                }
                placeholder="Price ($)"
                className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
              />
              <input
                type="number"
                min={5}
                step={5}
                value={editingAddon.durationMin}
                onChange={(e) =>
                  setEditingAddon({ ...editingAddon, durationMin: Number(e.target.value) })
                }
                placeholder="Minutes"
                className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
              />
            </div>
            <button
              type="submit"
              className="btn-jelly-dark h-11 w-full rounded-full text-[13px] font-medium cursor-pointer"
            >
              Save add-on
            </button>
          </form>
        </div>
      )}

      {/* BARBER EDIT MODAL */}
      {editingBarber && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setEditingBarber(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              if (!editingBarber.name.trim()) return;
              const nextBarber: Barber = {
                ...editingBarber,
                id: editingBarber.id || `brb-${crypto.randomUUID().slice(0, 6)}`,
              };
              onChangeConfig((prev) => ({
                ...prev,
                barbers: prev.barbers.some((b) => b.id === nextBarber.id)
                  ? prev.barbers.map((b) => (b.id === nextBarber.id ? nextBarber : b))
                  : [...prev.barbers, nextBarber],
              }));
              setEditingBarber(null);
            }}
            className="max-h-[90vh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl bg-white p-6 sm:rounded-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">
                {editingBarber.id ? 'Edit barber' : 'Add barber'}
              </h3>
              <button type="button" onClick={() => setEditingBarber(null)} className="cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Name"
                value={editingBarber.name}
                onChange={(e) => setEditingBarber({ ...editingBarber, name: e.target.value })}
                className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
              />
              <input
                placeholder="Role"
                value={editingBarber.role}
                onChange={(e) => setEditingBarber({ ...editingBarber, role: e.target.value })}
                className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="Specialty"
                value={editingBarber.specialty}
                onChange={(e) =>
                  setEditingBarber({ ...editingBarber, specialty: e.target.value })
                }
                className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
              />
              <input
                placeholder="Next slot label"
                value={editingBarber.nextSlot}
                onChange={(e) => setEditingBarber({ ...editingBarber, nextSlot: e.target.value })}
                className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Short bio"
              value={editingBarber.bio}
              onChange={(e) => setEditingBarber({ ...editingBarber, bio: e.target.value })}
              className="w-full rounded-xl border border-line bg-surface p-3 text-[13px]"
            />
            <button
              type="submit"
              className="btn-jelly-dark h-11 w-full rounded-full text-[13px] font-medium cursor-pointer"
            >
              Save barber
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
