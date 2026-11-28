import {memo, useState} from 'react';
import {Lock, Menu, Moon, Sun, X} from 'lucide-react';
import type {ThemeMode} from '../utils/preferences';
import {Button, IconButton} from './ui/Button';

const NAV_LINKS = [
  {href: '#menu', label: 'Menu'},
  {href: '#find-your-plate', label: 'Find Your Plate'},
  {href: '#ratings', label: 'Ratings'},
  {href: '#reserve', label: 'Reserve'},
  {href: '#visit', label: 'Visit Us'},
];

interface HeaderProps {
  onOpenAdmin: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const Header = memo(function Header({onOpenAdmin, theme, onToggleTheme}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHref, setActiveHref] = useState<string | null>(null);

  const handleNavClick = (href: string) => {
    setActiveHref(href);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-[#faf7f2]/[0.98] dark:border-white/[0.08] dark:bg-[#0b0908]/[0.98]">
      <div className="mx-auto flex h-16 max-w-[1144px] items-center justify-between gap-4 px-5 sm:gap-8 sm:px-6">
        <a
          href="#home"
          aria-label="Backyard Grill"
          className="flex shrink-0 items-center whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#cfa24a]"
        >
          <img
            src="/images/logo.png"
            alt="Backyard Grill"
            referrerPolicy="no-referrer"
            className="h-10 w-auto object-contain drop-shadow-[0_1px_2px_rgba(26,18,9,0.28)] dark:drop-shadow-none"
          />
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-4 text-sm font-medium md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => handleNavClick(link.href)}
              className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#cfa24a] ${
                activeHref === link.href
                  ? 'bg-[#9a6b16]/12 text-[#7c530e] shadow-[inset_0_-2px_0_#9a6b16] dark:bg-[#cfa24a]/15 dark:text-[#e2bd72] dark:shadow-[inset_0_-2px_0_#cfa24a]'
                  : 'text-stone-600 hover:text-[#7c530e] dark:text-[#a1968a] dark:hover:text-[#e2bd72]'
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="px-2.5 sm:px-3"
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

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setMobileOpen(false);
              onOpenAdmin();
            }}
            leftIcon={<Lock className="h-3.5 w-3.5 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />}
          >
            Staff Portal
          </Button>

          <IconButton
            variant="secondary"
            size="md"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </IconButton>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-stone-200 bg-[#faf7f2] px-5 py-3 md:hidden dark:border-white/[0.08] dark:bg-[#0b0908]">
          <div className="flex flex-col divide-y divide-stone-200 text-sm font-medium dark:divide-white/[0.06]">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => handleNavClick(link.href)}
                className={`py-3.5 transition-colors ${
                  activeHref === link.href
                    ? 'text-[#7c530e] dark:text-[#e2bd72]'
                    : 'text-stone-800 hover:text-[#7c530e] dark:text-[#efe7d8] dark:hover:text-[#e2bd72]'
                }`}
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
});
