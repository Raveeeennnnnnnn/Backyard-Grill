import {useEffect, useRef, useState, type ChangeEvent, type FormEvent} from 'react';
import {
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Moon,
  QrCode,
  Shield,
  Sliders,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import {
  AdminAuthError,
  changeAdminPassword,
  updateAdminGcashSettings,
  updateAdminReservationSettings,
  type StaffRole,
  type StaffSessionUser,
} from '../../data/admin';
import {DEFAULT_GCASH_CONFIG, type GCashPaymentConfig} from '../../data/orders';
import {compressRasterImageToDataUrl} from '../../utils/imageUpload';
import type {ReservationScope, UserPreferences} from '../../utils/preferences';
import type {ToastType} from '../ToastContainer';

interface StaffSettingsTabProps {
  token: string;
  currentStaff: StaffSessionUser | null;
  sessionExpiresAt: number | null;
  preferences: UserPreferences;
  maxTablesPerSlot: number;
  gcashSettings: GCashPaymentConfig;
  onSlotLimitUpdated: (nextLimit: number) => void;
  onGcashSettingsUpdated: (nextSettings: GCashPaymentConfig) => void;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onTokenRefreshed: (token: string, expiresAt?: number | null) => void;
  onSessionExpired: (message: string) => void;
  onToast: (type: ToastType, title: string, description?: string) => void;
}

const ACCESS_LABELS: Record<StaffRole, string> = {
  admin: 'Administrator (Full Access)',
  manager: 'Manager (Operations & Reports)',
  staff: 'Staff Member (Frontline Operations)',
};

export function StaffSettingsTab({
  token,
  currentStaff,
  sessionExpiresAt,
  preferences,
  maxTablesPerSlot,
  gcashSettings,
  onSlotLimitUpdated,
  onGcashSettingsUpdated,
  onUpdatePreferences,
  onTokenRefreshed,
  onSessionExpired,
  onToast,
}: StaffSettingsTabProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const [slotLimitInput, setSlotLimitInput] = useState(String(maxTablesPerSlot));
  const [isSavingSlotLimit, setIsSavingSlotLimit] = useState(false);

  const [gcashEnabled, setGcashEnabled] = useState<boolean>(gcashSettings.enabled);
  const [gcashAccountName, setGcashAccountName] = useState<string>(gcashSettings.accountName);
  const [gcashMobileNumber, setGcashMobileNumber] = useState<string>(gcashSettings.mobileNumber);
  const [gcashQrDataUrl, setGcashQrDataUrl] = useState<string>(gcashSettings.qrDataUrl || '');
  const [gcashError, setGcashError] = useState('');
  const [isSavingGcash, setIsSavingGcash] = useState(false);
  const [isProcessingQr, setIsProcessingQr] = useState(false);
  const qrFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSlotLimitInput(String(maxTablesPerSlot));
  }, [maxTablesPerSlot]);

  useEffect(() => {
    setGcashEnabled(gcashSettings.enabled);
    setGcashAccountName(gcashSettings.accountName || DEFAULT_GCASH_CONFIG.accountName);
    setGcashMobileNumber(gcashSettings.mobileNumber || DEFAULT_GCASH_CONFIG.mobileNumber);
    setGcashQrDataUrl(gcashSettings.qrDataUrl || '');
    setGcashError('');
  }, [gcashSettings]);

  const isEnvSession =
    currentStaff?.id === 'env-admin' || currentStaff?.id === 'env-owner';
  const canEditCapacity =
    currentStaff?.role === 'admin' || currentStaff?.role === 'manager';

  const handleSaveSlotLimit = async () => {
    if (isSavingSlotLimit || !canEditCapacity) return;
    const parsed = Number.parseInt(slotLimitInput.trim(), 10);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 50) {
      onToast('error', 'Invalid limit', 'Tables per time slot must be between 1 and 50.');
      return;
    }

    setIsSavingSlotLimit(true);
    try {
      const saved = await updateAdminReservationSettings(token, parsed);
      onSlotLimitUpdated(saved.maxTablesPerSlot);
      onToast(
        'success',
        'Slot capacity updated',
        `Each reservation time slot now accepts up to ${saved.maxTablesPerSlot} tables.`,
      );
    } catch (err) {
      if (err instanceof AdminAuthError) {
        onSessionExpired(err.message);
        return;
      }
      onToast(
        'error',
        'Update failed',
        err instanceof Error ? err.message : 'Unable to save slot capacity right now.',
      );
    } finally {
      setIsSavingSlotLimit(false);
    }
  };

  const handleQrFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !canEditCapacity) return;
    setIsProcessingQr(true);
    setGcashError('');
    try {
      const compressed = await compressRasterImageToDataUrl(file, {
        maxDim: 320,
        preferPng: true,
        label: 'QR code image',
      });
      setGcashQrDataUrl(compressed);
      onToast('info', 'QR image ready', 'Click Save GCash Settings to store it with your settings.');
    } catch (err) {
      setGcashError(err instanceof Error ? err.message : 'Unable to process QR image.');
    } finally {
      setIsProcessingQr(false);
    }
  };

  const handleSaveGcashSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (isSavingGcash || !canEditCapacity) return;
    const cleanName = gcashAccountName.trim();
    const digitsOnly = gcashMobileNumber.replace(/[^\d]/g, '');
    if (cleanName.length < 2 || cleanName.length > 80) {
      setGcashError('Please enter a GCash account name (2–80 characters).');
      return;
    }
    if (!/^(09\d{9}|639\d{9}|9\d{9})$/.test(digitsOnly)) {
      setGcashError('Please enter a valid PH GCash mobile number (e.g. 0920 797 5069).');
      return;
    }

    setIsSavingGcash(true);
    setGcashError('');
    try {
      const saved = await updateAdminGcashSettings(token, {
        enabled: gcashEnabled,
        accountName: cleanName,
        mobileNumber: gcashMobileNumber.trim(),
        qrDataUrl: gcashQrDataUrl,
      });
      onGcashSettingsUpdated(saved);
      onToast(
        'success',
        'GCash settings saved',
        saved.enabled
          ? `Customers can now pay via GCash to ${saved.mobileNumber}.`
          : 'Online GCash payment option is currently disabled.',
      );
    } catch (err) {
      if (err instanceof AdminAuthError) {
        onSessionExpired(err.message);
        return;
      }
      setGcashError(
        err instanceof Error ? err.message : 'Unable to save GCash settings right now.',
      );
    } finally {
      setIsSavingGcash(false);
    }
  };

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
      const result = await changeAdminPassword(token, {
        currentPassword: currentPassword.trim(),
        newPassword: newPassword.trim(),
      });
      if (result.token) {
        onTokenRefreshed(result.token, result.expiresAt ?? null);
      }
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
    'rounded-xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900';
  const inputClass =
    'min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400';

  const expiresFormatted = sessionExpiresAt
    ? new Date(sessionExpiresAt).toLocaleString('en-PH', {
        timeZone: 'Asia/Manila',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'Session active';

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <div className={cardClass}>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            <User className="h-4 w-4" aria-hidden="true" />
            <span>Staff Profile &amp; Session</span>
          </div>

          <dl className="mt-4 divide-y divide-slate-100 border-y border-slate-100 text-xs dark:divide-slate-800 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
              <dt className="text-slate-500 dark:text-slate-400">Display name</dt>
              <dd className="min-w-0 break-words text-right font-semibold text-slate-900 dark:text-slate-100">
                {currentStaff?.name ?? 'Backyard Grill Staff'}
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
              <dt className="text-slate-500 dark:text-slate-400">Username</dt>
              <dd className="min-w-0 break-all text-right font-mono text-slate-900 dark:text-slate-100">
                @{currentStaff?.username ?? 'staff'}
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
              <dt className="text-slate-500 dark:text-slate-400">Access level</dt>
              <dd className="inline-flex min-w-0 items-center gap-1.5 text-right font-semibold text-indigo-600 dark:text-indigo-400">
                <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{currentStaff ? ACCESS_LABELS[currentStaff.role] : 'Staff Member'}</span>
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
              <dt className="text-slate-500 dark:text-slate-400">Auto-expires</dt>
              <dd className="inline-flex items-center gap-1.5 font-mono text-slate-700 tabular-nums dark:text-slate-300">
                <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                <span>{expiresFormatted}</span>
              </dd>
            </div>
          </dl>
        </div>

        <div className={cardClass}>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            <Sliders className="h-4 w-4" aria-hidden="true" />
            <span>Workspace &amp; Capacity</span>
          </div>

          <div className="mt-4 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  Tables per time slot
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  Maximum confirmed online tables allowed per slot (1–50)
                  {!canEditCapacity && ' · Admin / Manager only'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={50}
                  disabled={!canEditCapacity}
                  aria-label="Maximum tables per time slot"
                  value={slotLimitInput}
                  onChange={(e) => setSlotLimitInput(e.target.value)}
                  className="min-h-[34px] w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-center text-xs font-semibold text-slate-900 tabular-nums outline-none focus:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <button
                  type="button"
                  disabled={!canEditCapacity || isSavingSlotLimit}
                  onClick={() => void handleSaveSlotLimit()}
                  className="min-h-[34px] cursor-pointer rounded-md bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSavingSlotLimit ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">Color theme</p>
                <p className="text-slate-500 dark:text-slate-400">
                  Switch portal light or dark surface contrast
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => onUpdatePreferences({theme: 'light'})}
                  className={`inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                    preferences.theme === 'light'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdatePreferences({theme: 'dark'})}
                  className={`inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                    preferences.theme === 'dark'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dark</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  Compact table rows
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  Fit more operational rows per screen
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.compactTables}
                onClick={() =>
                  onUpdatePreferences({compactTables: !preferences.compactTables})
                }
                className={`min-h-[32px] min-w-[88px] cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  preferences.compactTables
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {preferences.compactTables ? 'Compact' : 'Standard'}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  Default bookings filter
                </p>
                <p className="text-slate-500 dark:text-slate-400">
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
                className="min-h-[34px] w-full rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500 sm:w-auto dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                <option value="upcoming">Upcoming</option>
                <option value="today">Today only</option>
                <option value="all">All dates</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className={cardClass}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#007DFE]">
              <Smartphone className="h-4 w-4" aria-hidden="true" />
              <span>Pay via GCash Configuration</span>
            </div>
            {!canEditCapacity && (
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Admin / Manager only
              </span>
            )}
          </div>

          <form noValidate onSubmit={handleSaveGcashSettings} className="mt-4 space-y-3.5 text-xs">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950">
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  Accept GCash Checkout
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Show Pay via GCash option to pickup &amp; dine-in customers
                </p>
              </div>
              <button
                type="button"
                role="switch"
                disabled={!canEditCapacity}
                aria-checked={gcashEnabled}
                onClick={() => setGcashEnabled((prev) => !prev)}
                className={`min-h-[32px] min-w-[76px] cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                  gcashEnabled
                    ? 'bg-[#007DFE] text-white'
                    : 'border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {gcashEnabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-gcash-name"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  GCash Account Name
                </label>
                <input
                  id="settings-gcash-name"
                  type="text"
                  maxLength={80}
                  disabled={!canEditCapacity}
                  value={gcashAccountName}
                  onChange={(e) => {
                    setGcashAccountName(e.target.value);
                    if (gcashError) setGcashError('');
                  }}
                  placeholder="Backyard Grill Lucban"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="settings-gcash-number"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  GCash Mobile Number
                </label>
                <input
                  id="settings-gcash-number"
                  type="tel"
                  inputMode="tel"
                  maxLength={20}
                  disabled={!canEditCapacity}
                  value={gcashMobileNumber}
                  onChange={(e) => {
                    setGcashMobileNumber(e.target.value);
                    if (gcashError) setGcashError('');
                  }}
                  placeholder="0920 797 5069"
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex flex-col items-start gap-3.5 min-[390px]:flex-row min-[390px]:items-center">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700">
                  {gcashQrDataUrl ? (
                    <img
                      src={gcashQrDataUrl}
                      alt="Uploaded GCash QR preview"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <QrCode className="h-8 w-8 text-[#007DFE]/75" aria-hidden="true" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      Official GCash QR Image
                    </p>
                    <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                      {gcashQrDataUrl
                        ? 'Custom store GCash QR saved for staff records. Customers pay via Express Transfer number & reference upload.'
                        : 'Optional: Store your printed GCash / QRPh image for staff reference. Customers pay via Express Transfer number.'}
                    </p>
                  </div>

                  {canEditCapacity && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={qrFileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => void handleQrFileChange(e)}
                        className="sr-only"
                        aria-label="Upload Official GCash QR Image"
                      />
                      <button
                        type="button"
                        disabled={isProcessingQr || isSavingGcash}
                        onClick={() => qrFileInputRef.current?.click()}
                        className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isProcessingQr ? 'Processing…' : 'Upload QR Image'}</span>
                      </button>

                      {gcashQrDataUrl && (
                        <button
                          type="button"
                          disabled={isSavingGcash}
                          onClick={() => setGcashQrDataUrl('')}
                          className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>Remove Custom QR</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {gcashError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {gcashError}
              </p>
            )}

            <button
              type="submit"
              disabled={!canEditCapacity || isSavingGcash || isProcessingQr}
              className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#007DFE] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0069d6] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Smartphone className="h-4 w-4" aria-hidden="true" />
              <span>{isSavingGcash ? 'Saving GCash Settings…' : 'Save GCash Settings'}</span>
            </button>
          </form>
        </div>

        <div className={cardClass}>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>Security &amp; Password</span>
          </div>

          {isEnvSession ? (
            <p className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              You are signed in using the server environment passcode (
              <code className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[11px] dark:bg-slate-800">
                ADMIN_PASSCODE
              </code>
              ). To update that master passcode, change{' '}
              <code className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[11px] dark:bg-slate-800">
                ADMIN_PASSCODE
              </code>{' '}
              in your hosting environment settings. Individual staff accounts created in Staff Team
              can change their passwords directly here.
            </p>
          ) : (
            <form noValidate onSubmit={handlePasswordSubmit} className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="settings-current-pw"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Current Password
                </label>
                <div className="relative">
                  <input
                    id="settings-current-pw"
                    type={showCurrentPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                    }}
                    placeholder="Enter current password"
                    className={`${inputClass} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword((prev) => !prev)}
                    aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                    className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="settings-new-pw"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  New Password (Min 8 Characters)
                </label>
                <div className="relative">
                  <input
                    id="settings-new-pw"
                    type={showNewPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                    }}
                    placeholder="Enter new password"
                    className={`${inputClass} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                    className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="settings-confirm-pw"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    id="settings-confirm-pw"
                    type={showConfirmNewPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    value={confirmNewPassword}
                    onChange={(e) => {
                      setConfirmNewPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                    }}
                    placeholder="Repeat new password"
                    className={`${inputClass} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmNewPassword((prev) => !prev)}
                    aria-label={
                      showConfirmNewPassword ? 'Hide confirm new password' : 'Show confirm new password'
                    }
                    className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    {showConfirmNewPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {passwordError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {passwordError}
                </p>
              )}

              <button
                type="submit"
                disabled={isUpdatingPassword}
                className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                <span>{isUpdatingPassword ? 'Updating Password…' : 'Update Password'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
