const TIMEZONE = 'Asia/Manila';

// Daily: 10:00 AM (600) to 12:00 AM midnight (1440)
const WEEKLY_HOURS = Array.from({length: 7}, () => ({open: 600, close: 1440}));

export const HOURS_SUMMARY = 'Daily · 10:00 AM – 12:00 AM';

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
