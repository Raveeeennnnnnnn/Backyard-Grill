import {useEffect, useState, type FormEvent} from 'react';
import {AnimatePresence, MotionConfig, motion} from 'motion/react';
import {Check, Eye, EyeOff, KeyRound, Lock, Moon, ShieldCheck, Sun, UserPlus} from 'lucide-react';
import {
  loginAdmin,
  registerStaffAccount,
  requestPasswordReset,
  type AdminStatusResponse,
  type StaffSessionUser,
} from '../../data/admin';
import {IconButton} from '../ui/Button';

type AuthMode = 'login' | 'register' | 'forgot';

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

const REMEMBER_ME_KEY = 'bg_staff_remember_me';
const REMEMBERED_USERNAME_KEY = 'bg_staff_remembered_username';

function readRememberMeDefault(): boolean {
  try {
    return window.localStorage.getItem(REMEMBER_ME_KEY) === 'true';
  } catch {
    return false;
  }
}

function readRememberedUsername(): string {
  try {
    if (window.localStorage.getItem(REMEMBER_ME_KEY) !== 'true') return '';
    return window.localStorage.getItem(REMEMBERED_USERNAME_KEY) ?? '';
  } catch {
    return '';
  }
}

function scorePasswordStrength(password: string): {score: number; label: string} {
  const trimmed = password.trim();
  if (!trimmed) return {score: 0, label: ''};
  let score = 1;
  if (trimmed.length >= 8) score += 1;
  if (/[A-Z]/.test(trimmed) && /[a-z]/.test(trimmed) && /\d/.test(trimmed)) score += 1;
  if (trimmed.length >= 12 || /[^A-Za-z0-9]/.test(trimmed)) score += 1;
  const labels = ['', 'Too short', 'Fair', 'Strong', 'Very strong'];
  return {score, label: labels[score] ?? 'Strong'};
}

interface StaffAuthViewProps {
  statusInfo: AdminStatusResponse | null;
  isLoadingStatus: boolean;
  initialError?: string;
  initialMode?: AuthMode;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  onClearInitialError?: () => void;
  onRetryStatus?: () => void;
  onAuthSuccess: (payload: {
    token: string;
    expiresAt: number | null;
    staff: StaffSessionUser | null;
    rememberMe: boolean;
    needsSetupCleared?: boolean;
  }) => void;
}

export function StaffAuthView({
  statusInfo,
  isLoadingStatus,
  initialError = '',
  initialMode,
  theme = 'dark',
  onToggleTheme,
  onClearInitialError,
  onRetryStatus,
  onAuthSuccess,
}: StaffAuthViewProps) {
  const [authMode, setAuthMode] = useState<AuthMode>(
    initialMode ?? (statusInfo?.needsSetup ? 'register' : 'login'),
  );

  const [loginUsername, setLoginUsername] = useState(() => readRememberedUsername());
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => readRememberMeDefault());

  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);

  const [forgotUsername, setForgotUsername] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showForgotConfirmPassword, setShowForgotConfirmPassword] = useState(false);

  const [authError, setAuthError] = useState(initialError);
  const [errorPulseKey, setErrorPulseKey] = useState(0);
  const [authSuccessMsg, setAuthSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setAuthError(initialError);
    if (initialError) {
      setErrorPulseKey((k) => k + 1);
    }
  }, [initialError]);

  const effectiveMode: AuthMode = statusInfo?.needsSetup ? 'register' : authMode;

  const triggerError = (msg: string) => {
    setAuthError(msg);
    setErrorPulseKey((k) => k + 1);
  };

  const clearError = () => {
    if (authError) setAuthError('');
    if (initialError) onClearInitialError?.();
  };

  const switchAuthMode = (nextMode: AuthMode) => {
    setAuthMode(nextMode);
    setAuthError('');
    onClearInitialError?.();
    setAuthSuccessMsg('');
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedPass = passcode.trim();
    if (!trimmedPass) {
      triggerError('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    setAuthError('');
    onClearInitialError?.();
    try {
      const cleanLoginUsername = loginUsername.trim().replace(/^@+/, '').toLowerCase();
      const result = await loginAdmin({
        username: cleanLoginUsername || undefined,
        passcode: trimmedPass,
        rememberMe,
      });
      try {
        if (rememberMe) {
          window.localStorage.setItem(REMEMBER_ME_KEY, 'true');
          if (cleanLoginUsername) {
            window.localStorage.setItem(REMEMBERED_USERNAME_KEY, cleanLoginUsername);
          } else {
            window.localStorage.removeItem(REMEMBERED_USERNAME_KEY);
          }
        } else {
          window.localStorage.removeItem(REMEMBER_ME_KEY);
          window.localStorage.removeItem(REMEMBERED_USERNAME_KEY);
        }
      } catch {
        // Ignore storage restrictions
      }
      setPasscode('');
      setShowPasscode(false);
      if (result.token) {
        onAuthSuccess({
          token: result.token,
          expiresAt: result.expiresAt,
          staff: result.staff,
          rememberMe,
        });
      }
    } catch (err) {
      triggerError(err instanceof Error ? err.message : 'Incorrect credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePublicRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanName = regName.trim();
    const cleanUsername = regUsername.trim().replace(/^@+/, '').toLowerCase();
    const cleanPassword = regPassword.trim();

    if (cleanName.length < 2) {
      triggerError('Please enter the staff member’s full name.');
      return;
    }
    if (!/^[a-z0-9._-]{3,32}$/.test(cleanUsername)) {
      triggerError(
        'Username must be 3 to 32 characters (letters, numbers, dots, underscores, or hyphens).',
      );
      return;
    }
    if (cleanPassword.length < 8 || cleanPassword.length > 72) {
      triggerError('Password must be between 8 and 72 characters.');
      return;
    }
    if (cleanPassword !== regConfirmPassword.trim()) {
      triggerError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    setAuthError('');
    onClearInitialError?.();
    setAuthSuccessMsg('');
    try {
      const result = await registerStaffAccount({
        name: cleanName,
        username: cleanUsername,
        password: cleanPassword,
      });
      setRegName('');
      setRegUsername('');
      setRegPassword('');
      setRegConfirmPassword('');
      setShowRegPassword(false);

      if (result.pendingApproval || !result.token) {
        setLoginUsername(cleanUsername);
        setAuthMode('login');
        setAuthSuccessMsg(
          `Registration submitted for @${cleanUsername}. An admin or manager must approve your account before you can sign in.`,
        );
        return;
      }

      onAuthSuccess({
        token: result.token,
        expiresAt: result.expiresAt,
        staff: result.staff,
        rememberMe: false,
        needsSetupCleared: true,
      });
    } catch (err) {
      triggerError(err instanceof Error ? err.message : 'Unable to register staff account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanUsername = forgotUsername.trim().replace(/^@+/, '').toLowerCase();
    const cleanNewPassword = forgotNewPassword.trim();

    if (!/^[a-z0-9._-]{3,32}$/.test(cleanUsername)) {
      triggerError('Please enter a valid staff username.');
      return;
    }
    if (cleanNewPassword.length < 8 || cleanNewPassword.length > 72) {
      triggerError('New password must be between 8 and 72 characters.');
      return;
    }
    if (cleanNewPassword !== forgotConfirmPassword.trim()) {
      triggerError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    setAuthError('');
    onClearInitialError?.();
    setAuthSuccessMsg('');
    try {
      const result = await requestPasswordReset({
        username: cleanUsername,
        newPassword: cleanNewPassword,
      });
      setForgotNewPassword('');
      setForgotConfirmPassword('');
      setShowForgotPassword(false);
      setLoginUsername(result.username);
      setPasscode('');
      setAuthMode('login');
      setAuthSuccessMsg(
        `Password reset requested for @${result.username}. Ask an admin or manager to approve it in Staff Team, then sign in with your new password.`,
      );
    } catch (err) {
      triggerError(
        err instanceof Error ? err.message : 'Unable to submit password reset request.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const regStrength = scorePasswordStrength(regPassword);
  const regPasswordsMatch =
    regConfirmPassword.trim().length > 0 && regPassword.trim() === regConfirmPassword.trim();
  const forgotStrength = scorePasswordStrength(forgotNewPassword);
  const forgotPasswordsMatch =
    forgotConfirmPassword.trim().length > 0 &&
    forgotNewPassword.trim() === forgotConfirmPassword.trim();

  const inputClass =
    'min-h-[42px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-base sm:text-sm text-stone-900 placeholder:text-stone-400 outline-none transition-colors focus:border-[#9a6b16] focus:ring-2 focus:ring-[#9a6b16]/15 dark:border-white/15 dark:bg-[#0e0b08] dark:text-[#efe7d8] dark:placeholder:text-[#6f665b] dark:focus:border-[#cfa24a] dark:focus:ring-[#cfa24a]/15';

  const primaryBtnClass =
    'inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-xl border border-[#7c530e]/20 bg-gradient-to-b from-[#aa761b] via-[#986814] to-[#82570e] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(26,18,9,0.14),0_6px_16px_-6px_rgba(130,88,14,0.38),inset_0_1px_0_rgba(255,255,255,0.2)] transition-all hover:from-[#b58022] hover:via-[#a17017] hover:to-[#8b5e11] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#ebd088]/30 dark:from-[#e6c16c] dark:via-[#d3a447] dark:to-[#b7852d] dark:text-[#171109] dark:hover:from-[#edd082] dark:hover:via-[#deb153] dark:hover:to-[#c18e33]';

  const secondaryBtnClass =
    'inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center rounded-xl border border-stone-300/90 bg-white px-4 py-2 text-xs font-semibold text-stone-700 transition-colors hover:border-[#9a6b16]/60 hover:bg-stone-50 hover:text-[#7c530e] dark:border-white/15 dark:bg-[#17120e] dark:text-[#efe7d8] dark:hover:border-[#cfa24a]/60 dark:hover:bg-[#211a14]';

  if (isLoadingStatus) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="mx-auto flex max-w-md flex-col items-center justify-center py-20 text-center">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-stone-200 border-t-[#9a6b16] dark:border-white/15 dark:border-t-[#cfa24a]" />
          <p className="mt-4 text-sm font-medium text-stone-700 dark:text-[#d2c4aa]">
            Verifying Staff Portal security status…
          </p>
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-md py-3 sm:py-10">
        <motion.div
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.24, ease: EASE_OUT_EXPO}}
          className="rounded-2xl border border-[#9a6b16]/25 bg-white p-4 shadow-[0_18px_48px_rgba(43,29,14,0.08)] min-[390px]:p-6 sm:p-8 dark:border-[#cfa24a]/30 dark:bg-gradient-to-b dark:from-[#17120e] dark:to-[#0f0c09] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
        >
          <div className="flex items-center justify-between gap-3 border-b border-stone-200 pb-4 dark:border-white/[0.08]">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src="/images/logo.png"
                alt="Backyard Grill"
                className="h-8 w-auto shrink-0 object-contain drop-shadow-[0_1px_2px_rgba(26,18,9,0.22)] dark:drop-shadow-none"
              />
              <div className="min-w-0">
                <p className="font-display text-sm font-bold tracking-wide text-stone-900 dark:text-[#f8edd2]">
                  Backyard Grill
                </p>
                <p className="text-xs text-stone-500 dark:text-[#a1968a]">
                  Operations &amp; Management Portal
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-stretch gap-1.5">
              {onToggleTheme && (
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label={
                    theme === 'dark'
                      ? 'Switch portal to light theme'
                      : 'Switch portal to dark theme'
                  }
                  className="inline-flex h-7 w-full cursor-pointer items-center justify-center gap-1 rounded-md border border-stone-300/90 bg-white px-2 text-[11px] font-semibold text-stone-800 transition-colors hover:border-[#9a6b16]/60 hover:text-[#7c530e] dark:border-white/15 dark:bg-[#17120e] dark:text-[#efe7d8] dark:hover:border-[#cfa24a]/60 dark:hover:text-[#f8edd2]"
                >
                  {theme === 'dark' ? (
                    <Sun className="h-3.5 w-3.5 text-[#cfa24a]" aria-hidden="true" />
                  ) : (
                    <Moon className="h-3.5 w-3.5 text-[#8a5d10]" aria-hidden="true" />
                  )}
                  <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
                </button>
              )}
              <span className="inline-flex h-7 w-full items-center justify-center gap-1 rounded-md border border-[#9a6b16]/25 bg-[#9a6b16]/10 px-2 text-[11px] font-semibold text-[#7c530e] dark:border-[#cfa24a]/30 dark:bg-[#cfa24a]/15 dark:text-[#e2bd72]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Private
              </span>
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
              {effectiveMode === 'register' ? (
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              ) : effectiveMode === 'forgot' ? (
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {effectiveMode === 'register'
                  ? statusInfo?.needsSetup
                    ? 'Initial Administrator Setup'
                    : 'Employee Account Request'
                  : effectiveMode === 'forgot'
                    ? 'Password Recovery'
                    : 'Authorized Staff Sign In'}
              </span>
            </div>

            <h1 className="mt-1.5 text-xl font-bold text-stone-900 dark:text-[#f8edd2]">
              {effectiveMode === 'register'
                ? statusInfo?.needsSetup
                  ? 'Create First Admin Account'
                  : 'Request Staff Access'
                : effectiveMode === 'forgot'
                  ? 'Reset Staff Password'
                  : 'Sign In to Staff Portal'}
            </h1>

            <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-[#a1968a]">
              {effectiveMode === 'register'
                ? statusInfo?.needsSetup
                  ? 'Set up the primary Administrator account for Backyard Grill operations.'
                  : 'New staff accounts remain pending until approved by an Admin or Manager.'
                : effectiveMode === 'forgot'
                  ? 'Submit a new password for Admin or Manager approval.'
                  : 'Access sales, inventory, pickup orders, reservations, attendance, and reporting.'}
            </p>
          </div>

          {!statusInfo?.needsSetup && effectiveMode !== 'forgot' && (
            <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-stone-100 p-1 dark:bg-white/[0.06]">
              {(['login', 'register'] as const).map((tab) => {
                const isSelected = effectiveMode === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => switchAuthMode(tab)}
                    className={`min-h-[36px] cursor-pointer rounded-lg text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'bg-gradient-to-b from-[#a8751a] to-[#875c10] text-white shadow-[0_2px_8px_-2px_rgba(130,88,14,0.45)] dark:from-[#f3d88d] dark:to-[#c99535] dark:text-[#1a1209]'
                        : 'text-stone-600 hover:text-stone-900 dark:text-[#a1968a] dark:hover:text-[#f8edd2]'
                    }`}
                  >
                    {tab === 'login' ? 'Sign In' : 'Register Staff'}
                  </button>
                );
              })}
            </div>
          )}

          <AnimatePresence>
            {authSuccessMsg && (
              <motion.p
                key="auth-success-msg"
                initial={{opacity: 0, y: -4}}
                animate={{opacity: 1, y: 0}}
                exit={{opacity: 0}}
                className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs leading-relaxed font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-300"
              >
                {authSuccessMsg}
              </motion.p>
            )}
          </AnimatePresence>

          {effectiveMode === 'login' && (
            <form noValidate onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="staff-login-username"
                  className="mb-1.5 block text-xs font-medium text-stone-700 dark:text-[#d2c4aa]"
                >
                  Staff Username
                </label>
                <input
                  id="staff-login-username"
                  type="text"
                  autoComplete="username"
                  value={loginUsername}
                  onChange={(e) => {
                    setLoginUsername(e.target.value);
                    clearError();
                  }}
                  placeholder="Enter your username"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="staff-login-password"
                  className="mb-1.5 block text-xs font-medium text-stone-700 dark:text-[#d2c4aa]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="staff-login-password"
                    type={showPasscode ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={passcode}
                    onChange={(e) => {
                      setPasscode(e.target.value);
                      clearError();
                    }}
                    placeholder="Enter your password"
                    className={`${inputClass} pr-11`}
                  />
                  <IconButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPasscode((prev) => !prev)}
                    aria-label={showPasscode ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-1.5 -translate-y-1/2"
                  >
                    {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </IconButton>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-600 dark:text-[#a1968a]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-stone-300 accent-[#9a6b16] dark:border-white/20 dark:accent-[#cfa24a]"
                  />
                  <span>Remember username</span>
                </label>

                {statusInfo?.hasAccounts && (
                  <button
                    type="button"
                    onClick={() => switchAuthMode('forgot')}
                    className="cursor-pointer text-xs font-semibold text-[#7c530e] hover:underline dark:text-[#e2bd72]"
                  >
                    Forgot password?
                  </button>
                )}
              </div>

              {authError && (
                <div
                  key={`login-err-${errorPulseKey}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/30 dark:text-rose-300"
                >
                  <span>{authError}</span>
                  {statusInfo === null && onRetryStatus && (
                    <button
                      type="button"
                      onClick={onRetryStatus}
                      className="cursor-pointer font-semibold underline"
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}

              <button type="submit" disabled={isSubmitting} className={primaryBtnClass}>
                {isSubmitting ? 'Signing In…' : 'Sign In'}
              </button>
            </form>
          )}

          {effectiveMode === 'register' && (
            <form noValidate onSubmit={handlePublicRegisterSubmit} className="mt-5 space-y-3.5">
              <div>
                <label
                  htmlFor="reg-name"
                  className="mb-1 block text-xs font-medium text-stone-700 dark:text-[#d2c4aa]"
                >
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  maxLength={60}
                  value={regName}
                  onChange={(e) => {
                    setRegName(e.target.value);
                    clearError();
                  }}
                  placeholder="Enter your full name"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="reg-username"
                  className="mb-1 block text-xs font-medium text-stone-700 dark:text-[#d2c4aa]"
                >
                  Username
                </label>
                <input
                  id="reg-username"
                  type="text"
                  autoComplete="username"
                  maxLength={32}
                  value={regUsername}
                  onChange={(e) => {
                    setRegUsername(e.target.value);
                    clearError();
                  }}
                  placeholder="Enter username"
                  className={inputClass}
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor="reg-pass"
                    className="block text-xs font-medium text-stone-700 dark:text-[#d2c4aa]"
                  >
                    Password (Min 8 chars)
                  </label>
                  {regStrength.label && (
                    <span className="text-[11px] font-medium text-[#8a5d10] dark:text-[#cfa24a]">
                      {regStrength.label}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="reg-pass"
                    type={showRegPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    maxLength={72}
                    value={regPassword}
                    onChange={(e) => {
                      setRegPassword(e.target.value);
                      clearError();
                    }}
                    placeholder="Create password"
                    className={`${inputClass} pr-11`}
                  />
                  <IconButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-1.5 -translate-y-1/2"
                  >
                    {showRegPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </IconButton>
                </div>
                {regPassword.length > 0 && (
                  <div className="mt-1.5 grid grid-cols-4 gap-1" aria-hidden="true">
                    {[1, 2, 3, 4].map((segment) => (
                      <span
                        key={segment}
                        className={`h-1 rounded-full ${
                          regStrength.score >= segment
                            ? regStrength.score <= 1
                              ? 'bg-rose-500'
                              : regStrength.score === 2
                                ? 'bg-amber-500'
                                : 'bg-[#9a6b16] dark:bg-[#cfa24a]'
                            : 'bg-stone-200 dark:bg-white/10'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor="reg-confirm"
                    className="block text-xs font-medium text-stone-700 dark:text-[#d2c4aa]"
                  >
                    Confirm Password
                  </label>
                  {regPasswordsMatch && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      <span>Matched</span>
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="reg-confirm"
                    type={showRegConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    maxLength={72}
                    value={regConfirmPassword}
                    onChange={(e) => {
                      setRegConfirmPassword(e.target.value);
                      clearError();
                    }}
                    placeholder="Repeat password"
                    className={`${inputClass} pr-11`}
                  />
                  <IconButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowRegConfirmPassword((prev) => !prev)}
                    aria-label={
                      showRegConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                    }
                    className="absolute top-1/2 right-1.5 -translate-y-1/2"
                  >
                    {showRegConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </IconButton>
                </div>
              </div>

              {authError && (
                <p
                  key={`reg-err-${errorPulseKey}`}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/30 dark:text-rose-300"
                >
                  {authError}
                </p>
              )}

              <button type="submit" disabled={isSubmitting} className={primaryBtnClass}>
                {isSubmitting
                  ? 'Submitting…'
                  : statusInfo?.needsSetup
                    ? 'Create Admin Account'
                    : 'Submit Registration'}
              </button>
            </form>
          )}

          {effectiveMode === 'forgot' && (
            <form noValidate onSubmit={handleForgotPasswordSubmit} className="mt-5 space-y-3.5">
              <div>
                <label
                  htmlFor="forgot-user"
                  className="mb-1 block text-xs font-medium text-stone-700 dark:text-[#d2c4aa]"
                >
                  Staff Username
                </label>
                <input
                  id="forgot-user"
                  type="text"
                  autoComplete="username"
                  maxLength={32}
                  value={forgotUsername}
                  onChange={(e) => {
                    setForgotUsername(e.target.value);
                    clearError();
                  }}
                  placeholder="Enter your username"
                  className={inputClass}
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor="forgot-pass"
                    className="block text-xs font-medium text-stone-700 dark:text-[#d2c4aa]"
                  >
                    New Password (Min 8 chars)
                  </label>
                  {forgotStrength.label && (
                    <span className="text-[11px] font-medium text-[#8a5d10] dark:text-[#cfa24a]">
                      {forgotStrength.label}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="forgot-pass"
                    type={showForgotPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    maxLength={72}
                    value={forgotNewPassword}
                    onChange={(e) => {
                      setForgotNewPassword(e.target.value);
                      clearError();
                    }}
                    placeholder="Enter new password"
                    className={`${inputClass} pr-11`}
                  />
                  <IconButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowForgotPassword((prev) => !prev)}
                    aria-label={showForgotPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-1.5 -translate-y-1/2"
                  >
                    {showForgotPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </IconButton>
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor="forgot-confirm"
                    className="block text-xs font-medium text-stone-700 dark:text-[#d2c4aa]"
                  >
                    Confirm New Password
                  </label>
                  {forgotPasswordsMatch && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      <span>Matched</span>
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="forgot-confirm"
                    type={showForgotConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    maxLength={72}
                    value={forgotConfirmPassword}
                    onChange={(e) => {
                      setForgotConfirmPassword(e.target.value);
                      clearError();
                    }}
                    placeholder="Repeat new password"
                    className={`${inputClass} pr-11`}
                  />
                  <IconButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowForgotConfirmPassword((prev) => !prev)}
                    aria-label={
                      showForgotConfirmPassword
                        ? 'Hide confirm new password'
                        : 'Show confirm new password'
                    }
                    className="absolute top-1/2 right-1.5 -translate-y-1/2"
                  >
                    {showForgotConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </IconButton>
                </div>
              </div>

              {authError && (
                <p
                  key={`forgot-err-${errorPulseKey}`}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/30 dark:text-rose-300"
                >
                  {authError}
                </p>
              )}

              <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2">
                <button
                  type="button"
                  onClick={() => switchAuthMode('login')}
                  className={secondaryBtnClass}
                >
                  Back to Sign In
                </button>
                <button type="submit" disabled={isSubmitting} className={primaryBtnClass}>
                  {isSubmitting ? 'Sending…' : 'Request Reset'}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </MotionConfig>
  );
}
