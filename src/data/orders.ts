import {getStoreHoursForDate} from './hours';
import {addDaysToIsoDate, getManilaNowParts, RESERVATION_TIME_SLOTS} from './reservations';

export const ORDERS_ENDPOINT = '/api/orders';
export const ORDER_TRAY_STORAGE_KEY = 'backyard-grill-order-tray';
export const MY_ORDER_STORAGE_KEY = 'backyard-grill-my-order';

export type FulfillmentType = 'pickup' | 'dine-in';

export type PickupOrderStatus =
  | 'pending'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'cancelled';

export const ASAP_PICKUP_LABEL = 'ASAP (25–35 mins)';
export const VAT_RATE = 0.12;
export const VAT_EXCLUSIVE_LABEL = '12% VAT EXCLUSIVE';
export const VAT_EXCLUSIVE_NOTICE =
  'Menu prices are exclusive of 12% VAT. One 12% VAT applies only to your combined order total at checkout.';

export interface TrayItem {
  dishId: string;
  dishName: string;
  category: string;
  optionLabel: string;
  unitPrice: number;
  priceText: string;
  quantity: number;
  image?: string;
}

export interface PickupOrderItem {
  dishId: string;
  dishName: string;
  category: string;
  optionLabel: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export type PaymentChannel = 'counter' | 'gcash';
export type PaymentVerificationStatus =
  | 'pay_at_counter'
  | 'pending_verification'
  | 'verified'
  | 'unverified';

export interface GCashPaymentConfig {
  enabled: boolean;
  accountName: string;
  mobileNumber: string;
  qrDataUrl: string;
}

export const DEFAULT_GCASH_CONFIG: GCashPaymentConfig = {
  enabled: true,
  accountName: 'Backyard Grill Lucban',
  mobileNumber: '0920 797 5069',
  qrDataUrl: '',
};

export interface PickupOrderRecord {
  orderCode: string;
  customerName: string;
  customerPhone: string;
  fulfillmentType: FulfillmentType;
  pickupDate: string;
  pickupTime: string;
  items: PickupOrderItem[];
  subtotal: number;
  vatRate?: number;
  vatAmount?: number;
  totalAmount: number;
  notes: string;
  paymentMethod: string;
  paymentChannel?: PaymentChannel;
  paymentStatus?: PaymentVerificationStatus;
  gcashReference?: string;
  gcashSenderName?: string;
  gcashReceiptDataUrl?: string;
  paymentVerifiedAt?: string;
  paymentVerifiedBy?: string;
  status: PickupOrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StoredOrderState {
  order: PickupOrderRecord;
  manageToken: string;
}

export interface CreatePickupOrderInput {
  customerName: string;
  customerPhone: string;
  fulfillmentType: FulfillmentType;
  pickupDate: string;
  pickupTime: string;
  items: Array<{
    dishId: string;
    optionLabel: string;
    quantity: number;
  }>;
  notes: string;
  paymentMethodChoice?: PaymentChannel;
  gcashReference?: string;
  gcashSenderName?: string;
  gcashReceiptDataUrl?: string;
  website?: string;
}

export const ORDER_STATUS_META: Record<
  PickupOrderStatus,
  {label: string; shortLabel: string; badgeClass: string; description: string}
> = {
  pending: {
    label: 'Order Received',
    shortLabel: 'Pending',
    badgeClass:
      'bg-amber-500/12 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200',
    description: 'Sent to the kitchen queue. Our team will start preparing it shortly.',
  },
  preparing: {
    label: 'Preparing on the Grill',
    shortLabel: 'Preparing',
    badgeClass:
      'bg-sky-500/12 text-sky-800 dark:bg-sky-400/15 dark:text-sky-200',
    description: 'The kitchen is freshly grilling and packing your order.',
  },
  ready: {
    label: 'Ready for Pickup',
    shortLabel: 'Ready',
    badgeClass:
      'bg-emerald-500/15 text-emerald-800 dark:bg-emerald-400/20 dark:text-emerald-200',
    description: 'Packed and waiting at the Backyard Grill counter!',
  },
  completed: {
    label: 'Picked Up / Completed',
    shortLabel: 'Completed',
    badgeClass:
      'bg-stone-200/80 text-stone-700 dark:bg-white/10 dark:text-[#d2c4aa]',
    description: 'Order completed. Thank you for dining with Backyard Grill!',
  },
  cancelled: {
    label: 'Cancelled',
    shortLabel: 'Cancelled',
    badgeClass:
      'bg-red-500/12 text-red-700 dark:bg-red-400/15 dark:text-red-300',
    description: 'This pickup order has been cancelled.',
  },
};

export const PAYMENT_STATUS_META: Record<
  PaymentVerificationStatus,
  {label: string; shortLabel: string; badgeClass: string}
> = {
  pay_at_counter: {
    label: 'Pay at Counter (Cash / GCash)',
    shortLabel: 'Counter Pay',
    badgeClass:
      'bg-stone-200/80 text-stone-700 dark:bg-white/10 dark:text-[#d2c4aa]',
  },
  pending_verification: {
    label: 'GCash Pending Staff Verification',
    shortLabel: 'Pending Verify',
    badgeClass:
      'bg-[#007DFE]/12 text-[#0058b8] dark:bg-[#007DFE]/20 dark:text-[#7dbbff]',
  },
  verified: {
    label: 'GCash Payment Verified',
    shortLabel: 'GCash Paid',
    badgeClass:
      'bg-emerald-500/15 text-emerald-800 dark:bg-emerald-400/20 dark:text-emerald-200',
  },
  unverified: {
    label: 'GCash Needs Attention — Confirm at Counter',
    shortLabel: 'Needs Check',
    badgeClass:
      'bg-rose-500/12 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300',
  },
};

export function calculateVatBreakdown(subtotal: number): {
  subtotal: number;
  vatAmount: number;
  totalAmount: number;
} {
  const cleanSubtotal = Math.round(subtotal * 100) / 100;
  const vatAmount = Math.round(cleanSubtotal * VAT_RATE * 100) / 100;
  const totalAmount = Math.round((cleanSubtotal + vatAmount) * 100) / 100;
  return {subtotal: cleanSubtotal, vatAmount, totalAmount};
}

export function formatPeso(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  if (Number.isInteger(rounded)) {
    return `₱${rounded.toLocaleString('en-PH')}`;
  }
  return `₱${rounded.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function isPickupSlotAvailable(
  isoDate: string,
  slotLabel: string,
  now: Date = new Date(),
): boolean {
  const {isoDate: todayIso, minutes: currentMinutes} = getManilaNowParts(now);
  const {close} = getStoreHoursForDate(isoDate);
  if (slotLabel === ASAP_PICKUP_LABEL) {
    // Store hours: opens 10:00 AM (ASAP from 9:30 AM) until 30 mins before close
    return isoDate === todayIso && currentMinutes >= 570 && currentMinutes <= close - 30;
  }
  const slot = RESERVATION_TIME_SLOTS.find((s) => s.label === slotLabel);
  if (!slot || slot.minutes > close - 30) return false;
  if (isoDate > todayIso) return true;
  if (isoDate < todayIso) return false;
  return slot.minutes >= currentMinutes + 25;
}

export function getDefaultPickupSchedule(now: Date = new Date()): {
  date: string;
  time: string;
} {
  const {isoDate: todayIso} = getManilaNowParts(now);
  if (isPickupSlotAvailable(todayIso, ASAP_PICKUP_LABEL, now)) {
    return {date: todayIso, time: ASAP_PICKUP_LABEL};
  }
  const nextTodaySlot = RESERVATION_TIME_SLOTS.find((s) =>
    isPickupSlotAvailable(todayIso, s.label, now),
  );
  if (nextTodaySlot) {
    return {date: todayIso, time: nextTodaySlot.label};
  }
  return {
    date: addDaysToIsoDate(todayIso, 1),
    time: '11:30 AM',
  };
}

export function loadTrayItems(): TrayItem[] {
  try {
    const raw = window.localStorage.getItem(ORDER_TRAY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is TrayItem =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.dishId === 'string' &&
        typeof item.dishName === 'string' &&
        typeof item.category === 'string' &&
        typeof item.optionLabel === 'string' &&
        typeof item.unitPrice === 'number' &&
        Number.isFinite(item.unitPrice) &&
        item.unitPrice >= 0 &&
        typeof item.priceText === 'string' &&
        typeof item.quantity === 'number' &&
        Number.isInteger(item.quantity) &&
        item.quantity >= 1 &&
        item.quantity <= 25,
    );
  } catch {
    return [];
  }
}

export function saveTrayItems(items: TrayItem[]): void {
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(ORDER_TRAY_STORAGE_KEY);
    } else {
      window.localStorage.setItem(ORDER_TRAY_STORAGE_KEY, JSON.stringify(items));
    }
  } catch {
    // Ignore storage errors
  }
}

export function computeTrayTotals(items: TrayItem[]): {
  totalCount: number;
  subtotal: number;
  vatAmount: number;
  totalAmount: number;
} {
  const raw = items.reduce(
    (acc, item) => ({
      totalCount: acc.totalCount + item.quantity,
      subtotal: acc.subtotal + item.unitPrice * item.quantity,
    }),
    {totalCount: 0, subtotal: 0},
  );
  const {subtotal, vatAmount, totalAmount} = calculateVatBreakdown(raw.subtotal);
  return {
    totalCount: raw.totalCount,
    subtotal,
    vatAmount,
    totalAmount,
  };
}

export function isValidPickupOrderRecord(value: unknown): value is PickupOrderRecord {
  if (!value || typeof value !== 'object') return false;
  const o = value as Record<string, unknown>;
  return (
    typeof o.orderCode === 'string' &&
    typeof o.customerName === 'string' &&
    typeof o.customerPhone === 'string' &&
    (o.fulfillmentType === 'pickup' || o.fulfillmentType === 'dine-in') &&
    typeof o.pickupDate === 'string' &&
    typeof o.pickupTime === 'string' &&
    Array.isArray(o.items) &&
    typeof o.subtotal === 'number' &&
    (o.vatRate === undefined || typeof o.vatRate === 'number') &&
    (o.vatAmount === undefined || typeof o.vatAmount === 'number') &&
    typeof o.totalAmount === 'number' &&
    typeof o.notes === 'string' &&
    typeof o.paymentMethod === 'string' &&
    (o.paymentChannel === undefined ||
      o.paymentChannel === 'counter' ||
      o.paymentChannel === 'gcash') &&
    (o.paymentStatus === undefined ||
      o.paymentStatus === 'pay_at_counter' ||
      o.paymentStatus === 'pending_verification' ||
      o.paymentStatus === 'verified' ||
      o.paymentStatus === 'unverified') &&
    (o.gcashReference === undefined || typeof o.gcashReference === 'string') &&
    (o.gcashSenderName === undefined || typeof o.gcashSenderName === 'string') &&
    (o.gcashReceiptDataUrl === undefined || typeof o.gcashReceiptDataUrl === 'string') &&
    (o.status === 'pending' ||
      o.status === 'preparing' ||
      o.status === 'ready' ||
      o.status === 'completed' ||
      o.status === 'cancelled') &&
    typeof o.createdAt === 'string' &&
    typeof o.updatedAt === 'string'
  );
}

export async function fetchPaymentConfig(signal?: AbortSignal): Promise<GCashPaymentConfig> {
  try {
    const response = await fetch('/api/payment-config', {signal});
    const data = await response.json().catch(() => null);
    if (!response.ok || !data || data.ok !== true || !data.gcash) {
      return DEFAULT_GCASH_CONFIG;
    }
    const g = data.gcash as Record<string, unknown>;
    return {
      enabled: typeof g.enabled === 'boolean' ? g.enabled : DEFAULT_GCASH_CONFIG.enabled,
      accountName:
        typeof g.accountName === 'string' && g.accountName.trim()
          ? g.accountName.trim()
          : DEFAULT_GCASH_CONFIG.accountName,
      mobileNumber:
        typeof g.mobileNumber === 'string' && g.mobileNumber.trim()
          ? g.mobileNumber.trim()
          : DEFAULT_GCASH_CONFIG.mobileNumber,
      qrDataUrl: typeof g.qrDataUrl === 'string' ? g.qrDataUrl : '',
    };
  } catch {
    return DEFAULT_GCASH_CONFIG;
  }
}

export async function createPickupOrder(
  input: CreatePickupOrderInput,
  signal?: AbortSignal,
): Promise<StoredOrderState> {
  const response = await fetch(ORDERS_ENDPOINT, {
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
    !isValidPickupOrderRecord(data.order) ||
    typeof data.manageToken !== 'string'
  ) {
    const serverMessage =
      data && typeof data.error === 'string'
        ? data.error
        : 'Unable to submit your pickup order right now.';
    throw new Error(serverMessage);
  }

  return {
    order: data.order,
    manageToken: data.manageToken,
  };
}

export async function lookupPickupOrderStatus(
  orderCode: string,
  manageToken: string,
  signal?: AbortSignal,
): Promise<PickupOrderRecord | null> {
  const response = await fetch(`${ORDERS_ENDPOINT}/lookup`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({orderCode, manageToken}),
    signal,
  });

  if (response.status === 404 || response.status === 403) {
    return null;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.ok !== true || !isValidPickupOrderRecord(data.order)) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to refresh your pickup order status.',
    );
  }

  return data.order;
}

export async function cancelPickupOrder(
  orderCode: string,
  manageToken: string,
  signal?: AbortSignal,
): Promise<void> {
  const response = await fetch(`${ORDERS_ENDPOINT}/${encodeURIComponent(orderCode)}/cancel`, {
    method: 'PATCH',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({manageToken}),
    signal,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.ok !== true) {
    const serverMessage =
      data && typeof data.error === 'string'
        ? data.error
        : 'Unable to cancel this pickup order right now.';
    throw new Error(serverMessage);
  }
}

export async function submitOrderGcashReference(
  orderCode: string,
  manageToken: string,
  input: {gcashReference?: string; gcashSenderName?: string; gcashReceiptDataUrl?: string},
  signal?: AbortSignal,
): Promise<PickupOrderRecord> {
  const response = await fetch(`${ORDERS_ENDPOINT}/${encodeURIComponent(orderCode)}/gcash`, {
    method: 'PATCH',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      manageToken,
      ...(input.gcashReference ? {gcashReference: input.gcashReference} : {}),
      ...(input.gcashSenderName ? {gcashSenderName: input.gcashSenderName} : {}),
      ...(input.gcashReceiptDataUrl ? {gcashReceiptDataUrl: input.gcashReceiptDataUrl} : {}),
    }),
    signal,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.ok !== true || !isValidPickupOrderRecord(data.order)) {
    const serverMessage =
      data && typeof data.error === 'string'
        ? data.error
        : 'Unable to save GCash payment proof right now.';
    throw new Error(serverMessage);
  }
  return data.order;
}
