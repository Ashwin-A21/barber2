import type {
  AddonItem,
  Barber,
  DrinkPreference,
  LookbookItem,
  ReviewItem,
  ServiceItem,
} from '../types';

export const STUDIO_INFO = {
  name: 'barber',
  tagline: 'Modern Barber Studio',
  address: '418 Mercer Street, Floor 2',
  city: 'New York, NY 10012',
  phone: '(212) 555-0194',
  email: 'hello@barber.nyc',
  instagram: '@barber.nyc',
  rating: 4.9,
  reviewCount: 428,
  subway: 'Prince St (R/W) · Broadway–Lafayette (B/D/F/M)',
  hours: [
    { day: 'Monday', open: '10:00', close: '20:00', display: '10:00 AM – 8:00 PM', dayIndex: 1 },
    { day: 'Tuesday', open: '10:00', close: '21:00', display: '10:00 AM – 9:00 PM', dayIndex: 2 },
    { day: 'Wednesday', open: '10:00', close: '21:00', display: '10:00 AM – 9:00 PM', dayIndex: 3 },
    { day: 'Thursday', open: '10:00', close: '21:00', display: '10:00 AM – 9:00 PM', dayIndex: 4 },
    { day: 'Friday', open: '09:00', close: '21:00', display: '9:00 AM – 9:00 PM', dayIndex: 5 },
    { day: 'Saturday', open: '09:00', close: '19:00', display: '9:00 AM – 7:00 PM', dayIndex: 6 },
    { day: 'Sunday', open: '10:00', close: '18:00', display: '10:00 AM – 6:00 PM', dayIndex: 0 },
  ],
};

export const SERVICES: ServiceItem[] = [
  {
    id: 'signature-cut',
    name: 'Haircut',
    category: 'Haircuts',
    durationMin: 45,
    price: 600,
    popular: true,
    description:
      'Consultation, scissor and clipper work, hot-lather neck shave, wash, and simple dry style.',
    includes: ['Short consultation', 'Scissor or taper cut', 'Straight-razor neck clean-up', 'Rinse & matte finish'],
  },
  {
    id: 'skin-fade',
    name: 'Skin Fade',
    category: 'Haircuts',
    durationMin: 45,
    price: 700,
    popular: true,
    description:
      'Foil zero blend into tapered sides and crown, finished with a clean hairline detail.',
    includes: ['Zero foil fade', 'Textured scissor top', 'Razor perimeter line-up', 'Cold towel finish'],
  },
  {
    id: 'scissor-restructure',
    name: 'Long Hair / Restyle',
    category: 'Haircuts',
    durationMin: 60,
    price: 900,
    description:
      'Extra time for shoulder-length cuts, grow-outs, or switching to a completely new shape.',
    includes: ['Full 60-minute slot', 'Wash & condition', 'Wet and dry layering', 'Everyday styling notes'],
  },
  {
    id: 'architectural-buzz',
    name: 'Buzz Cut',
    category: 'Haircuts',
    durationMin: 30,
    price: 350,
    description:
      'Single guard or light temple taper with crisp edges around the ears and neckline.',
    includes: ['Custom guard length', 'Light temple taper', 'Neck & edge shave', 'Soothing scalp lotion'],
  },
  {
    id: 'beard-sculpt',
    name: 'Beard Trim',
    category: 'Beard & Shave',
    durationMin: 30,
    price: 350,
    popular: true,
    description:
      'Scissor shaping, cheek and neck straight-razor lines, hot towel, and beard oil.',
    includes: ['Length & symmetry trim', 'Razor cheek & neck line', 'Hot eucalyptus towel', 'Light beard oil'],
  },
  {
    id: 'hot-towel-shave',
    name: 'Hot-Towel Shave',
    category: 'Beard & Shave',
    durationMin: 45,
    price: 500,
    description:
      'Close two-pass straight-razor shave with warm towels, sandalwood lather, and cooling balm.',
    includes: ['Pre-shave oil', 'Warm linen towels', 'Two-pass razor shave', 'Alum & calming balm'],
  },
  {
    id: 'charcoal-ritual',
    name: 'Express Facial',
    category: 'Rituals',
    durationMin: 35,
    price: 750,
    description:
      'Steam cleanse, clay mask, light extraction, and daily SPF moisturizer.',
    includes: ['Warm steam cleanse', 'Charcoal clay mask', 'Quick facial massage', 'Hydrating SPF finish'],
  },
  {
    id: 'scalp-therapy',
    name: 'Wash & Scalp Massage',
    category: 'Rituals',
    durationMin: 30,
    price: 450,
    description:
      'Deep cleansing wash, steam towel wrap, and ten-minute neck and scalp massage.',
    includes: ['Deep rosemary wash', 'Warm towel wrap', 'Scalp & neck massage', 'Towel dry & tonic'],
  },
  {
    id: 'executive-duo',
    name: 'Cut + Beard Trim',
    category: 'Packages',
    durationMin: 75,
    price: 850,
    popular: true,
    description:
      'Our standard haircut or fade paired with a full beard trim. Saves ₹100.',
    includes: ['Haircut or skin fade', 'Full beard trim & lines', 'Hot towel finish', 'Saves ₹100 vs separate'],
  },
  {
    id: 'kova-full-ritual',
    name: 'Cut + Hot-Towel Shave',
    category: 'Packages',
    durationMin: 90,
    price: 1000,
    description:
      'Haircut paired with a full straight-razor hot-towel shave and express steam cleanse.',
    includes: ['Haircut or fade', 'Full hot-towel shave', 'Express steam refresh', 'Saves ₹100 vs separate'],
  },
];

export const ADDONS: AddonItem[] = [
  {
    id: 'hot-towel-massage',
    name: 'Scalp Massage',
    durationMin: 15,
    price: 250,
    description: 'Warm towel wrap and extra time at the wash sink.',
  },
  {
    id: 'express-facial',
    name: 'Clay Mask',
    durationMin: 15,
    price: 300,
    description: 'Quick clarifying mask with steam towel removal.',
  },
  {
    id: 'gray-blending',
    name: 'Gray Blending',
    durationMin: 15,
    price: 350,
    description: 'Natural ammonia-free tint that softens high contrast.',
  },
  {
    id: 'precision-wax',
    name: 'Brow, Ear & Nose Wax',
    durationMin: 10,
    price: 200,
    description: 'Fast hard-wax tidy up.',
  },
];

export const BARBERS: Barber[] = [
  {
    id: 'marcus',
    name: 'Marcus Vance',
    role: 'Owner / Barber',
    experienceYears: 14,
    specialty: 'Scissor cuts & shaves',
    tags: ['Tapers', 'Shaves', 'Beards'],
    bio: 'Started cutting in Brooklyn before training in London. Focuses on classic tapers that hold their shape for weeks.',
    image: '/images/light-barber-marcus.jpg',
    rating: 5.0,
    reviewsCount: 164,
    offDays: [0],
    nextSlot: 'Today, 5:15 PM',
    instagram: '@marcus.barber',
  },
  {
    id: 'kenji',
    name: 'Kenji Takahashi',
    role: 'Senior Barber',
    experienceYears: 11,
    specialty: 'Dry cuts & longer hair',
    tags: ['Long hair', 'Texture', 'Grow-outs'],
    bio: 'Previously worked in Omotesando, Tokyo. Cuts dry so your hair sits naturally without heavy styling products.',
    image: '/images/barber-kenji.jpg',
    rating: 4.9,
    reviewsCount: 118,
    offDays: [1],
    nextSlot: 'Today, 6:00 PM',
    instagram: '@kenji.cuts',
  },
  {
    id: 'mateo',
    name: 'Mateo Cruz',
    role: 'Barber',
    experienceYears: 9,
    specialty: 'Skin fades & crops',
    tags: ['Skin fades', 'Crops', 'Line-ups'],
    bio: 'Known for clean zero blends, textured crops, and sharp edges that stay tidy well past week two.',
    image: '/images/barber-mateo.jpg',
    rating: 4.9,
    reviewsCount: 92,
    offDays: [2],
    nextSlot: 'Today, 4:30 PM',
    instagram: '@mateo.fade',
  },
  {
    id: 'devon',
    name: 'Devon Brooks',
    role: 'Barber',
    experienceYears: 7,
    specialty: 'Low fades & buzz cuts',
    tags: ['Low fades', 'Buzz cuts', 'Beard trims'],
    bio: 'Clean low tapers, simple buzz cuts, and balanced beard work with straightforward maintenance advice.',
    image: '/images/barber-devon.jpg',
    rating: 4.9,
    reviewsCount: 54,
    offDays: [3],
    nextSlot: 'Tomorrow, 11:00 AM',
    instagram: '@devon.barber',
  },
];

export const LOOKBOOK: LookbookItem[] = [
  {
    id: 'look-01',
    title: 'Textured Crop & Skin Fade',
    category: 'Fade',
    image: '/images/look-fade.jpg',
    barberId: 'mateo',
    serviceId: 'skin-fade',
    notes: 'Foil zero fade around the sides into a short point-cut top styled dry with light matte clay.',
    finishProduct: 'Matte Clay',
  },
  {
    id: 'look-02',
    title: 'Scissor Taper',
    category: 'Scissor',
    image: '/images/look-taper.jpg',
    barberId: 'kenji',
    serviceId: 'scissor-restructure',
    notes: 'All-scissor medium cut shaped cleanly behind the ears for easy natural movement.',
    finishProduct: 'Light Cream',
  },
  {
    id: 'look-03',
    title: 'Short Beard Trim',
    category: 'Beard',
    image: '/images/look-beard.jpg',
    barberId: 'marcus',
    serviceId: 'beard-sculpt',
    notes: 'Balanced jaw length with clean cheek and neckline work done with a straight razor.',
    finishProduct: 'Unscented Beard Oil',
  },
  {
    id: 'look-04',
    title: 'Buzz Cut & Taper',
    category: 'Architectural',
    image: '/images/look-buzz.jpg',
    barberId: 'devon',
    serviceId: 'architectural-buzz',
    notes: 'Even #2 top faded smoothly into the temples with a crisp natural hairline.',
    finishProduct: 'Scalp Lotion',
  },
];

export const REVIEWS: ReviewItem[] = [
  {
    id: 'r1',
    author: 'Daniel Park',
    role: 'SoHo',
    service: 'Haircut',
    barberName: 'Marcus Vance',
    rating: 5,
    date: 'Nov 2026',
    quote:
      'Quiet room, runs on time, no small talk unless you want it. Marcus gave me the cleanest taper I have had in New York.',
  },
  {
    id: 'r2',
    author: 'Tomasz Kowalski',
    role: 'Tribeca',
    service: 'Long Hair / Restyle',
    barberName: 'Kenji Takahashi',
    rating: 5,
    date: 'Oct 2026',
    quote:
      'Kenji listens carefully and cuts for how your hair actually grows. Looks just as good five weeks later as it did leaving the chair.',
  },
  {
    id: 'r3',
    author: 'Andre Morales',
    role: 'West Village',
    service: 'Cut + Beard Trim',
    barberName: 'Mateo Cruz',
    rating: 5,
    date: 'Dec 2026',
    quote:
      'Booking takes thirty seconds. Walked in, got an espresso, sat down right at 6:15, and walked out with a sharp fade.',
  },
];

export const DRINK_PREFERENCES: DrinkPreference[] = [
  { id: 'espresso', label: 'Espresso' },
  { id: 'sparkling', label: 'Sparkling water' },
  { id: 'coldbrew', label: 'Cold brew' },
  { id: 'water', label: 'Still water' },
  { id: 'none', label: 'Nothing' },
];

export const TIME_SLOTS: { period: 'Morning' | 'Afternoon' | 'Evening'; slots: string[] }[] = [
  { period: 'Morning', slots: ['09:30', '10:00', '10:45', '11:30'] },
  { period: 'Afternoon', slots: ['12:30', '13:15', '14:00', '14:45', '15:30', '16:15', '17:00'] },
  { period: 'Evening', slots: ['17:45', '18:30', '19:15', '20:00'] },
];

export const BASE_BUSY_SLOTS: Record<string, Record<string, string[]>> = {
  marcus: { default: ['10:00', '13:15', '16:15'] },
  kenji: { default: ['11:30', '14:45', '17:45'] },
  mateo: { default: ['09:30', '12:30', '15:30', '19:15'] },
  devon: { default: ['10:45', '14:00', '18:30'] },
};
