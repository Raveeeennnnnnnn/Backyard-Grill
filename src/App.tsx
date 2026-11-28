import {useCallback, useEffect, useState} from 'react';
import {CravingFinder} from './components/CravingFinder';
import {Header} from './components/Header';
import {Hero} from './components/Hero';
import {MenuSection} from './components/MenuSection';
import {RatingsSection} from './components/RatingsSection';
import {ReservationSection} from './components/ReservationSection';
import {StaffPortalModal} from './components/staff/StaffPortalModal';
import {ToastContainer, type ToastMessage, type ToastType} from './components/ToastContainer';
import {VisitFooter} from './components/VisitFooter';
import type {MenuItem} from './data/menu';
import {
  applyThemeClass,
  loadPreferences,
  savePreferences,
  type UserPreferences,
} from './utils/preferences';

const LEGACY_STAFF_SESSION_KEY = 'bg_staff_session_token';

export default function App() {
  const [activeCategory, setActiveCategory] = useState('');
  const [highlightedDishId, setHighlightedDishId] = useState<string | null>(null);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [reviewsRefreshKey, setReviewsRefreshKey] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());

  useEffect(() => {
    try {
      window.localStorage.removeItem(LEGACY_STAFF_SESSION_KEY);
      window.sessionStorage.removeItem(LEGACY_STAFF_SESSION_KEY);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    applyThemeClass(preferences.theme);
  }, [preferences.theme]);

  const pushToast = useCallback((type: ToastType, title: string, description?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), {id, type, title, description}]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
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

  const handleOpenAdmin = useCallback(() => {
    setIsAdminOpen(true);
  }, []);

  const handleCloseAdmin = useCallback(() => {
    setIsAdminOpen(false);
  }, []);

  const handleReviewsChanged = useCallback(() => {
    setReviewsRefreshKey((prev) => prev + 1);
  }, []);

  const handleJumpToDish = useCallback((dish: MenuItem) => {
    setActiveCategory(dish.category);
    setHighlightedDishId(dish.id);
    window.setTimeout(() => {
      document
        .getElementById(`dish-${dish.id}`)
        ?.scrollIntoView({behavior: 'smooth', block: 'center'});
    }, 80);
    window.setTimeout(() => {
      setHighlightedDishId((current) => (current === dish.id ? null : current));
    }, 3200);
  }, []);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#faf7f2] text-stone-900 dark:bg-[#0b0908] dark:text-[#efe7d8]">
      <Header
        onOpenAdmin={handleOpenAdmin}
        theme={preferences.theme}
        onToggleTheme={toggleTheme}
      />
      <main>
        <Hero />
        <CravingFinder onJumpToDish={handleJumpToDish} />
        <MenuSection
          activeCategory={activeCategory}
          onChangeCategory={setActiveCategory}
          highlightedDishId={highlightedDishId}
        />
        <RatingsSection refreshTrigger={reviewsRefreshKey} />
        <ReservationSection />
        <VisitFooter />
      </main>

      <StaffPortalModal
        isOpen={isAdminOpen}
        onClose={handleCloseAdmin}
        token={adminToken}
        onTokenChange={setAdminToken}
        onReviewsChanged={handleReviewsChanged}
        preferences={preferences}
        onUpdatePreferences={updatePreferences}
        onToast={pushToast}
      />

      <div className={preferences.theme === 'dark' ? 'dark' : ''}>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    </div>
  );
}
