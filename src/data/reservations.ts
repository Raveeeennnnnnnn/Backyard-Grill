import {getStoreHoursForDate} from './hours';

export const RESERVATIONS_ENDPOINT = '/api/reservations';
export const MY_RESERVATION_STORAGE_KEY = 'backyard-grill-my-reservation';
const TIMEZONE = 'Asia/Manila';

export type SeatingPreference = 'Any' | 'Indoor' | 'Backyard Patio';

export const SEATING_PREFERENCES: readonly SeatingPreference[] = [
  'Any',
  'Indoor',
  'Backyard Patio',
];

export interface TimeSlot {
  label: string;
  minutes: number;
  period: 'Morning' | 'Lunch' | 'Afternoon' | 'Dinner';
}

export const RESERVATION_TIME_SLOTS: readonly TimeSlot[] = [
  {label: '10:00 AM', minutes: 10 * 60, period: 'Morning'},
  {label: '10:30 AM', minutes: 10 * 60 + 30, period: 'Morning'},
  {label: '11:00 AM', minutes: 11 * 60, period: 'Lunch'},
  {label: '11:30 AM', minutes: 11 * 60 + 30, period: 'Lunch'},
  {label: '12:00 PM', minutes: 12 * 60, period: 'Lunch'},
  {label: '12:30 PM', minutes: 12 * 60 + 30, period: 'Lunch'},
  {label: '1:00 PM', minutes: 13 * 60, period: 'Lunch'},
  {label: '1:30 PM', minutes: 13 * 60 + 30, period: 'Lunch'},
  {label: '2:00 PM', minutes: 14 * 60, period: 'Afternoon'},
  {label: '2:30 PM', minutes: 14 * 60 + 30, period: 'Afternoon'},
  {label: '3:00 PM', minutes: 15 * 60, period: 'Afternoon'},
  {label: '3:30 PM', minutes: 15 * 60 + 30, period: 'Afternoon'},
  {label: '4:00 PM', minutes: 16 * 60, period: 'Afternoon'},
  {label: '4:30 PM', minutes: 16 * 60 + 30, period: 'Afternoon'},
  {label: '5:00 PM', minutes: 17 * 60, period: 'Dinner'},
  {label: '5:30 PM', minutes: 17 * 60 + 30, period: 'Dinner'},
  {label: '6:00 PM', minutes: 18 * 60, period: 'Dinner'},
  {label: '6:30 PM', minutes: 18 * 60 + 30, period: 'Dinner'},
  {label: '7:00 PM', minutes: 19 * 60, period: 'Dinner'},
  {label: '7:30 PM', minutes: 19 * 60 + 30, period: 'Dinner'},
  {label: '8:00 PM', minutes: 20 * 60, period: 'Dinner'},
  {label: '8:30 PM', minutes: 20 * 60 + 30, period: 'Dinner'},
  {label: '9:00 PM', minutes: 21 * 60, period: 'Dinner'},
  {label: '9:30 PM', minutes: 21 * 60 + 30, period: 'Dinner'},
  {label: '10:30 PM', minutes: 22 * 60 + 30, period: 'Dinner'},
  {label: '11:30 PM', minutes: 23 * 60 + 30, period: 'Dinner'},
];

export const MIN_RESERVATION_DURATION_MINUTES = 30;
export const DEFAULT_MAX_TABLES_PER_SLOT = 9;

export function getReservationSlotsForDate(isoDate: string): readonly TimeSlot[] {
  const {open, close} = getStoreHoursForDate(isoDate);
  return RESERVATION_TIME_SLOTS.filter(
    (slot) => slot.minutes >= open && slot.minutes <= close - MIN_RESERVATION_DURATION_MINUTES,
  );
}

export interface ReservationRecord {
  referenceCode: string;
  date: string;
  time: string;
  partySize: number;
  name: string;
  phone: string;
  email?: string;
  seating: SeatingPreference;
  notes: string;
  status: 'confirmed' | 'cancelled';
  createdAt: string;
}

export interface StoredBookingState {
  reservation: ReservationRecord;
  manageToken?: string;
  lookupPhone?: string;
  emailConfirmationSent?: boolean;
}

export interface SlotAvailabilityInfo {
  booked: number;
  remaining: number;
  full: boolean;
}

export interface ReservationAvailabilityResponse {
  date: string;
  maxTablesPerSlot: number;
  slots: Record<string, SlotAvailabilityInfo>;
}

export function getManilaNowParts(now: Date = new Date()): {
  isoDate: string;
  minutes: number;
} {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);

  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  const hour = parseInt(pick('hour'), 10) % 24;
  const minute = parseInt(pick('minute'), 10);

  return {
    isoDate: `${pick('year')}-${pick('month')}-${pick('day')}`,
    minutes: hour * 60 + minute,
  };
}

export function formatManilaClockTime(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(now);
}

export function getManilaIsoFromTimestamp(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return '';
  return getManilaNowParts(parsed).isoDate;
}

export function addDaysToIsoDate(isoDate: string, days: number): string {
  const ms = Date.parse(`${isoDate}T00:00:00Z`) + days * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

export interface DateOption {
  iso: string;
  kicker: string;
  shortDate: string;
}

export function getUpcomingDateOptions(count = 7, now: Date = new Date()): DateOption[] {
  const {isoDate: todayIso} = getManilaNowParts(now);
  return Array.from({length: count}, (_, offset) => {
    const iso = addDaysToIsoDate(todayIso, offset);
    const dt = new Date(`${iso}T12:00:00Z`);
    const weekday = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      weekday: 'short',
    }).format(dt);
    const shortDate = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      month: 'short',
      day: 'numeric',
    }).format(dt);

    return {
      iso,
      kicker: offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : weekday,
      shortDate,
    };
  });
}

export function formatReservationDate(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const dt = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(dt);
}

export type SlotAvailabilityStatus =
  | 'selected'
  | 'available'
  | 'few_slots_left'
  | 'fully_booked'
  | 'unavailable';

export function getFewSlotsThreshold(maxTablesPerSlot: number): number {
  if (maxTablesPerSlot <= 2) return 1;
  return Math.min(3, Math.max(2, Math.floor(maxTablesPerSlot / 3)));
}

export function getSlotAvailabilityStatus({
  selected,
  timeOpen,
  isFull,
  remaining,
  maxTablesPerSlot,
}: {
  selected: boolean;
  timeOpen: boolean;
  isFull: boolean;
  remaining: number;
  maxTablesPerSlot: number;
}): SlotAvailabilityStatus {
  if (!timeOpen) return 'unavailable';
  if (isFull || remaining <= 0) return 'fully_booked';
  if (selected) return 'selected';
  if (remaining <= getFewSlotsThreshold(maxTablesPerSlot)) return 'few_slots_left';
  return 'available';
}

export function isTimeSlotAvailable(
  isoDate: string,
  slotMinutes: number,
  now: Date = new Date(),
): boolean {
  const {open, close} = getStoreHoursForDate(isoDate);
  if (slotMinutes < open || slotMinutes > close - MIN_RESERVATION_DURATION_MINUTES) return false;
  const {isoDate: todayIso, minutes: currentMinutes} = getManilaNowParts(now);
  if (isoDate > todayIso) return true;
  if (isoDate < todayIso) return false;
  return slotMinutes >= currentMinutes + 30;
}

export function getDefaultReservationDateAndTime(now: Date = new Date()): {
  date: string;
  time: string;
} {
  const {isoDate: todayIso} = getManilaNowParts(now);
  const availableToday = RESERVATION_TIME_SLOTS.filter((slot) =>
    isTimeSlotAvailable(todayIso, slot.minutes, now),
  );
  if (availableToday.length > 0) {
    const dinnerPref = availableToday.find((s) => s.label === '6:30 PM');
    return {
      date: todayIso,
      time: (dinnerPref ?? availableToday[0]).label,
    };
  }
  return {
    date: addDaysToIsoDate(todayIso, 1),
    time: '6:30 PM',
  };
}

export interface CreateReservationInput {
  date: string;
  time: string;
  partySize: number;
  name: string;
  phone: string;
  email?: string;
  seating: SeatingPreference;
  notes: string;
  website?: string;
}

export function isValidReservationRecord(value: unknown): value is ReservationRecord {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.referenceCode === 'string' &&
    typeof r.date === 'string' &&
    typeof r.time === 'string' &&
    typeof r.partySize === 'number' &&
    typeof r.name === 'string' &&
    typeof r.phone === 'string' &&
    (r.email === undefined || typeof r.email === 'string') &&
    typeof r.seating === 'string' &&
    typeof r.notes === 'string' &&
    (r.status === 'confirmed' || r.status === 'cancelled') &&
    typeof r.createdAt === 'string'
  );
}

export async function fetchReservationAvailability(
  date: string,
  signal?: AbortSignal,
): Promise<ReservationAvailabilityResponse> {
  const response = await fetch(
    `${RESERVATIONS_ENDPOINT}/availability?date=${encodeURIComponent(date)}`,
    {signal},
  );
  const data = await response.json().catch(() => null);
  if (
    !response.ok ||
    !data ||
    data.ok !== true ||
    typeof data.maxTablesPerSlot !== 'number' ||
    !data.slots ||
    typeof data.slots !== 'object'
  ) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to load table availability.',
    );
  }
  return {
    date: typeof data.date === 'string' ? data.date : date,
    maxTablesPerSlot: data.maxTablesPerSlot,
    slots: data.slots as Record<string, SlotAvailabilityInfo>,
  };
}

export async function createReservation(
  input: CreateReservationInput,
  signal?: AbortSignal,
): Promise<StoredBookingState> {
  const response = await fetch(RESERVATIONS_ENDPOINT, {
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
    !isValidReservationRecord(data.reservation) ||
    typeof data.manageToken !== 'string'
  ) {
    const serverMessage =
      data && typeof data.error === 'string'
        ? data.error
        : 'Unable to complete your reservation right now.';
    throw new Error(serverMessage);
  }

  return {
    reservation: data.reservation,
    manageToken: data.manageToken,
    emailConfirmationSent: data.emailConfirmationSent === true,
  };
}

export async function cancelReservation(
  referenceCode: string,
  auth: string | {manageToken?: string; phone?: string},
  signal?: AbortSignal,
): Promise<void> {
  const payload = typeof auth === 'string' ? {manageToken: auth} : auth;
  const response = await fetch(
    `${RESERVATIONS_ENDPOINT}/${encodeURIComponent(referenceCode)}/cancel`,
    {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload),
      signal,
    },
  );

  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.ok !== true) {
    const serverMessage =
      data && typeof data.error === 'string'
        ? data.error
        : 'Unable to cancel your reservation right now.';
    throw new Error(serverMessage);
  }
}

export async function lookupReservationStatus(
  referenceCode: string,
  manageToken: string,
  signal?: AbortSignal,
): Promise<ReservationRecord | null> {
  const response = await fetch(`${RESERVATIONS_ENDPOINT}/lookup`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({referenceCode, manageToken}),
    signal,
  });

  if (response.status === 404 || response.status === 403) {
    return null;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.ok !== true || !isValidReservationRecord(data.reservation)) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to verify your reservation status.',
    );
  }

  return data.reservation;
}

export async function lookupReservationByPhone(
  referenceCode: string,
  phone: string,
  signal?: AbortSignal,
): Promise<ReservationRecord> {
  const response = await fetch(`${RESERVATIONS_ENDPOINT}/lookup`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({referenceCode, phone}),
    signal,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.ok !== true || !isValidReservationRecord(data.reservation)) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'No reservation matched that reference code and mobile number.',
    );
  }

  return data.reservation;
}
