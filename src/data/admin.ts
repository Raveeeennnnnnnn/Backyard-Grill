import type {ReservationRecord} from './reservations';
import type {GuestReview} from './reviews';

const ADMIN_BASE = '/api/admin';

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
  role: 'admin' | 'staff';
}

export type StaffAccountStatus = 'approved' | 'pending';

export interface StaffAccountSummary extends StaffSessionUser {
  status: StaffAccountStatus;
  hasPendingReset?: boolean;
  resetRequestedAt?: string | null;
  createdAt: string;
}

export type ActivityCategory = 'reservation' | 'review' | 'team';

export interface ActivityEntry {
  id: string;
  category: ActivityCategory;
  action: string;
  detail: string;
  actor: string;
  createdAt: string;
}

export interface AdminOverviewResponse {
  currentStaff: StaffSessionUser | null;
  staffAccounts: StaffAccountSummary[];
  reservations: ReservationRecord[];
  reviews: GuestReview[];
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
}

export interface AuthSuccessResponse {
  token: string | null;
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
    pendingApproval: false,
    staff: (data.staff as StaffSessionUser | undefined) ?? null,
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
  return {
    currentStaff: (data.currentStaff as StaffSessionUser | null) ?? null,
    staffAccounts: Array.isArray(data.staffAccounts)
      ? (data.staffAccounts as StaffAccountSummary[])
      : [],
    reservations: data.reservations as ReservationRecord[],
    reviews: data.reviews as GuestReview[],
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
  | 'set-password';

export async function reviewStaffRegistration(
  token: string,
  accountId: string,
  action: StaffReviewAction,
  newPassword?: string,
): Promise<{account?: StaffAccountSummary; removed?: boolean}> {
  const res = await fetch(`${ADMIN_BASE}/staff/${encodeURIComponent(accountId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(
      action === 'set-password' ? {action, newPassword} : {action},
    ),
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
): Promise<void> {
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
}
