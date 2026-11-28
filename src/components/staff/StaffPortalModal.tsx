import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {MotionConfig, motion} from 'motion/react';
import {
  Bell,
  Calendar,
  ChevronRight,
  Clock,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  RefreshCw,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import {
  AdminAuthError,
  deleteAdminReview,
  deleteStaffAccount,
  fetchAdminOverview,
  fetchAdminStatus,
  registerStaffAccount,
  reviewStaffRegistration,
  updateAdminReservationStatus,
  type ActivityEntry,
  type AdminStatusResponse,
  type StaffAccountSummary,
  type StaffSessionUser,
} from '../../data/admin';
import {getManilaNowParts, type ReservationRecord} from '../../data/reservations';
import type {GuestReview} from '../../data/reviews';
import type {UserPreferences} from '../../utils/preferences';
import type {ToastType} from '../ToastContainer';
import {StaffActivityTab} from './StaffActivityTab';
import {StaffAuthView} from './StaffAuthView';
import {StaffDashboardTab, type StaffTab} from './StaffDashboardTab';
import {StaffReservationsTab} from './StaffReservationsTab';
import {StaffReviewsTab} from './StaffReviewsTab';
import {StaffSettingsTab} from './StaffSettingsTab';
import {StaffTeamTab} from './StaffTeamTab';
import {Button, IconButton} from '../ui/Button';

interface StaffPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string | null;
  onTokenChange: (token: string | null) => void;
  onReviewsChanged: () => void;
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onToast: (type: ToastType, title: string, description?: string) => void;
}

const TAB_TITLES: Record<StaffTab, string> = {
  dashboard: 'Overview & Analytics',
  reservations: 'Table Reservations',
  reviews: 'Guest Reviews',
  team: 'Staff Team',
  activity: 'Activity History',
  settings: 'Profile & Settings',
};

export function StaffPortalModal({
  isOpen,
  onClose,
  token,
  onTokenChange,
  onReviewsChanged,
  preferences,
  onUpdatePreferences,
  onToast,
}: StaffPortalModalProps) {
  const [statusInfo, setStatusInfo] = useState<AdminStatusResponse | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<StaffTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);

  const [currentStaff, setCurrentStaff] = useState<StaffSessionUser | null>(null);
  const [staffAccounts, setStaffAccounts] = useState<StaffAccountSummary[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [reviews, setReviews] = useState<GuestReview[]>([]);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);

  const [isLoadingOverview, setIsLoadingOverview] = useState(false);
  const [hasLoadedOverviewOnce, setHasLoadedOverviewOnce] = useState(false);
  const [isSignInTransition, setIsSignInTransition] = useState(false);
  const [overviewError, setOverviewError] = useState('');

  const [busyBookingCode, setBusyBookingCode] = useState<string | null>(null);
  const [busyDeleteReviewId, setBusyDeleteReviewId] = useState<string | null>(null);
  const [busyReviewStaffId, setBusyReviewStaffId] = useState<string | null>(null);
  const [busyDirectResetId, setBusyDirectResetId] = useState<string | null>(null);
  const [busyDeleteStaffId, setBusyDeleteStaffId] = useState<string | null>(null);

  const signInTimerRef = useRef<number | null>(null);
  const overviewRequestIdRef = useRef(0);
  const overviewAbortRef = useRef<AbortController | null>(null);
  const statusAbortRef = useRef<AbortController | null>(null);

  const clearSessionState = useCallback(
    (nextAuthError = '') => {
      if (signInTimerRef.current !== null) {
        window.clearTimeout(signInTimerRef.current);
        signInTimerRef.current = null;
      }
      overviewAbortRef.current?.abort();
      overviewAbortRef.current = null;
      overviewRequestIdRef.current += 1;
      setIsSignInTransition(false);
      setHasLoadedOverviewOnce(false);
      setIsLoadingOverview(false);
      setOverviewError('');
      setCurrentStaff(null);
      setStaffAccounts([]);
      setReservations([]);
      setReviews([]);
      setActivity([]);
      setBusyBookingCode(null);
      setBusyDeleteReviewId(null);
      setBusyReviewStaffId(null);
      setBusyDirectResetId(null);
      setBusyDeleteStaffId(null);
      setNotificationsOpen(false);
      setConfirmSignOutOpen(false);
      setMobileNavOpen(false);
      setActiveTab('dashboard');
      onTokenChange(null);
      setAuthError(nextAuthError);
    },
    [onTokenChange],
  );

  const loadOverview = useCallback(
    async (activeToken: string, externalSignal?: AbortSignal) => {
      overviewAbortRef.current?.abort();
      const controller = new AbortController();
      overviewAbortRef.current = controller;
      const reqId = ++overviewRequestIdRef.current;

      const onExternalAbort = () => controller.abort();
      externalSignal?.addEventListener('abort', onExternalAbort, {once: true});

      setIsLoadingOverview(true);
      setOverviewError('');
      try {
        const data = await fetchAdminOverview(activeToken, controller.signal);
        if (reqId !== overviewRequestIdRef.current) return;
        setCurrentStaff(data.currentStaff);
        setStaffAccounts(data.staffAccounts);
        setReservations(data.reservations);
        setReviews(data.reviews);
        setActivity(data.activity);
        setHasLoadedOverviewOnce(true);
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        if (reqId !== overviewRequestIdRef.current) return;
        if (err instanceof AdminAuthError) {
          clearSessionState(err.message);
          return;
        }
        setHasLoadedOverviewOnce(true);
        setOverviewError(err instanceof Error ? err.message : 'Unable to load staff overview.');
      } finally {
        externalSignal?.removeEventListener('abort', onExternalAbort);
        if (reqId === overviewRequestIdRef.current) {
          setIsLoadingOverview(false);
        }
      }
    },
    [clearSessionState],
  );

  const loadPortalStatus = useCallback((externalSignal?: AbortSignal) => {
    statusAbortRef.current?.abort();
    const controller = new AbortController();
    statusAbortRef.current = controller;

    const onExternalAbort = () => controller.abort();
    externalSignal?.addEventListener('abort', onExternalAbort, {once: true});

    setAuthError('');
    setIsLoadingStatus(true);
    void fetchAdminStatus(controller.signal)
      .then((status) => {
        if (controller.signal.aborted) return;
        setStatusInfo(status);
      })
      .catch((err) => {
        if ((err as Error)?.name === 'AbortError' || controller.signal.aborted) return;
        setAuthError(err instanceof Error ? err.message : 'Unable to check staff portal status.');
      })
      .finally(() => {
        externalSignal?.removeEventListener('abort', onExternalAbort);
        if (!controller.signal.aborted) {
          setIsLoadingStatus(false);
        }
      });
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setConfirmSignOutOpen(false);
      setNotificationsOpen(false);
      setMobileNavOpen(false);
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (confirmSignOutOpen) {
          setConfirmSignOutOpen(false);
        } else if (notificationsOpen) {
          setNotificationsOpen(false);
        } else if (mobileNavOpen) {
          setMobileNavOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, confirmSignOutOpen, notificationsOpen, mobileNavOpen]);

  useEffect(() => {
    if (!isOpen) {
      setAuthError('');
      return;
    }
    const controller = new AbortController();

    if (token) {
      setAuthError('');
      void loadOverview(token, controller.signal);
    } else {
      if (signInTimerRef.current !== null) {
        window.clearTimeout(signInTimerRef.current);
        signInTimerRef.current = null;
      }
      setIsSignInTransition(false);
      setHasLoadedOverviewOnce(false);
      loadPortalStatus(controller.signal);
    }

    return () => controller.abort();
  }, [isOpen, token, loadOverview, loadPortalStatus]);

  useEffect(() => {
    return () => {
      if (signInTimerRef.current !== null) {
        window.clearTimeout(signInTimerRef.current);
      }
      overviewAbortRef.current?.abort();
      statusAbortRef.current?.abort();
    };
  }, []);

  const todayIso = getManilaNowParts().isoDate;
  const pendingRegistrationsCount = useMemo(
    () => staffAccounts.filter((a) => a.status === 'pending').length,
    [staffAccounts],
  );
  const pendingResetsCount = useMemo(
    () => staffAccounts.filter((a) => a.status !== 'pending' && Boolean(a.hasPendingReset)).length,
    [staffAccounts],
  );
  const todayConfirmedCount = useMemo(
    () => reservations.filter((r) => r.status === 'confirmed' && r.date === todayIso).length,
    [reservations, todayIso],
  );
  const totalAlertsCount = pendingRegistrationsCount + pendingResetsCount + todayConfirmedCount;

  if (!isOpen) return null;

  const triggerSignInTransition = () => {
    if (signInTimerRef.current !== null) window.clearTimeout(signInTimerRef.current);
    setIsSignInTransition(true);
    signInTimerRef.current = window.setTimeout(() => {
      setIsSignInTransition(false);
      signInTimerRef.current = null;
    }, 1200);
  };

  const handleToggleReservation = async (
    referenceCode: string,
    nextStatus: 'confirmed' | 'cancelled',
  ): Promise<boolean> => {
    if (!token || busyBookingCode) return false;
    setBusyBookingCode(referenceCode);
    try {
      const updated = await updateAdminReservationStatus(token, referenceCode, nextStatus);
      setReservations((prev) =>
        prev.map((item) => (item.referenceCode === referenceCode ? {...item, status: updated} : item)),
      );
      onToast(
        'success',
        updated === 'cancelled' ? 'Booking cancelled' : 'Booking restored',
        `${referenceCode} status updated.`,
      );
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) {
        clearSessionState(err.message);
      } else {
        onToast('error', 'Update failed', err instanceof Error ? err.message : undefined);
      }
      return false;
    } finally {
      setBusyBookingCode(null);
    }
  };

  const handleDeleteReview = async (reviewId: string): Promise<boolean> => {
    if (!token || busyDeleteReviewId) return false;
    setBusyDeleteReviewId(reviewId);
    try {
      await deleteAdminReview(token, reviewId);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      onReviewsChanged();
      onToast('success', 'Review removed', 'The public guest rating list has been updated.');
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) {
        clearSessionState(err.message);
      } else {
        onToast('error', 'Removal failed', err instanceof Error ? err.message : undefined);
      }
      return false;
    } finally {
      setBusyDeleteReviewId(null);
    }
  };

  const handleCreateStaff = async (input: {name: string; username: string; password: string}) => {
    if (!token) return false;
    try {
      const cleanUsername = input.username.trim().replace(/^@+/, '').toLowerCase();
      const result = await registerStaffAccount({...input, username: cleanUsername}, token);
      if (result.account) {
        setStaffAccounts((prev) =>
          prev.some((a) => a.id === result.account!.id) ? prev : [...prev, result.account!],
        );
      }
      if (result.pendingApproval) {
        onToast(
          'info',
          'Registration pending approval',
          `@${cleanUsername} was submitted for admin approval.`,
        );
      } else {
        onToast('success', 'Staff account created', `@${cleanUsername} is active.`);
      }
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) {
        clearSessionState(err.message);
      } else {
        onToast('error', 'Unable to create staff account', err instanceof Error ? err.message : undefined);
      }
      return false;
    }
  };

  const handleApproveOrDecline = async (
    accountId: string,
    action: 'approve' | 'reject' | 'approve-reset' | 'reject-reset',
  ) => {
    if (!token || busyReviewStaffId) return;
    setBusyReviewStaffId(accountId);
    try {
      await reviewStaffRegistration(token, accountId, action);
      onToast('success', 'Team updated', 'Account status saved.');
      await loadOverview(token);
    } catch (err) {
      if (err instanceof AdminAuthError) {
        clearSessionState(err.message);
      } else {
        onToast('error', 'Team action failed', err instanceof Error ? err.message : undefined);
      }
    } finally {
      setBusyReviewStaffId(null);
    }
  };

  const handleSetDirectPassword = async (accountId: string, newPassword: string) => {
    if (!token || busyDirectResetId) return false;
    setBusyDirectResetId(accountId);
    try {
      await reviewStaffRegistration(token, accountId, 'set-password', newPassword);
      onToast('success', 'Password reset', 'New password is now active.');
      await loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) {
        clearSessionState(err.message);
      } else {
        onToast('error', 'Password reset failed', err instanceof Error ? err.message : undefined);
      }
      return false;
    } finally {
      setBusyDirectResetId(null);
    }
  };

  const handleDeleteStaff = async (accountId: string): Promise<boolean> => {
    if (!token || busyDeleteStaffId) return false;
    setBusyDeleteStaffId(accountId);
    try {
      await deleteStaffAccount(token, accountId);
      setStaffAccounts((prev) => prev.filter((a) => a.id !== accountId));
      onToast('success', 'Staff member removed');
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) {
        clearSessionState(err.message);
      } else {
        onToast('error', 'Removal failed', err instanceof Error ? err.message : undefined);
      }
      return false;
    } finally {
      setBusyDeleteStaffId(null);
    }
  };

  const navItems: {id: StaffTab; label: string; icon: typeof LayoutDashboard; count?: number}[] = [
    {id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard},
    {
      id: 'reservations',
      label: 'Reservations',
      icon: Calendar,
      count: reservations.filter((r) => r.status === 'confirmed').length,
    },
    {id: 'reviews', label: 'Guest Reviews', icon: MessageSquare, count: reviews.length},
    {
      id: 'team',
      label: 'Staff Team',
      icon: Users,
      count: pendingRegistrationsCount + pendingResetsCount || undefined,
    },
    {id: 'activity', label: 'Activity Log', icon: Clock},
    {id: 'settings', label: 'Settings & Profile', icon: Settings},
  ];

  const showTransitionSplash =
    Boolean(token) && (isSignInTransition || (isLoadingOverview && !hasLoadedOverviewOnce));

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`${preferences.theme === 'dark' ? 'dark ' : ''}fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-5`}
        role="dialog"
        aria-modal="true"
        aria-label="Backyard Grill Staff Operations Portal"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          initial={{opacity: 0, scale: 0.965, y: 14}}
          animate={{opacity: 1, scale: 1, y: 0}}
          transition={{duration: 0.3, ease: [0.16, 1, 0.3, 1]}}
          className="relative flex h-[94vh] w-full max-w-6xl overflow-hidden rounded-2xl border border-stone-200 bg-[#faf7f2] text-stone-900 shadow-2xl dark:border-[#cfa24a]/35 dark:bg-[#15110e] dark:text-[#efe7d8]"
        >
        {token && !showTransitionSplash && (
          <>
            <aside className="hidden w-[240px] shrink-0 flex-col justify-between border-r border-stone-200 bg-white p-4 md:flex dark:border-white/[0.08] dark:bg-[#0f0c09]">
              <div>
                <div className="flex items-center gap-2.5 border-b border-stone-100 pb-4 dark:border-white/[0.06]">
                  <img
                    src="/images/logo.png"
                    alt="Backyard Grill"
                    className="h-8 w-auto object-contain"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-stone-900 dark:text-[#f8edd2]">
                      Backyard Grill
                    </p>
                    <p className="truncate text-[11px] text-stone-500 dark:text-[#a1968a]">
                      Staff Operations
                    </p>
                  </div>
                </div>

                <nav aria-label="Staff navigation" className="mt-4 space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`btn-interactive flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a6b16] active:scale-[0.98] dark:focus-visible:outline-[#cfa24a] ${
                          active
                            ? 'bg-[#9a6b16]/12 font-semibold text-[#7c530e] shadow-[inset_3px_0_0_#9a6b16] dark:bg-[#cfa24a]/18 dark:text-[#e2bd72] dark:shadow-[inset_3px_0_0_#cfa24a]'
                            : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-[#a1968a] dark:hover:bg-white/[0.05] dark:hover:text-[#f8edd2]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </span>
                        {item.count !== undefined && (
                          <span className="text-[11px] text-stone-500 tabular-nums dark:text-[#a1968a]">
                            {item.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="border-t border-stone-100 pt-4 text-xs dark:border-white/[0.06]">
                <p className="truncate font-semibold text-stone-900 dark:text-[#f8edd2]">
                  {currentStaff?.name ?? 'Staff Session'}
                </p>
                <p className="truncate text-[11px] text-stone-500 dark:text-[#a1968a]">
                  @{currentStaff?.username ?? 'staff'} ·{' '}
                  {currentStaff?.role === 'admin' ? 'Admin' : 'Staff'}
                </p>
                <Button
                  variant="dangerOutline"
                  size="sm"
                  fullWidth
                  onClick={() => setConfirmSignOutOpen(true)}
                  leftIcon={<LogOut className="h-3.5 w-3.5" aria-hidden="true" />}
                  className="mt-3"
                >
                  Sign out
                </Button>
              </div>
            </aside>

            {mobileNavOpen && (
              <div
                className="absolute inset-0 z-40 flex bg-black/60 md:hidden"
                onClick={(e) => {
                  if (e.target === e.currentTarget) setMobileNavOpen(false);
                }}
              >
                <div className="flex h-full w-64 flex-col justify-between bg-white p-4 shadow-xl dark:bg-[#0f0c09]">
                  <div>
                    <div className="flex items-center justify-between border-b border-stone-100 pb-3 dark:border-white/[0.08]">
                      <span className="font-display text-sm font-bold text-stone-900 dark:text-[#f8edd2]">
                        Staff Operations
                      </span>
                      <IconButton
                        variant="ghost"
                        size="sm"
                        onClick={() => setMobileNavOpen(false)}
                        aria-label="Close staff sidebar"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </IconButton>
                    </div>
                    <nav className="mt-3 space-y-1">
                      {navItems.map((item) => {
                        const Icon = item.icon;
                        const active = activeTab === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setActiveTab(item.id);
                              setMobileNavOpen(false);
                            }}
                            className={`btn-interactive flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a6b16] active:scale-[0.98] dark:focus-visible:outline-[#cfa24a] ${
                              active
                                ? 'bg-[#9a6b16]/12 font-semibold text-[#7c530e] shadow-[inset_3px_0_0_#9a6b16] dark:bg-[#cfa24a]/18 dark:text-[#e2bd72] dark:shadow-[inset_3px_0_0_#cfa24a]'
                                : 'text-stone-600 hover:bg-stone-100 dark:text-[#a1968a] dark:hover:bg-white/[0.05]'
                            }`}
                          >
                            <span className="flex items-center gap-2.5">
                              <Icon className="h-4 w-4" aria-hidden="true" />
                              <span>{item.label}</span>
                            </span>
                            {item.count !== undefined && (
                              <span className="tabular-nums">{item.count}</span>
                            )}
                          </button>
                        );
                      })}
                    </nav>
                  </div>
                  <Button
                    variant="dangerOutline"
                    size="sm"
                    fullWidth
                    onClick={() => {
                      setMobileNavOpen(false);
                      setConfirmSignOutOpen(true);
                    }}
                    leftIcon={<LogOut className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Sign out
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="relative flex shrink-0 items-center justify-between gap-2 border-b border-stone-200 bg-white px-3 py-3 sm:gap-3 sm:px-6 dark:border-white/[0.08] dark:bg-[#0f0c09]">
            <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
              {token && !showTransitionSplash && (
                <IconButton
                  variant="secondary"
                  size="sm"
                  onClick={() => setMobileNavOpen(true)}
                  aria-label="Open staff navigation drawer"
                  className="h-9 w-9 md:hidden"
                >
                  <Menu className="h-4 w-4" aria-hidden="true" />
                </IconButton>
              )}

              <div className="flex min-w-0 items-center gap-1.5 text-xs">
                <span className="hidden text-stone-400 sm:inline dark:text-[#a1968a]">
                  Staff Portal
                </span>
                {token && (
                  <>
                    <ChevronRight
                      className="hidden h-3.5 w-3.5 text-stone-400 sm:inline"
                      aria-hidden="true"
                    />
                    <span className="truncate font-semibold text-stone-900 dark:text-[#f8edd2]">
                      {TAB_TITLES[activeTab]}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {token && !showTransitionSplash && (
                <>
                  <IconButton
                    variant="secondary"
                    size="sm"
                    onClick={() => setNotificationsOpen((prev) => !prev)}
                    aria-label="Staff notifications"
                    aria-expanded={notificationsOpen}
                    badgeCount={totalAlertsCount}
                    className="h-9 w-9"
                  >
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  </IconButton>

                  <IconButton
                    variant="secondary"
                    size="sm"
                    disabled={isLoadingOverview}
                    onClick={() => void loadOverview(token)}
                    aria-label="Refresh staff data"
                    className="h-9 w-9"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${isLoadingOverview ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                  </IconButton>
                </>
              )}

              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  onUpdatePreferences({
                    theme: preferences.theme === 'dark' ? 'light' : 'dark',
                  })
                }
                aria-label={
                  preferences.theme === 'dark'
                    ? 'Switch portal to light theme'
                    : 'Switch portal to dark theme'
                }
                title={
                  preferences.theme === 'dark'
                    ? 'Switch to light theme'
                    : 'Switch to dark theme'
                }
                className="min-h-[36px] px-2.5 sm:px-3"
                leftIcon={
                  preferences.theme === 'dark' ? (
                    <Sun className="h-3.5 w-3.5 text-[#cfa24a]" aria-hidden="true" />
                  ) : (
                    <Moon className="h-3.5 w-3.5 text-[#8a5d10]" aria-hidden="true" />
                  )
                }
              >
                <span className="hidden sm:inline">
                  {preferences.theme === 'dark' ? 'Light' : 'Dark'}
                </span>
              </Button>

              <IconButton
                variant="secondary"
                size="sm"
                onClick={onClose}
                aria-label="Close staff portal"
                className="h-9 w-9"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </div>

            {token && !showTransitionSplash && notificationsOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  aria-hidden="true"
                  onClick={() => setNotificationsOpen(false)}
                />
                <div className="absolute inset-x-3 top-full z-30 mt-2 rounded-xl border border-stone-200 bg-white p-3.5 text-xs shadow-xl sm:inset-x-auto sm:right-6 sm:w-72 dark:border-[#cfa24a]/30 dark:bg-[#15110e]">
                  <p className="font-semibold text-stone-900 dark:text-[#f8edd2]">
                    Operational alerts
                  </p>
                  <div className="mt-2 space-y-1">
                    <Button
                      variant="ghost"
                      size="xs"
                      fullWidth
                      align="between"
                      onClick={() => {
                        setActiveTab('reservations');
                        setNotificationsOpen(false);
                      }}
                      className="px-2.5 font-medium"
                    >
                      <span>Today&apos;s confirmed tables</span>
                      <span className="font-semibold tabular-nums">{todayConfirmedCount}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      fullWidth
                      align="between"
                      onClick={() => {
                        setActiveTab('team');
                        setNotificationsOpen(false);
                      }}
                      className="px-2.5 font-medium"
                    >
                      <span>Pending staff approvals</span>
                      <span className="font-semibold tabular-nums">
                        {pendingRegistrationsCount}
                      </span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      fullWidth
                      align="between"
                      onClick={() => {
                        setActiveTab('team');
                        setNotificationsOpen(false);
                      }}
                      className="px-2.5 font-medium"
                    >
                      <span>Password reset requests</span>
                      <span className="font-semibold tabular-nums">{pendingResetsCount}</span>
                    </Button>
                  </div>
                </div>
              </>
            )}
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            {!token ? (
              <StaffAuthView
                statusInfo={statusInfo}
                isLoadingStatus={isLoadingStatus || (statusInfo === null && !authError)}
                initialError={authError}
                onClearInitialError={() => setAuthError('')}
                onRetryStatus={() => loadPortalStatus()}
                onAuthSuccess={({token: nextToken, staff, needsSetupCleared}) => {
                  if (needsSetupCleared) {
                    setStatusInfo((prev) => ({
                      configured: true,
                      needsSetup: false,
                      usingEnvSecret: prev?.usingEnvSecret ?? false,
                      hasAccounts: true,
                    }));
                  }
                  setCurrentStaff(staff);
                  triggerSignInTransition();
                  onTokenChange(nextToken);
                  onToast(
                    'success',
                    'Signed in to Staff Operations',
                    staff ? `Welcome back, ${staff.name}.` : undefined,
                  );
                }}
              />
            ) : showTransitionSplash ? (
              <motion.div
                role="status"
                aria-live="polite"
                initial={{opacity: 0}}
                animate={{opacity: 1}}
                transition={{duration: 0.25}}
                className="flex h-full min-h-[340px] flex-col items-center justify-center px-4 py-10 text-center"
              >
                <motion.div
                  initial={{scale: 0.85, opacity: 0}}
                  animate={{scale: 1, opacity: 1}}
                  transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
                  className="relative flex h-24 w-24 items-center justify-center"
                >
                  <motion.div
                    aria-hidden="true"
                    animate={{rotate: 360}}
                    transition={{duration: 1.4, repeat: Infinity, ease: 'linear'}}
                    className="absolute inset-0 rounded-full border-[3px] border-[#9a6b16]/20 border-t-[#9a6b16] dark:border-[#cfa24a]/20 dark:border-t-[#cfa24a]"
                  />
                  <motion.div
                    aria-hidden="true"
                    animate={{rotate: -360}}
                    transition={{duration: 2.6, repeat: Infinity, ease: 'linear'}}
                    className="absolute inset-2 rounded-full border border-dashed border-[#9a6b16]/35 dark:border-[#cfa24a]/35"
                  />
                  <img
                    src="/images/logo.png"
                    alt="Backyard Grill"
                    className="h-12 w-auto object-contain drop-shadow-[0_1px_2px_rgba(26,18,9,0.28)] dark:drop-shadow-none"
                  />
                </motion.div>

                <motion.p
                  initial={{opacity: 0, y: 8}}
                  animate={{opacity: 1, y: 0}}
                  transition={{delay: 0.08, duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
                  className="mt-6 text-[11px] font-semibold tracking-[0.26em] text-[#8a5d10] uppercase dark:text-[#cfa24a]"
                >
                  Backyard Grill · Staff Portal
                </motion.p>

                <motion.h3
                  initial={{opacity: 0, y: 10}}
                  animate={{opacity: 1, y: 0}}
                  transition={{delay: 0.14, duration: 0.3, ease: [0.16, 1, 0.3, 1]}}
                  className="mt-2 font-serif-editorial text-3xl font-bold text-stone-900 dark:text-[#fbf0d4]"
                >
                  {currentStaff?.name
                    ? `Welcome back, ${currentStaff.name}`
                    : 'Welcome to Staff Operations'}
                </motion.h3>

                <motion.p
                  initial={{opacity: 0, y: 8}}
                  animate={{opacity: 1, y: 0}}
                  transition={{delay: 0.2, duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
                  className="mt-2 max-w-md text-xs leading-relaxed text-stone-600 sm:text-sm dark:text-[#a1968a]"
                >
                  Preparing reservations, guest reviews, and team records…
                </motion.p>

                <motion.div
                  initial={{opacity: 0, y: 10}}
                  animate={{opacity: 1, y: 0}}
                  transition={{delay: 0.26, duration: 0.3, ease: [0.16, 1, 0.3, 1]}}
                  className="mt-6 flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-stone-700 dark:text-[#d2c4aa]"
                >
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 py-1.5 dark:border-white/10 dark:bg-[#0f0c09]">
                    <Calendar className="h-3.5 w-3.5 text-[#9a6b16] dark:text-[#cfa24a]" aria-hidden="true" />
                    <span>Reservations</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 py-1.5 dark:border-white/10 dark:bg-[#0f0c09]">
                    <MessageSquare className="h-3.5 w-3.5 text-[#9a6b16] dark:text-[#cfa24a]" aria-hidden="true" />
                    <span>Guest Reviews</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 py-1.5 dark:border-white/10 dark:bg-[#0f0c09]">
                    <Users className="h-3.5 w-3.5 text-[#9a6b16] dark:text-[#cfa24a]" aria-hidden="true" />
                    <span>Team Records</span>
                  </span>
                </motion.div>
              </motion.div>
            ) : (
              <div className="space-y-4">
                {overviewError && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-400/35 dark:bg-red-950/25 dark:text-red-200">
                    <span>{overviewError}</span>
                    <Button
                      variant="dangerOutline"
                      size="xs"
                      onClick={() => token && void loadOverview(token)}
                    >
                      Retry
                    </Button>
                  </div>
                )}

                {activeTab === 'dashboard' && (
                  <StaffDashboardTab
                    reservations={reservations}
                    reviews={reviews}
                    activity={activity}
                    pendingActionsCount={pendingRegistrationsCount + pendingResetsCount}
                    onNavigateTab={setActiveTab}
                  />
                )}

                {activeTab === 'reservations' && (
                  <StaffReservationsTab
                    reservations={reservations}
                    defaultScope={preferences.defaultReservationScope}
                    compactTables={preferences.compactTables}
                    busyBookingCode={busyBookingCode}
                    onToggleStatus={handleToggleReservation}
                    onExported={(count) =>
                      onToast('success', 'CSV exported', `${count} reservation rows downloaded.`)
                    }
                  />
                )}

                {activeTab === 'reviews' && (
                  <StaffReviewsTab
                    reviews={reviews}
                    busyDeleteReviewId={busyDeleteReviewId}
                    onDeleteReview={handleDeleteReview}
                    onExported={(count) =>
                      onToast('success', 'CSV exported', `${count} guest reviews downloaded.`)
                    }
                  />
                )}

                {activeTab === 'team' && (
                  <StaffTeamTab
                    currentStaff={currentStaff}
                    staffAccounts={staffAccounts}
                    busyReviewStaffId={busyReviewStaffId}
                    busyDirectResetId={busyDirectResetId}
                    busyDeleteStaffId={busyDeleteStaffId}
                    onCreateStaff={handleCreateStaff}
                    onApproveOrDecline={(id, act) => void handleApproveOrDecline(id, act)}
                    onSetDirectPassword={handleSetDirectPassword}
                    onDeleteStaff={handleDeleteStaff}
                  />
                )}

                {activeTab === 'activity' && <StaffActivityTab activity={activity} />}

                {activeTab === 'settings' && (
                  <StaffSettingsTab
                    token={token}
                    currentStaff={currentStaff}
                    preferences={preferences}
                    onUpdatePreferences={onUpdatePreferences}
                    onSessionExpired={(msg) => clearSessionState(msg)}
                    onToast={onToast}
                  />
                )}
              </div>
            )}
          </div>
        </div>

        </motion.div>

        {confirmSignOutOpen && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/65 p-4"
            role="alertdialog"
            aria-modal="true"
            aria-label="Sign out confirmation"
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmSignOutOpen(false);
            }}
          >
            <div className="w-full max-w-sm rounded-xl border border-stone-200 bg-white p-5 shadow-xl dark:border-[#cfa24a]/35 dark:bg-[#15110e]">
              <h4 className="font-serif-editorial text-xl font-bold text-stone-900 dark:text-[#f8edd2]">
                Sign out of Staff Portal?
              </h4>
              <p className="mt-1.5 text-xs text-stone-600 dark:text-[#a1968a]">
                Your session token is held in memory only and will be cleared right away.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setConfirmSignOutOpen(false)}
                >
                  Stay signed in
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    clearSessionState('');
                    onToast('info', 'Signed out', 'Staff session cleared.');
                  }}
                >
                  Sign out
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
