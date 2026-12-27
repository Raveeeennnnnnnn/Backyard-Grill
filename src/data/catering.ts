export type CateringPackageId = 'classic' | 'select' | 'prime' | 'breakfast';

export interface CateringPaxTier {
  pax: number;
  totalPrice: number;
}

export interface CateringStation {
  title: string;
  selectionRule?: string;
  items: string[];
  accompaniment?: string;
}

export interface BreakfastSpread {
  id: 'sunrise-feast' | 'morning-table';
  code: string;
  name: string;
  tagline: string;
  stations: CateringStation[];
}

export interface CateringPackage {
  id: CateringPackageId;
  code: string;
  name: string;
  shortLabel: string;
  tagline: string;
  highlight?: string;
  preferOutdoor?: boolean;
  tiers: CateringPaxTier[];
  stations: CateringStation[];
  breakfastSpreads?: BreakfastSpread[];
  inclusions: string[];
}

export interface CateringSetupPhoto {
  src: string;
  alt: string;
  caption: string;
  objectPosition?: string;
}

export interface CateringReservationPrefill {
  packageName: string;
  pax: number;
  totalPriceFormatted: string;
  preferOutdoor?: boolean;
  nonce: number;
}

export const CATERING_BROCHURE_PDF = '/assets/aistudio/Backyard_Grill_Catering_2_83dda2f1.pdf';

export const CATERING_CONTACT = {
  address: 'Astoria Heights Subdivision, Brgy. Abang, Lucban, Quezon',
  phoneDisplay: '0920 797 5069',
  phoneHref: 'tel:+639207975069',
  email: 'ourbackyardgrill@yahoo.com',
} as const;

export const CATERING_SETUP_PHOTOS: CateringSetupPhoto[] = [
  {
    src: '/images/catering/banahaw-lawn.jpg',
    alt: 'Backyard Grill outdoor catering banquet overlooking Mount Banahaw with curved white buffet counters and rustic timber tables',
    caption: 'Outdoor lawn banquet with live grill station · Lucban, Quezon',
    objectPosition: 'object-[50%_58%]',
  },
  {
    src: '/images/catering/pavilion-buffet.jpg',
    alt: 'Covered timber pavilion buffet setup featuring brass warming lamps, chafing dishes, and folded linen table settings',
    caption: 'Styled pavilion buffet with brass heat lamps & full table setting',
    objectPosition: 'object-[50%_68%]',
  },
  {
    src: '/images/catering/garden-setup.jpg',
    alt: 'Curved white catering counters set along a green garden pond with beverage dispensers and table florals',
    caption: 'Full-service buffet counters prepared for milestone gatherings',
    objectPosition: 'object-[50%_64%]',
  },
  {
    src: '/images/catering/pavilion-long-table.jpg',
    alt: 'Long rustic timber table inside the open-air garden pavilion dressed with burlap runner, gold chargers, folded napkins, and hanging begonias',
    caption: 'Rustic timber banquet table with burlap runners & garden florals',
    objectPosition: 'object-[50%_56%]',
  },
  {
    src: '/images/catering/banquet-glassware.jpg',
    alt: 'Polished wine glasses, textured crystal tumblers, folded beige napkins, and gold charger plates arranged along a wooden banquet table beside the buffet counter',
    caption: 'Polished wine glasses, crystal tumblers & gold-rimmed place settings',
    objectPosition: 'object-[50%_54%]',
  },
  {
    src: '/images/catering/garden-dining-table.jpg',
    alt: 'Al fresco wooden table with woven dark rattan chairs, stemmed glassware, and floral centerpieces surrounded by lush garden greenery',
    caption: 'Al fresco rattan-seated dining table dressed for private receptions',
    objectPosition: 'object-[50%_55%]',
  },
];

export const CATERING_PACKAGES: CateringPackage[] = [
  {
    id: 'classic',
    code: 'Package A',
    name: 'Backyard Classic',
    shortLabel: 'Classic · A',
    tagline: 'Signature smoky favorites, comfort pastas, and carved baby back ribs for intimate and mid-size celebrations.',
    tiers: [
      {pax: 25, totalPrice: 24875},
      {pax: 35, totalPrice: 33250},
      {pax: 55, totalPrice: 47750},
      {pax: 75, totalPrice: 71250},
      {pax: 100, totalPrice: 95000},
    ],
    stations: [
      {
        title: 'Salad Station',
        selectionRule: 'Choice of 1',
        items: ['Chicken Caesar Salad', 'Garden Salad'],
      },
      {
        title: 'Pasta Station',
        selectionRule: 'Choice of 1',
        items: ['Penne Arrabiata', 'Chicken Pesto', 'Carbonara'],
      },
      {
        title: 'Chicken Wings',
        selectionRule: 'Choice of 1',
        items: [
          'Asian Wings',
          'Buffalo Wings',
          'Garlic Parmesan Wings',
          'Sweet and Spicy Wings',
        ],
        accompaniment: 'Served with Creamy Garlic Aioli',
      },
      {
        title: 'Main Entree',
        selectionRule: 'Choice of 1',
        items: ['Beef Caldereta', 'Lechon Kawali Kare-Kare', 'Grilled Sausage'],
      },
      {
        title: 'Grill Station',
        selectionRule: 'Choice of 1',
        items: ['Chicken Kebab', 'Beef Kebab'],
        accompaniment:
          'Served with Garlic Aioli, Spicy Ranch Dressing, Naan Bread, and Pico de Gallo',
      },
      {
        title: 'Carving Station',
        selectionRule: 'Included centerpiece',
        items: ['Signature Baby Back Ribs'],
        accompaniment: 'Served with Mashed Potato, Corn on a Cob, Vegetable Medley, Coleslaw',
      },
      {
        title: 'Rice & Drinks',
        selectionRule: 'All included',
        items: ['Plain Rice', 'Farm House Blend'],
      },
    ],
    inclusions: [
      'Elegantly styled premium buffet setup',
      'Professional, uniformed, and well-groomed service staff',
      'Purified drinking water',
      'High-quality electric warmers to maintain optimal food temperature',
      'Chilled display with ice tanks for cold selections',
      'Ambient heat lamps for enhanced food presentation',
      'Complete set of glassware, dinnerware and polished cutlery',
    ],
  },
  {
    id: 'select',
    code: 'Package B',
    name: 'Backyard Select',
    shortLabel: 'Select · B',
    tagline: 'Expanded gourmet pastas, baked salmon, beef salpicao, flavored rice options, and complimentary Lucban mobilization.',
    highlight: 'Free Lucban Mobilization',
    tiers: [
      {pax: 25, totalPrice: 34875},
      {pax: 35, totalPrice: 47250},
      {pax: 55, totalPrice: 67500},
      {pax: 75, totalPrice: 101250},
      {pax: 100, totalPrice: 135000},
    ],
    stations: [
      {
        title: 'Salad Station',
        selectionRule: 'Choice of 1',
        items: [
          'Chicken Caesar Salad',
          'Garden Salad',
          'Cobb Salad',
          'Chicken Waldorf Salad',
        ],
      },
      {
        title: 'Pasta Station',
        selectionRule: 'Choice of 1',
        items: [
          'Penne Ala Vodka',
          'Penne Arrabiata',
          'Bacon and Mushroom Pesto',
          'Chicken Pesto',
          'Carbonara',
          'Boscaiola',
        ],
      },
      {
        title: 'Chicken Wings',
        selectionRule: 'Choice of 1',
        items: [
          'Asian Wings',
          'Buffalo Wings',
          'Garlic Parmesan Wings',
          'Sweet and Spicy Wings',
        ],
        accompaniment: 'Served with Creamy Garlic Aioli',
      },
      {
        title: 'Main Entree',
        selectionRule: 'Choice of 1',
        items: [
          'Chicken Tikka Masala (served with naan bread)',
          'Hickory Chicken',
          'Baked Salmon',
          'Beef Salpicao',
          'Grilled Sausage',
        ],
      },
      {
        title: 'Grill Station',
        selectionRule: 'Choice of 1',
        items: ['Chicken Kebab', 'Beef Kebab'],
        accompaniment:
          'Served with Garlic Aioli, Spicy Ranch Dressing, Naan Bread, and Pico de Gallo',
      },
      {
        title: 'Carving Station',
        selectionRule: 'Included centerpiece',
        items: ['Signature Baby Back Ribs'],
        accompaniment: 'Served with Mashed Potato, Corn on a Cob, Vegetable Medley, Coleslaw',
      },
      {
        title: 'Rice',
        selectionRule: 'Choice of 1',
        items: ['Plain Rice', 'Garlic Rice', 'Cilantro Rice'],
      },
      {
        title: 'Drinks',
        selectionRule: 'Included',
        items: ['Farm House Blend'],
      },
    ],
    inclusions: [
      'Elegantly styled premium buffet setup',
      'Professional, uniformed, and well-groomed service staff',
      'Purified drinking water',
      'High-quality electric warmers to maintain optimal food temperature',
      'Chilled display with ice tanks for cold selections',
      'Ambient heat lamps for enhanced food presentation',
      'Complete set of glassware, dinnerware and polished cutlery',
      'Transportation and mobilization fee is free if within Lucban',
    ],
  },
  {
    id: 'prime',
    code: 'Package C',
    name: 'Backyard Prime',
    shortLabel: 'Prime · C',
    tagline: 'Our flagship banquet featuring Butter-Aged Ribeye, live pasta cooking, seafood entrees, and chef-led outdoor flame-grilling.',
    highlight: 'Live Chef Grill · Butter-Aged Ribeye',
    preferOutdoor: true,
    tiers: [
      {pax: 25, totalPrice: 46000},
      {pax: 35, totalPrice: 61250},
      {pax: 55, totalPrice: 87500},
      {pax: 75, totalPrice: 131250},
      {pax: 100, totalPrice: 175000},
    ],
    stations: [
      {
        title: 'Starter Station',
        selectionRule: 'Choice of 1',
        items: [
          'Mushroom Soup',
          'Pumpkin Soup',
          'Cobb Salad',
          'Chicken Waldorf Salad',
          'Chicken Caesar Salad',
          'Garden Salad',
        ],
      },
      {
        title: 'Live Pasta Cooking Station',
        selectionRule: 'Choice of 1',
        items: [
          'Spicy Italian Sausage',
          'Pasta Con Salcisa',
          'Frutti Di Mare',
          'Truffle Pasta',
          'Blue Cheese Pasta',
        ],
      },
      {
        title: 'Live Grill & Carving Station',
        selectionRule: 'Included centerpiece',
        items: ['Butter-Aged Ribeye'],
        accompaniment: 'Served with Mashed Potato, Corn on a Cob, Vegetable Medley, Coleslaw',
      },
      {
        title: 'Main Entree · Poultry',
        selectionRule: 'Choice of 1',
        items: ['Chicken Tikka Masala (served with naan bread)', 'Hickory Chicken'],
      },
      {
        title: 'Main Entree · Seafood',
        selectionRule: 'Choice of 1',
        items: [
          'Baked Shrimp Thermidore',
          'Grilled Shrimp',
          'Baby Squid in Olive Oil',
        ],
      },
      {
        title: 'Main Entree · Meat & Ribs',
        selectionRule: 'Choice of 1',
        items: ['Beef Rendang', 'Beef Brisket', 'Pork Baby Back Ribs'],
      },
      {
        title: 'Grilling Station',
        selectionRule: 'Choice of 2',
        items: [
          'Grilled Chicken Kebab',
          'Grilled Beef Kebab',
          'Grilled Salmon Skewer',
          'Grilled Shrimp',
          'Assorted Sausage (Italian, Hungarian & Wienerli Sausage)',
        ],
      },
      {
        title: 'Rice',
        selectionRule: 'Choice of 1',
        items: ['Plain Rice', 'Garlic Rice', 'Cilantro Rice'],
      },
      {
        title: 'Drinks',
        selectionRule: 'Included',
        items: ['Farm House Blend'],
      },
    ],
    inclusions: [
      'Signature Live Flame-Grilling Experience with Chef Service (preferably for outdoor venue)',
      'Elegantly styled premium buffet setup',
      'Professional, uniformed, and well-groomed service staff',
      'Purified drinking water',
      'High-quality electric warmers to maintain optimal food temperature',
      'Chilled display with ice tanks for cold selections',
      'Ambient heat lamps for enhanced food presentation',
      'Complete set of glassware, dinnerware and polished cutlery',
      'Transportation and mobilization fee is free if within Lucban',
    ],
  },
  {
    id: 'breakfast',
    code: 'Breakfast Packages',
    name: 'Sunrise Feast & Morning Table',
    shortLabel: 'Breakfast',
    tagline: 'Hearty Filipino-meets-grill morning buffets crafted for retreats, morning weddings, and family reunions (35–100 PAX).',
    highlight: 'Packages A & B · Brewed Coffee Included',
    tiers: [
      {pax: 35, totalPrice: 31500},
      {pax: 55, totalPrice: 45000},
      {pax: 75, totalPrice: 67500},
      {pax: 100, totalPrice: 90000},
    ],
    stations: [],
    breakfastSpreads: [
      {
        id: 'sunrise-feast',
        code: 'Breakfast Package A',
        name: 'Sunrise Feast',
        tagline: 'Homemade Lucban comfort classics & cured specialties',
        stations: [
          {
            title: 'Breakfast Staple',
            selectionRule: 'All included',
            items: ['Garden Salad', 'Egg'],
          },
          {
            title: 'Starch',
            selectionRule: 'All included',
            items: ['Garlic Rice', 'Mini Pandesal'],
          },
          {
            title: 'Protein',
            selectionRule: 'All included',
            items: [
              'Homemade Corned Beef',
              'Homemade Bacon',
              'Lucban Longganisa',
              'Fried Bangus with Pico De Gallo',
            ],
          },
          {
            title: 'Drinks',
            selectionRule: 'All included',
            items: ['Brewed Coffee', 'Farmhouse Blend Tea', 'Herbed Water'],
          },
          {
            title: 'Fruits',
            selectionRule: 'Included',
            items: ['Fruits in Season'],
          },
        ],
      },
      {
        id: 'morning-table',
        code: 'Breakfast Package B',
        name: 'Morning Table',
        tagline: 'Premium Ribeye Tapa, assorted sausages & seaside crisp bangus',
        stations: [
          {
            title: 'Breakfast Staple',
            selectionRule: 'All included',
            items: ['Garden Salad', 'Egg'],
          },
          {
            title: 'Starch',
            selectionRule: 'All included',
            items: ['Garlic Rice', 'Mini Pandesal'],
          },
          {
            title: 'Protein',
            selectionRule: 'All included',
            items: [
              'Assorted Sausage',
              'Bacon',
              'Ribeye Tapa',
              'Fried Bangus with Pico De Gallo',
            ],
          },
          {
            title: 'Drinks',
            selectionRule: 'All included',
            items: ['Brewed Coffee', 'Farmhouse Blend Tea', 'Herbed Water'],
          },
          {
            title: 'Fruits',
            selectionRule: 'Included',
            items: ['Fruits in Season'],
          },
        ],
      },
    ],
    inclusions: [
      'Elegantly styled breakfast buffet setup',
      'Professional, uniformed, and well-groomed service staff',
      'Purified drinking water',
      'High-quality electric warmers to maintain optimal food temperature',
      'Chilled display with ice tanks for cold selections',
      'Ambient heat lamps for enhanced food presentation',
      'Complete set of glassware, dinnerware and polished cutlery',
      'Transportation and mobilization fee is free if within Lucban',
    ],
  },
];

export function formatPesoCatering(amount: number): string {
  const safe = typeof amount === 'number' && Number.isFinite(amount) ? amount : 0;
  return `₱${safe.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const CATERING_RESERVATIONS_ENDPOINT = '/api/catering-reservations';
export const MY_CATERING_STORAGE_KEY = 'backyard-grill-my-catering-booking';

export type CateringVenueArrangement = 'at-backyard-grill' | 'within-lucban' | 'outside-lucban';
export type CateringReservationStatus = 'pending' | 'confirmed' | 'cancelled';

export const CATERING_SERVICE_WINDOWS = [
  'Morning · 10:00 AM',
  'Morning · 10:30 AM',
  'Lunch · 11:00 AM',
  'Lunch · 11:30 AM',
  'Lunch · 12:00 PM',
  'Lunch · 12:30 PM',
  'Lunch · 1:00 PM',
  'Lunch · 1:30 PM',
  'Afternoon · 2:00 PM',
  'Afternoon · 2:30 PM',
  'Afternoon · 3:00 PM',
  'Afternoon · 3:30 PM',
  'Afternoon · 4:00 PM',
  'Afternoon · 4:30 PM',
  'Dinner · 5:00 PM',
  'Dinner · 5:30 PM',
  'Dinner · 6:00 PM',
  'Dinner · 6:30 PM',
  'Dinner · 7:00 PM',
  'Dinner · 7:30 PM',
  'Dinner · 8:00 PM',
  'Dinner · 8:30 PM',
  'Dinner · 9:00 PM',
  'Dinner · 9:30 PM',
  'Dinner · 10:30 PM',
  'Dinner · 11:30 PM',
] as const;

export function getCateringPeriodLabel(
  minutes: number,
): 'Morning' | 'Lunch' | 'Afternoon' | 'Dinner' {
  if (minutes < 11 * 60) return 'Morning';
  if (minutes < 14 * 60) return 'Lunch';
  if (minutes < 17 * 60) return 'Afternoon';
  return 'Dinner';
}

export const CATERING_EVENT_TYPES = [
  'Birthday Celebration',
  'Wedding / Reception',
  'Family Reunion',
  'Corporate / Team Event',
  'Baptism / Christening',
  'Retreat / Seminar',
  'Other Gathering',
] as const;

export const CATERING_VENUE_OPTIONS: ReadonlyArray<{
  id: CateringVenueArrangement;
  label: string;
  hint: string;
}> = [
  {
    id: 'at-backyard-grill',
    label: 'At Backyard Grill',
    hint: 'Astoria Heights Subd., Lucban',
  },
  {
    id: 'within-lucban',
    label: 'Within Lucban Venue',
    hint: 'Free mobilization on Select, Prime & Breakfast',
  },
  {
    id: 'outside-lucban',
    label: 'Outside Lucban',
    hint: 'Quezon / nearby towns (mobilization quoted)',
  },
];

export interface CateringReservationRecord {
  referenceCode: string;
  packageId: CateringPackageId;
  packageName: string;
  breakfastSpread?: 'sunrise-feast' | 'morning-table';
  pax: number;
  totalPrice: number;
  eventDate: string;
  serviceWindow: string;
  eventType: string;
  venueArrangement: CateringVenueArrangement;
  venueAddress: string;
  menuSelections: Record<string, string>;
  name: string;
  phone: string;
  email?: string;
  notes: string;
  status: CateringReservationStatus;
  createdAt: string;
}

export interface StoredCateringBookingState {
  reservation: CateringReservationRecord;
  manageToken?: string;
  lookupPhone?: string;
  emailConfirmationSent?: boolean;
}

export interface CreateCateringReservationInput {
  packageId: CateringPackageId;
  breakfastSpread?: 'sunrise-feast' | 'morning-table';
  pax: number;
  eventDate: string;
  serviceWindow: string;
  eventType: string;
  venueArrangement: CateringVenueArrangement;
  venueAddress: string;
  menuSelections: Record<string, string>;
  name: string;
  phone: string;
  email?: string;
  notes: string;
  website?: string;
}

export function isValidCateringReservationRecord(
  value: unknown,
): value is CateringReservationRecord {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.referenceCode === 'string' &&
    typeof r.packageId === 'string' &&
    typeof r.packageName === 'string' &&
    typeof r.pax === 'number' &&
    typeof r.totalPrice === 'number' &&
    typeof r.eventDate === 'string' &&
    typeof r.serviceWindow === 'string' &&
    typeof r.eventType === 'string' &&
    typeof r.venueArrangement === 'string' &&
    typeof r.venueAddress === 'string' &&
    typeof r.name === 'string' &&
    typeof r.phone === 'string' &&
    typeof r.notes === 'string' &&
    (r.status === 'pending' || r.status === 'confirmed' || r.status === 'cancelled') &&
    typeof r.createdAt === 'string'
  );
}

export async function createCateringReservation(
  input: CreateCateringReservationInput,
  signal?: AbortSignal,
): Promise<StoredCateringBookingState> {
  const response = await fetch(CATERING_RESERVATIONS_ENDPOINT, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(input),
    signal,
  });

  const data = await response.json().catch(() => null);
  if (
    !response.ok ||
    !data ||
    data.ok !== true ||
    !isValidCateringReservationRecord(data.reservation) ||
    typeof data.manageToken !== 'string'
  ) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to submit catering reservation right now.',
    );
  }

  return {
    reservation: data.reservation,
    manageToken: data.manageToken,
    emailConfirmationSent: data.emailConfirmationSent === true,
  };
}

export async function lookupCateringReservationStatus(
  referenceCode: string,
  manageToken: string,
  signal?: AbortSignal,
): Promise<CateringReservationRecord | null> {
  const response = await fetch(`${CATERING_RESERVATIONS_ENDPOINT}/lookup`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({referenceCode, manageToken}),
    signal,
  });

  if (response.status === 404 || response.status === 403) {
    return null;
  }

  const data = await response.json().catch(() => null);
  if (
    !response.ok ||
    !data ||
    data.ok !== true ||
    !isValidCateringReservationRecord(data.reservation)
  ) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to verify catering reservation status.',
    );
  }

  return data.reservation;
}

export async function lookupCateringReservationByPhone(
  referenceCode: string,
  phone: string,
  signal?: AbortSignal,
): Promise<CateringReservationRecord> {
  const response = await fetch(`${CATERING_RESERVATIONS_ENDPOINT}/lookup`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({referenceCode, phone}),
    signal,
  });

  const data = await response.json().catch(() => null);
  if (
    !response.ok ||
    !data ||
    data.ok !== true ||
    !isValidCateringReservationRecord(data.reservation)
  ) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'No catering booking matched that reference code and mobile number.',
    );
  }

  return data.reservation;
}

export async function cancelCateringReservation(
  referenceCode: string,
  auth: {manageToken?: string; phone?: string},
  signal?: AbortSignal,
): Promise<void> {
  const response = await fetch(
    `${CATERING_RESERVATIONS_ENDPOINT}/${encodeURIComponent(referenceCode)}/cancel`,
    {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(auth),
      signal,
    },
  );

  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.ok !== true) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to cancel your catering reservation right now.',
    );
  }
}

export function buildCateringBookingSummaryText(record: CateringReservationRecord): string {
  const selectionLines = Object.entries(record.menuSelections ?? {}).map(
    ([station, choice]) => `  - ${station}: ${choice}`,
  );
  return [
    `Backyard Grill Catering Reservation (${record.referenceCode})`,
    `Status: ${
      record.status === 'confirmed'
        ? 'Confirmed'
        : record.status === 'cancelled'
          ? 'Cancelled'
          : 'Pending Coordinator Review'
    }`,
    `Host: ${record.name} (${record.phone})`,
    `Package: ${record.packageName}`,
    `Guests & Rate: ${record.pax} PAX — ${formatPesoCatering(record.totalPrice)}`,
    `Event Date: ${record.eventDate} · ${record.serviceWindow}`,
    `Event Type: ${record.eventType}`,
    `Venue: ${record.venueAddress}`,
    ...(selectionLines.length > 0 ? ['Menu Selections:', ...selectionLines] : []),
    ...(record.notes ? [`Notes: ${record.notes}`] : []),
    '',
    `For inquiries or adjustments, call ${CATERING_CONTACT.phoneDisplay} or email ${CATERING_CONTACT.email}.`,
  ].join('\n');
}

export function isStationCustomizable(station: CateringStation): boolean {
  return (
    station.items.length > 1 &&
    Boolean(station.selectionRule?.toLowerCase().includes('choice'))
  );
}

export function isStationPickTwo(station: CateringStation): boolean {
  const rule = station.selectionRule?.toLowerCase() ?? '';
  return rule.includes('two') || rule.includes('choice of 2');
}

export function buildDefaultMenuSelections(pkg: CateringPackage): Record<string, string> {
  const defaults: Record<string, string> = {};
  for (const station of pkg.stations) {
    if (!isStationCustomizable(station)) continue;
    const pickTwo = isStationPickTwo(station);
    if (pickTwo && station.items.length >= 2) {
      defaults[station.title] = `${station.items[0]}, ${station.items[1]}`;
    } else {
      defaults[station.title] = station.items[0];
    }
  }
  return defaults;
}

export function toggleStationMenuItem(
  prev: Record<string, string>,
  stationTitle: string,
  item: string,
  pickTwo: boolean,
): Record<string, string> {
  if (!pickTwo) {
    return {...prev, [stationTitle]: item};
  }
  const existing = (prev[stationTitle] ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (existing.includes(item)) {
    if (existing.length <= 1) {
      return prev;
    }
    const nextList = existing.filter((s) => s !== item);
    return {
      ...prev,
      [stationTitle]: nextList.join(', '),
    };
  }
  const nextList = existing.length >= 2 ? [existing[1], item] : [...existing, item];
  return {
    ...prev,
    [stationTitle]: nextList.join(', '),
  };
}

export function buildBreakfastSpreadMenuMap(
  spreadId?: 'sunrise-feast' | 'morning-table',
): Record<string, string> {
  const breakfastPkg = CATERING_PACKAGES.find((p) => p.id === 'breakfast');
  const spread =
    breakfastPkg?.breakfastSpreads?.find((s) => s.id === spreadId) ??
    breakfastPkg?.breakfastSpreads?.[0];
  if (!spread) return {};
  const map: Record<string, string> = {};
  for (const station of spread.stations) {
    if (station.items.length > 0) {
      map[station.title] = station.items.join(', ');
    }
  }
  return map;
}

export function getCateringDisplayMenuEntries(
  record: Pick<CateringReservationRecord, 'packageId' | 'breakfastSpread' | 'menuSelections'>,
): Array<[string, string]> {
  const savedEntries = Object.entries(record.menuSelections ?? {}).filter(
    ([k, v]) => Boolean(k.trim()) && Boolean(v.trim()),
  );
  if (savedEntries.length > 0) {
    return savedEntries;
  }

  if (record.packageId === 'breakfast') {
    return Object.entries(buildBreakfastSpreadMenuMap(record.breakfastSpread));
  }

  const pkg = CATERING_PACKAGES.find((p) => p.id === record.packageId);
  if (!pkg) return [];
  const defaults = buildDefaultMenuSelections(pkg);
  if (Object.keys(defaults).length > 0) {
    return Object.entries(defaults);
  }
  return pkg.stations
    .filter((s) => s.items.length > 0)
    .map((s) => [s.title, s.items.join(', ')]);
}
