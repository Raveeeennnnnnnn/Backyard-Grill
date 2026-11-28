import {useState, type FormEvent} from 'react';
import {KeyRound, Moon, Shield, Sliders, Sun, User} from 'lucide-react';
import {
  AdminAuthError,
  changeAdminPassword,
  type StaffSessionUser,
} from '../../data/admin';
import type {ReservationScope, UserPreferences} from '../../utils/preferences';
import type {ToastType} from '../ToastContainer';
import {Button, getSegmentedTabClass} from '../ui/Button';

interface StaffSettingsTabProps {
  token: string;
  currentStaff: StaffSessionUser | null;
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onSessionExpired: (message: string) => void;
  onToast: (type: ToastType, title: string, description?: string) => void;
}

export function StaffSettingsTab({
  token,
  currentStaff,
  preferences,
  onUpdatePreferences,
  onSessionExpired,
  onToast,
}: StaffSettingsTabProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const isEnvSession =
    currentStaff?.id === 'env-admin' || currentStaff?.id === 'env-owner';

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isUpdatingPassword || isEnvSession) return;

    if (!currentPassword.trim()) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (newPassword.trim().length < 8 || newPassword.trim().length > 72) {
      setPasswordError('New password must be between 8 and 72 characters.');
      return;
    }
    if (newPassword.trim() !== confirmNewPassword.trim()) {
      setPasswordError('New passwords do not match.');
      return;
    }
    if (newPassword.trim() === currentPassword.trim()) {
      setPasswordError('New password must be different from your current password.');
      return;
    }

    setIsUpdatingPassword(true);
    setPasswordError('');
    try {
      await changeAdminPassword(token, {
        currentPassword: currentPassword.trim(),
        newPassword: newPassword.trim(),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      onToast('success', 'Password updated', 'Your staff login password has been changed.');
    } catch (err) {
      if (err instanceof AdminAuthError) {
        onSessionExpired(err.message);
        return;
      }
      setPasswordError(
        err instanceof Error ? err.message : 'Unable to update password right now.',
      );
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const cardClass =
    'rounded-xl border border-stone-200 bg-white p-5 dark:border-white/[0.08] dark:bg-[#0f0c09]';
  const inputClass =
    'min-h-[42px] w-full rounded-lg border border-stone-200 bg-[#faf7f2] px-3.5 py-2 text-xs text-stone-900 placeholder:text-stone-400 outline-none focus:border-[#9a6b16] dark:border-white/15 dark:bg-black/40 dark:text-[#efe7d8] dark:placeholder:text-[#8d826f] dark:focus:border-[#cfa24a]';

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <div className={cardClass}>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#8a5d10] dark:text-[#cfa24a]">
            <User className="h-4 w-4" aria-hidden="true" />
            <span>Staff Profile</span>
          </div>

          <dl className="mt-4 divide-y divide-stone-100 border-y border-stone-100 text-xs dark:divide-white/[0.06] dark:border-white/[0.06]">
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-stone-500 dark:text-[#a1968a]">Display name</dt>
              <dd className="font-semibold text-stone-900 dark:text-[#f8edd2]">
                {currentStaff?.name ?? 'Backyard Grill Staff'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-stone-500 dark:text-[#a1968a]">Username</dt>
              <dd className="font-mono text-stone-900 dark:text-[#f8edd2]">
                @{currentStaff?.username ?? 'staff'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-stone-500 dark:text-[#a1968a]">Access level</dt>
              <dd className="inline-flex items-center gap-1.5 font-semibold text-[#7c530e] dark:text-[#e2bd72]">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{currentStaff?.role === 'admin' ? 'Admin / Manager' : 'Staff Member'}</span>
              </dd>
            </div>
          </dl>
        </div>

        <div className={cardClass}>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#8a5d10] dark:text-[#cfa24a]">
            <Sliders className="h-4 w-4" aria-hidden="true" />
            <span>Workspace Preferences</span>
          </div>

          <div className="mt-4 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-stone-900 dark:text-[#f8edd2]">Color theme</p>
                <p className="text-stone-500 dark:text-[#a1968a]">
                  Applies across both the guest website and staff portal
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-xl border border-stone-200 bg-[#faf7f2] p-1 dark:border-white/12 dark:bg-black/35">
                <button
                  type="button"
                  onClick={() => onUpdatePreferences({theme: 'light'})}
                  className={getSegmentedTabClass(preferences.theme === 'light')}
                >
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdatePreferences({theme: 'dark'})}
                  className={getSegmentedTabClass(preferences.theme === 'dark')}
                >
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dark</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4 dark:border-white/[0.06]">
              <div>
                <p className="font-semibold text-stone-900 dark:text-[#f8edd2]">
                  Compact table rows
                </p>
                <p className="text-stone-500 dark:text-[#a1968a]">
                  Fit more reservation rows per screen
                </p>
              </div>
              <Button
                role="switch"
                aria-checked={preferences.compactTables}
                variant={preferences.compactTables ? 'primary' : 'secondary'}
                size="xs"
                onClick={() =>
                  onUpdatePreferences({compactTables: !preferences.compactTables})
                }
                className="min-w-[84px]"
              >
                {preferences.compactTables ? 'Compact' : 'Standard'}
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4 dark:border-white/[0.06]">
              <div>
                <p className="font-semibold text-stone-900 dark:text-[#f8edd2]">
                  Default bookings filter
                </p>
                <p className="text-stone-500 dark:text-[#a1968a]">
                  Initial scope when opening Reservations
                </p>
              </div>
              <select
                aria-label="Default reservation scope"
                value={preferences.defaultReservationScope}
                onChange={(e) =>
                  onUpdatePreferences({
                    defaultReservationScope: e.target.value as ReservationScope,
                  })
                }
                className="min-h-[34px] rounded-md border border-stone-200 bg-[#faf7f2] px-2.5 py-1 text-xs font-medium text-stone-800 outline-none focus:border-[#9a6b16] dark:border-white/15 dark:bg-black/35 dark:text-[#efe7d8]"
              >
                <option value="upcoming">Upcoming</option>
                <option value="today">Today only</option>
                <option value="all">All dates</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className={cardClass}>
        <div className="flex items-center gap-2 text-xs font-semibold text-[#8a5d10] dark:text-[#cfa24a]">
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          <span>Security &amp; Password</span>
        </div>

        {isEnvSession ? (
          <p className="mt-4 rounded-lg border border-stone-200 bg-[#faf7f2] p-4 text-xs leading-relaxed text-stone-600 dark:border-white/10 dark:bg-black/35 dark:text-[#a1968a]">
            You are signed in using the server environment passcode (`ADMIN_PASSCODE`). To update
            that master passcode, change `ADMIN_PASSCODE` in your hosting environment settings.
            Individual staff accounts created in Staff Team can change their passwords directly
            here.
          </p>
        ) : (
          <form noValidate onSubmit={handlePasswordSubmit} className="mt-4 space-y-3.5">
            <div>
              <label
                htmlFor="settings-current-pw"
                className="mb-1.5 block text-xs font-medium text-stone-700 dark:text-[#d2c4aa]"
              >
                Current Password
              </label>
              <input
                id="settings-current-pw"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  if (passwordError) setPasswordError('');
                }}
                placeholder="Enter current password"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="settings-new-pw"
                className="mb-1.5 block text-xs font-medium text-stone-700 dark:text-[#d2c4aa]"
              >
                New Password (Min 8 Characters)
              </label>
              <input
                id="settings-new-pw"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (passwordError) setPasswordError('');
                }}
                placeholder="Enter new password"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="settings-confirm-pw"
                className="mb-1.5 block text-xs font-medium text-stone-700 dark:text-[#d2c4aa]"
              >
                Confirm New Password
              </label>
              <input
                id="settings-confirm-pw"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                value={confirmNewPassword}
                onChange={(e) => {
                  setConfirmNewPassword(e.target.value);
                  if (passwordError) setPasswordError('');
                }}
                placeholder="Repeat new password"
                className={inputClass}
              />
            </div>

            {passwordError && (
              <p className="text-xs font-medium text-red-600 dark:text-red-300">
                {passwordError}
              </p>
            )}

            <Button
              type="submit"
              variant="primary"
              size="md"
              fullWidth
              isLoading={isUpdatingPassword}
              loadingText="Updating Password…"
              leftIcon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
            >
              Update Password
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
