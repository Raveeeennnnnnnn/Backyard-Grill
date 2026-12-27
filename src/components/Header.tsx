import {memo, useCallback, useEffect, useRef, useState, type MouseEvent} from 'react';
import {ChevronRight, Menu, Moon, ShoppingBag, Sun, X} from 'lucide-react';
import type {ThemeMode} from '../utils/preferences';
import {Button, IconButton} from './ui/Button';

const NAV_LINKS = [
  {href: '/menu', sectionId: 'menu', label: 'Menu'},
  {href: '/reservations', sectionId: 'reserve', label: 'Reserve'},
  {href: '#ratings', sectionId: 'ratings', label: 'Ratings'},
  {href: '/catering', sectionId: 'catering', label: 'Catering'},
  {href: '/contact', sectionId: 'visit', label: 'Visit Us'},
] as const;

const ROUTE_TO_SECTION: Record<string, string> = {
  '/menu': 'menu',
  '/about': 'find-your-plate',
  '/catering': 'catering',
  '/reservations': 'reserve',
  '/contact': 'visit',
};

interface HeaderProps {
  onOpenTray: () => void;
  trayCount: number;
  hasActiveOrder?: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const Header = memo(function Header({
  onOpenTray,
  trayCount,
  hasActiveOrder = false,
  theme,
  onToggleTheme,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHref, setActiveHref] = useState<string | null>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);

  const cancelSettleRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current !== null) window.clearTimeout(scrollTimerRef.current);
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
      cancelSettleRef.current?.();
      document.documentElement.classList.remove('nav-scrolling');
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  useEffect(() => {
    let rafId: number | null = null;

    const updateActiveFromScroll = () => {
      rafId = null;
      const offset = 130;
      let current: string | null = null;
      for (const link of NAV_LINKS) {
        const el = document.getElementById(link.sectionId);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= offset) {
          current = link.href;
        }
      }
      setActiveHref(current);
    };

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateActiveFromScroll);
    };

    updateActiveFromScroll();
    window.addEventListener('scroll', onScroll, {passive: true});

    const initialHash = window.location.hash;
    const initialPath = window.location.pathname.replace(/\/+$/, '') || '/';
    const targetSectionId =
      (initialHash && NAV_LINKS.some((l) => l.sectionId === initialHash.slice(1))
        ? initialHash.slice(1)
        : undefined) ?? ROUTE_TO_SECTION[initialPath];

    let initialTimer: number | null = null;
    if (targetSectionId) {
      const target = document.getElementById(targetSectionId);
      if (target) {
        document.documentElement.classList.add('nav-scrolling');
        void document.body.offsetHeight;
        const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 72);
        window.scrollTo({top, behavior: 'auto'});
        const matchedLink = NAV_LINKS.find((l) => l.sectionId === targetSectionId);
        setActiveHref(matchedLink?.href ?? null);
        initialTimer = window.setTimeout(() => {
          document.documentElement.classList.remove('nav-scrolling');
        }, 120);
      }
    }

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (initialTimer !== null) window.clearTimeout(initialTimer);
    };
  }, []);

  const handleNavClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>, href: string, sectionId: string) => {
      event.preventDefault();
      const wasMobileOpen = mobileOpen;
      setActiveHref(sectionId === 'home' ? null : href);
      setMobileOpen(false);

      if (scrollTimerRef.current !== null) window.clearTimeout(scrollTimerRef.current);
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
      cancelSettleRef.current?.();

      const performScroll = () => {
        const target = document.getElementById(sectionId);
        if (!target) return;

        // Force full layout of virtualized menu/review blocks so target Y is exact
        document.documentElement.classList.add('nav-scrolling');
        void document.body.offsetHeight;

        const headerOffset = 72;
        const targetTop = Math.max(
          0,
          target.getBoundingClientRect().top + window.scrollY - headerOffset,
        );

        window.scrollTo({
          top: targetTop,
          behavior: 'smooth',
        });

        try {
          window.history.replaceState(null, '', href);
        } catch {
          // Ignore history restrictions
        }

        const cleanupListeners = () => {
          window.removeEventListener('wheel', onUserInterrupt);
          window.removeEventListener('touchstart', onUserInterrupt);
          window.removeEventListener('keydown', onUserKeyInterrupt);
          cancelSettleRef.current = null;
        };

        const onUserInterrupt = () => {
          if (settleTimerRef.current !== null) {
            window.clearTimeout(settleTimerRef.current);
            settleTimerRef.current = null;
          }
          document.documentElement.classList.remove('nav-scrolling');
          cleanupListeners();
        };

        const onUserKeyInterrupt = (e: KeyboardEvent) => {
          if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) {
            onUserInterrupt();
          }
        };

        window.addEventListener('wheel', onUserInterrupt, {passive: true});
        window.addEventListener('touchstart', onUserInterrupt, {passive: true});
        window.addEventListener('keydown', onUserKeyInterrupt, {passive: true});
        cancelSettleRef.current = cleanupListeners;

        // Re-align once smooth scroll settles, then restore content-visibility
        settleTimerRef.current = window.setTimeout(() => {
          const delta = target.getBoundingClientRect().top - headerOffset;
          if (Math.abs(delta) > 16) {
            window.scrollTo({
              top: Math.max(0, window.scrollY + delta),
              behavior: 'auto',
            });
          }
          document.documentElement.classList.remove('nav-scrolling');
          cleanupListeners();
        }, 900);
      };

      if (wasMobileOpen) {
        scrollTimerRef.current = window.setTimeout(performScroll, 70);
      } else {
        performScroll();
      }
    },
    [mobileOpen],
  );

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-[#faf7f2]/[0.98] dark:border-white/[0.08] dark:bg-[#0b0908]/[0.98]">
      <div className="site-container flex h-16 items-center justify-between gap-1.5 sm:gap-4 lg:gap-6">
        <a
          href="/"
          onClick={(e) => handleNavClick(e, '/', 'home')}
          aria-label="Backyard Grill"
          className="flex min-w-0 shrink-0 items-center whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#cfa24a]"
        >
          <img
            src="/images/logo.png"
            alt="Backyard Grill"
            referrerPolicy="no-referrer"
            className="h-6 w-auto object-contain drop-shadow-[0_1px_2px_rgba(26,18,9,0.28)] min-[390px]:h-7 sm:h-9 lg:h-10 dark:drop-shadow-none"
          />
        </a>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 text-[13px] font-medium tracking-[0.01em] md:flex lg:gap-2.5 lg:text-[13.5px] xl:gap-5"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href, link.sectionId)}
              className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-1.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#cfa24a] lg:px-2.5 xl:px-3 ${
                activeHref === link.href
                  ? 'bg-[#9a6b16]/12 font-semibold text-[#7c530e] shadow-[inset_0_-2px_0_#9a6b16] dark:bg-[#cfa24a]/15 dark:text-[#e2bd72] dark:shadow-[inset_0_-2px_0_#cfa24a]'
                    : 'text-stone-600 hover:text-[#7c530e] dark:text-[#b5aa9c] dark:hover:text-[#e2bd72]'
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1 min-[390px]:gap-1.5 sm:gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setMobileOpen(false);
              onOpenTray();
            }}
            aria-label={`Open order tray${trayCount > 0 ? `, ${trayCount} items` : ''}`}
            className={`relative !min-h-[38px] !px-2 min-[390px]:!px-2.5 sm:!px-3 ${
              trayCount > 0 || hasActiveOrder ? '!gap-1 sm:!gap-1.5' : '!gap-0 sm:!gap-1.5'
            }`}
            leftIcon={
              <ShoppingBag className="h-3.5 w-3.5 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
            }
          >
            <span className="hidden sm:inline">Tray</span>
            {trayCount > 0 ? (
              <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#9a6b16] px-1 text-[10px] font-bold text-white tabular-nums dark:bg-[#cfa24a] dark:text-[#1a1209]">
                {trayCount}
              </span>
            ) : (
              hasActiveOrder && (
                <span
                  aria-label="Active pickup order"
                  className="h-2 w-2 rounded-full bg-emerald-500"
                />
              )
            )}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="!min-h-[38px] !gap-0 !px-2 min-[390px]:!px-2.5 sm:!gap-1.5 sm:!px-3"
            leftIcon={
              theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-[#cfa24a]" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[#8a5d10]" aria-hidden="true" />
              )
            }
          >
            <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </Button>

          <IconButton
            variant="secondary"
            size="md"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="h-9 w-9 min-[390px]:h-[38px] min-[390px]:w-[38px] sm:h-10 sm:w-10 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </IconButton>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-stone-200 bg-[#faf7f2] px-4 py-2.5 sm:px-6 md:hidden dark:border-white/[0.08] dark:bg-[#0b0908]"
        >
          <div className="flex flex-col gap-1 text-sm font-medium">
            {NAV_LINKS.map((link) => {
              const isActive = activeHref === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href, link.sectionId)}
                  className={`flex items-center justify-between rounded-xl px-3.5 py-3 transition-colors ${
                    isActive
                      ? 'bg-[#9a6b16]/12 font-semibold text-[#7c530e] shadow-[inset_3px_0_0_#9a6b16] dark:bg-[#cfa24a]/15 dark:text-[#e2bd72] dark:shadow-[inset_3px_0_0_#cfa24a]'
                      : 'text-stone-800 hover:bg-stone-200/50 hover:text-[#7c530e] dark:text-[#efe7d8] dark:hover:bg-white/[0.05] dark:hover:text-[#e2bd72]'
                  }`}
                >
                  <span>{link.label}</span>
                  <ChevronRight
                    className={`h-4 w-4 ${
                      isActive ? 'text-[#9a6b16] dark:text-[#cfa24a]' : 'text-stone-400 dark:text-[#6f665b]'
                    }`}
                    aria-hidden="true"
                  />
                </a>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
});

