import {useEffect, useRef, useState, type FormEvent, type MouseEvent} from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionTemplate,
  useMotionValue,
} from 'motion/react';
import {Check, Eye, EyeOff, KeyRound, Lock, UserPlus} from 'lucide-react';
import {
  loginAdmin,
  registerStaffAccount,
  requestPasswordReset,
  type AdminStatusResponse,
  type StaffSessionUser,
} from '../../data/admin';
import {Button, IconButton} from '../ui/Button';

type AuthMode = 'login' | 'register' | 'forgot';

const MODE_ORDER: Record<AuthMode, number> = {
  login: 0,
  register: 1,
  forgot: 2,
};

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
  const labels = ['', 'Too short', 'Fair', 'Strong', 'Signature'];
  return {score, label: labels[score] ?? 'Strong'};
}

interface StaffAuthViewProps {
  statusInfo: AdminStatusResponse | null;
  isLoadingStatus: boolean;
  initialError?: string;
  initialMode?: AuthMode;
  onClearInitialError?: () => void;
  onRetryStatus?: () => void;
  onAuthSuccess: (payload: {
    token: string;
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
  onClearInitialError,
  onRetryStatus,
  onAuthSuccess,
}: StaffAuthViewProps) {
  const [authMode, setAuthMode] = useState<AuthMode>(
    initialMode ?? (statusInfo?.needsSetup ? 'register' : 'login'),
  );
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const prevEffectiveModeRef = useRef<AuthMode>(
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

  const [forgotUsername, setForgotUsername] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const [authError, setAuthError] = useState(initialError);
  const [errorPulseKey, setErrorPulseKey] = useState(0);
  const [authSuccessMsg, setAuthSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Smooth GPU-only pointer spotlight across the luxury card surface
  const pointerX = useMotionValue(-300);
  const pointerY = useMotionValue(-300);
  const spotlightBg = useMotionTemplate`radial-gradient(340px circle at ${pointerX}px ${pointerY}px, rgba(207, 162, 74, 0.13), transparent 72%)`;

  const handleCardMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerX.set(e.clientX - rect.left);
    pointerY.set(e.clientY - rect.top);
  };

  const handleCardMouseLeave = () => {
    pointerX.set(-300);
    pointerY.set(-300);
  };

  useEffect(() => {
    setAuthError(initialError);
    if (initialError) {
      setErrorPulseKey((k) => k + 1);
    }
  }, [initialError]);

  const effectiveMode: AuthMode = statusInfo?.needsSetup ? 'register' : authMode;

  useEffect(() => {
    const prev = prevEffectiveModeRef.current;
    if (prev !== effectiveMode) {
      setSlideDirection(MODE_ORDER[effectiveMode] >= MODE_ORDER[prev] ? 1 : -1);
      prevEffectiveModeRef.current = effectiveMode;
    }
  }, [effectiveMode]);

  const triggerError = (msg: string) => {
    setAuthError(msg);
    setErrorPulseKey((k) => k + 1);
  };

  const clearError = () => {
    if (authError) setAuthError('');
    if (initialError) onClearInitialError?.();
  };

  const activeError = authError;

  const switchAuthMode = (nextMode: AuthMode) => {
    setSlideDirection(MODE_ORDER[nextMode] >= MODE_ORDER[effectiveMode] ? 1 : -1);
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
      const [result] = await Promise.all([
        registerStaffAccount({
          name: cleanName,
          username: cleanUsername,
          password: cleanPassword,
        }),
        new Promise((resolve) => window.setTimeout(resolve, 700)),
      ]);
      setRegName('');
      setRegUsername('');
      setRegPassword('');
      setRegConfirmPassword('');
      setShowRegPassword(false);

      if (result.pendingApproval || !result.token) {
        setSlideDirection(-1);
        setLoginUsername(cleanUsername);
        setAuthMode('login');
        setAuthSuccessMsg(
          `Registration submitted for @${cleanUsername}. An admin or manager must approve your account before you can sign in.`,
        );
        return;
      }

      onAuthSuccess({
        token: result.token,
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
      setSlideDirection(-1);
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
    'min-h-[44px] w-full rounded-lg border border-stone-200/90 bg-[#faf7f2] px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 outline-none transition-all duration-200 focus:border-[#9a6b16] focus:bg-white focus:ring-[3px] focus:ring-[#9a6b16]/12 dark:border-[#cfa24a]/25 dark:bg-black/45 dark:text-[#efe7d8] dark:placeholder:text-[#8d826f] dark:focus:border-[#cfa24a] dark:focus:bg-black/65 dark:focus:ring-[#cfa24a]/15';

  if (isLoadingStatus) {
    return (
      <MotionConfig reducedMotion="user">
        <motion.div
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.28, ease: EASE_OUT_EXPO}}
          className="mx-auto max-w-md py-16 text-center text-sm text-stone-500 dark:text-[#a1968a]"
        >
          <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center">
            <motion.span
              aria-hidden="true"
              animate={{rotate: 360}}
              transition={{duration: 1.5, repeat: Infinity, ease: 'linear'}}
              className="absolute inset-0 rounded-full border-2 border-[#9a6b16]/20 border-t-[#9a6b16] dark:border-[#cfa24a]/20 dark:border-t-[#cfa24a]"
            />
            <motion.span
              aria-hidden="true"
              animate={{rotate: -360}}
              transition={{duration: 2.4, repeat: Infinity, ease: 'linear'}}
              className="absolute inset-1.5 rounded-full border border-dashed border-[#9a6b16]/35 dark:border-[#cfa24a]/35"
            />
            <img
              src="/images/logo.png"
              alt="Backyard Grill"
              className="h-7 w-auto object-contain opacity-90"
            />
          </div>
          <p className="font-serif-editorial text-lg font-semibold text-stone-800 dark:text-[#f8edd2]">
            Preparing Staff Lounge…
          </p>
        </motion.div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-md py-3 sm:py-6">
        <motion.div
          onMouseMove={handleCardMouseMove}
          onMouseLeave={handleCardMouseLeave}
          initial={{opacity: 0, y: 18, scale: 0.975}}
          animate={{opacity: 1, y: 0, scale: 1}}
          transition={{
            opacity: {duration: 0.28, ease: EASE_OUT_EXPO},
            y: {duration: 0.32, ease: EASE_OUT_EXPO},
            scale: {duration: 0.32, ease: EASE_OUT_EXPO},
          }}
          className="relative overflow-hidden rounded-2xl border border-stone-200/90 bg-white p-6 shadow-[0_24px_60px_-24px_rgba(26,18,9,0.22)] sm:p-8 dark:border-[#cfa24a]/30 dark:bg-[#0e0b08] dark:shadow-[0_28px_70px_-24px_rgba(0,0,0,0.85)]"
        >
          {/* Interactive luxury brass spotlight */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{background: spotlightBg}}
          />

          {/* Subtle inner rim border for bespoke keycard finish */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2 rounded-xl border border-stone-900/[0.04] dark:border-[#cfa24a]/[0.08]"
          />

          {/* Mitered corner brass accents */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 left-2 h-2.5 w-2.5 rounded-tl-sm border-t border-l border-[#9a6b16]/45 dark:border-[#cfa24a]/55"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 right-2 h-2.5 w-2.5 rounded-tr-sm border-t border-r border-[#9a6b16]/45 dark:border-[#cfa24a]/55"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-2 h-2.5 w-2.5 rounded-bl-sm border-b border-l border-[#9a6b16]/45 dark:border-[#cfa24a]/55"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2 bottom-2 h-2.5 w-2.5 rounded-br-sm border-r border-b border-[#9a6b16]/45 dark:border-[#cfa24a]/55"
          />

          {/* Continuous top golden ember sweep */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] overflow-hidden"
          >
            <motion.div
              animate={{x: ['-100%', '140%']}}
              transition={{duration: 3.8, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1.4}}
              className="h-full w-1/2 bg-gradient-to-r from-transparent via-[#cfa24a] to-transparent opacity-85"
            />
          </div>

          {/* Ambient top aura shifting by auth mode (radial gradient avoids expensive blur-3xl GPU pass) */}
          <motion.div
            aria-hidden="true"
            animate={{
              opacity: effectiveMode === 'register' ? 0.22 : 0.16,
              x: effectiveMode === 'register' ? 48 : effectiveMode === 'forgot' ? 0 : -48,
            }}
            transition={{duration: 0.45, ease: EASE_OUT_EXPO}}
            className="pointer-events-none absolute -top-24 left-1/2 h-56 w-80 -translate-x-1/2"
            style={{
              background: 'radial-gradient(closest-side, rgba(207, 162, 74, 0.72), transparent)',
            }}
          />

          {/* Bespoke Authenticating / Submitting Overlay */}
          <AnimatePresence>
            {isSubmitting && (
              <motion.div
                key="auth-submitting-overlay"
                role="status"
                aria-live="polite"
                initial={{opacity: 0}}
                animate={{opacity: 1}}
                exit={{opacity: 0}}
                transition={{duration: 0.2, ease: EASE_OUT_EXPO}}
                className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/95 px-6 text-center dark:bg-[#0e0b08]/95"
              >
                <div className="relative flex h-24 w-24 items-center justify-center">
                  <motion.span
                    aria-hidden="true"
                    animate={{rotate: 360}}
                    transition={{duration: 1.5, repeat: Infinity, ease: 'linear'}}
                    className="absolute inset-0 rounded-full border-[2.5px] border-[#9a6b16]/15 border-t-[#9a6b16] dark:border-[#cfa24a]/15 dark:border-t-[#cfa24a]"
                  />
                  <motion.span
                    aria-hidden="true"
                    animate={{rotate: -360}}
                    transition={{duration: 2.5, repeat: Infinity, ease: 'linear'}}
                    className="absolute inset-2 rounded-full border border-dashed border-[#9a6b16]/40 dark:border-[#cfa24a]/40"
                  />
                  <motion.div
                    initial={{scale: 0.8, opacity: 0}}
                    animate={{scale: [1, 1.05, 1], opacity: 1}}
                    transition={{
                      scale: {duration: 1.8, repeat: Infinity, ease: 'easeInOut'},
                      opacity: {duration: 0.25},
                    }}
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-[#faf7f2] shadow-inner dark:bg-[#18120c]"
                  >
                    <img
                      src="/images/logo.png"
                      alt="Backyard Grill"
                      className="h-7 w-auto object-contain drop-shadow-[0_1px_2px_rgba(26,18,9,0.25)] dark:drop-shadow-none"
                    />
                  </motion.div>
                </div>

                <motion.p
                  initial={{opacity: 0, y: 8}}
                  animate={{opacity: 1, y: 0}}
                  transition={{delay: 0.06, duration: 0.26, ease: EASE_OUT_EXPO}}
                  className="mt-5 font-serif-editorial text-2xl font-bold text-stone-900 dark:text-[#fbf0d4]"
                >
                  {effectiveMode === 'register'
                    ? statusInfo?.needsSetup
                      ? 'Creating Admin Suite…'
                      : 'Submitting Access Request…'
                    : effectiveMode === 'forgot'
                      ? 'Preparing Reset Request…'
                      : 'Signing In…'}
                </motion.p>

                <motion.p
                  initial={{opacity: 0}}
                  animate={{opacity: 1}}
                  transition={{delay: 0.12, duration: 0.26}}
                  className="mt-1.5 text-xs text-stone-600 dark:text-[#a1968a]"
                >
                  Securing Backyard Grill staff credentials…
                </motion.p>

                <div
                  aria-hidden="true"
                  className="mt-5 h-[2px] w-44 overflow-hidden rounded-full bg-stone-200 dark:bg-white/10"
                >
                  <motion.div
                    animate={{x: ['-100%', '220%']}}
                    transition={{duration: 1.1, repeat: Infinity, ease: 'easeInOut'}}
                    className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#9a6b16] to-transparent dark:via-[#cfa24a]"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Top Luxury Crest Lockup */}
          <div className="relative mb-4 flex items-center gap-3">
            <span
              aria-hidden="true"
              className="h-px flex-1 bg-gradient-to-r from-transparent to-[#9a6b16]/35 dark:to-[#cfa24a]/35"
            />
            <motion.div
              initial={{scale: 0.9, opacity: 0}}
              animate={{scale: 1, opacity: 1}}
              transition={{duration: 0.35, ease: EASE_OUT_EXPO}}
              className="flex items-center gap-2"
            >
              <img
                src="/images/logo.png"
                alt="Backyard Grill"
                className="h-7 w-auto object-contain drop-shadow-[0_1px_2px_rgba(26,18,9,0.2)] dark:drop-shadow-none"
              />
              <span className="font-display text-[11px] font-semibold tracking-[0.2em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                Backyard Grill
              </span>
            </motion.div>
            <span
              aria-hidden="true"
              className="h-px flex-1 bg-gradient-to-l from-transparent to-[#9a6b16]/35 dark:to-[#cfa24a]/35"
            />
          </div>

          {/* Animated Mode Header */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`header-${effectiveMode}-${Boolean(statusInfo?.needsSetup)}`}
              initial={{opacity: 0, y: 8}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -8}}
              transition={{duration: 0.22, ease: EASE_OUT_EXPO}}
              className="relative"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#8a5d10] dark:text-[#cfa24a]">
                <motion.span
                  initial={{scale: 0.72, rotate: -12}}
                  animate={{scale: 1, rotate: 0}}
                  transition={{type: 'spring', stiffness: 460, damping: 24}}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#9a6b16]/20 bg-[#9a6b16]/10 dark:border-[#cfa24a]/25 dark:bg-[#cfa24a]/12"
                >
                  {effectiveMode === 'register' ? (
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : effectiveMode === 'forgot' ? (
                    <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </motion.span>
                <span>
                  {effectiveMode === 'register'
                    ? statusInfo?.needsSetup
                      ? 'Initial Admin Setup'
                      : 'Staff Registration'
                    : effectiveMode === 'forgot'
                      ? 'Reset Staff Password'
                      : 'Staff Sign In'}
                </span>
              </div>

              <h3 className="mt-2 font-serif-editorial text-2xl font-bold text-stone-900 sm:text-[26px] dark:text-[#fbf0d4]">
                {effectiveMode === 'register'
                  ? statusInfo?.needsSetup
                    ? 'Create First Admin Account'
                    : 'Request Staff Access'
                  : effectiveMode === 'forgot'
                    ? 'Forgot Your Password?'
                    : 'Sign In to Operations'}
              </h3>

              <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-[#a1968a]">
                {effectiveMode === 'register'
                  ? statusInfo?.needsSetup
                    ? 'Register the primary manager account for Backyard Grill to manage reservations and guest reviews.'
                    : 'Submit your staff registration. Pending accounts require approval from an admin or manager.'
                  : effectiveMode === 'forgot'
                    ? 'Choose a new password below. An admin or manager will approve the change in Staff Team.'
                    : 'Access live analytics, table bookings, review moderation, and team approvals.'}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Architectural Brass Segmented Switcher */}
          {!statusInfo?.needsSetup && effectiveMode !== 'forgot' && (
            <div className="relative mt-5 grid grid-cols-2 gap-1 rounded-xl border border-stone-200/90 bg-[#f6f1e7] p-1 shadow-inner dark:border-[#cfa24a]/20 dark:bg-black/45">
              {(['login', 'register'] as const).map((tab) => {
                const isSelected = effectiveMode === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => switchAuthMode(tab)}
                    className={`btn-interactive relative z-10 min-h-[38px] cursor-pointer rounded-lg text-xs font-semibold tracking-wide transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a6b16] active:scale-[0.98] dark:focus-visible:outline-[#cfa24a] ${
                      isSelected
                        ? 'text-white dark:text-[#1a1209]'
                        : 'text-stone-600 hover:text-stone-900 dark:text-[#a1968a] dark:hover:text-[#f8edd2]'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="staff-auth-tab-pill"
                        transition={{type: 'spring', stiffness: 440, damping: 32}}
                        className="absolute inset-0 -z-10 rounded-lg bg-[#9a6b16] shadow-[0_6px_16px_-6px_rgba(154,107,22,0.65)] dark:bg-gradient-to-b dark:from-[#f3d88d] dark:via-[#ddb04c] dark:to-[#c18c2d] dark:shadow-[0_6px_18px_-6px_rgba(207,162,74,0.45)]"
                      />
                    )}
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
                initial={{opacity: 0, y: -8, scale: 0.97}}
                animate={{opacity: 1, y: 0, scale: 1}}
                exit={{opacity: 0, y: -6, scale: 0.97}}
                transition={{duration: 0.25, ease: EASE_OUT_EXPO}}
                className="mt-4 rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-xs leading-relaxed font-medium text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-950/30 dark:text-emerald-200"
              >
                {authSuccessMsg}
              </motion.p>
            )}
          </AnimatePresence>

          {/* Animated Directional Form Stage */}
          <div className="relative overflow-hidden">
            <AnimatePresence mode="wait" custom={slideDirection} initial={false}>
              {effectiveMode === 'login' && (
                <motion.form
                  key="auth-form-login"
                  custom={slideDirection}
                  initial={{opacity: 0, x: slideDirection * 22}}
                  animate={{opacity: 1, x: 0}}
                  exit={{opacity: 0, x: slideDirection * -22}}
                  transition={{duration: 0.22, ease: EASE_OUT_EXPO}}
                  noValidate
                  onSubmit={handleLoginSubmit}
                  className="mt-5 space-y-3.5"
                >
                  <motion.div
                    initial={{opacity: 0, y: 10}}
                    animate={{opacity: 1, y: 0}}
                    transition={{delay: 0.03, duration: 0.24, ease: EASE_OUT_EXPO}}
                    className="group relative"
                  >
                    <label
                      htmlFor="staff-login-username"
                      className="mb-1.5 block text-xs font-medium text-stone-700 transition-colors group-focus-within:text-[#8a5d10] dark:text-[#d2c4aa] dark:group-focus-within:text-[#e2bd72]"
                    >
                      Staff Username
                    </label>
                    <div className="relative overflow-hidden rounded-lg">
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
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center scale-x-0 bg-gradient-to-r from-transparent via-[#9a6b16] to-transparent transition-transform duration-300 group-focus-within:scale-x-100 dark:via-[#cfa24a]"
                      />
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{opacity: 0, y: 10}}
                    animate={{opacity: 1, y: 0}}
                    transition={{delay: 0.075, duration: 0.24, ease: EASE_OUT_EXPO}}
                    className="group relative"
                  >
                    <label
                      htmlFor="staff-login-password"
                      className="mb-1.5 block text-xs font-medium text-stone-700 transition-colors group-focus-within:text-[#8a5d10] dark:text-[#d2c4aa] dark:group-focus-within:text-[#e2bd72]"
                    >
                      Password
                    </label>
                    <div className="relative overflow-hidden rounded-lg">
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
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center scale-x-0 bg-gradient-to-r from-transparent via-[#9a6b16] to-transparent transition-transform duration-300 group-focus-within:scale-x-100 dark:via-[#cfa24a]"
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
                  </motion.div>

                  <motion.div
                    initial={{opacity: 0, y: 8}}
                    animate={{opacity: 1, y: 0}}
                    transition={{delay: 0.11, duration: 0.24, ease: EASE_OUT_EXPO}}
                    className="flex items-center justify-between gap-3 pt-0.5"
                  >
                    <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-600 dark:text-[#a1968a]">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded border-stone-300 accent-[#9a6b16] transition-transform active:scale-90 dark:accent-[#cfa24a]"
                      />
                      <span>Remember Me</span>
                    </label>

                    {statusInfo?.hasAccounts && (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => switchAuthMode('forgot')}
                        className="text-[#7c530e] dark:text-[#e2bd72]"
                      >
                        Forgot Password?
                      </Button>
                    )}
                  </motion.div>

                  <AnimatePresence>
                    {activeError && (
                      <motion.div
                        key={`login-err-${errorPulseKey}`}
                        initial={{opacity: 0, y: -4, x: 0}}
                        animate={{opacity: 1, y: 0, x: [0, -6, 6, -4, 4, 0]}}
                        exit={{opacity: 0, y: -4}}
                        transition={{duration: 0.34}}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-red-600 dark:text-red-300"
                      >
                        <span>{activeError}</span>
                        {statusInfo === null && onRetryStatus && (
                          <Button variant="dangerOutline" size="xs" onClick={onRetryStatus}>
                            Retry
                          </Button>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <motion.div
                    initial={{opacity: 0, y: 10}}
                    animate={{opacity: 1, y: 0}}
                    transition={{delay: 0.14, duration: 0.24, ease: EASE_OUT_EXPO}}
                  >
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      fullWidth
                      isLoading={isSubmitting}
                      loadingText="Signing In…"
                    >
                      Sign In
                    </Button>
                  </motion.div>
                </motion.form>
              )}

              {effectiveMode === 'register' && (
                <motion.form
                  key="auth-form-register"
                  custom={slideDirection}
                  initial={{opacity: 0, x: slideDirection * 22}}
                  animate={{opacity: 1, x: 0}}
                  exit={{opacity: 0, x: slideDirection * -22}}
                  transition={{duration: 0.22, ease: EASE_OUT_EXPO}}
                  noValidate
                  onSubmit={handlePublicRegisterSubmit}
                  className="mt-5 space-y-3"
                >
                  <motion.div
                    initial={{opacity: 0, y: 10}}
                    animate={{opacity: 1, y: 0}}
                    transition={{delay: 0.03, duration: 0.22, ease: EASE_OUT_EXPO}}
                    className="group relative"
                  >
                    <label
                      htmlFor="reg-name"
                      className="mb-1 block text-xs font-medium text-stone-700 transition-colors group-focus-within:text-[#8a5d10] dark:text-[#d2c4aa] dark:group-focus-within:text-[#e2bd72]"
                    >
                      Full Name
                    </label>
                    <div className="relative overflow-hidden rounded-lg">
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
                        placeholder="Enter your name"
                        className={inputClass}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center scale-x-0 bg-gradient-to-r from-transparent via-[#9a6b16] to-transparent transition-transform duration-300 group-focus-within:scale-x-100 dark:via-[#cfa24a]"
                      />
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{opacity: 0, y: 10}}
                    animate={{opacity: 1, y: 0}}
                    transition={{delay: 0.065, duration: 0.22, ease: EASE_OUT_EXPO}}
                    className="group relative"
                  >
                    <label
                      htmlFor="reg-username"
                      className="mb-1 block text-xs font-medium text-stone-700 transition-colors group-focus-within:text-[#8a5d10] dark:text-[#d2c4aa] dark:group-focus-within:text-[#e2bd72]"
                    >
                      Username
                    </label>
                    <div className="relative overflow-hidden rounded-lg">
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
                        placeholder="Enter your username"
                        className={inputClass}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center scale-x-0 bg-gradient-to-r from-transparent via-[#9a6b16] to-transparent transition-transform duration-300 group-focus-within:scale-x-100 dark:via-[#cfa24a]"
                      />
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{opacity: 0, y: 10}}
                    animate={{opacity: 1, y: 0}}
                    transition={{delay: 0.1, duration: 0.22, ease: EASE_OUT_EXPO}}
                    className="group relative"
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="reg-pass"
                        className="block text-xs font-medium text-stone-700 transition-colors group-focus-within:text-[#8a5d10] dark:text-[#d2c4aa] dark:group-focus-within:text-[#e2bd72]"
                      >
                        Password (Min 8 Chars)
                      </label>
                      {regStrength.label && (
                        <span className="text-[11px] font-medium text-[#8a5d10] dark:text-[#e2bd72]">
                          {regStrength.label}
                        </span>
                      )}
                    </div>
                    <div className="relative overflow-hidden rounded-lg">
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
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center scale-x-0 bg-gradient-to-r from-transparent via-[#9a6b16] to-transparent transition-transform duration-300 group-focus-within:scale-x-100 dark:via-[#cfa24a]"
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
                            className={`h-1 rounded-full transition-all duration-300 ${
                              regStrength.score >= segment
                                ? regStrength.score <= 1
                                  ? 'bg-red-500'
                                  : regStrength.score === 2
                                    ? 'bg-amber-500'
                                    : 'bg-[#9a6b16] dark:bg-[#cfa24a]'
                                : 'bg-stone-200 dark:bg-white/10'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </motion.div>

                  <motion.div
                    initial={{opacity: 0, y: 10}}
                    animate={{opacity: 1, y: 0}}
                    transition={{delay: 0.135, duration: 0.22, ease: EASE_OUT_EXPO}}
                    className="group relative"
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="reg-confirm"
                        className="block text-xs font-medium text-stone-700 transition-colors group-focus-within:text-[#8a5d10] dark:text-[#d2c4aa] dark:group-focus-within:text-[#e2bd72]"
                      >
                        Confirm Password
                      </label>
                      {regPasswordsMatch && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                          <Check className="h-3 w-3" aria-hidden="true" />
                          <span>Matched</span>
                        </span>
                      )}
                    </div>
                    <div className="relative overflow-hidden rounded-lg">
                      <input
                        id="reg-confirm"
                        type={showRegPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        maxLength={72}
                        value={regConfirmPassword}
                        onChange={(e) => {
                          setRegConfirmPassword(e.target.value);
                          clearError();
                        }}
                        placeholder="Repeat password"
                        className={inputClass}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center scale-x-0 bg-gradient-to-r from-transparent via-[#9a6b16] to-transparent transition-transform duration-300 group-focus-within:scale-x-100 dark:via-[#cfa24a]"
                      />
                    </div>
                  </motion.div>

                  <AnimatePresence>
                    {activeError && (
                      <motion.p
                        key={`reg-err-${errorPulseKey}`}
                        initial={{opacity: 0, y: -4, x: 0}}
                        animate={{opacity: 1, y: 0, x: [0, -6, 6, -4, 4, 0]}}
                        exit={{opacity: 0, y: -4}}
                        transition={{duration: 0.34}}
                        className="text-xs font-medium text-red-600 dark:text-red-300"
                      >
                        {activeError}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <motion.div
                    initial={{opacity: 0, y: 10}}
                    animate={{opacity: 1, y: 0}}
                    transition={{delay: 0.165, duration: 0.22, ease: EASE_OUT_EXPO}}
                  >
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      fullWidth
                      isLoading={isSubmitting}
                      loadingText="Submitting…"
                    >
                      {statusInfo?.needsSetup ? 'Create Admin Account' : 'Submit Registration'}
                    </Button>
                  </motion.div>
                </motion.form>
              )}

              {effectiveMode === 'forgot' && (
                <motion.form
                  key="auth-form-forgot"
                  custom={slideDirection}
                  initial={{opacity: 0, x: slideDirection * 22}}
                  animate={{opacity: 1, x: 0}}
                  exit={{opacity: 0, x: slideDirection * -22}}
                  transition={{duration: 0.22, ease: EASE_OUT_EXPO}}
                  noValidate
                  onSubmit={handleForgotPasswordSubmit}
                  className="mt-5 space-y-3"
                >
                  <motion.div
                    initial={{opacity: 0, y: 10}}
                    animate={{opacity: 1, y: 0}}
                    transition={{delay: 0.03, duration: 0.22, ease: EASE_OUT_EXPO}}
                    className="group relative"
                  >
                    <label
                      htmlFor="forgot-user"
                      className="mb-1 block text-xs font-medium text-stone-700 transition-colors group-focus-within:text-[#8a5d10] dark:text-[#d2c4aa] dark:group-focus-within:text-[#e2bd72]"
                    >
                      Staff Username
                    </label>
                    <div className="relative overflow-hidden rounded-lg">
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
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center scale-x-0 bg-gradient-to-r from-transparent via-[#9a6b16] to-transparent transition-transform duration-300 group-focus-within:scale-x-100 dark:via-[#cfa24a]"
                      />
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{opacity: 0, y: 10}}
                    animate={{opacity: 1, y: 0}}
                    transition={{delay: 0.065, duration: 0.22, ease: EASE_OUT_EXPO}}
                    className="group relative"
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="forgot-pass"
                        className="block text-xs font-medium text-stone-700 transition-colors group-focus-within:text-[#8a5d10] dark:text-[#d2c4aa] dark:group-focus-within:text-[#e2bd72]"
                      >
                        New Password (Min 8 Chars)
                      </label>
                      {forgotStrength.label && (
                        <span className="text-[11px] font-medium text-[#8a5d10] dark:text-[#e2bd72]">
                          {forgotStrength.label}
                        </span>
                      )}
                    </div>
                    <div className="relative overflow-hidden rounded-lg">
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
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center scale-x-0 bg-gradient-to-r from-transparent via-[#9a6b16] to-transparent transition-transform duration-300 group-focus-within:scale-x-100 dark:via-[#cfa24a]"
                      />
                      <IconButton
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowForgotPassword((prev) => !prev)}
                        aria-label={showForgotPassword ? 'Hide password' : 'Show password'}
                        className="absolute top-1/2 right-1.5 -translate-y-1/2"
                      >
                        {showForgotPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </IconButton>
                    </div>
                    {forgotNewPassword.length > 0 && (
                      <div className="mt-1.5 grid grid-cols-4 gap-1" aria-hidden="true">
                        {[1, 2, 3, 4].map((segment) => (
                          <span
                            key={segment}
                            className={`h-1 rounded-full transition-all duration-300 ${
                              forgotStrength.score >= segment
                                ? forgotStrength.score <= 1
                                  ? 'bg-red-500'
                                  : forgotStrength.score === 2
                                    ? 'bg-amber-500'
                                    : 'bg-[#9a6b16] dark:bg-[#cfa24a]'
                                : 'bg-stone-200 dark:bg-white/10'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </motion.div>

                  <motion.div
                    initial={{opacity: 0, y: 10}}
                    animate={{opacity: 1, y: 0}}
                    transition={{delay: 0.1, duration: 0.22, ease: EASE_OUT_EXPO}}
                    className="group relative"
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="forgot-confirm"
                        className="block text-xs font-medium text-stone-700 transition-colors group-focus-within:text-[#8a5d10] dark:text-[#d2c4aa] dark:group-focus-within:text-[#e2bd72]"
                      >
                        Confirm New Password
                      </label>
                      {forgotPasswordsMatch && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                          <Check className="h-3 w-3" aria-hidden="true" />
                          <span>Matched</span>
                        </span>
                      )}
                    </div>
                    <div className="relative overflow-hidden rounded-lg">
                      <input
                        id="forgot-confirm"
                        type={showForgotPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        maxLength={72}
                        value={forgotConfirmPassword}
                        onChange={(e) => {
                          setForgotConfirmPassword(e.target.value);
                          clearError();
                        }}
                        placeholder="Repeat new password"
                        className={inputClass}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center scale-x-0 bg-gradient-to-r from-transparent via-[#9a6b16] to-transparent transition-transform duration-300 group-focus-within:scale-x-100 dark:via-[#cfa24a]"
                      />
                    </div>
                  </motion.div>

                  <AnimatePresence>
                    {activeError && (
                      <motion.p
                        key={`forgot-err-${errorPulseKey}`}
                        initial={{opacity: 0, y: -4, x: 0}}
                        animate={{opacity: 1, y: 0, x: [0, -6, 6, -4, 4, 0]}}
                        exit={{opacity: 0, y: -4}}
                        transition={{duration: 0.34}}
                        className="text-xs font-medium text-red-600 dark:text-red-300"
                      >
                        {activeError}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <motion.div
                    initial={{opacity: 0, y: 10}}
                    animate={{opacity: 1, y: 0}}
                    transition={{delay: 0.135, duration: 0.22, ease: EASE_OUT_EXPO}}
                    className="flex gap-2.5"
                  >
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => switchAuthMode('login')}
                      className="flex-1"
                    >
                      Back to Sign In
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      isLoading={isSubmitting}
                      loadingText="Sending…"
                      className="flex-1"
                    >
                      Request Reset
                    </Button>
                  </motion.div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </MotionConfig>
  );
}
