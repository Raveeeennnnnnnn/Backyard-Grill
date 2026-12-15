import type {
  GCashPaymentConfig,
  PaymentVerificationStatus,
  PickupOrderRecord,
  PickupOrderStatus,
} from './orders';
import {DEFAULT_GCASH_CONFIG} from './orders';
import type {
  CateringReservationRecord,
  CateringReservationStatus,
} from './catering';
import type {ReservationRecord} from './reservations';
import type {GuestReview} from './reviews';

const ADMIN_BASE = '/api/admin';

export type StaffRole = 'admin' | 'manager' | 'staff';

export interface AdminStatusResponse {
  configured: boolean;
  needsSetup: boolean;
  usingEnvSecret: boolean;
  hasAccounts: boolean;
}

export interface StaffSessionUser {
  id: string;
  name: string;
  username: string;
  role: StaffRole;
  expiresAt?: number;
}

export type StaffAccountStatus = 'approved' | 'pending';

export interface StaffAccountSummary extends StaffSessionUser {
  status: StaffAccountStatus;
  hasPendingReset?: boolean;
  resetRequestedAt?: string | null;
  createdAt: string;
}

export type ActivityCategory =
  | 'reservation'
  | 'review'
  | 'team'
  | 'order'
  | 'inventory'
  | 'product'
  | 'sale'
  | 'attendance'
  | 'announcement'
  | 'settings';

export interface ActivityEntry {
  id: string;
  category: ActivityCategory;
  action: string;
  detail: string;
  actor: string;
  createdAt: string;
}

export interface ReservationSettings {
  maxTablesPerSlot: number;
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  stockQty: number;
  reorderLevel: number;
  unitCost: number;
  supplier: string;
  updatedAt: string;
  updatedBy: string;
}

export type ProductAvailabilityStatus = 'available' | 'low_stock' | 'unavailable';

export interface ProductOverride {
  status: ProductAvailabilityStatus;
  featured: boolean;
  priceOverride: number | null;
  staffNote: string;
  updatedAt: string;
  updatedBy: string;
}

export type SaleChannel = 'dine-in' | 'walk-in' | 'delivery';
export type SalePaymentMethod = 'Cash' | 'GCash' | 'Card' | 'Bank Transfer';

export interface ManualSaleRecord {
  id: string;
  receiptNo: string;
  channel: SaleChannel;
  customerLabel: string;
  itemsSummary: string;
  amount: number;
  paymentMethod: SalePaymentMethod;
  status: 'paid' | 'voided';
  saleDate: string;
  recordedBy: string;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  staffId: string;
  staffName: string;
  staffUsername: string;
  staffRole: StaffRole;
  date: string;
  clockInAt: string;
  clockOutAt: string | null;
  shiftNote: string;
  status: 'clocked-in' | 'completed' | 'excused';
}

export type AnnouncementPriority = 'normal' | 'important' | 'urgent';

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  priority: AnnouncementPriority;
  pinned: boolean;
  authorName: string;
  authorRole: StaffRole;
  createdAt: string;
}

export interface DailySalesReportRow {
  date: string;
  onlineOrdersCount: number;
  onlineRevenue: number;
  posSalesCount: number;
  posRevenue: number;
  totalTransactions: number;
  totalRevenue: number;
}

export interface DailySalesReport {
  summary: {
    totalRevenue: number;
    totalTransactions: number;
    onlineRevenue: number;
    posRevenue: number;
    averageTicket: number;
  };
  daily: DailySalesReportRow[];
  byPaymentMethod: Array<{method: string; revenue: number}>;
  byCategory: Array<{category: string; units: number; revenue: number}>;
  topItems: Array<{
    dishId: string;
    dishName: string;
    category: string;
    units: number;
    revenue: number;
  }>;
}

export interface AdminOverviewResponse {
  currentStaff: StaffSessionUser | null;
  expiresAt: number | null;
  staffAccounts: StaffAccountSummary[];
  reservations: ReservationRecord[];
  cateringReservations: CateringReservationRecord[];
  reservationSettings: ReservationSettings;
  gcashSettings: GCashPaymentConfig;
  orders: PickupOrderRecord[];
  reviews: GuestReview[];
  inventory: InventoryItem[];
  productOverrides: Record<string, ProductOverride>;
  sales: ManualSaleRecord[];
  attendance: AttendanceRecord[];
  announcements: AnnouncementRecord[];
  salesReport: DailySalesReport | null;
  activity: ActivityEntry[];
}

export class AdminAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AdminAuthError';
  }
}

export async function fetchAdminStatus(signal?: AbortSignal): Promise<AdminStatusResponse> {
  const res = await fetch(`${ADMIN_BASE}/status`, {signal});
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.ok !== true) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to check staff portal status.',
    );
  }
  return {
    configured: Boolean(data.configured),
    needsSetup: Boolean(data.needsSetup),
    usingEnvSecret: Boolean(data.usingEnvSecret),
    hasAccounts: Boolean(data.hasAccounts),
  };
}

export interface RegisterStaffInput {
  name: string;
  username: string;
  password: string;
  role?: StaffRole;
}

export interface AuthSuccessResponse {
  token: string | null;
  expiresAt: number | null;
  pendingApproval: boolean;
  staff: StaffSessionUser | null;
  account?: StaffAccountSummary;
}

export async function registerStaffAccount(
  input: RegisterStaffInput,
  activeToken?: string | null,
  signal?: AbortSignal,
): Promise<AuthSuccessResponse> {
  const headers: Record<string, string> = {'Content-Type': 'application/json'};
  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }

  const res = await fetch(`${ADMIN_BASE}/register`, {
    method: 'POST',
    headers,
    body: JSON.stringify(input),
    signal,
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401 && activeToken) {
    throw new AdminAuthError(
      (data && typeof data.error === 'string' && data.error) ||
        'Your staff session has expired. Please sign in again.',
    );
  }
  if (!res.ok || !data || data.ok !== true) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to register staff account.',
    );
  }
  return {
    token: typeof data.token === 'string' ? data.token : null,
    expiresAt: typeof data.expiresAt === 'number' ? data.expiresAt : null,
    pendingApproval: Boolean(data.pendingApproval),
    staff: (data.staff as StaffSessionUser | undefined) ?? null,
    account: (data.account as StaffAccountSummary | undefined) ?? undefined,
  };
}

export async function loginAdmin(
  input: {username?: string; passcode: string; rememberMe?: boolean},
  signal?: AbortSignal,
): Promise<AuthSuccessResponse> {
  const res = await fetch(`${ADMIN_BASE}/login`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(input),
    signal,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.ok !== true || typeof data.token !== 'string') {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) || 'Unable to sign in.',
    );
  }
  return {
    token: data.token,
    expiresAt: typeof data.expiresAt === 'number' ? data.expiresAt : null,
    pendingApproval: false,
    staff: (data.staff as StaffSessionUser | undefined) ?? null,
  };
}

export async function fetchCurrentSession(
  token: string,
  signal?: AbortSignal,
): Promise<{staff: StaffSessionUser | null; expiresAt: number | null}> {
  const res = await fetch(`${ADMIN_BASE}/me`, {
    headers: {Authorization: `Bearer ${token}`},
    signal,
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError(
      (data && typeof data.error === 'string' && data.error) ||
        'Your staff session has expired. Please sign in again.',
    );
  }
  if (!res.ok || !data || data.ok !== true) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to verify current session.',
    );
  }
  return {
    staff: (data.staff as StaffSessionUser | null) ?? null,
    expiresAt: typeof data.expiresAt === 'number' ? data.expiresAt : null,
  };
}

export async function fetchAdminOverview(
  token: string,
  signal?: AbortSignal,
): Promise<AdminOverviewResponse> {
  const res = await fetch(`${ADMIN_BASE}/overview`, {
    headers: {Authorization: `Bearer ${token}`},
    signal,
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError(
      (data && typeof data.error === 'string' && data.error) ||
        'Your staff session has expired. Please sign in again.',
    );
  }
  if (
    !res.ok ||
    !data ||
    data.ok !== true ||
    !Array.isArray(data.reservations) ||
    !Array.isArray(data.reviews)
  ) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to load staff overview.',
    );
  }
  const rawSlotLimit = (data.reservationSettings as {maxTablesPerSlot?: unknown} | undefined)
    ?.maxTablesPerSlot;
  return {
    currentStaff: (data.currentStaff as StaffSessionUser | null) ?? null,
    expiresAt: typeof data.expiresAt === 'number' ? data.expiresAt : null,
    staffAccounts: Array.isArray(data.staffAccounts)
      ? (data.staffAccounts as StaffAccountSummary[])
      : [],
    reservations: data.reservations as ReservationRecord[],
    cateringReservations: Array.isArray(data.cateringReservations)
      ? (data.cateringReservations as CateringReservationRecord[])
      : [],
    reservationSettings: {
      maxTablesPerSlot:
        typeof rawSlotLimit === 'number' && Number.isInteger(rawSlotLimit) ? rawSlotLimit : 8,
    },
    gcashSettings:
      data.gcashSettings && typeof data.gcashSettings === 'object'
        ? {
            enabled: Boolean((data.gcashSettings as GCashPaymentConfig).enabled),
            accountName:
              (data.gcashSettings as GCashPaymentConfig).accountName ||
              DEFAULT_GCASH_CONFIG.accountName,
            mobileNumber:
              (data.gcashSettings as GCashPaymentConfig).mobileNumber ||
              DEFAULT_GCASH_CONFIG.mobileNumber,
            qrDataUrl: (data.gcashSettings as GCashPaymentConfig).qrDataUrl || '',
          }
        : DEFAULT_GCASH_CONFIG,
    orders: Array.isArray(data.orders) ? (data.orders as PickupOrderRecord[]) : [],
    reviews: data.reviews as GuestReview[],
    inventory: Array.isArray(data.inventory) ? (data.inventory as InventoryItem[]) : [],
    productOverrides:
      data.productOverrides && typeof data.productOverrides === 'object'
        ? (data.productOverrides as Record<string, ProductOverride>)
        : {},
    sales: Array.isArray(data.sales) ? (data.sales as ManualSaleRecord[]) : [],
    attendance: Array.isArray(data.attendance) ? (data.attendance as AttendanceRecord[]) : [],
    announcements: Array.isArray(data.announcements)
      ? (data.announcements as AnnouncementRecord[])
      : [],
    salesReport: (data.salesReport as DailySalesReport | null) ?? null,
    activity: Array.isArray(data.activity) ? (data.activity as ActivityEntry[]) : [],
  };
}

export async function updateAdminReservationStatus(
  token: string,
  referenceCode: string,
  status: 'confirmed' | 'cancelled',
): Promise<'confirmed' | 'cancelled'> {
  const res = await fetch(
    `${ADMIN_BASE}/reservations/${encodeURIComponent(referenceCode)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({status}),
    },
  );
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to update reservation status.',
    );
  }
  return data.status === 'cancelled' ? 'cancelled' : 'confirmed';
}

export async function updateAdminCateringStatus(
  token: string,
  referenceCode: string,
  status: CateringReservationStatus,
): Promise<CateringReservationStatus> {
  const res = await fetch(
    `${ADMIN_BASE}/catering-reservations/${encodeURIComponent(referenceCode)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({status}),
    },
  );
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to update catering reservation status.',
    );
  }
  if (data.status === 'confirmed' || data.status === 'cancelled') {
    return data.status;
  }
  return 'pending';
}

export async function updateAdminOrderStatus(
  token: string,
  orderCode: string,
  status: PickupOrderStatus,
): Promise<{status: PickupOrderStatus; updatedAt: string}> {
  const res = await fetch(`${ADMIN_BASE}/orders/${encodeURIComponent(orderCode)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({status}),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to update pickup order status.',
    );
  }
  return {
    status: data.status as PickupOrderStatus,
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
  };
}

export async function updateAdminOrderPaymentStatus(
  token: string,
  orderCode: string,
  paymentStatus: PaymentVerificationStatus,
): Promise<{
  paymentStatus: PaymentVerificationStatus;
  paymentVerifiedAt?: string;
  paymentVerifiedBy?: string;
  updatedAt: string;
}> {
  const res = await fetch(`${ADMIN_BASE}/orders/${encodeURIComponent(orderCode)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({paymentStatus}),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to update GCash payment verification.',
    );
  }
  return {
    paymentStatus: data.paymentStatus as PaymentVerificationStatus,
    paymentVerifiedAt:
      typeof data.paymentVerifiedAt === 'string' ? data.paymentVerifiedAt : undefined,
    paymentVerifiedBy:
      typeof data.paymentVerifiedBy === 'string' ? data.paymentVerifiedBy : undefined,
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
  };
}

export async function deleteAdminReview(token: string, reviewId: string): Promise<void> {
  const res = await fetch(`${ADMIN_BASE}/reviews/${encodeURIComponent(reviewId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to remove review.',
    );
  }
}

export async function requestPasswordReset(
  input: {username: string; newPassword: string},
  signal?: AbortSignal,
): Promise<{username: string}> {
  const res = await fetch(`${ADMIN_BASE}/forgot-password`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(input),
    signal,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.ok !== true) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to submit password reset request.',
    );
  }
  return {
    username: typeof data.username === 'string' ? data.username : input.username,
  };
}

export type StaffReviewAction =
  | 'approve'
  | 'reject'
  | 'approve-reset'
  | 'reject-reset'
  | 'set-password'
  | 'set-role';

export async function reviewStaffRegistration(
  token: string,
  accountId: string,
  action: StaffReviewAction,
  extra?: string | {newPassword?: string; role?: StaffRole},
): Promise<{account?: StaffAccountSummary; removed?: boolean}> {
  const payload: Record<string, unknown> = {action};
  if (action === 'set-password') {
    payload.newPassword = typeof extra === 'string' ? extra : extra?.newPassword;
  } else if (action === 'set-role') {
    payload.role = typeof extra === 'object' ? extra?.role : undefined;
  }

  const res = await fetch(`${ADMIN_BASE}/staff/${encodeURIComponent(accountId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to update staff account.',
    );
  }
  return {
    account: (data.account as StaffAccountSummary | undefined) ?? undefined,
    removed: Boolean(data.removed),
  };
}

export async function updateStaffRole(
  token: string,
  accountId: string,
  role: StaffRole,
): Promise<StaffAccountSummary | undefined> {
  const result = await reviewStaffRegistration(token, accountId, 'set-role', {role});
  return result.account;
}

export async function deleteStaffAccount(token: string, accountId: string): Promise<void> {
  const res = await fetch(`${ADMIN_BASE}/staff/${encodeURIComponent(accountId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to remove staff account.',
    );
  }
}

export async function changeAdminPassword(
  token: string,
  input: {currentPassword: string; newPassword: string},
): Promise<{token?: string; expiresAt?: number}> {
  const res = await fetch(`${ADMIN_BASE}/change-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401 && data?.error !== 'Current password is incorrect.') {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to update password right now.',
    );
  }
  return {
    token: typeof data.token === 'string' ? data.token : undefined,
    expiresAt: typeof data.expiresAt === 'number' ? data.expiresAt : undefined,
  };
}

export async function updateAdminReservationSettings(
  token: string,
  maxTablesPerSlot: number,
): Promise<ReservationSettings> {
  const res = await fetch(`${ADMIN_BASE}/settings`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({maxTablesPerSlot}),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  const nextLimit = (data?.reservationSettings as {maxTablesPerSlot?: unknown} | undefined)
    ?.maxTablesPerSlot;
  if (!res.ok || !data || data.ok !== true || typeof nextLimit !== 'number') {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to update reservation slot limit.',
    );
  }
  return {maxTablesPerSlot: nextLimit};
}

export async function updateAdminGcashSettings(
  token: string,
  gcashSettings: GCashPaymentConfig,
): Promise<GCashPaymentConfig> {
  const res = await fetch(`${ADMIN_BASE}/settings`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({gcashSettings}),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true || !data.gcashSettings) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to update GCash payment settings.',
    );
  }
  return data.gcashSettings as GCashPaymentConfig;
}

// ---------- Inventory API ----------
export async function createInventoryItem(
  token: string,
  input: {
    sku: string;
    name: string;
    category: string;
    unit: string;
    stockQty: number;
    reorderLevel: number;
    unitCost: number;
    supplier: string;
  },
): Promise<InventoryItem> {
  const res = await fetch(`${ADMIN_BASE}/inventory`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true || !data.item) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to add inventory item.',
    );
  }
  return data.item as InventoryItem;
}

export async function updateInventoryItem(
  token: string,
  itemId: string,
  patch: Partial<{
    delta: number;
    stockQty: number;
    name: string;
    category: string;
    unit: string;
    reorderLevel: number;
    unitCost: number;
    supplier: string;
  }>,
): Promise<InventoryItem> {
  const res = await fetch(`${ADMIN_BASE}/inventory/${encodeURIComponent(itemId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(patch),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true || !data.item) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to update inventory item.',
    );
  }
  return data.item as InventoryItem;
}

export async function deleteInventoryItem(token: string, itemId: string): Promise<void> {
  const res = await fetch(`${ADMIN_BASE}/inventory/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
    headers: {Authorization: `Bearer ${token}`},
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to remove inventory item.',
    );
  }
}

// ---------- Products API ----------
export async function updateProductOverride(
  token: string,
  dishId: string,
  patch: Partial<{
    status: ProductAvailabilityStatus;
    featured: boolean;
    priceOverride: number | null;
    staffNote: string;
  }>,
): Promise<ProductOverride> {
  const res = await fetch(`${ADMIN_BASE}/products/${encodeURIComponent(dishId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(patch),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true || !data.override) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to update product status.',
    );
  }
  return data.override as ProductOverride;
}

// ---------- Sales & Reports API ----------
export async function createManualSale(
  token: string,
  input: {
    channel: SaleChannel;
    customerLabel: string;
    itemsSummary: string;
    amount: number;
    paymentMethod: SalePaymentMethod;
    saleDate?: string;
  },
): Promise<ManualSaleRecord> {
  const res = await fetch(`${ADMIN_BASE}/sales`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true || !data.sale) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) || 'Unable to record sale.',
    );
  }
  return data.sale as ManualSaleRecord;
}

export async function updateSaleStatus(
  token: string,
  saleId: string,
  status: 'paid' | 'voided',
): Promise<ManualSaleRecord> {
  const res = await fetch(`${ADMIN_BASE}/sales/${encodeURIComponent(saleId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({status}),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true || !data.sale) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to update sale status.',
    );
  }
  return data.sale as ManualSaleRecord;
}

export async function fetchDailySalesReport(
  token: string,
  range?: {startDate?: string; endDate?: string},
  signal?: AbortSignal,
): Promise<DailySalesReport> {
  const params = new URLSearchParams();
  if (range?.startDate) params.set('startDate', range.startDate);
  if (range?.endDate) params.set('endDate', range.endDate);
  const query = params.toString();
  const res = await fetch(`${ADMIN_BASE}/reports${query ? `?${query}` : ''}`, {
    headers: {Authorization: `Bearer ${token}`},
    signal,
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true || !data.report) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to load daily sales report.',
    );
  }
  return data.report as DailySalesReport;
}

// ---------- Attendance API ----------
export async function clockAttendance(
  token: string,
  action: 'in' | 'out',
  shiftNote = '',
): Promise<AttendanceRecord> {
  const res = await fetch(`${ADMIN_BASE}/attendance/clock`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({action, shiftNote}),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true || !data.record) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to record shift attendance.',
    );
  }
  return data.record as AttendanceRecord;
}

export async function updateAttendanceRecord(
  token: string,
  recordId: string,
  patch: {status?: 'clocked-in' | 'completed' | 'excused'; shiftNote?: string},
): Promise<AttendanceRecord> {
  const res = await fetch(`${ADMIN_BASE}/attendance/${encodeURIComponent(recordId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(patch),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true || !data.record) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to update attendance record.',
    );
  }
  return data.record as AttendanceRecord;
}

// ---------- Announcements API ----------
export async function createAnnouncement(
  token: string,
  input: {title: string; body: string; priority: AnnouncementPriority; pinned: boolean},
): Promise<AnnouncementRecord> {
  const res = await fetch(`${ADMIN_BASE}/announcements`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true || !data.announcement) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to post announcement.',
    );
  }
  return data.announcement as AnnouncementRecord;
}

export async function toggleAnnouncementPin(
  token: string,
  id: string,
  pinned: boolean,
): Promise<AnnouncementRecord> {
  const res = await fetch(`${ADMIN_BASE}/announcements/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({pinned}),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true || !data.announcement) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to update announcement.',
    );
  }
  return data.announcement as AnnouncementRecord;
}

export async function deleteAnnouncement(token: string, id: string): Promise<void> {
  const res = await fetch(`${ADMIN_BASE}/announcements/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {Authorization: `Bearer ${token}`},
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new AdminAuthError('Your staff session has expired. Please sign in again.');
  }
  if (!res.ok || !data || data.ok !== true) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'Unable to delete announcement.',
    );
  }
}
