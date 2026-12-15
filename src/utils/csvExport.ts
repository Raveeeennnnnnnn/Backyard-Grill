import type {DailySalesReportRow, InventoryItem} from '../data/admin';
import type {PickupOrderRecord} from '../data/orders';
import {getManilaNowParts, type ReservationRecord} from '../data/reservations';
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

function formatManilaDateTime(isoTimestamp: string): string {
  if (!isoTimestamp) return '';
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return isoTimestamp;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Manila',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(dt);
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
  const dateStamp = getManilaNowParts().isoDate;
  downloadCsvFile(
    `backyard-grill-reservations-${label}-${dateStamp}.csv`,
    ['Reference', 'Date', 'Time', 'Party Size', 'Guest Name', 'Phone', 'Email', 'Seating', 'Status', 'Notes', 'Created At (PH Time)'],
    reservations.map((r) => [
      r.referenceCode,
      r.date,
      r.time,
      r.partySize,
      r.name,
      r.phone,
      r.email ?? '',
      r.seating,
      r.status,
      r.notes,
      formatManilaDateTime(r.createdAt),
    ]),
  );
}

export function exportReviewsCsv(reviews: GuestReview[]): void {
  const dateStamp = getManilaNowParts().isoDate;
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

export function exportOrdersCsv(orders: PickupOrderRecord[], label = 'all'): void {
  const dateStamp = getManilaNowParts().isoDate;
  downloadCsvFile(
    `backyard-grill-pickup-orders-${label}-${dateStamp}.csv`,
    [
      'Order Code',
      'Type',
      'Pickup Date',
      'Pickup Time',
      'Customer Name',
      'Phone',
      'Items',
      'Subtotal (PHP)',
      '12% VAT (PHP)',
      'Total (PHP)',
      'Payment Method',
      'Payment Status',
      'GCash Ref No.',
      'Status',
      'Notes',
      'Placed At (PH Time)',
    ],
    orders.map((o) => [
      o.orderCode,
      o.fulfillmentType === 'dine-in' ? 'Dine-in Pre-order' : 'In-store Pickup',
      o.pickupDate,
      o.pickupTime,
      o.customerName,
      o.customerPhone,
      o.items.map((i) => `${i.quantity}x ${i.dishName} (${i.optionLabel})`).join('; '),
      o.subtotal,
      o.vatAmount ?? Math.max(0, Math.round((o.totalAmount - o.subtotal) * 100) / 100),
      o.totalAmount,
      o.paymentMethod,
      o.paymentStatus ?? 'pay_at_counter',
      o.gcashReference ?? '',
      o.status,
      o.notes,
      formatManilaDateTime(o.createdAt),
    ]),
  );
}

export function exportInventoryCsv(items: InventoryItem[]): void {
  const dateStamp = getManilaNowParts().isoDate;
  downloadCsvFile(
    `backyard-grill-inventory-${dateStamp}.csv`,
    [
      'SKU',
      'Item Name',
      'Category',
      'Stock Qty',
      'Unit',
      'Reorder Level',
      'Status',
      'Unit Cost (PHP)',
      'Stock Value (PHP)',
      'Supplier',
      'Updated By',
      'Updated At (PH Time)',
    ],
    items.map((item) => {
      const status =
        item.stockQty <= 0
          ? 'Out of Stock'
          : item.stockQty <= item.reorderLevel
            ? 'Low Stock'
            : 'In Stock';
      return [
        item.sku,
        item.name,
        item.category,
        item.stockQty,
        item.unit,
        item.reorderLevel,
        status,
        item.unitCost,
        Math.round(item.stockQty * item.unitCost * 100) / 100,
        item.supplier,
        item.updatedBy,
        formatManilaDateTime(item.updatedAt),
      ];
    }),
  );
}

export function exportDailySalesReportCsv(rows: DailySalesReportRow[], label = 'all'): void {
  const dateStamp = getManilaNowParts().isoDate;
  downloadCsvFile(
    `backyard-grill-sales-report-${label}-${dateStamp}.csv`,
    [
      'Date',
      'Online Orders',
      'Online Revenue (PHP)',
      'POS Sales',
      'POS Revenue (PHP)',
      'Total Transactions',
      'Total Revenue (PHP)',
    ],
    rows.map((r) => [
      r.date,
      r.onlineOrdersCount,
      r.onlineRevenue,
      r.posSalesCount,
      r.posRevenue,
      r.totalTransactions,
      r.totalRevenue,
    ]),
  );
}
