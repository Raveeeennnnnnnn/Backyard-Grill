const TIMEZONE = 'Asia/Manila';

// Mon–Thu: 10:00 AM (600) to 10:00 PM (1320); Fri–Sun: 10:00 AM (600) to 12:00 MN (1440)
const WEEKLY_HOURS: readonly {open: number; close: number}[] = [
  {open: 600, close: 1440}, // Sunday
  {open: 600, close: 1320}, // Monday
  {open: 600, close: 1320}, // Tuesday
  {open: 600, close: 1320}, // Wednesday
  {open: 600, close: 1320}, // Thursday
  {open: 600, close: 1440}, // Friday
  {open: 600, close: 1440}, // Saturday
];

export const HOURS_SUMMARY = 'Mon–Thu 10 AM–10 PM · Fri–Sun 10 AM–12 MN';

export function getStoreHoursForDate(isoDate: string): {open: number; close: number} {
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    const dt = new Date(`${isoDate}T12:00:00Z`);
    if (!Number.isNaN(dt.getTime())) {
      return WEEKLY_HOURS[dt.getUTCDay()] ?? WEEKLY_HOURS[1];
    }
  }
  return WEEKLY_HOURS[1];
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function formatMinutes(minutes: number): string {
  const normalized = ((minutes % 1440) + 1440) % 1440;
  if (normalized === 0) return '12:00 MN';
  const hour = Math.floor(normalized / 60);
  const minute = normalized % 60;
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  const period = hour < 12 ? 'AM' : 'PM';
  return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
}

function getManilaClock(now: Date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE,
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);

  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? '0';
  const hour = parseInt(pick('hour'), 10) % 24;
  const minute = parseInt(pick('minute'), 10);

  return {
    day: WEEKDAY_INDEX[pick('weekday')] ?? 0,
    minutes: hour * 60 + minute,
  };
}

export interface OpenStatus {
  isOpen: boolean;
  closingSoon: boolean;
  label: string;
  detail: string;
}

export function getOpenStatus(now: Date = new Date()): OpenStatus {
  const {day, minutes} = getManilaClock(now);
  const today = WEEKLY_HOURS[day];
  const yesterday = WEEKLY_HOURS[(day + 6) % 7];

  let closesAt: number | null = null;
  if (today && minutes >= today.open && minutes < today.close) {
    closesAt = today.close;
  } else if (yesterday && yesterday.close > 1440 && minutes < yesterday.close - 1440) {
    closesAt = yesterday.close - 1440;
  }

  if (closesAt !== null) {
    const closingSoon = closesAt - minutes <= 60;
    return {
      isOpen: true,
      closingSoon,
      label: closingSoon ? 'Closing soon' : 'Open now',
      detail: `Closes at ${formatMinutes(closesAt)}`,
    };
  }

  for (let offset = 0; offset <= 7; offset += 1) {
    const idx = (day + offset) % 7;
    const sched = WEEKLY_HOURS[idx];
    if (!sched || (offset === 0 && minutes >= sched.open)) continue;
    const when = offset === 0 ? 'today' : offset === 1 ? 'tomorrow' : WEEKDAYS[idx];
    return {
      isOpen: false,
      closingSoon: false,
      label: 'Closed',
      detail: `Opens ${when} at ${formatMinutes(sched.open)}`,
    };
  }

  return {
    isOpen: false,
    closingSoon: false,
    label: 'Closed',
    detail: '',
  };
}
