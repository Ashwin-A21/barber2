export type ServiceCategory = 'Haircuts' | 'Beard & Shave' | 'Rituals' | 'Packages';

export interface ServiceItem {
  id: string;
  name: string;
  category: ServiceCategory;
  durationMin: number;
  price: number;
  description: string;
  popular?: boolean;
  includes: string[];
}

export interface AddonItem {
  id: string;
  name: string;
  durationMin: number;
  price: number;
  description: string;
}

export interface Barber {
  id: string;
  name: string;
  role: string;
  experienceYears: number;
  specialty: string;
  tags: string[];
  bio: string;
  image: string;
  rating: number;
  reviewsCount: number;
  offDays: number[]; // 0=Sun, 1=Mon...
  nextSlot: string;
  instagram: string;
}

export interface LookbookItem {
  id: string;
  title: string;
  category: 'Fade' | 'Scissor' | 'Beard' | 'Architectural';
  image: string;
  barberId: string;
  serviceId: string;
  notes: string;
  finishProduct: string;
}

export interface ReviewItem {
  id: string;
  author: string;
  role: string;
  service: string;
  barberName: string;
  rating: number;
  date: string;
  quote: string;
}

export interface DrinkPreference {
  id: string;
  label: string;
}

export interface StudioHour {
  day: string;
  open: string;
  close: string;
  display: string;
  dayIndex: number;
  closed?: boolean;
}

export interface StudioInfo {
  name: string;
  tagline: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  instagram: string;
  rating: number;
  reviewCount: number;
  subway: string;
  heroHeadline?: string;
  heroSubheadline?: string;
  hours: StudioHour[];
}

export interface BlockedSlot {
  id: string;
  barberId: string; // 'all' or barber.id
  date: string; // YYYY-MM-DD
  time: string; // 'all' (full day) or '14:00'
  reason: string;
}

export interface StudioSettings {
  autoConfirmBookings: boolean;
  cancellationHours: number;
  slotNotice: string;
}

export interface StudioConfig {
  info: StudioInfo;
  services: ServiceItem[];
  addons: AddonItem[];
  barbers: Barber[];
  lookbook: LookbookItem[];
  reviews: ReviewItem[];
  blockedSlots: BlockedSlot[];
  settings: StudioSettings;
}

export type ReservationStatus =
  | 'pending'
  | 'confirmed'
  | 'rejected'
  | 'completed'
  | 'cancelled';

export interface Reservation {
  id: string;
  code: string;
  serviceId: string;
  addonIds: string[];
  barberId: string; // 'any' or barber.id
  assignedBarberId: string;
  date: string; // YYYY-MM-DD
  time: string; // e.g., "14:30"
  durationMin: number;
  totalPrice: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  drink: string;
  notes: string;
  adminNote?: string;
  smsReminder: boolean;
  emailReminder: boolean;
  status: ReservationStatus;
  createdAt: string;
}

export interface BookingDraft {
  serviceId: string | null;
  addonIds: string[];
  barberId: string; // 'any' or barber.id
  date: string;
  time: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  drink: string;
  notes: string;
  smsReminder: boolean;
  emailReminder: boolean;
  rescheduleId?: string;
}
