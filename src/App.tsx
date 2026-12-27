import {Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {ShoppingBag} from 'lucide-react';
import {CateringSection} from './components/CateringSection';
import {CravingFinder} from './components/CravingFinder';
import {DishDetailModal} from './components/DishDetailModal';
import {Header} from './components/Header';
import {Hero} from './components/Hero';
import {MenuSection} from './components/MenuSection';
import {OrderTrayDrawer} from './components/OrderTrayDrawer';
import {RatingsSection} from './components/RatingsSection';
import {ReservationSection} from './components/ReservationSection';
import {ToastContainer, type ToastMessage, type ToastType} from './components/ToastContainer';
import {VisitFooter} from './components/VisitFooter';
import type {StaffTab} from './components/staff/StaffDashboardTab';
import {MENU_CATEGORIES, type DishOption, type MenuItem} from './data/menu';
import {
  applyProductOverridesToCategories,
  fetchPublicProductOverrides,
  type PublicProductOverride,
} from './data/products';
import {
  MY_ORDER_STORAGE_KEY,
  ORDER_STATUS_META,
  computeTrayTotals,
  formatPeso,
  isValidPickupOrderRecord,
  loadTrayItems,
  lookupPickupOrderStatus,
  saveTrayItems,
  type StoredOrderState,
  type TrayItem,
} from './data/orders';
import {
  applyThemeClass,
  loadPreferences,
  savePreferences,
  type UserPreferences,
} from './utils/preferences';

const StaffPortalModal = lazy(() =>
  import('./components/staff/StaffPortalModal').then((m) => ({default: m.StaffPortalModal})),
);

const LEGACY_STAFF_SESSION_KEY = 'bg_staff_session_token';
const CUSTOMER_DOCUMENT_TITLE = 'Backyard Grill | Menu & Food Recommendations';
const STAFF_DOCUMENT_TITLE = 'Staff Portal | Backyard Grill';

const VALID_STAFF_TABS = new Set<StaffTab>([
  'dashboard',
  'sales',
  'orders',
  'reservations',
  'inventory',
  'products',
  'reports',
  'attendance',
  'announcements',
  'team',
  'reviews',
  'activity',
  'settings',
]);

function parseStaffRoute(rawPathname: string): {
  isStaffRoute: boolean;
  isLoginOrRoot: boolean;
  tab: StaffTab;
} {
  const clean = rawPathname.replace(/\/+$/, '') || '/';
  if (clean === '/staff' || clean.startsWith('/staff/')) {
    const slug = clean.slice('/staff'.length).replace(/^\/+/, '');
    const tab: StaffTab = VALID_STAFF_TABS.has(slug as StaffTab)
      ? (slug as StaffTab)
      : 'dashboard';
    return {
      isStaffRoute: true,
      isLoginOrRoot: slug === '' || slug === 'login',
      tab,
    };
  }
  if (clean === '/staff-portal' || clean.startsWith('/staff-portal/')) {
    const slug = clean.slice('/staff-portal'.length).replace(/^\/+/, '');
    const tab: StaffTab = VALID_STAFF_TABS.has(slug as StaffTab)
      ? (slug as StaffTab)
      : 'dashboard';
    return {
      isStaffRoute: true,
      isLoginOrRoot: slug === '' || slug === 'login',
      tab,
    };
  }
  return {isStaffRoute: false, isLoginOrRoot: false, tab: 'dashboard'};
}

export default function App() {
  const initialRoute = useMemo(() => parseStaffRoute(window.location.pathname), []);

  const [activeCategory, setActiveCategory] = useState('');
  const [highlightedDishId, setHighlightedDishId] = useState<string | null>(null);
  const [dishJumpNonce, setDishJumpNonce] = useState(0);

  const [isStaffRoute, setIsStaffRoute] = useState<boolean>(initialRoute.isStaffRoute);
  const [staffTab, setStaffTab] = useState<StaffTab>(initialRoute.tab);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);

  const [reviewsRefreshKey, setReviewsRefreshKey] = useState(0);
  const [productOverrides, setProductOverrides] = useState<
    Record<string, PublicProductOverride>
  >({});
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());

  const [trayItems, setTrayItems] = useState<TrayItem[]>(() => loadTrayItems());
  const [isTrayOpen, setIsTrayOpen] = useState(false);
  const [detailModalState, setDetailModalState] = useState<{
    dish: MenuItem;
    siblings: MenuItem[];
    canJumpToMenu: boolean;
  } | null>(null);
  const [activeOrder, setActiveOrder] = useState<StoredOrderState | null>(null);

  const dishJumpTimerRef = useRef<number | null>(null);
  const dishSettleTimerRef = useRef<number | null>(null);
  const dishHighlightTimerRef = useRef<number | null>(null);
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    try {
      window.localStorage.removeItem(LEGACY_STAFF_SESSION_KEY);
      window.sessionStorage.removeItem(LEGACY_STAFF_SESSION_KEY);
    } catch {
      // Ignore storage access errors
    }

    const controller = new AbortController();
    let savedOrder: StoredOrderState | null = null;
    try {
      const raw = window.localStorage.getItem(MY_ORDER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          isValidPickupOrderRecord(parsed.order) &&
          typeof parsed.manageToken === 'string'
        ) {
          savedOrder = parsed;
          setActiveOrder(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    }

    if (savedOrder) {
      void lookupPickupOrderStatus(
        savedOrder.order.orderCode,
        savedOrder.manageToken,
        controller.signal,
      )
        .then((latest) => {
          if (!latest) {
            setActiveOrder((current) => {
              if (!current || current.order.orderCode !== savedOrder.order.orderCode) {
                return current;
              }
              try {
                window.localStorage.removeItem(MY_ORDER_STORAGE_KEY);
              } catch {
                // Ignore storage errors
              }
              return null;
            });
            return;
          }
          setActiveOrder((current) => {
            if (!current || current.order.orderCode !== latest.orderCode) return current;
            const nextState: StoredOrderState = {...current, order: latest};
            try {
              window.localStorage.setItem(MY_ORDER_STORAGE_KEY, JSON.stringify(nextState));
            } catch {
              // Ignore storage errors
            }
            return nextState;
          });
        })
        .catch(() => {
          // Ignore transient lookup errors on startup
        });
    }

    return () => {
      controller.abort();
      if (dishJumpTimerRef.current !== null) window.clearTimeout(dishJumpTimerRef.current);
      if (dishSettleTimerRef.current !== null) window.clearTimeout(dishSettleTimerRef.current);
      if (dishHighlightTimerRef.current !== null) window.clearTimeout(dishHighlightTimerRef.current);
      for (const timerId of toastTimersRef.current.values()) {
        window.clearTimeout(timerId);
      }
      toastTimersRef.current.clear();
      document.documentElement.classList.remove('nav-scrolling');
    };
  }, []);

  const effectiveCategories = useMemo(
    () => applyProductOverridesToCategories(MENU_CATEGORIES, productOverrides),
    [productOverrides],
  );
  const effectiveDishes = useMemo(
    () => effectiveCategories.flatMap((cat) => cat.items),
    [effectiveCategories],
  );
  const effectiveDishById = useMemo(
    () => new Map(effectiveDishes.map((dish) => [dish.id, dish])),
    [effectiveDishes],
  );

  const refreshProductOverrides = useCallback((signal?: AbortSignal) => {
    void fetchPublicProductOverrides(signal).then((next) => {
      if (signal?.aborted) return;
      setProductOverrides((prev) => {
        if (JSON.stringify(prev) === JSON.stringify(next)) return prev;
        return next;
      });
    });
  }, []);

  useEffect(() => {
    if (isStaffRoute) return;
    const controller = new AbortController();
    refreshProductOverrides(controller.signal);

    const handleFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        refreshProductOverrides();
      }
    };
    window.addEventListener('focus', handleFocusOrVisible);
    document.addEventListener('visibilitychange', handleFocusOrVisible);
    return () => {
      controller.abort();
      window.removeEventListener('focus', handleFocusOrVisible);
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
    };
  }, [isStaffRoute, refreshProductOverrides]);

  useEffect(() => {
    setTrayItems((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        const liveDish = effectiveDishById.get(item.dishId);
        if (!liveDish) return item;
        const matchedOpt =
          liveDish.options.find((opt) => opt.label === item.optionLabel) ??
          (liveDish.options.length === 1 ? liveDish.options[0] : undefined);
        const nextUnitPrice = matchedOpt?.price ?? liveDish.minPrice;
        const nextPriceText = matchedOpt?.priceText ?? liveDish.priceDisplay;
        if (
          item.unitPrice === nextUnitPrice &&
          item.priceText === nextPriceText &&
          item.dishName === liveDish.name &&
          item.category === liveDish.category &&
          item.image === liveDish.image
        ) {
          return item;
        }
        changed = true;
        return {
          ...item,
          dishName: liveDish.name,
          category: liveDish.category,
          unitPrice: nextUnitPrice,
          priceText: nextPriceText,
          image: liveDish.image,
        };
      });
      return changed ? next : prev;
    });
  }, [effectiveDishById]);

  useEffect(() => {
    saveTrayItems(trayItems);
  }, [trayItems]);

  useEffect(() => {
    applyThemeClass(preferences.theme);
  }, [preferences.theme]);

  const pushToast = useCallback((type: ToastType, title: string, description?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), {id, type, title, description}]);
    const timerId = window.setTimeout(() => {
      toastTimersRef.current.delete(id);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
    toastTimersRef.current.set(id, timerId);
  }, []);

  const dismissToast = useCallback((id: string) => {
    const timerId = toastTimersRef.current.get(id);
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((prev) => {
      const next = {...prev, ...patch};
      savePreferences(next);
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setPreferences((prev) => {
      const next: UserPreferences = {
        ...prev,
        theme: prev.theme === 'dark' ? 'light' : 'dark',
      };
      savePreferences(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseStaffRoute(window.location.pathname);
      setIsStaffRoute(parsed.isStaffRoute);
      setStaffTab(parsed.tab);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Private Staff Portal Route & Auth Guard
  useEffect(() => {
    if (!isStaffRoute) return;
    const clean = window.location.pathname.replace(/\/+$/, '') || '/';
    if (!adminToken) {
      if (clean !== '/staff-portal/login') {
        try {
          window.history.replaceState(null, '', '/staff-portal/login');
        } catch {
          // Ignore history restrictions
        }
      }
      return;
    }

    const parsed = parseStaffRoute(clean);
    if (parsed.isLoginOrRoot || clean.startsWith('/staff/') || clean === '/staff') {
      const nextTab = parsed.isLoginOrRoot ? 'dashboard' : parsed.tab;
      setStaffTab(nextTab);
      try {
        window.history.replaceState(null, '', `/staff-portal/${nextTab}`);
      } catch {
        // Ignore history restrictions
      }
    }
  }, [isStaffRoute, adminToken]);

  // Automatic Session Expiration Enforcement
  useEffect(() => {
    if (!adminToken || !sessionExpiresAt) return;
    const remainingMs = sessionExpiresAt - Date.now();
    const expireNow = () => {
      setAdminToken(null);
      setSessionExpiresAt(null);
      if (isStaffRoute) {
        try {
          window.history.replaceState(null, '', '/staff-portal/login');
        } catch {
          // Ignore history restrictions
        }
      }
      pushToast('info', 'Session expired', 'Please sign in again to continue.');
    };

    if (remainingMs <= 0) {
      expireNow();
      return;
    }

    const timer = window.setTimeout(expireNow, Math.min(remainingMs, 2_147_483_647));
    return () => window.clearTimeout(timer);
  }, [adminToken, sessionExpiresAt, isStaffRoute, pushToast]);

  useEffect(() => {
    document.title = isStaffRoute ? STAFF_DOCUMENT_TITLE : CUSTOMER_DOCUMENT_TITLE;

    const existingManifest = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    const existingAppleIcon = document.querySelector<HTMLLinkElement>(
      'link[rel="apple-touch-icon"]',
    );
    let appleTitleMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="apple-mobile-web-app-title"]',
    );

    if (!isStaffRoute) {
      if (existingManifest?.dataset.staffPwa === 'true') {
        existingManifest.remove();
      }
      if (existingAppleIcon?.dataset.staffPwa === 'true') {
        existingAppleIcon.remove();
      }
      if (appleTitleMeta?.dataset.staffPwa === 'true') {
        appleTitleMeta.remove();
      }
      return;
    }

    const manifestLink = existingManifest ?? document.createElement('link');
    manifestLink.rel = 'manifest';
    manifestLink.href = '/staff-portal/manifest.webmanifest';
    manifestLink.dataset.staffPwa = 'true';
    if (!existingManifest) document.head.appendChild(manifestLink);

    const appleIconLink = existingAppleIcon ?? document.createElement('link');
    appleIconLink.rel = 'apple-touch-icon';
    appleIconLink.href = '/staff-portal/apple-touch-icon.png';
    appleIconLink.dataset.staffPwa = 'true';
    if (!existingAppleIcon) document.head.appendChild(appleIconLink);

    if (!appleTitleMeta) {
      appleTitleMeta = document.createElement('meta');
      appleTitleMeta.name = 'apple-mobile-web-app-title';
      appleTitleMeta.dataset.staffPwa = 'true';
      document.head.appendChild(appleTitleMeta);
    }
    appleTitleMeta.content = 'BG Staff';

    void import('virtual:pwa-register')
      .then(({registerSW}) => {
        registerSW({immediate: true});
      })
      .catch(() => {
        // Ignore service worker registration errors in unsupported environments
      });
  }, [isStaffRoute]);

  const handleStaffSessionChange = useCallback(
    (nextToken: string | null, nextExpiresAt?: number | null) => {
      setAdminToken((prev) => (prev === nextToken ? prev : nextToken));
      setSessionExpiresAt((prev) => {
        if (!nextToken) return null;
        return typeof nextExpiresAt === 'number' ? nextExpiresAt : prev;
      });
      if (!nextToken && isStaffRoute) {
        try {
          window.history.replaceState(null, '', '/staff-portal/login');
        } catch {
          // Ignore history restrictions
        }
      }
    },
    [isStaffRoute],
  );

  const handleNavigateStaffTab = useCallback(
    (nextTab: StaffTab) => {
      setStaffTab(nextTab);
      if (!adminToken) return;
      const targetUrl = `/staff-portal/${nextTab}`;
      if (window.location.pathname !== targetUrl) {
        try {
          window.history.pushState(null, '', targetUrl);
        } catch {
          // Ignore history restrictions
        }
      }
    },
    [adminToken],
  );

  const navigateToMenu = useCallback(() => {
    if (parseStaffRoute(window.location.pathname).isStaffRoute) {
      window.history.pushState(null, '', '/');
    }
    setIsStaffRoute(false);
    window.scrollTo({top: 0, behavior: 'auto'});
  }, []);

  const handleReviewsChanged = useCallback(() => {
    setReviewsRefreshKey((prev) => prev + 1);
  }, []);

  const addDishOptionToTray = useCallback(
    (dish: MenuItem, option: DishOption, qtyToAdd: number) => {
      const liveDish = effectiveDishById.get(dish.id) ?? dish;
      if (liveDish.availabilityStatus === 'unavailable') {
        pushToast('info', 'Currently sold out', `${liveDish.name} is temporarily unavailable.`);
        return;
      }
      const liveOption =
        liveDish.options.find((opt) => opt.label === option.label) ??
        (liveDish.options.length === 1 ? liveDish.options[0] : option);

      setTrayItems((prev) => {
        const existingIdx = prev.findIndex(
          (item) => item.dishId === liveDish.id && item.optionLabel === liveOption.label,
        );
        if (existingIdx >= 0) {
          const next = [...prev];
          const updatedQty = Math.min(25, next[existingIdx].quantity + qtyToAdd);
          next[existingIdx] = {
            ...next[existingIdx],
            dishName: liveDish.name,
            category: liveDish.category,
            unitPrice: liveOption.price,
            priceText: liveOption.priceText,
            image: liveDish.image,
            quantity: updatedQty,
          };
          return next;
        }
        return [
          ...prev,
          {
            dishId: liveDish.id,
            dishName: liveDish.name,
            category: liveDish.category,
            optionLabel: liveOption.label,
            unitPrice: liveOption.price,
            priceText: liveOption.priceText,
            quantity: Math.min(25, Math.max(1, qtyToAdd)),
            image: liveDish.image,
          },
        ];
      });

      pushToast(
        'success',
        'Added to tray',
        `${qtyToAdd}× ${liveDish.name}${liveOption.label !== 'Regular' ? ` (${liveOption.label})` : ''}`,
      );
    },
    [effectiveDishById, pushToast],
  );

  const handleRequestAddDish = useCallback(
    (dish: MenuItem) => {
      const liveDish = effectiveDishById.get(dish.id) ?? dish;
      if (liveDish.availabilityStatus === 'unavailable') {
        pushToast('info', 'Currently sold out', `${liveDish.name} is temporarily unavailable.`);
        return;
      }
      if (liveDish.options.length <= 1) {
        const onlyOption = liveDish.options[0] ?? {
          label: 'Regular',
          price: liveDish.minPrice,
          priceText: liveDish.priceDisplay,
        };
        addDishOptionToTray(liveDish, onlyOption, 1);
        return;
      }
      const categoryItems =
        effectiveCategories.find((cat) => cat.name === liveDish.category)?.items ?? [liveDish];
      setDetailModalState({
        dish: liveDish,
        siblings: activeCategory ? categoryItems : effectiveDishes,
        canJumpToMenu: false,
      });
    },
    [activeCategory, addDishOptionToTray, effectiveCategories, effectiveDishById, effectiveDishes, pushToast],
  );

  const handleInspectMenuDish = useCallback((dish: MenuItem, siblings: MenuItem[]) => {
    setDetailModalState({
      dish,
      siblings,
      canJumpToMenu: false,
    });
  }, []);

  const handleInspectCravingDish = useCallback((dish: MenuItem, siblings: MenuItem[]) => {
    setDetailModalState({
      dish,
      siblings,
      canJumpToMenu: true,
    });
  }, []);

  const resolvedDetailDish = useMemo(() => {
    if (!detailModalState) return null;
    return effectiveDishById.get(detailModalState.dish.id) ?? detailModalState.dish;
  }, [detailModalState, effectiveDishById]);

  const resolvedDetailSiblings = useMemo(() => {
    if (!detailModalState) return [];
    return detailModalState.siblings.map((s) => effectiveDishById.get(s.id) ?? s);
  }, [detailModalState, effectiveDishById]);

  const handleUpdateTrayQty = useCallback((dishId: string, optionLabel: string, delta: number) => {
    setTrayItems((prev) =>
      prev
        .map((item) => {
          if (item.dishId !== dishId || item.optionLabel !== optionLabel) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          return {...item, quantity: Math.min(25, nextQty)};
        })
        .filter((item): item is TrayItem => item !== null),
    );
  }, []);

  const handleRemoveTrayItem = useCallback((dishId: string, optionLabel: string) => {
    setTrayItems((prev) =>
      prev.filter((item) => !(item.dishId === dishId && item.optionLabel === optionLabel)),
    );
  }, []);

  const handleClearTray = useCallback(() => {
    setTrayItems([]);
  }, []);

  const handleOrderCreated = useCallback(
    (created: StoredOrderState) => {
      setActiveOrder(created);
      try {
        window.localStorage.setItem(MY_ORDER_STORAGE_KEY, JSON.stringify(created));
      } catch {
        // Ignore storage errors
      }
      pushToast(
        'success',
        `Order ${created.order.orderCode} received`,
        `Scheduled for ${created.order.pickupTime}.`,
      );
    },
    [pushToast],
  );

  const trayCountByDishId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of trayItems) {
      map[item.dishId] = (map[item.dishId] ?? 0) + item.quantity;
    }
    return map;
  }, [trayItems]);

  const {totalCount: trayTotalCount, subtotal: traySubtotal} = useMemo(
    () => computeTrayTotals(trayItems),
    [trayItems],
  );

  const hasLiveOrder = Boolean(
    activeOrder &&
      (activeOrder.order.status === 'pending' ||
        activeOrder.order.status === 'preparing' ||
        activeOrder.order.status === 'ready'),
  );
  const showFloatingTray =
    !isStaffRoute && (trayTotalCount > 0 || hasLiveOrder) && !isTrayOpen;

  const handleJumpToMenuSection = useCallback(() => {
    document.getElementById('menu')?.scrollIntoView({behavior: 'smooth', block: 'start'});
  }, []);

  const handleJumpToDish = useCallback((dish: MenuItem) => {
    if (dishJumpTimerRef.current !== null) window.clearTimeout(dishJumpTimerRef.current);
    if (dishSettleTimerRef.current !== null) window.clearTimeout(dishSettleTimerRef.current);
    if (dishHighlightTimerRef.current !== null) window.clearTimeout(dishHighlightTimerRef.current);

    setActiveCategory(dish.category);
    setHighlightedDishId(dish.id);
    setDishJumpNonce((prev) => prev + 1);

    document.documentElement.classList.add('nav-scrolling');
    dishJumpTimerRef.current = window.setTimeout(() => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          document
            .getElementById(`dish-${dish.id}`)
            ?.scrollIntoView({behavior: 'smooth', block: 'center'});
        });
      });
    }, 80);

    dishSettleTimerRef.current = window.setTimeout(() => {
      document.documentElement.classList.remove('nav-scrolling');
    }, 1000);

    dishHighlightTimerRef.current = window.setTimeout(() => {
      setHighlightedDishId((current) => (current === dish.id ? null : current));
    }, 3200);
  }, []);

  if (isStaffRoute) {
    return (
      <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
        <Suspense
          fallback={
            <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-[#090d16] dark:text-slate-400">
              Loading Staff Portal…
            </div>
          }
        >
          <StaffPortalModal
            mode="page"
            isOpen
            activeRouteTab={staffTab}
            onNavigateTab={handleNavigateStaffTab}
            sessionExpiresAt={sessionExpiresAt}
            onClose={navigateToMenu}
            token={adminToken}
            onTokenChange={handleStaffSessionChange}
            onReviewsChanged={handleReviewsChanged}
            preferences={preferences}
            onUpdatePreferences={updatePreferences}
            onToast={pushToast}
          />
        </Suspense>

        <div className={preferences.theme === 'dark' ? 'dark' : ''}>
          <ToastContainer toasts={toasts} onDismiss={dismissToast} hasFloatingTray={false} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#faf7f2] text-stone-900 dark:bg-[#0b0908] dark:text-[#efe7d8]">
      <Header
        onOpenTray={() => setIsTrayOpen(true)}
        trayCount={trayTotalCount}
        hasActiveOrder={hasLiveOrder}
        theme={preferences.theme}
        onToggleTheme={toggleTheme}
      />
      <main>
        <Hero />
        <CravingFinder
          dishes={effectiveDishes}
          onJumpToDish={handleJumpToDish}
          trayCountByDishId={trayCountByDishId}
          onAddDish={handleRequestAddDish}
          onInspectDish={handleInspectCravingDish}
        />
        <MenuSection
          categories={effectiveCategories}
          activeCategory={activeCategory}
          onChangeCategory={setActiveCategory}
          highlightedDishId={highlightedDishId}
          jumpNonce={dishJumpNonce}
          trayCountByDishId={trayCountByDishId}
          onAddDish={handleRequestAddDish}
          onInspectDish={handleInspectMenuDish}
        />
        <ReservationSection />
        <RatingsSection refreshTrigger={reviewsRefreshKey} />
        <CateringSection
          onCateringBooked={(title, description) => pushToast('success', title, description)}
        />
        <VisitFooter />
      </main>

      {showFloatingTray && (
        <div className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 max-w-[calc(100vw-2rem)] sm:right-[max(1.5rem,env(safe-area-inset-right))] sm:bottom-[max(1.5rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => setIsTrayOpen(true)}
            className="btn-interactive inline-flex max-w-full cursor-pointer items-center gap-2 rounded-full border border-[#9a6b16]/40 bg-gradient-to-br from-[#f7de98] via-[#e3b44e] to-[#bf8a2c] px-3.5 py-2.5 text-xs font-bold text-[#1a1209] shadow-[0_12px_32px_rgba(26,18,9,0.3)] transition-all hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#cfa24a] min-[375px]:gap-2.5 min-[375px]:px-4 min-[375px]:py-3 sm:px-5 sm:text-sm dark:border-[#cfa24a]/60 dark:shadow-[0_14px_36px_rgba(0,0,0,0.6)]"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            {trayTotalCount > 0 ? (
              <span className="truncate tabular-nums">
                Tray · {trayTotalCount} {trayTotalCount === 1 ? 'item' : 'items'} ·{' '}
                {formatPeso(traySubtotal)}
              </span>
            ) : (
              activeOrder && (
                <span className="truncate tabular-nums">
                  {activeOrder.order.orderCode} ·{' '}
                  {ORDER_STATUS_META[activeOrder.order.status].shortLabel}
                </span>
              )
            )}
          </button>
        </div>
      )}

      <DishDetailModal
        dish={resolvedDetailDish}
        siblings={resolvedDetailSiblings}
        trayCount={resolvedDetailDish ? trayCountByDishId[resolvedDetailDish.id] ?? 0 : 0}
        totalTrayCount={trayTotalCount}
        canJumpToMenu={Boolean(detailModalState?.canJumpToMenu)}
        onSelectDish={(nextDish) =>
          setDetailModalState((prev) => (prev ? {...prev, dish: nextDish} : null))
        }
        onJumpToDish={handleJumpToDish}
        onOpenTray={() => setIsTrayOpen(true)}
        onClose={() => setDetailModalState(null)}
        onConfirmAdd={(dish, option, quantity) => {
          addDishOptionToTray(dish, option, quantity);
          setDetailModalState(null);
        }}
      />

      <OrderTrayDrawer
        isOpen={isTrayOpen}
        onClose={() => setIsTrayOpen(false)}
        dishesById={effectiveDishById}
        onRefreshProducts={() => refreshProductOverrides()}
        trayItems={trayItems}
        onUpdateQty={handleUpdateTrayQty}
        onRemoveItem={handleRemoveTrayItem}
        onQuickAddAddon={handleRequestAddDish}
        onClearTray={handleClearTray}
        activeOrder={activeOrder}
        onOrderCreated={handleOrderCreated}
        onOrderUpdated={setActiveOrder}
        onJumpToMenu={handleJumpToMenuSection}
      />

      <div className={preferences.theme === 'dark' ? 'dark' : ''}>
        <ToastContainer
          toasts={toasts}
          onDismiss={dismissToast}
          hasFloatingTray={showFloatingTray}
        />
      </div>
    </div>
  );
}
