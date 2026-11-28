export type ThemeMode = 'dark' | 'light';
export type ReservationScope = 'all' | 'today' | 'upcoming';

export interface UserPreferences {
  theme: ThemeMode;
  compactTables: boolean;
  defaultReservationScope: ReservationScope;
}

export const PREFERENCES_STORAGE_KEY = 'backyard-grill-user-preferences';

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  compactTables: false,
  defaultReservationScope: 'upcoming',
};

export function loadPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences> | null;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_PREFERENCES;

    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      compactTables: Boolean(parsed.compactTables),
      defaultReservationScope:
        parsed.defaultReservationScope === 'all' ||
        parsed.defaultReservationScope === 'today' ||
        parsed.defaultReservationScope === 'upcoming'
          ? parsed.defaultReservationScope
          : DEFAULT_PREFERENCES.defaultReservationScope,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

export function applyThemeClass(theme: ThemeMode): void {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }
}
