import {useState, type FormEvent} from 'react';
import {Eye, EyeOff, KeyRound, Shield, Trash2, UserCheck, UserPlus, Users, X} from 'lucide-react';
import type {StaffAccountSummary, StaffRole, StaffSessionUser} from '../../data/admin';
import {IconButton} from '../ui/Button';

interface StaffTeamTabProps {
  currentStaff: StaffSessionUser | null;
  staffAccounts: StaffAccountSummary[];
  busyReviewStaffId: string | null;
  busyDirectResetId: string | null;
  busyDeleteStaffId: string | null;
  onCreateStaff: (input: {
    name: string;
    username: string;
    password: string;
    role?: StaffRole;
  }) => Promise<boolean>;
  onApproveOrDecline: (
    accountId: string,
    action: 'approve' | 'reject' | 'approve-reset' | 'reject-reset',
  ) => void;
  onChangeRole: (accountId: string, nextRole: StaffRole) => Promise<boolean>;
  onSetDirectPassword: (accountId: string, newPassword: string) => Promise<boolean>;
  onDeleteStaff: (accountId: string) => Promise<boolean>;
}

const ROLE_LABELS: Record<StaffRole, string> = {
  admin: 'Admin',
  manager: 'Manager',
  staff: 'Staff',
};

export function StaffTeamTab({
  currentStaff,
  staffAccounts,
  busyReviewStaffId,
  busyDirectResetId,
  busyDeleteStaffId,
  onCreateStaff,
  onApproveOrDecline,
  onChangeRole,
  onSetDirectPassword,
  onDeleteStaff,
}: StaffTeamTabProps) {
  const isAdmin = currentStaff?.role === 'admin';
  const isManager = currentStaff?.role === 'manager';
  const canManageTeam = isAdmin || isManager;

  const [showAddForm, setShowAddForm] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamUsername, setTeamUsername] = useState('');
  const [teamPassword, setTeamPassword] = useState('');
  const [teamConfirmPassword, setTeamConfirmPassword] = useState('');
  const [showTeamPassword, setShowTeamPassword] = useState(false);
  const [showTeamConfirmPassword, setShowTeamConfirmPassword] = useState(false);
  const [teamRole, setTeamRole] = useState<StaffRole>('staff');
  const [isSubmittingAdd, setIsSubmittingAdd] = useState(false);
  const [formError, setFormError] = useState('');

  const [resettingStaffId, setResettingStaffId] = useState<string | null>(null);
  const [directResetPassword, setDirectResetPassword] = useState('');
  const [showDirectResetPassword, setShowDirectResetPassword] = useState(false);
  const [directResetError, setDirectResetError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyRoleId, setBusyRoleId] = useState<string | null>(null);

  const pendingAccounts = staffAccounts.filter((acc) => acc.status === 'pending');
  const pendingResets = staffAccounts.filter(
    (acc) => acc.status !== 'pending' && Boolean(acc.hasPendingReset),
  );
  const approvedAccounts = staffAccounts.filter((acc) => acc.status !== 'pending');

  const inputClass =
    'min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400';

  const handleAddSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmittingAdd || !canManageTeam) return;

    const cleanName = teamName.trim();
    const cleanUsername = teamUsername.trim().replace(/^@+/, '').toLowerCase();
    const cleanPassword = teamPassword.trim();

    if (cleanName.length < 2) {
      setFormError('Please enter the staff member’s full name.');
      return;
    }
    if (!/^[a-z0-9._-]{3,32}$/.test(cleanUsername)) {
      setFormError(
        'Username must be 3 to 32 characters (letters, numbers, dots, underscores, or hyphens).',
      );
      return;
    }
    if (cleanPassword.length < 8 || cleanPassword.length > 72) {
      setFormError('Password must be between 8 and 72 characters.');
      return;
    }
    if (cleanPassword !== teamConfirmPassword.trim()) {
      setFormError('Passwords do not match.');
      return;
    }

    setIsSubmittingAdd(true);
    setFormError('');
    try {
      const created = await onCreateStaff({
        name: cleanName,
        username: cleanUsername,
        password: cleanPassword,
        role: isAdmin ? teamRole : 'staff',
      });
      if (created) {
        setTeamName('');
        setTeamUsername('');
        setTeamPassword('');
        setTeamConfirmPassword('');
        setShowTeamPassword(false);
        setShowTeamConfirmPassword(false);
        setTeamRole('staff');
        setShowAddForm(false);
      }
    } finally {
      setIsSubmittingAdd(false);
    }
  };

  const handleDirectResetSubmit = async (e: FormEvent, accountId: string) => {
    e.preventDefault();
    if (busyDirectResetId) return;
    const trimmed = directResetPassword.trim();
    if (trimmed.length < 8 || trimmed.length > 72) {
      setDirectResetError('New password must be between 8 and 72 characters.');
      return;
    }
    setDirectResetError('');
    const ok = await onSetDirectPassword(accountId, trimmed);
    if (ok) {
      setResettingStaffId(null);
      setDirectResetPassword('');
      setShowDirectResetPassword(false);
      setDirectResetError('');
    }
  };

  return (
    <div className="space-y-5">
      {!canManageTeam ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <Shield className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <span>
            Signed in as Staff Member. Only Admin or Manager accounts can create team accounts,
            approve registrations, assign roles, reset passwords, or remove accounts.
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400">
            <Users className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <span className="tabular-nums">
              {approvedAccounts.length} approved · {pendingAccounts.length} pending registrations ·{' '}
              {pendingResets.length} reset requests
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowAddForm((prev) => !prev);
              setShowTeamPassword(false);
              setShowTeamConfirmPassword(false);
              setFormError('');
            }}
            className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 sm:w-auto"
          >
            {showAddForm ? (
              <>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Close form</span>
              </>
            ) : (
              <>
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add team member</span>
              </>
            )}
          </button>
        </div>
      )}

      {showAddForm && canManageTeam && (
        <form
          noValidate
          onSubmit={handleAddSubmit}
          className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Create approved account
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              autoComplete="name"
              value={teamName}
              onChange={(e) => {
                setTeamName(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="Enter full name"
              maxLength={60}
              aria-label="Staff full name"
              className={inputClass}
            />
            <input
              type="text"
              autoComplete="username"
              value={teamUsername}
              onChange={(e) => {
                setTeamUsername(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="Enter username"
              maxLength={32}
              aria-label="Staff Username"
              className={inputClass}
            />
            <div className="relative">
              <input
                type={showTeamPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={teamPassword}
                onChange={(e) => {
                  setTeamPassword(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="Password (Min 8 chars)"
                maxLength={72}
                aria-label="Staff Password"
                className={`${inputClass} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowTeamPassword((prev) => !prev)}
                aria-label={showTeamPassword ? 'Hide staff password' : 'Show staff password'}
                className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                {showTeamPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            <div className="relative">
              <input
                type={showTeamConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={teamConfirmPassword}
                onChange={(e) => {
                  setTeamConfirmPassword(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="Confirm Password"
                maxLength={72}
                aria-label="Confirm Staff Password"
                className={`${inputClass} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowTeamConfirmPassword((prev) => !prev)}
                aria-label={
                  showTeamConfirmPassword
                    ? 'Hide confirm staff password'
                    : 'Show confirm staff password'
                }
                className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                {showTeamConfirmPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {isAdmin ? (
              <div className="sm:col-span-2">
                <label
                  htmlFor="new-staff-role"
                  className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Assigned Role
                </label>
                <select
                  id="new-staff-role"
                  value={teamRole}
                  onChange={(e) => setTeamRole(e.target.value as StaffRole)}
                  className={inputClass}
                >
                  <option value="staff">Staff (POS, Orders, Reservations, Attendance, Stock Counts)</option>
                  <option value="manager">Manager (Adds Daily Reports, Full Inventory &amp; Team Staff)</option>
                  <option value="admin">Admin (Full Access &amp; Role Management)</option>
                </select>
              </div>
            ) : (
              <p className="text-xs text-slate-500 sm:col-span-2 dark:text-slate-400">
                Role assigned: Staff Member (Admin privileges required to assign Manager or Admin roles).
              </p>
            )}
          </div>
          {formError && (
            <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">{formError}</p>
          )}
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              disabled={isSubmittingAdd}
              onClick={() => {
                setShowAddForm(false);
                setTeamName('');
                setTeamUsername('');
                setTeamPassword('');
                setTeamConfirmPassword('');
                setShowTeamPassword(false);
                setShowTeamConfirmPassword(false);
                setTeamRole('staff');
                setFormError('');
              }}
              className="min-h-[36px] cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmittingAdd}
              className="min-h-[36px] cursor-pointer rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {isSubmittingAdd ? 'Creating…' : 'Create account'}
            </button>
          </div>
        </form>
      )}

      {pendingAccounts.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 dark:border-amber-800/60 dark:bg-amber-950/20">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-300">
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            <span>Pending staff registrations ({pendingAccounts.length})</span>
          </div>
          <div className="mt-3 divide-y divide-amber-200/70 dark:divide-slate-800">
            {pendingAccounts.map((acc) => {
              const isBusy = busyReviewStaffId === acc.id;
              return (
                <div
                  key={acc.id}
                  className="flex flex-col justify-between gap-3 py-3 text-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{acc.name}</p>
                    <p className="text-slate-600 dark:text-slate-400">
                      @{acc.username} · Requested{' '}
                      {new Date(acc.createdAt).toLocaleDateString('en-PH', {
                        timeZone: 'Asia/Manila',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                  {canManageTeam && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={Boolean(busyReviewStaffId)}
                        onClick={() => onApproveOrDecline(acc.id, 'approve')}
                        className="min-h-[32px] cursor-pointer rounded-md bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {isBusy ? 'Saving…' : 'Approve'}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(busyReviewStaffId)}
                        onClick={() => onApproveOrDecline(acc.id, 'reject')}
                        className="min-h-[32px] cursor-pointer rounded-md border border-rose-300 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {pendingResets.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 dark:border-amber-800/60 dark:bg-amber-950/20">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-300">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>Pending password resets ({pendingResets.length})</span>
          </div>
          <div className="mt-3 divide-y divide-amber-200/70 dark:divide-slate-800">
            {pendingResets.map((acc) => {
              const isBusy = busyReviewStaffId === acc.id;
              const canReviewReset = isAdmin || (isManager && acc.role === 'staff');
              return (
                <div
                  key={acc.id}
                  className="flex flex-col justify-between gap-3 py-3 text-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{acc.name}</p>
                    <p className="text-slate-600 dark:text-slate-400">
                      @{acc.username} · {ROLE_LABELS[acc.role]}
                    </p>
                  </div>
                  {canReviewReset ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={Boolean(busyReviewStaffId)}
                        onClick={() => onApproveOrDecline(acc.id, 'approve-reset')}
                        className="min-h-[32px] cursor-pointer rounded-md bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {isBusy ? 'Saving…' : 'Approve reset'}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(busyReviewStaffId)}
                        onClick={() => onApproveOrDecline(acc.id, 'reject-reset')}
                        className="min-h-[32px] cursor-pointer rounded-md border border-rose-300 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300"
                      >
                        Decline
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Admin approval required
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-4 py-3 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:text-slate-200">
          Active Team Accounts
        </div>
        {approvedAccounts.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            No staff accounts configured yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {approvedAccounts.map((acc) => {
              const isResetOpen = resettingStaffId === acc.id;
              const isConfirmDelete = confirmDeleteId === acc.id;
              const isSelf = currentStaff?.id === acc.id;
              const canEditRow = isAdmin || (isManager && acc.role === 'staff');

              return (
                <div key={acc.id} className="p-4 text-xs">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="break-words font-semibold text-slate-900 dark:text-slate-100">
                          {acc.name}
                        </span>
                        <span className="break-all font-mono text-slate-500 dark:text-slate-400">
                          @{acc.username}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                          <Shield className="h-3 w-3" aria-hidden="true" />
                          {ROLE_LABELS[acc.role]}
                        </span>
                        {isSelf && (
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            · You
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-slate-500 tabular-nums dark:text-slate-400">
                        Added{' '}
                        {new Date(acc.createdAt).toLocaleDateString('en-PH', {
                          timeZone: 'Asia/Manila',
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </div>

                    {canManageTeam && (
                      <div className="flex flex-wrap items-center gap-2">
                        {isAdmin && (
                          <select
                            aria-label={`Role for ${acc.name}`}
                            value={acc.role}
                            disabled={busyRoleId === acc.id}
                            onChange={async (e) => {
                              const nextRole = e.target.value as StaffRole;
                              setBusyRoleId(acc.id);
                              try {
                                await onChangeRole(acc.id, nextRole);
                              } finally {
                                setBusyRoleId(null);
                              }
                            }}
                            className="min-h-[32px] rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                          >
                            <option value="staff">Staff</option>
                            <option value="manager">Manager</option>
                            <option value="admin">Admin</option>
                          </select>
                        )}

                        {canEditRow ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setResettingStaffId(isResetOpen ? null : acc.id);
                                setDirectResetPassword('');
                                setShowDirectResetPassword(false);
                                setDirectResetError('');
                              }}
                              className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <KeyRound className="h-3 w-3" aria-hidden="true" />
                              <span>Reset password</span>
                            </button>

                            {!isSelf &&
                              (isConfirmDelete ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={busyDeleteStaffId === acc.id}
                                    onClick={async () => {
                                      const ok = await onDeleteStaff(acc.id);
                                      if (ok) setConfirmDeleteId(null);
                                    }}
                                    className="min-h-[32px] cursor-pointer rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                                  >
                                    {busyDeleteStaffId === acc.id ? 'Removing…' : 'Confirm'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyDeleteStaffId === acc.id}
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="min-h-[32px] cursor-pointer rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <IconButton
                                  variant="dangerOutline"
                                  size="sm"
                                  disabled={Boolean(busyDeleteStaffId)}
                                  onClick={() => setConfirmDeleteId(acc.id)}
                                  aria-label={`Remove ${acc.name}`}
                                  className="h-8 w-8"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </IconButton>
                              ))}
                          </>
                        ) : (
                          <span className="text-[11px] text-slate-400 dark:text-slate-500">
                            Protected account
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {isResetOpen && canEditRow && (
                    <form
                      noValidate
                      onSubmit={(e) => void handleDirectResetSubmit(e, acc.id)}
                      className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <div className="relative flex-1">
                          <input
                            type={showDirectResetPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={directResetPassword}
                            onChange={(e) => {
                              setDirectResetPassword(e.target.value);
                              if (directResetError) setDirectResetError('');
                            }}
                            placeholder="New Password (8–72 Chars)"
                            maxLength={72}
                            aria-label={`New password for ${acc.name}`}
                            className={`${inputClass} pr-10`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowDirectResetPassword((prev) => !prev)}
                            aria-label={
                              showDirectResetPassword
                                ? `Hide new password for ${acc.name}`
                                : `Show new password for ${acc.name}`
                            }
                            className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          >
                            {showDirectResetPassword ? (
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <button
                            type="submit"
                            disabled={busyDirectResetId === acc.id}
                            className="min-h-[38px] flex-1 cursor-pointer rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 sm:flex-none"
                          >
                            {busyDirectResetId === acc.id ? 'Saving…' : 'Set password'}
                          </button>
                          <button
                            type="button"
                            disabled={busyDirectResetId === acc.id}
                            onClick={() => {
                              setResettingStaffId(null);
                              setDirectResetPassword('');
                              setShowDirectResetPassword(false);
                              setDirectResetError('');
                            }}
                            className="min-h-[38px] flex-1 cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 sm:flex-none dark:border-slate-700 dark:text-slate-300"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                      {directResetError && (
                        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                          {directResetError}
                        </p>
                      )}
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
