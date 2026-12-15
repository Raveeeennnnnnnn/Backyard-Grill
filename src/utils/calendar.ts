import {formatReservationDate, type ReservationRecord} from '../data/reservations';
import {RESTAURANT_PHONE} from '../data/reviews';

const RESTAURANT_LOCATION =
  'Backyard Grill, Astoria Heights Subdivision, Brgy. Abang, Lucban, Quezon';
const DINING_DURATION_MINUTES = 90;

function parseManilaSlotTimestamp(dateIso: string, timeLabel: string): {
  localStart: string;
  localEnd: string;
  utcStart: string;
  utcEnd: string;
} | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso.trim());
  const timeMatch = /^(\d{1,2}):(\d{2})\s+(AM|PM)$/i.exec(timeLabel.trim());
  if (!dateMatch || !timeMatch) return null;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  let hour = Number(timeMatch[1]) % 12;
  if (timeMatch[3].toUpperCase() === 'PM') hour += 12;
  const minute = Number(timeMatch[2]);

  const localStartMs = Date.UTC(year, month - 1, day, hour, minute, 0);
  const localEndMs = localStartMs + DINING_DURATION_MINUTES * 60_000;
  const manilaOffsetMs = 8 * 60 * 60_000;

  const fmtCompact = (ms: number, suffix = '') => {
    const d = new Date(ms);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(
      d.getUTCHours(),
    )}${pad(d.getUTCMinutes())}00${suffix}`;
  };

  return {
    localStart: fmtCompact(localStartMs),
    localEnd: fmtCompact(localEndMs),
    utcStart: fmtCompact(localStartMs - manilaOffsetMs, 'Z'),
    utcEnd: fmtCompact(localEndMs - manilaOffsetMs, 'Z'),
  };
}

function escapeIcsValue(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function buildReservationConfirmationText(reservation: ReservationRecord): string {
  const seatingLabel = reservation.seating === 'Any' ? 'Best available' : reservation.seating;
  const lines = [
    `Backyard Grill Table Reservation (${reservation.referenceCode})`,
    `Guest: ${reservation.name}`,
    `Date: ${formatReservationDate(reservation.date)}`,
    `Time: ${reservation.time} (Philippine Time)`,
    `Party Size: ${reservation.partySize} ${reservation.partySize === 1 ? 'guest' : 'guests'}`,
    `Seating: ${seatingLabel}`,
    `Contact: ${reservation.phone}`,
    ...(reservation.notes ? [`Notes: ${reservation.notes}`] : []),
    '',
    `Location: ${RESTAURANT_LOCATION}`,
    `Tables are held for 15 minutes. Questions? Call ${RESTAURANT_PHONE}.`,
    `Need to check or cancel on any phone? Use code ${reservation.referenceCode} + your mobile number under Book your table.`,
  ];
  return lines.join('\n');
}

export function buildGoogleCalendarUrl(reservation: ReservationRecord): string {
  const parsed = parseManilaSlotTimestamp(reservation.date, reservation.time);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Backyard Grill — Table for ${reservation.partySize} (${reservation.referenceCode})`,
    location: RESTAURANT_LOCATION,
    details: buildReservationConfirmationText(reservation),
    ctz: 'Asia/Manila',
  });
  if (parsed) {
    params.set('dates', `${parsed.localStart}/${parsed.localEnd}`);
  }
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadReservationIcs(reservation: ReservationRecord): void {
  const parsed = parseManilaSlotTimestamp(reservation.date, reservation.time);
  if (!parsed) return;

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const dtStamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(
    now.getUTCDate(),
  )}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;

  const summary = `Backyard Grill — Table for ${reservation.partySize} (${reservation.referenceCode})`;
  const description = buildReservationConfirmationText(reservation);

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Backyard Grill//Table Reservation//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${escapeIcsValue(reservation.referenceCode)}@backyardgrill.ph`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${parsed.utcStart}`,
    `DTEND:${parsed.utcEnd}`,
    `SUMMARY:${escapeIcsValue(summary)}`,
    `LOCATION:${escapeIcsValue(RESTAURANT_LOCATION)}`,
    `DESCRIPTION:${escapeIcsValue(description)}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([`${icsLines.join('\r\n')}\r\n`], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `backyard-grill-${reservation.referenceCode}.ics`;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildConfirmationMailtoUrl(reservation: ReservationRecord): string {
  const recipient = reservation.email ? reservation.email.trim() : '';
  const subject = encodeURIComponent(
    `Backyard Grill Reservation ${reservation.referenceCode} — ${formatReservationDate(reservation.date)}`,
  );
  const body = encodeURIComponent(buildReservationConfirmationText(reservation));
  return `mailto:${encodeURIComponent(recipient)}?subject=${subject}&body=${body}`;
}

export function buildConfirmationSmsUrl(reservation: ReservationRecord): string {
  const body = encodeURIComponent(buildReservationConfirmationText(reservation));
  return `sms:?&body=${body}`;
}
