import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {MotionConfig, motion} from 'motion/react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Boxes,
  Calendar,
  ChefHat,
  ChevronRight,
  Clock,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  Receipt,
  RefreshCw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sun,
  UserCheck,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  AdminAuthError,
  clockAttendance,
  createAnnouncement,
  createInventoryItem,
  createManualSale,
  deleteAdminReview,
  deleteAnnouncement,
  deleteInventoryItem,
  deleteStaffAccount,
  fetchAdminOverview,
  fetchAdminStatus,
  registerStaffAccount,
  reviewStaffRegistration,
  toggleAnnouncementPin,
  updateAdminOrderPaymentStatus,
  updateAdminOrderStatus,
  updateAdminReservationStatus,
  updateAdminCateringStatus,
  updateAttendanceRecord,
  updateInventoryItem,
  updateProductOverride,
  updateSaleStatus,
  updateStaffRole,
  type ActivityEntry,
  type AdminStatusResponse,
  type AnnouncementPriority,
  type AnnouncementRecord,
  type AttendanceRecord,
  type DailySalesReport,
  type InventoryItem,
  type ManualSaleRecord,
  type ProductAvailabilityStatus,
  type ProductOverride,
  type SaleChannel,
  type SalePaymentMethod,
  type StaffAccountSummary,
  type StaffRole,
  type StaffSessionUser,
} from '../../data/admin';
import {
  DEFAULT_GCASH_CONFIG,
  type GCashPaymentConfig,
  type PaymentVerificationStatus,
  type PickupOrderRecord,
  type PickupOrderStatus,
} from '../../data/orders';
import {
  type CateringReservationRecord,
  type CateringReservationStatus,
} from '../../data/catering';
import {getManilaNowParts, type ReservationRecord} from '../../data/reservations';
import type {GuestReview} from '../../data/reviews';
import type {UserPreferences} from '../../utils/preferences';
import type {ToastType} from '../ToastContainer';
import {PWAInstallButton, StaffOfflineIndicator} from './PWAInstallButton';
import {StaffActivityTab} from './StaffActivityTab';
import {StaffAnnouncementsTab} from './StaffAnnouncementsTab';
import {StaffAttendanceTab} from './StaffAttendanceTab';
import {StaffAuthView} from './StaffAuthView';
import {StaffDashboardTab, type StaffTab} from './StaffDashboardTab';
import {StaffInventoryTab} from './StaffInventoryTab';
import {StaffOrdersTab} from './StaffOrdersTab';
import {StaffProductsTab} from './StaffProductsTab';
import {StaffReportsTab} from './StaffReportsTab';
import {StaffReservationsTab} from './StaffReservationsTab';
import {StaffReviewsTab} from './StaffReviewsTab';
import {StaffSalesTab} from './StaffSalesTab';
import {StaffSettingsTab} from './StaffSettingsTab';
import {StaffTeamTab} from './StaffTeamTab';
import {IconButton} from '../ui/Button';

interface StaffPortalModalProps {
  mode?: 'modal' | 'page';
  isOpen: boolean;
  activeRouteTab?: StaffTab;
  onNavigateTab?: (tab: StaffTab) => void;
  sessionExpiresAt?: number | null;
  onClose: () => void;
  token: string | null;
  onTokenChange: (token: string | null, expiresAt?: number | null) => void;
  onReviewsChanged: () => void;
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onToast: (type: ToastType, title: string, description?: string) => void;
}

const TAB_TITLES: Record<StaffTab, string> = {
  dashboard: 'Dashboard',
  sales: 'Sales & POS',
  orders: 'Pickup Orders',
  reservations: 'Tables & Catering',
  inventory: 'Inventory Management',
  products: 'Product Availability',
  reports: 'Daily Sales Reports',
  attendance: 'Attendance & Shifts',
  announcements: 'Internal Announcements',
  team: 'Staff Accounts',
  reviews: 'Guest Reviews',
  activity: 'Activity Log',
  settings: 'Settings & Security',
};

const ROLE_DISPLAY: Record<StaffRole, string> = {
  admin: 'Admin',
  manager: 'Manager',
  staff: 'Staff',
};

interface NavItemConfig {
  id: StaffTab;
  label: string;
  icon: typeof LayoutDashboard;
  count?: number;
  alertCount?: number;
  adminManagerOnly?: boolean;
}

interface NavGroupConfig {
  groupLabel: string;
  items: NavItemConfig[];
}

export function StaffPortalModal({
  mode = 'page',
  isOpen,
  activeRouteTab,
  onNavigateTab,
  sessionExpiresAt = null,
  onClose,
  token,
  onTokenChange,
  onReviewsChanged,
  preferences,
  onUpdatePreferences,
  onToast,
}: StaffPortalModalProps) {
  const isPageMode = mode === 'page';
  const [statusInfo, setStatusInfo] = useState<AdminStatusResponse | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<StaffTab>(activeRouteTab ?? 'dashboard');
  const [reservationViewRequest, setReservationViewRequest] = useState<{
    view: 'tables' | 'catering';
    nonce: number;
  } | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [seenAlertKeys, setSeenAlertKeys] = useState<string[]>([]);
  const [hydratedSeenUser, setHydratedSeenUser] = useState<string | null>(null);
  const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);

  const [currentStaff, setCurrentStaff] = useState<StaffSessionUser | null>(null);
  const [staffAccounts, setStaffAccounts] = useState<StaffAccountSummary[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [cateringReservations, setCateringReservations] = useState<CateringReservationRecord[]>([]);
  const [maxTablesPerSlot, setMaxTablesPerSlot] = useState<number>(9);
  const [gcashSettings, setGcashSettings] = useState<GCashPaymentConfig>(DEFAULT_GCASH_CONFIG);
  const [orders, setOrders] = useState<PickupOrderRecord[]>([]);
  const [reviews, setReviews] = useState<GuestReview[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [productOverrides, setProductOverrides] = useState<Record<string, ProductOverride>>({});
  const [sales, setSales] = useState<ManualSaleRecord[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [salesReport, setSalesReport] = useState<DailySalesReport | null>(null);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);

  const [isLoadingOverview, setIsLoadingOverview] = useState(false);
  const [hasLoadedOverviewOnce, setHasLoadedOverviewOnce] = useState(false);
  const [isSignInTransition, setIsSignInTransition] = useState(false);
  const [overviewError, setOverviewError] = useState('');

  const [busyBookingCode, setBusyBookingCode] = useState<string | null>(null);
  const [busyOrderCode, setBusyOrderCode] = useState<string | null>(null);
  const [busyPaymentOrderCode, setBusyPaymentOrderCode] = useState<string | null>(null);
  const [busyDeleteReviewId, setBusyDeleteReviewId] = useState<string | null>(null);
  const [busyReviewStaffId, setBusyReviewStaffId] = useState<string | null>(null);
  const [busyDirectResetId, setBusyDirectResetId] = useState<string | null>(null);
  const [busyDeleteStaffId, setBusyDeleteStaffId] = useState<string | null>(null);

  const signInTimerRef = useRef<number | null>(null);
  const overviewRequestIdRef = useRef(0);
  const overviewAbortRef = useRef<AbortController | null>(null);
  const statusAbortRef = useRef<AbortController | null>(null);
  const contentScrollRef = useRef<HTMLDivElement | null>(null);
  const sessionExpiresAtRef = useRef<number | null>(sessionExpiresAt);
  const knownPendingCateringCodesRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    sessionExpiresAtRef.current = sessionExpiresAt;
  }, [sessionExpiresAt]);

  useEffect(() => {
    if (activeRouteTab && activeRouteTab !== activeTab) {
      setActiveTab(activeRouteTab);
    }
  }, [activeRouteTab, activeTab]);

  const selectTab = useCallback(
    (nextTab: StaffTab) => {
      setActiveTab(nextTab);
      setMobileNavOpen(false);
      onNavigateTab?.(nextTab);
    },
    [onNavigateTab],
  );

  const clearSessionState = useCallback(
    (nextAuthError = '') => {
      if (signInTimerRef.current !== null) {
        window.clearTimeout(signInTimerRef.current);
        signInTimerRef.current = null;
      }
      overviewAbortRef.current?.abort();
      overviewAbortRef.current = null;
      overviewRequestIdRef.current += 1;
      knownPendingCateringCodesRef.current = null;
      setIsSignInTransition(false);
      setHasLoadedOverviewOnce(false);
      setIsLoadingOverview(false);
      setOverviewError('');
      setCurrentStaff(null);
      setStaffAccounts([]);
      setReservations([]);
      setCateringReservations([]);
      setGcashSettings(DEFAULT_GCASH_CONFIG);
      setOrders([]);
      setReviews([]);
      setInventory([]);
      setProductOverrides({});
      setSales([]);
      setAttendance([]);
      setAnnouncements([]);
      setSalesReport(null);
      setActivity([]);
      setBusyBookingCode(null);
      setBusyOrderCode(null);
      setBusyPaymentOrderCode(null);
      setBusyDeleteReviewId(null);
      setBusyReviewStaffId(null);
      setBusyDirectResetId(null);
      setBusyDeleteStaffId(null);
      setNotificationsOpen(false);
      setConfirmSignOutOpen(false);
      setMobileNavOpen(false);
      setActiveTab('dashboard');
      onTokenChange(null, null);
      setAuthError(nextAuthError);
    },
    [onTokenChange],
  );

  const loadOverview = useCallback(
    async (
      activeToken: string,
      externalSignal?: AbortSignal,
      options?: {silent?: boolean},
    ) => {
      const silent = options?.silent === true;
      overviewAbortRef.current?.abort();
      const controller = new AbortController();
      overviewAbortRef.current = controller;
      const reqId = ++overviewRequestIdRef.current;

      const onExternalAbort = () => controller.abort();
      externalSignal?.addEventListener('abort', onExternalAbort, {once: true});

      if (!silent) {
        setIsLoadingOverview(true);
        setOverviewError('');
      }
      try {
        const data = await fetchAdminOverview(activeToken, controller.signal);
        if (reqId !== overviewRequestIdRef.current) return;
        setCurrentStaff(data.currentStaff);
        if (typeof data.expiresAt === 'number' && data.expiresAt !== sessionExpiresAtRef.current) {
          sessionExpiresAtRef.current = data.expiresAt;
          onTokenChange(activeToken, data.expiresAt);
        }
        const incomingPendingCatering = data.cateringReservations.filter(
          (c) => c.status === 'pending',
        );
        if (knownPendingCateringCodesRef.current !== null) {
          const newlyAdded = incomingPendingCatering.filter(
            (c) => !knownPendingCateringCodesRef.current?.has(c.referenceCode),
          );
          if (newlyAdded.length === 1) {
            const c = newlyAdded[0];
            onToast(
              'info',
              'New catering request',
              `${c.referenceCode} · ${c.name} (${c.pax} PAX)`,
            );
          } else if (newlyAdded.length > 1) {
            onToast(
              'info',
              `${newlyAdded.length} new catering requests`,
              'Open Tables & Catering to review pending events.',
            );
          }
        }
        knownPendingCateringCodesRef.current = new Set(
          incomingPendingCatering.map((c) => c.referenceCode),
        );

        setStaffAccounts(data.staffAccounts);
        setReservations(data.reservations);
        setCateringReservations(data.cateringReservations);
        setMaxTablesPerSlot(data.reservationSettings.maxTablesPerSlot);
        setGcashSettings(data.gcashSettings);
        setOrders(data.orders);
        setReviews(data.reviews);
        setInventory(data.inventory);
        setProductOverrides(data.productOverrides);
        setSales(data.sales);
        setAttendance(data.attendance);
        setAnnouncements(data.announcements);
        setSalesReport(data.salesReport);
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
        if (!silent) {
          setOverviewError(err instanceof Error ? err.message : 'Unable to load staff overview.');
        }
      } finally {
        externalSignal?.removeEventListener('abort', onExternalAbort);
        if (reqId === overviewRequestIdRef.current && !silent) {
          setIsLoadingOverview(false);
        }
      }
    },
    [clearSessionState, onToast, onTokenChange],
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
    if (!isOpen) return;
    if (isPageMode && !mobileNavOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, isPageMode, mobileNavOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const resetViewportScroll = () => {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      contentScrollRef.current?.scrollTo({top: 0, left: 0});
    };
    resetViewportScroll();
    const rafId = window.requestAnimationFrame(resetViewportScroll);
    const timerId = window.setTimeout(resetViewportScroll, 120);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [isOpen, token, activeTab, isSignInTransition, hasLoadedOverviewOnce]);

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
        } else if (!isPageMode) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isPageMode, onClose, confirmSignOutOpen, notificationsOpen, mobileNavOpen]);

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

  // Silent background polling while portal is open so new catering & pickup alerts arrive live
  useEffect(() => {
    if (!isOpen || !token || !hasLoadedOverviewOnce) return;
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      void loadOverview(token, undefined, {silent: true});
    }, 20_000);
    return () => window.clearInterval(intervalId);
  }, [isOpen, token, hasLoadedOverviewOnce, loadOverview]);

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
  const userRole: StaffRole = currentStaff?.role ?? 'staff';
  const isAdminOrManager = userRole === 'admin' || userRole === 'manager';

  const pendingRegistrations = useMemo(
    () => staffAccounts.filter((a) => a.status === 'pending'),
    [staffAccounts],
  );
  const pendingResets = useMemo(
    () => staffAccounts.filter((a) => a.status !== 'pending' && Boolean(a.hasPendingReset)),
    [staffAccounts],
  );
  const todayConfirmedReservations = useMemo(
    () => reservations.filter((r) => r.status === 'confirmed' && r.date === todayIso),
    [reservations, todayIso],
  );
  const pendingCateringReservations = useMemo(
    () => cateringReservations.filter((c) => c.status === 'pending'),
    [cateringReservations],
  );
  const todayConfirmedCatering = useMemo(
    () => cateringReservations.filter((c) => c.status === 'confirmed' && c.eventDate === todayIso),
    [cateringReservations, todayIso],
  );
  const activePickupOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.status === 'pending' || o.status === 'preparing' || o.status === 'ready',
      ),
    [orders],
  );
  const lowStockItems = useMemo(
    () => inventory.filter((i) => i.stockQty <= i.reorderLevel),
    [inventory],
  );

  const pendingRegistrationsCount = pendingRegistrations.length;
  const pendingResetsCount = pendingResets.length;
  const todayConfirmedCount = todayConfirmedReservations.length;
  const pendingCateringCount = pendingCateringReservations.length;
  const todayCateringCount = todayConfirmedCatering.length;
  const activeOrdersCount = activePickupOrders.length;
  const lowStockCount = lowStockItems.length;

  const totalAlertsCount =
    activeOrdersCount +
    lowStockCount +
    todayConfirmedCount +
    pendingCateringCount +
    todayCateringCount +
    (isAdminOrManager ? pendingRegistrationsCount + pendingResetsCount : 0);

  const activeAlertKeys = useMemo(
    () => [
      ...activePickupOrders.map((o) => `ord:${o.orderCode}:${o.status}`),
      ...lowStockItems.map((i) => `inv:${i.id}:${i.stockQty}`),
      ...todayConfirmedReservations.map((r) => `res:${r.referenceCode}`),
      ...pendingCateringReservations.map((c) => `cat:${c.referenceCode}:pending`),
      ...todayConfirmedCatering.map((c) => `cat-today:${c.referenceCode}`),
      ...(isAdminOrManager
        ? [
            ...pendingRegistrations.map((a) => `reg:${a.id}`),
            ...pendingResets.map((a) => `rst:${a.id}`),
          ]
        : []),
    ],
    [
      activePickupOrders,
      lowStockItems,
      todayConfirmedReservations,
      pendingCateringReservations,
      todayConfirmedCatering,
      isAdminOrManager,
      pendingRegistrations,
      pendingResets,
    ],
  );

  const seenStorageUser = currentStaff?.username ?? (token ? 'staff' : null);

  useEffect(() => {
    if (!seenStorageUser) {
      setSeenAlertKeys([]);
      setHydratedSeenUser(null);
      return;
    }
    try {
      const raw = window.localStorage.getItem(`backyard_staff_seen_alerts_v1:${seenStorageUser}`);
      const parsed = raw ? JSON.parse(raw) : [];
      setSeenAlertKeys(
        Array.isArray(parsed)
          ? parsed.filter((item): item is string => typeof item === 'string')
          : [],
      );
    } catch {
      setSeenAlertKeys([]);
    }
    setHydratedSeenUser(seenStorageUser);
  }, [seenStorageUser]);

  const unreadAlertsCount = useMemo(() => {
    if (!hasLoadedOverviewOnce || !seenStorageUser || hydratedSeenUser !== seenStorageUser) {
      return 0;
    }
    const seenSet = new Set(seenAlertKeys);
    return activeAlertKeys.filter((key) => !seenSet.has(key)).length;
  }, [hasLoadedOverviewOnce, seenStorageUser, hydratedSeenUser, seenAlertKeys, activeAlertKeys]);

  const markAlertsAsRead = useCallback(() => {
    if (!seenStorageUser || activeAlertKeys.length === 0) return;
    const nextKeys = Array.from(new Set(activeAlertKeys));
    setSeenAlertKeys(nextKeys);
    setHydratedSeenUser(seenStorageUser);
    try {
      window.localStorage.setItem(
        `backyard_staff_seen_alerts_v1:${seenStorageUser}`,
        JSON.stringify(nextKeys),
      );
    } catch {
      // Ignore storage write errors
    }
  }, [seenStorageUser, activeAlertKeys]);

  if (!isOpen) return null;

  const triggerSignInTransition = () => {
    if (signInTimerRef.current !== null) window.clearTimeout(signInTimerRef.current);
    setIsSignInTransition(true);
    signInTimerRef.current = window.setTimeout(() => {
      setIsSignInTransition(false);
      signInTimerRef.current = null;
    }, 650);
  };

  // ---------- Mutation Handlers ----------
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
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Update failed', err instanceof Error ? err.message : undefined);
      return false;
    } finally {
      setBusyBookingCode(null);
    }
  };

  const handleToggleCateringStatus = async (
    referenceCode: string,
    nextStatus: CateringReservationStatus,
  ): Promise<boolean> => {
    if (!token || busyBookingCode) return false;
    setBusyBookingCode(referenceCode);
    try {
      const updated = await updateAdminCateringStatus(token, referenceCode, nextStatus);
      setCateringReservations((prev) =>
        prev.map((item) => (item.referenceCode === referenceCode ? {...item, status: updated} : item)),
      );
      onToast(
        'success',
        updated === 'confirmed'
          ? 'Catering confirmed'
          : updated === 'cancelled'
            ? 'Catering cancelled'
            : 'Catering updated',
        `${referenceCode} status updated.`,
      );
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Update failed', err instanceof Error ? err.message : undefined);
      return false;
    } finally {
      setBusyBookingCode(null);
    }
  };

  const handleUpdateOrderStatus = async (
    orderCode: string,
    nextStatus: PickupOrderStatus,
  ): Promise<boolean> => {
    if (!token || busyOrderCode) return false;
    setBusyOrderCode(orderCode);
    try {
      const updated = await updateAdminOrderStatus(token, orderCode, nextStatus);
      setOrders((prev) =>
        prev.map((item) =>
          item.orderCode === orderCode
            ? {...item, status: updated.status, updatedAt: updated.updatedAt}
            : item,
        ),
      );
      onToast('success', 'Order updated', `${orderCode} marked ${updated.status}.`);
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Order update failed', err instanceof Error ? err.message : undefined);
      return false;
    } finally {
      setBusyOrderCode(null);
    }
  };

  const handleUpdateOrderPaymentStatus = async (
    orderCode: string,
    nextPaymentStatus: PaymentVerificationStatus,
  ): Promise<boolean> => {
    if (!token || busyPaymentOrderCode) return false;
    setBusyPaymentOrderCode(orderCode);
    try {
      const updated = await updateAdminOrderPaymentStatus(
        token,
        orderCode,
        nextPaymentStatus,
      );
      setOrders((prev) =>
        prev.map((item) =>
          item.orderCode === orderCode
            ? {
                ...item,
                paymentStatus: updated.paymentStatus,
                paymentVerifiedAt: updated.paymentVerifiedAt,
                paymentVerifiedBy: updated.paymentVerifiedBy,
                updatedAt: updated.updatedAt,
              }
            : item,
        ),
      );
      onToast(
        updated.paymentStatus === 'verified' ? 'success' : 'info',
        updated.paymentStatus === 'verified'
          ? 'GCash payment verified'
          : 'GCash payment flagged',
        updated.paymentStatus === 'verified'
          ? `${orderCode} is confirmed paid via GCash.`
          : `${orderCode} marked for counter verification.`,
      );
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else
        onToast(
          'error',
          'Payment update failed',
          err instanceof Error ? err.message : undefined,
        );
      return false;
    } finally {
      setBusyPaymentOrderCode(null);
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
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Removal failed', err instanceof Error ? err.message : undefined);
      return false;
    } finally {
      setBusyDeleteReviewId(null);
    }
  };

  const handleCreateSale = async (input: {
    channel: SaleChannel;
    customerLabel: string;
    itemsSummary: string;
    amount: number;
    paymentMethod: SalePaymentMethod;
    saleDate?: string;
  }): Promise<boolean> => {
    if (!token) return false;
    try {
      const created = await createManualSale(token, input);
      setSales((prev) => [created, ...prev]);
      onToast('success', 'Sale recorded', `${created.receiptNo} added to ledger.`);
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Unable to record sale', err instanceof Error ? err.message : undefined);
      return false;
    }
  };

  const handleUpdateSaleStatus = async (
    saleId: string,
    status: 'paid' | 'voided',
  ): Promise<boolean> => {
    if (!token) return false;
    try {
      const updated = await updateSaleStatus(token, saleId, status);
      setSales((prev) => prev.map((s) => (s.id === saleId ? updated : s)));
      onToast('success', 'Receipt updated', `${updated.receiptNo} marked ${status}.`);
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Update failed', err instanceof Error ? err.message : undefined);
      return false;
    }
  };

  const handleCreateInventoryItem = async (input: {
    sku: string;
    name: string;
    category: string;
    unit: string;
    stockQty: number;
    reorderLevel: number;
    unitCost: number;
    supplier: string;
  }): Promise<boolean> => {
    if (!token) return false;
    try {
      const created = await createInventoryItem(token, input);
      setInventory((prev) => [...prev, created]);
      onToast('success', 'Inventory item added', `${created.sku} · ${created.name}`);
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Unable to add item', err instanceof Error ? err.message : undefined);
      return false;
    }
  };

  const handleAdjustInventoryStock = async (
    itemId: string,
    patch: {delta?: number; stockQty?: number},
  ): Promise<boolean> => {
    if (!token) return false;
    try {
      const updated = await updateInventoryItem(token, itemId, patch);
      setInventory((prev) => prev.map((i) => (i.id === itemId ? updated : i)));
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Stock update failed', err instanceof Error ? err.message : undefined);
      return false;
    }
  };

  const handleDeleteInventoryItem = async (itemId: string): Promise<boolean> => {
    if (!token) return false;
    try {
      await deleteInventoryItem(token, itemId);
      setInventory((prev) => prev.filter((i) => i.id !== itemId));
      onToast('success', 'Inventory item removed');
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Delete failed', err instanceof Error ? err.message : undefined);
      return false;
    }
  };

  const handleUpdateProductOverride = async (
    dishId: string,
    patch: Partial<{
      status: ProductAvailabilityStatus;
      featured: boolean;
      priceOverride: number | null;
      staffNote: string;
    }>,
  ): Promise<boolean> => {
    if (!token) return false;
    try {
      const updated = await updateProductOverride(token, dishId, patch);
      setProductOverrides((prev) => ({...prev, [dishId]: updated}));
      onToast('success', 'Product updated');
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Product update failed', err instanceof Error ? err.message : undefined);
      return false;
    }
  };

  const handleClockAttendance = async (
    action: 'in' | 'out',
    shiftNote: string,
  ): Promise<boolean> => {
    if (!token) return false;
    try {
      const record = await clockAttendance(token, action, shiftNote);
      setAttendance((prev) => {
        const exists = prev.some((r) => r.id === record.id);
        return exists
          ? prev.map((r) => (r.id === record.id ? record : r))
          : [record, ...prev];
      });
      onToast(
        'success',
        action === 'in' ? 'Clocked in' : 'Clocked out',
        action === 'in' ? 'Your shift timer is now running.' : 'Your shift has been saved.',
      );
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Attendance error', err instanceof Error ? err.message : undefined);
      return false;
    }
  };

  const handleUpdateAttendanceStatus = async (
    recordId: string,
    status: 'clocked-in' | 'completed' | 'excused',
  ): Promise<boolean> => {
    if (!token) return false;
    try {
      const updated = await updateAttendanceRecord(token, recordId, {status});
      setAttendance((prev) => prev.map((r) => (r.id === recordId ? updated : r)));
      onToast('success', 'Attendance updated');
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Update failed', err instanceof Error ? err.message : undefined);
      return false;
    }
  };

  const handleCreateAnnouncement = async (input: {
    title: string;
    body: string;
    priority: AnnouncementPriority;
    pinned: boolean;
  }): Promise<boolean> => {
    if (!token) return false;
    try {
      const created = await createAnnouncement(token, input);
      setAnnouncements((prev) => [created, ...prev]);
      onToast('success', 'Announcement posted');
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Unable to post notice', err instanceof Error ? err.message : undefined);
      return false;
    }
  };

  const handleToggleAnnouncementPin = async (
    id: string,
    pinned: boolean,
  ): Promise<boolean> => {
    if (!token) return false;
    try {
      const updated = await toggleAnnouncementPin(token, id, pinned);
      setAnnouncements((prev) => prev.map((a) => (a.id === id ? updated : a)));
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Update failed', err instanceof Error ? err.message : undefined);
      return false;
    }
  };

  const handleDeleteAnnouncement = async (id: string): Promise<boolean> => {
    if (!token) return false;
    try {
      await deleteAnnouncement(token, id);
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      onToast('success', 'Announcement removed');
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Removal failed', err instanceof Error ? err.message : undefined);
      return false;
    }
  };

  const handleCreateStaff = async (input: {
    name: string;
    username: string;
    password: string;
    role?: StaffRole;
  }) => {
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
          `@${cleanUsername} was submitted for approval.`,
        );
      } else {
        onToast('success', 'Staff account created', `@${cleanUsername} is active.`);
      }
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Unable to create account', err instanceof Error ? err.message : undefined);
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
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Team action failed', err instanceof Error ? err.message : undefined);
    } finally {
      setBusyReviewStaffId(null);
    }
  };

  const handleChangeStaffRole = async (
    accountId: string,
    nextRole: StaffRole,
  ): Promise<boolean> => {
    if (!token) return false;
    try {
      const updated = await updateStaffRole(token, accountId, nextRole);
      if (updated) {
        setStaffAccounts((prev) => prev.map((a) => (a.id === accountId ? updated : a)));
      }
      onToast('success', 'Role updated', `Access role changed to ${ROLE_DISPLAY[nextRole]}.`);
      void loadOverview(token);
      return true;
    } catch (err) {
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Role update failed', err instanceof Error ? err.message : undefined);
      return false;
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
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Password reset failed', err instanceof Error ? err.message : undefined);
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
      if (err instanceof AdminAuthError) clearSessionState(err.message);
      else onToast('error', 'Removal failed', err instanceof Error ? err.message : undefined);
      return false;
    } finally {
      setBusyDeleteStaffId(null);
    }
  };

  const navGroups: NavGroupConfig[] = [
    {
      groupLabel: 'Overview',
      items: [{id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard}],
    },
    {
      groupLabel: 'Operations',
      items: [
        {id: 'sales', label: 'Sales & POS', icon: Receipt},
        {
          id: 'orders',
          label: 'Pickup Orders',
          icon: ShoppingBag,
          count: activeOrdersCount || undefined,
        },
        {
          id: 'reservations',
          label: 'Tables & Catering',
          icon: Calendar,
          count:
            reservations.filter((r) => r.status === 'confirmed').length +
              cateringReservations.filter((c) => c.status !== 'cancelled').length ||
            undefined,
          alertCount: pendingCateringCount || undefined,
        },
      ],
    },
    {
      groupLabel: 'Catalog & Stock',
      items: [
        {
          id: 'inventory',
          label: 'Inventory',
          icon: Boxes,
          count: lowStockCount || undefined,
        },
        {id: 'products', label: 'Products', icon: UtensilsCrossed},
      ],
    },
    {
      groupLabel: 'Management',
      items: [
        {
          id: 'reports',
          label: 'Daily Reports',
          icon: BarChart3,
          adminManagerOnly: true,
        },
        {id: 'attendance', label: 'Attendance', icon: UserCheck},
        {
          id: 'announcements',
          label: 'Announcements',
          icon: Megaphone,
          count: announcements.length || undefined,
        },
        {
          id: 'team',
          label: 'Staff Team',
          icon: Users,
          count:
            isAdminOrManager && pendingRegistrationsCount + pendingResetsCount > 0
              ? pendingRegistrationsCount + pendingResetsCount
              : undefined,
        },
        {id: 'reviews', label: 'Guest Reviews', icon: MessageSquare},
        {id: 'activity', label: 'Activity Log', icon: Clock},
        {id: 'settings', label: 'Settings', icon: Settings},
      ],
    },
  ];

  const showTransitionSplash =
    Boolean(token) && (isSignInTransition || (isLoadingOverview && !hasLoadedOverviewOnce));

  const renderSidebarNav = (closeOnSelect: boolean) => (
    <nav aria-label="Staff navigation" className="mt-4 space-y-5">
      {navGroups.map((group) => {
        const visibleItems = group.items.filter(
          (item) => !item.adminManagerOnly || isAdminOrManager,
        );
        if (visibleItems.length === 0) return null;
        return (
          <div key={group.groupLabel}>
            <p className="px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
              {group.groupLabel}
            </p>
            <div className="mt-1.5 space-y-0.5">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      selectTab(item.id);
                      if (closeOnSelect) setMobileNavOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                      active
                        ? 'bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {(item.alertCount !== undefined || item.count !== undefined) && (
                      <span className="flex shrink-0 items-center gap-1.5">
                        {item.alertCount !== undefined && (
                          <span
                            title={`${item.alertCount} pending catering review`}
                            className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] leading-none font-bold text-amber-800 tabular-nums dark:bg-amber-500/20 dark:text-amber-300"
                          >
                            {item.alertCount} new
                          </span>
                        )}
                        {item.count !== undefined && (
                          <span
                            className={`text-[11px] tabular-nums ${
                              active
                                ? 'font-semibold text-indigo-700 dark:text-indigo-300'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {item.count}
                          </span>
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`${preferences.theme === 'dark' ? 'dark ' : ''}${
          isPageMode
            ? 'relative flex min-h-dvh w-full flex-col overflow-x-clip md:h-dvh md:flex-row md:overflow-hidden'
            : 'fixed inset-0 z-40 flex h-dvh w-full overflow-hidden'
        } ${
          !token
            ? 'bg-[#faf7f2] text-[#1c1917] dark:bg-[#0b0908] dark:text-[#efe7d8]'
            : 'bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100'
        }`}
        role="main"
        aria-label="Backyard Grill Private Staff Portal"
      >
        {token && !showTransitionSplash && (
          <>
            <aside className="hidden w-[224px] shrink-0 flex-col justify-between overflow-y-auto border-r border-slate-200 bg-white p-4 md:flex lg:w-[252px] dark:border-slate-800 dark:bg-slate-900">
              <div>
                <div className="flex items-center gap-2.5 border-b border-slate-200 pb-4 dark:border-slate-800">
                  <img
                    src="/images/logo.png"
                    alt="Backyard Grill"
                    className="h-8 w-auto object-contain"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                      Backyard Grill
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      Staff Operations Portal
                    </p>
                  </div>
                </div>

                {renderSidebarNav(false)}
              </div>

              <div className="mt-6 border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
                <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                  {currentStaff?.name ?? 'Staff Session'}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  @{currentStaff?.username ?? 'staff'} · {ROLE_DISPLAY[userRole]}
                </p>
                <button
                  type="button"
                  onClick={() => setConfirmSignOutOpen(true)}
                  className="mt-3 inline-flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            </aside>

            {mobileNavOpen && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Staff navigation"
                className="fixed inset-0 z-50 flex bg-black/50 md:hidden"
                onClick={(e) => {
                  if (e.target === e.currentTarget) setMobileNavOpen(false);
                }}
              >
                <div className="flex h-full w-64 flex-col justify-between overflow-y-auto bg-white px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl dark:bg-slate-900">
                  <div>
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        Staff Navigation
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
                    {renderSidebarNav(true)}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      setConfirmSignOutOpen(true);
                    }}
                    className="mt-4 inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:text-rose-300"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        <div
          className={`flex min-h-0 min-w-0 flex-1 flex-col ${
            isPageMode ? 'md:overflow-hidden' : 'overflow-hidden'
          }`}
        >
          <header
            className={`${
              isPageMode ? 'sticky top-0' : 'relative'
            } z-20 flex shrink-0 items-center justify-between gap-2 border-b px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 min-[390px]:px-4 sm:px-6 ${
              !token
                ? 'border-stone-200 bg-[#faf7f2]/[0.98] dark:border-white/[0.08] dark:bg-[#0b0908]/[0.98]'
                : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
            }`}
          >
            <div className="flex min-w-0 flex-1 items-center gap-2">
              {token && (
                <>
                  {!showTransitionSplash && (
                    <IconButton
                      variant="secondary"
                      size="sm"
                      onClick={() => setMobileNavOpen(true)}
                      aria-label="Open staff navigation drawer"
                      className="h-9 w-9 shrink-0 md:hidden"
                    >
                      <Menu className="h-4 w-4" aria-hidden="true" />
                    </IconButton>
                  )}

                  <div className="flex min-w-0 items-center gap-1.5 text-xs">
                    <span className="hidden shrink-0 font-medium whitespace-nowrap text-slate-500 sm:inline dark:text-slate-400">
                      Staff Portal
                    </span>
                    <ChevronRight
                      className="hidden h-3.5 w-3.5 shrink-0 text-slate-400 sm:block"
                      aria-hidden="true"
                    />
                    <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                      {TAB_TITLES[activeTab]}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {token && !showTransitionSplash && (
                <>
                  <span className="hidden items-center gap-1 rounded-md bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700 sm:inline-flex dark:bg-indigo-500/15 dark:text-indigo-300">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {ROLE_DISPLAY[userRole]}
                  </span>

                  <IconButton
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      markAlertsAsRead();
                      setNotificationsOpen((prev) => !prev);
                    }}
                    aria-label="Staff notifications"
                    aria-expanded={notificationsOpen}
                    badgeCount={unreadAlertsCount}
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

              <PWAInstallButton warmTheme={!token} />

              {token && (
                <button
                  type="button"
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
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {preferences.theme === 'dark' ? (
                    <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  ) : (
                    <Moon className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {preferences.theme === 'dark' ? 'Light' : 'Dark'}
                  </span>
                </button>
              )}

              {token && !showTransitionSplash && (
                <button
                  type="button"
                  onClick={() => setConfirmSignOutOpen(true)}
                  aria-label="Sign out"
                  title="Sign out"
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {token && !showTransitionSplash && notificationsOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  aria-hidden="true"
                  onClick={() => setNotificationsOpen(false)}
                />
                <motion.div
                  initial={{opacity: 0, y: -6, scale: 0.98}}
                  animate={{opacity: 1, y: 0, scale: 1}}
                  transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
                  className="absolute inset-x-3 top-full z-30 mt-2 max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl sm:inset-x-auto sm:right-6 sm:w-80 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        Operational Alerts
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
                      {totalAlertsCount > 0 ? `${totalAlertsCount} active` : 'All clear'}
                    </span>
                  </div>

                  <div className="space-y-1 p-2">
                    {[
                      {
                        id: 'active-orders',
                        label: 'Active pickup orders',
                        hint:
                          activeOrdersCount > 0
                            ? 'Pending, preparing, or ready'
                            : 'No active pickup orders',
                        count: activeOrdersCount,
                        icon: ShoppingBag,
                        targetTab: 'orders' as StaffTab,
                      },
                      {
                        id: 'low-stock',
                        label: 'Low / out of stock',
                        hint:
                          lowStockCount > 0
                            ? 'Inventory items need restocking'
                            : 'Stock levels healthy',
                        count: lowStockCount,
                        icon: AlertTriangle,
                        targetTab: 'inventory' as StaffTab,
                      },
                      {
                        id: 'pending-catering',
                        label: 'Pending catering events',
                        hint:
                          pendingCateringCount > 0
                            ? 'Event requests awaiting review'
                            : 'No pending catering requests',
                        count: pendingCateringCount,
                        icon: ChefHat,
                        targetTab: 'reservations' as StaffTab,
                        reservationSubView: 'catering' as const,
                      },
                      ...(todayCateringCount > 0
                        ? [
                            {
                              id: 'today-catering',
                              label: "Today's catering events",
                              hint: 'Confirmed events scheduled today',
                              count: todayCateringCount,
                              icon: ChefHat,
                              targetTab: 'reservations' as StaffTab,
                              reservationSubView: 'catering' as const,
                            },
                          ]
                        : []),
                      {
                        id: 'today-tables',
                        label: "Today's confirmed tables",
                        hint:
                          todayConfirmedCount > 0
                            ? 'Scheduled for today’s service'
                            : 'No confirmed tables today',
                        count: todayConfirmedCount,
                        icon: Calendar,
                        targetTab: 'reservations' as StaffTab,
                        reservationSubView: 'tables' as const,
                      },
                      ...(isAdminOrManager
                        ? [
                            {
                              id: 'staff-approvals',
                              label: 'Pending staff approvals',
                              hint:
                                pendingRegistrationsCount > 0
                                  ? 'Accounts awaiting review'
                                  : 'No pending registrations',
                              count: pendingRegistrationsCount,
                              icon: UserCheck,
                              targetTab: 'team' as StaffTab,
                            },
                            {
                              id: 'password-resets',
                              label: 'Password reset requests',
                              hint:
                                pendingResetsCount > 0
                                  ? 'Resets awaiting action'
                                  : 'No active reset requests',
                              count: pendingResetsCount,
                              icon: KeyRound,
                              targetTab: 'team' as StaffTab,
                            },
                          ]
                        : []),
                    ].map((alert) => {
                      const AlertIcon = alert.icon;
                      const hasCount = alert.count > 0;
                      const subView =
                        'reservationSubView' in alert ? alert.reservationSubView : undefined;
                      return (
                        <button
                          key={alert.id}
                          type="button"
                          onClick={() => {
                            if (subView) {
                              setReservationViewRequest({view: subView, nonce: Date.now()});
                            }
                            selectTab(alert.targetTab);
                            setNotificationsOpen(false);
                          }}
                          className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <AlertIcon
                              className={`h-4 w-4 shrink-0 ${
                                hasCount
                                  ? alert.id.includes('catering')
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-indigo-600 dark:text-indigo-400'
                                  : 'text-slate-400'
                              }`}
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                                {alert.label}
                              </p>
                              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                {alert.hint}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`inline-flex h-5 min-w-[24px] items-center justify-center rounded px-1.5 text-[11px] font-bold tabular-nums ${
                              hasCount
                                ? alert.id.includes('catering')
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-indigo-600 text-white'
                                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {alert.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              </>
            )}
          </header>

          <div
            ref={contentScrollRef}
            className={`min-h-0 flex-1 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 ${
              isPageMode ? 'md:overflow-y-auto md:overscroll-contain' : 'overflow-y-auto overscroll-contain'
            }`}
          >
            {!token ? (
              <StaffAuthView
                statusInfo={statusInfo}
                isLoadingStatus={isLoadingStatus || (statusInfo === null && !authError)}
                initialError={authError}
                theme={preferences.theme}
                onToggleTheme={() =>
                  onUpdatePreferences({
                    theme: preferences.theme === 'dark' ? 'light' : 'dark',
                  })
                }
                onClearInitialError={() => setAuthError('')}
                onRetryStatus={() => loadPortalStatus()}
                onAuthSuccess={({
                  token: nextToken,
                  expiresAt: nextExpiresAt,
                  staff,
                  needsSetupCleared,
                }) => {
                  if (document.activeElement instanceof HTMLElement) {
                    document.activeElement.blur();
                  }
                  window.scrollTo(0, 0);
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
                  onTokenChange(nextToken, nextExpiresAt ?? null);
                  onToast(
                    'success',
                    'Signed in to Staff Portal',
                    staff ? `Welcome back, ${staff.name}.` : undefined,
                  );
                }}
              />
            ) : showTransitionSplash ? (
              <div
                role="status"
                aria-live="polite"
                className="flex h-full min-h-[320px] flex-col items-center justify-center px-4 py-10 text-center"
              >
                <div className="h-9 w-9 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600 dark:border-slate-800 dark:border-t-indigo-400" />
                <p className="mt-4 text-base font-bold text-slate-900 dark:text-slate-100">
                  {currentStaff?.name
                    ? `Welcome back, ${currentStaff.name}`
                    : 'Loading Staff Portal'}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Preparing operations workspace…
                </p>
              </div>
            ) : (
              <div className="mx-auto max-w-6xl space-y-4 2xl:max-w-7xl">
                {overviewError && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/30 dark:text-rose-300">
                    <span>{overviewError}</span>
                    <button
                      type="button"
                      onClick={() => token && void loadOverview(token)}
                      className="cursor-pointer font-semibold underline"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {activeTab === 'dashboard' && (
                  <StaffDashboardTab
                    role={userRole}
                    sales={sales}
                    inventory={inventory}
                    announcements={announcements}
                    reservations={reservations}
                    cateringReservations={cateringReservations}
                    orders={orders}
                    reviews={reviews}
                    activity={activity}
                    pendingActionsCount={
                      isAdminOrManager ? pendingRegistrationsCount + pendingResetsCount : 0
                    }
                    onNavigateTab={selectTab}
                    onOpenCatering={() => {
                      setReservationViewRequest({view: 'catering', nonce: Date.now()});
                      selectTab('reservations');
                    }}
                  />
                )}

                {activeTab === 'sales' && (
                  <StaffSalesTab
                    role={userRole}
                    sales={sales}
                    orders={orders}
                    compactTables={preferences.compactTables}
                    onCreateSale={handleCreateSale}
                    onUpdateSaleStatus={handleUpdateSaleStatus}
                  />
                )}

                {activeTab === 'orders' && (
                  <StaffOrdersTab
                    orders={orders}
                    compactTables={preferences.compactTables}
                    busyOrderCode={busyOrderCode}
                    busyPaymentOrderCode={busyPaymentOrderCode}
                    onUpdateStatus={handleUpdateOrderStatus}
                    onUpdatePaymentStatus={handleUpdateOrderPaymentStatus}
                    onExported={(count) =>
                      onToast('success', 'CSV exported', `${count} pickup order rows downloaded.`)
                    }
                  />
                )}

                {activeTab === 'reservations' && (
                  <StaffReservationsTab
                    reservations={reservations}
                    cateringReservations={cateringReservations}
                    requestedView={reservationViewRequest}
                    defaultScope={preferences.defaultReservationScope}
                    compactTables={preferences.compactTables}
                    busyBookingCode={busyBookingCode}
                    onToggleStatus={handleToggleReservation}
                    onToggleCateringStatus={handleToggleCateringStatus}
                    onExported={(count) =>
                      onToast('success', 'CSV exported', `${count} reservation rows downloaded.`)
                    }
                  />
                )}

                {activeTab === 'inventory' && (
                  <StaffInventoryTab
                    role={userRole}
                    items={inventory}
                    compactTables={preferences.compactTables}
                    onCreateItem={handleCreateInventoryItem}
                    onAdjustStock={handleAdjustInventoryStock}
                    onDeleteItem={handleDeleteInventoryItem}
                    onExported={(count) =>
                      onToast('success', 'CSV exported', `${count} inventory rows downloaded.`)
                    }
                  />
                )}

                {activeTab === 'products' && (
                  <StaffProductsTab
                    role={userRole}
                    productOverrides={productOverrides}
                    onUpdateProduct={handleUpdateProductOverride}
                  />
                )}

                {activeTab === 'reports' && (
                  <StaffReportsTab
                    token={token}
                    role={userRole}
                    initialReport={salesReport}
                    onSessionExpired={(msg) => clearSessionState(msg)}
                    onExported={(count) =>
                      onToast('success', 'CSV exported', `${count} daily report rows downloaded.`)
                    }
                  />
                )}

                {activeTab === 'attendance' && (
                  <StaffAttendanceTab
                    currentStaff={currentStaff}
                    attendance={attendance}
                    onClock={handleClockAttendance}
                    onUpdateStatus={handleUpdateAttendanceStatus}
                  />
                )}

                {activeTab === 'announcements' && (
                  <StaffAnnouncementsTab
                    role={userRole}
                    announcements={announcements}
                    onCreate={handleCreateAnnouncement}
                    onTogglePin={handleToggleAnnouncementPin}
                    onDelete={handleDeleteAnnouncement}
                  />
                )}

                {activeTab === 'reviews' && (
                  <StaffReviewsTab
                    reviews={reviews}
                    canModerate={isAdminOrManager}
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
                    onChangeRole={handleChangeStaffRole}
                    onSetDirectPassword={handleSetDirectPassword}
                    onDeleteStaff={handleDeleteStaff}
                  />
                )}

                {activeTab === 'activity' && <StaffActivityTab activity={activity} />}

                {activeTab === 'settings' && (
                  <StaffSettingsTab
                    token={token}
                    currentStaff={currentStaff}
                    sessionExpiresAt={sessionExpiresAt}
                    preferences={preferences}
                    maxTablesPerSlot={maxTablesPerSlot}
                    gcashSettings={gcashSettings}
                    onSlotLimitUpdated={setMaxTablesPerSlot}
                    onGcashSettingsUpdated={setGcashSettings}
                    onUpdatePreferences={onUpdatePreferences}
                    onTokenRefreshed={(nextToken, nextExp) =>
                      onTokenChange(nextToken, nextExp ?? sessionExpiresAt)
                    }
                    onSessionExpired={(msg) => clearSessionState(msg)}
                    onToast={onToast}
                  />
                )}
              </div>
            )}
          </div>
        </div>

        {confirmSignOutOpen && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="signout-dialog-title"
            aria-describedby="signout-dialog-desc"
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmSignOutOpen(false);
            }}
          >
            <div className="max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
              <h4
                id="signout-dialog-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100"
              >
                Sign out of Staff Portal?
              </h4>
              <p
                id="signout-dialog-desc"
                className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400"
              >
                {currentStaff
                  ? `This will end ${currentStaff.name}’s active session on this device.`
                  : 'This will end your active session on this device.'}
              </p>

              <div className="mt-5 flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setConfirmSignOutOpen(false)}
                  className="min-h-[36px] cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Stay signed in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearSessionState('');
                    onToast('info', 'Signed out', 'Staff session cleared.');
                  }}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <StaffOfflineIndicator />
      </div>
    </MotionConfig>
  );
}
