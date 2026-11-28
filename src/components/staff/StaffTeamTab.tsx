import {useState, type FormEvent} from 'react';
import {KeyRound, Shield, Trash2, UserCheck, UserPlus, Users, X} from 'lucide-react';
import type {StaffAccountSummary, StaffSessionUser} from '../../data/admin';
import {Button, IconButton} from '../ui/Button';

interface StaffTeamTabProps {
  currentStaff: StaffSessionUser | null;
  staffAccounts: StaffAccountSummary[];
  busyReviewStaffId: string | null;
  busyDirectResetId: string | null;
  busyDeleteStaffId: string | null;
  onCreateStaff: (input: {name: string; username: string; password: string}) => Promise<boolean>;
  onApproveOrDecline: (accountId: string, action: 'approve' | 'reject' | 'approve-reset' | 'reject-reset') => void;
  onSetDirectPassword: (accountId: string, newPassword: string) => Promise<boolean>;
  onDeleteStaff: (accountId: string) => Promise<boolean>;
}

export function StaffTeamTab({
  currentStaff,
  staffAccounts,
  busyReviewStaffId,
  busyDirectResetId,
  busyDeleteStaffId,
  onCreateStaff,
  onApproveOrDecline,
  onSetDirectPassword,
  onDeleteStaff,
}: StaffTeamTabProps) {
  const isAdminManager = currentStaff?.role === 'admin';

  const [showAddForm, setShowAddForm] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamUsername, setTeamUsername] = useState('');
  const [teamPassword, setTeamPassword] = useState('');
  const [teamConfirmPassword, setTeamConfirmPassword] = useState('');
  const [isSubmittingAdd, setIsSubmittingAdd] = useState(false);
  const [formError, setFormError] = useState('');

  const [resettingStaffId, setResettingStaffId] = useState<string | null>(null);
  const [directResetPassword, setDirectResetPassword] = useState('');
  const [directResetError, setDirectResetError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const pendingAccounts = staffAccounts.filter((acc) => acc.status === 'pending');
  const pendingResets = staffAccounts.filter(
    (acc) => acc.status !== 'pending' && Boolean(acc.hasPendingReset),
  );
  const approvedAccounts = staffAccounts.filter((acc) => acc.status !== 'pending');

  const inputClass =
    'min-h-[40px] w-full rounded-lg border border-stone-200 bg-[#faf7f2] px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 outline-none focus:border-[#9a6b16] dark:border-white/15 dark:bg-black/40 dark:text-[#efe7d8] dark:placeholder:text-[#8d826f] dark:focus:border-[#cfa24a]';

  const handleAddSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmittingAdd) return;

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
      });
      if (created) {
        setTeamName('');
        setTeamUsername('');
        setTeamPassword('');
        setTeamConfirmPassword('');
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
      setDirectResetError('');
    }
  };

  return (
    <div className="space-y-6">
      {!isAdminManager && (
        <div className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-white p-4 text-xs text-stone-600 dark:border-white/[0.08] dark:bg-[#0f0c09] dark:text-[#a1968a]">
          <Shield className="h-4 w-4 shrink-0 text-[#9a6b16] dark:text-[#cfa24a]" aria-hidden="true" />
          <span>
            Signed in as Staff Member. Only Admin / Manager accounts can add team members,
            approve registrations, reset passwords, or remove accounts.
          </span>
        </div>
      )}
      {isAdminManager && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-4 dark:border-white/[0.08] dark:bg-[#0f0c09]">
          <div className="flex items-center gap-2.5 text-xs text-stone-600 dark:text-[#a1968a]">
            <Users className="h-4 w-4 text-[#9a6b16] dark:text-[#cfa24a]" aria-hidden="true" />
            <span className="tabular-nums">
              {approvedAccounts.length} approved · {pendingAccounts.length} pending registrations ·{' '}
              {pendingResets.length} reset requests
            </span>
          </div>
          <Button
            variant={showAddForm ? 'secondary' : 'primary'}
            size="sm"
            onClick={() => {
              setShowAddForm((prev) => !prev);
              setFormError('');
            }}
            leftIcon={
              showAddForm ? (
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              )
            }
          >
            {showAddForm ? 'Close form' : 'Add staff member'}
          </Button>
        </div>
      )}

      {showAddForm && isAdminManager && (
        <form
          noValidate
          onSubmit={handleAddSubmit}
          className="rounded-xl border border-stone-200 bg-white p-5 dark:border-[#cfa24a]/30 dark:bg-[#0f0c09]"
        >
          <h3 className="text-sm font-semibold text-stone-900 dark:text-[#f8edd2]">
            Create approved staff account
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
              placeholder="Full Name"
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
              placeholder="Username (e.g. juan.cruz)"
              maxLength={32}
              aria-label="Staff Username"
              className={inputClass}
            />
            <input
              type="password"
              autoComplete="new-password"
              value={teamPassword}
              onChange={(e) => {
                setTeamPassword(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="Password (Min 8 Chars)"
              maxLength={72}
              aria-label="Staff Password"
              className={inputClass}
            />
            <input
              type="password"
              autoComplete="new-password"
              value={teamConfirmPassword}
              onChange={(e) => {
                setTeamConfirmPassword(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="Confirm Password"
              maxLength={72}
              aria-label="Confirm Staff Password"
              className={inputClass}
            />
          </div>
          {formError && (
            <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-300">{formError}</p>
          )}
          <div className="mt-4 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={isSubmittingAdd}
              onClick={() => {
                setShowAddForm(false);
                setTeamName('');
                setTeamUsername('');
                setTeamPassword('');
                setTeamConfirmPassword('');
                setFormError('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmittingAdd}
              loadingText="Creating…"
            >
              Create staff account
            </Button>
          </div>
        </form>
      )}

      {pendingAccounts.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 dark:border-[#cfa24a]/40 dark:bg-[#cfa24a]/[0.06]">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-[#e2bd72]">
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            <span>Pending staff registrations ({pendingAccounts.length})</span>
          </div>
          <div className="mt-3 divide-y divide-amber-200/70 dark:divide-white/[0.08]">
            {pendingAccounts.map((acc) => {
              const isBusy = busyReviewStaffId === acc.id;
              return (
                <div
                  key={acc.id}
                  className="flex flex-col justify-between gap-3 py-3 text-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-semibold text-stone-900 dark:text-[#f8edd2]">{acc.name}</p>
                    <p className="text-stone-600 dark:text-[#a1968a]">
                      @{acc.username} · Requested{' '}
                      {new Date(acc.createdAt).toLocaleDateString('en-PH', {
                        timeZone: 'Asia/Manila',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                  {isAdminManager && (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="success"
                        size="xs"
                        isLoading={isBusy}
                        disabled={Boolean(busyReviewStaffId && !isBusy)}
                        loadingText="Saving…"
                        onClick={() => onApproveOrDecline(acc.id, 'approve')}
                      >
                        Approve
                      </Button>
                      <Button
                        variant="dangerOutline"
                        size="xs"
                        disabled={Boolean(busyReviewStaffId)}
                        onClick={() => onApproveOrDecline(acc.id, 'reject')}
                      >
                        Decline
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {pendingResets.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 dark:border-[#cfa24a]/40 dark:bg-[#cfa24a]/[0.06]">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-[#e2bd72]">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>Pending password resets ({pendingResets.length})</span>
          </div>
          <div className="mt-3 divide-y divide-amber-200/70 dark:divide-white/[0.08]">
            {pendingResets.map((acc) => {
              const isBusy = busyReviewStaffId === acc.id;
              return (
                <div
                  key={acc.id}
                  className="flex flex-col justify-between gap-3 py-3 text-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-semibold text-stone-900 dark:text-[#f8edd2]">{acc.name}</p>
                    <p className="text-stone-600 dark:text-[#a1968a]">@{acc.username}</p>
                  </div>
                  {isAdminManager && (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="success"
                        size="xs"
                        isLoading={isBusy}
                        disabled={Boolean(busyReviewStaffId && !isBusy)}
                        loadingText="Saving…"
                        onClick={() => onApproveOrDecline(acc.id, 'approve-reset')}
                      >
                        Approve reset
                      </Button>
                      <Button
                        variant="dangerOutline"
                        size="xs"
                        disabled={Boolean(busyReviewStaffId)}
                        onClick={() => onApproveOrDecline(acc.id, 'reject-reset')}
                      >
                        Decline
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-white/[0.08] dark:bg-[#0f0c09]">
        <div className="border-b border-stone-200 px-4 py-3 text-xs font-semibold text-stone-700 dark:border-white/[0.08] dark:text-[#f8edd2]">
          Active team accounts
        </div>
        {approvedAccounts.length === 0 ? (
          <p className="p-6 text-center text-xs text-stone-500 dark:text-[#a1968a]">
            No database staff accounts configured yet.
          </p>
        ) : (
          <div className="divide-y divide-stone-100 dark:divide-white/[0.06]">
            {approvedAccounts.map((acc) => {
              const isResetOpen = resettingStaffId === acc.id;
              const isConfirmDelete = confirmDeleteId === acc.id;
              const isSelf = currentStaff?.id === acc.id;

              return (
                <div key={acc.id} className="p-4 text-xs">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-stone-900 dark:text-[#f8edd2]">
                          {acc.name}
                        </span>
                        <span className="text-stone-500 dark:text-[#a1968a]">
                          @{acc.username}
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-[#7c530e] dark:text-[#e2bd72]">
                          <Shield className="h-3 w-3" aria-hidden="true" />
                          {acc.role === 'admin' ? 'Admin' : 'Staff'}
                        </span>
                        {isSelf && (
                          <span className="font-medium text-emerald-700 dark:text-emerald-300">
                            · You
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-stone-500 tabular-nums dark:text-[#a1968a]">
                        Added{' '}
                        {new Date(acc.createdAt).toLocaleDateString('en-PH', {
                          timeZone: 'Asia/Manila',
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </div>

                    {isAdminManager && (
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => {
                            setResettingStaffId(isResetOpen ? null : acc.id);
                            setDirectResetPassword('');
                            setDirectResetError('');
                          }}
                          leftIcon={<KeyRound className="h-3 w-3" aria-hidden="true" />}
                        >
                          Reset password
                        </Button>

                        {!isSelf &&
                          (isConfirmDelete ? (
                            <>
                              <Button
                                variant="danger"
                                size="xs"
                                isLoading={busyDeleteStaffId === acc.id}
                                loadingText="Removing…"
                                onClick={async () => {
                                  const ok = await onDeleteStaff(acc.id);
                                  if (ok) setConfirmDeleteId(null);
                                }}
                              >
                                Confirm remove
                              </Button>
                              <Button
                                variant="secondary"
                                size="xs"
                                disabled={busyDeleteStaffId === acc.id}
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Cancel
                              </Button>
                            </>
                          ) : (
                            <IconButton
                              variant="dangerOutline"
                              size="sm"
                              disabled={Boolean(busyDeleteStaffId)}
                              onClick={() => setConfirmDeleteId(acc.id)}
                              aria-label={`Remove ${acc.name}`}
                              className="h-[34px] w-[34px]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </IconButton>
                          ))}
                      </div>
                    )}
                  </div>

                  {isResetOpen && (
                    <form
                      noValidate
                      onSubmit={(e) => void handleDirectResetSubmit(e, acc.id)}
                      className="mt-3 space-y-2 border-t border-stone-100 pt-3 dark:border-white/[0.06]"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          type="password"
                          autoComplete="new-password"
                          value={directResetPassword}
                          onChange={(e) => {
                            setDirectResetPassword(e.target.value);
                            if (directResetError) setDirectResetError('');
                          }}
                          placeholder="New Password (8–72 Chars)"
                          maxLength={72}
                          aria-label={`New password for ${acc.name}`}
                          className={inputClass}
                        />
                        <div className="flex shrink-0 gap-2">
                          <Button
                            type="submit"
                            variant="primary"
                            size="sm"
                            isLoading={busyDirectResetId === acc.id}
                            loadingText="Saving…"
                            className="flex-1 sm:flex-none"
                          >
                            Set password
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={busyDirectResetId === acc.id}
                            onClick={() => {
                              setResettingStaffId(null);
                              setDirectResetPassword('');
                              setDirectResetError('');
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                      {directResetError && (
                        <p className="text-xs font-medium text-red-600 dark:text-red-300">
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
