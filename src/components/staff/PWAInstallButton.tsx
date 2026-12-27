import {useState} from 'react';
import {Download, MonitorSmartphone, Share, WifiOff, X} from 'lucide-react';
import {useOnlineStatus, usePWAInstall} from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  warmTheme?: boolean;
}

export function PWAInstallButton({warmTheme = false}: PWAInstallButtonProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const buttonClass = warmTheme
    ? 'inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#9a6b16]/35 bg-[#9a6b16]/10 px-2.5 text-xs font-semibold text-[#7c530e] transition-colors hover:bg-[#9a6b16]/18 dark:border-[#cfa24a]/40 dark:bg-[#cfa24a]/15 dark:text-[#e2bd72] dark:hover:bg-[#cfa24a]/25'
    : 'inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25';

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleInstallClick()}
        aria-label="Install Staff Portal App"
        title="Install Backyard Grill Staff Portal as an app"
        className={buttonClass}
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Install App</span>
      </button>

      {showGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuideModal(false);
          }}
        >
          <div
            className={`max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto rounded-2xl border p-4 shadow-2xl min-[390px]:p-5 ${
              warmTheme
                ? 'border-[#9a6b16]/30 bg-white text-stone-900 dark:border-[#cfa24a]/35 dark:bg-[#17120e] dark:text-[#efe7d8]'
                : 'border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/staff-portal/pwa-192x192.png"
                  alt="Backyard Grill Staff App"
                  className="h-10 w-10 rounded-xl border border-[#cfa24a]/30 object-cover"
                />
                <div>
                  <h3 id="pwa-install-guide-title" className="text-sm font-bold">
                    Install BG Staff App
                  </h3>
                  <p
                    className={`text-xs ${
                      warmTheme
                        ? 'text-stone-500 dark:text-[#a1968a]'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Open directly to Staff Portal in full screen
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close install instructions"
                className="cursor-pointer rounded-lg p-1.5 opacity-70 hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol
                className={`mt-4 space-y-2.5 text-xs leading-relaxed ${
                  warmTheme
                    ? 'text-stone-700 dark:text-[#d2c4aa]'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#9a6b16]/15 text-[11px] font-bold text-[#7c530e] dark:bg-[#cfa24a]/20 dark:text-[#e2bd72]">
                    1
                  </span>
                  <span>
                    Make sure you are on <code className="font-semibold">/staff-portal/login</code>{' '}
                    in <strong>Safari</strong>, then tap the{' '}
                    <Share className="inline h-3.5 w-3.5" aria-hidden="true" />{' '}
                    <strong>Share</strong> button.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#9a6b16]/15 text-[11px] font-bold text-[#7c530e] dark:bg-[#cfa24a]/20 dark:text-[#e2bd72]">
                    2
                  </span>
                  <span>
                    Scroll down and tap <strong>Add to Home Screen</strong>, then tap{' '}
                    <strong>Add</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <div
                className={`mt-4 space-y-2.5 text-xs leading-relaxed ${
                  warmTheme
                    ? 'text-stone-700 dark:text-[#d2c4aa]'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-start gap-2">
                  <MonitorSmartphone
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]"
                    aria-hidden="true"
                  />
                  <p>
                    In <strong>Chrome</strong> or <strong>Edge</strong>, open the browser menu (⋮)
                    or click the <strong>Install</strong> icon in the address bar and choose{' '}
                    <strong>Install app</strong> / <strong>Add to Home screen</strong>.
                  </p>
                </div>
                <p className="text-[11px] opacity-80">
                  Note: In embedded preview windows, open the app link in its own browser tab first
                  to trigger one-tap installation.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className={`mt-5 min-h-[38px] w-full cursor-pointer rounded-xl text-xs font-semibold ${
                warmTheme
                  ? 'bg-gradient-to-b from-[#aa761b] to-[#82570e] text-white dark:from-[#e6c16c] dark:to-[#b7852d] dark:text-[#171109]'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function StaffOfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-600 px-3 py-2 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Offline Mode — Live server actions will resume when reconnected.</span>
    </div>
  );
}
