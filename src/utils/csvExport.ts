import type {ReservationRecord} from '../data/reservations';
import type {GuestReview} from '../data/reviews';

/**
 * Escapes RFC-4180 CSV values and neutralizes spreadsheet formula-injection
 * prefixes (=, +, -, @, tab, CR) so exported files open safely in Excel/Sheets.
 */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadCsvFile(filename: string, headers: string[], rows: unknown[][]): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportReservationsCsv(reservations: ReservationRecord[], label = 'all'): void {
  const dateStamp = new Date().toISOString().slice(0, 10);
  downloadCsvFile(
    `backyard-grill-reservations-${label}-${dateStamp}.csv`,
    ['Reference', 'Date', 'Time', 'Party Size', 'Guest Name', 'Phone', 'Seating', 'Status', 'Notes', 'Created At'],
    reservations.map((r) => [
      r.referenceCode,
      r.date,
      r.time,
      r.partySize,
      r.name,
      r.phone,
      r.seating,
      r.status,
      r.notes,
      r.createdAt,
    ]),
  );
}

export function exportReviewsCsv(reviews: GuestReview[]): void {
  const dateStamp = new Date().toISOString().slice(0, 10);
  downloadCsvFile(
    `backyard-grill-guest-reviews-${dateStamp}.csv`,
    ['Guest', 'Rating (1-5)', 'Dish', 'Comment', 'Date'],
    reviews.map((rev) => [
      rev.name,
      rev.rating,
      rev.dish ?? '',
      rev.comment,
      rev.date,
    ]),
  );
}
