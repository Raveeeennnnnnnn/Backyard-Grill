import {memo, useEffect, useRef, useState} from 'react';
import {HOURS_SUMMARY, getOpenStatus} from '../data/hours';

const EMBERS = [
  {left: '12%', size: '3px', dur: '11s', delay: '0s'},
  {left: '28%', size: '4px', dur: '14s', delay: '2.2s'},
  {left: '46%', size: '3px', dur: '10s', delay: '4.1s'},
  {left: '64%', size: '5px', dur: '15s', delay: '1.3s'},
  {left: '78%', size: '3px', dur: '12s', delay: '3.5s'},
  {left: '89%', size: '4px', dur: '13s', delay: '5.4s'},
];

function LiveHoursStatus() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const status = getOpenStatus(now);
  const colorClass = status.isOpen
    ? status.closingSoon
      ? 'border-amber-600/35 bg-amber-500/12 text-amber-800 dark:border-amber-400/45 dark:bg-amber-400/10 dark:text-amber-200'
      : 'border-emerald-600/35 bg-emerald-500/12 text-emerald-800 dark:border-emerald-400/45 dark:bg-emerald-400/10 dark:text-emerald-200'
    : 'border-red-600/35 bg-red-500/12 text-red-800 dark:border-red-400/45 dark:bg-red-400/10 dark:text-red-200';

  return (
    <span
      role="status"
      className={`inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-0.5 rounded border px-3 py-1 text-xs font-bold tracking-wide ${colorClass}`}
    >
      <span>{status.label}</span>
      {status.detail && (
        <span className="font-semibold opacity-90">· {status.detail}</span>
      )}
    </span>
  );
}

export const Hero = memo(function Hero() {
  const [pressedCta, setPressedCta] = useState<'browse' | 'find' | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      {threshold: 0},
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const togglePressed = (cta: 'browse' | 'find') => {
    setPressedCta((prev) => (prev === cta ? null : cta));
  };

  return (
    <section
      ref={sectionRef}
      id="home"
      className={`relative overflow-hidden border-b border-stone-200 bg-gradient-to-b from-[#fbf7ef] to-[#f4ecdf] dark:border-white/[0.06] dark:bg-gradient-to-b dark:from-[#0d0a08] dark:to-[#080706] ${
        isVisible ? '' : 'ember-paused'
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 85% 55% at 35% 108%, rgba(207,162,74,0.18), transparent 70%), radial-gradient(ellipse at 25% 22%, rgba(207,162,74,0.13), transparent 55%)',
        }}
      />

      {EMBERS.map((ember, index) => (
        <span
          key={index}
          aria-hidden="true"
          className="ember-particle pointer-events-none absolute -bottom-3 rounded-full bg-[#cfa24a] opacity-55 shadow-[0_0_8px_2px_rgba(207,162,74,0.45)] dark:bg-[#ffd98a] dark:opacity-100 dark:shadow-[0_0_8px_2px_rgba(240,160,60,0.65)]"
          style={
            {
              left: ember.left,
              width: ember.size,
              height: ember.size,
              '--ember-dur': ember.dur,
              '--ember-delay': ember.delay,
            } as React.CSSProperties
          }
        />
      ))}

      <div className="relative z-10 mx-auto max-w-[1144px] px-5 pt-14 pb-12 sm:px-6 lg:pt-20 lg:pb-16">
        <div className="flex max-w-2xl flex-col items-start text-left">
          <div className="flex items-center gap-3 text-[11px] font-semibold tracking-[0.26em] text-[#8a5d10] uppercase sm:text-xs dark:text-[#cfa24a]">
            <span className="inline-block h-px w-8 bg-[#8a5d10]/70 dark:bg-[#cfa24a]/70" aria-hidden="true" />
            <span>Lucban, Quezon · Est. 2016</span>
          </div>

          <h1 className="mt-5 font-display text-[clamp(2.75rem,6.8vw,4.85rem)] leading-[1.03] font-bold text-balance">
            <span className="block tracking-[0.06em] uppercase bg-gradient-to-b from-[#2b1d0e] via-[#8a5d10] to-[#9a6b16] bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(124,83,14,0.12)] dark:from-[#fbf0d4] dark:via-[#ecca80] dark:to-[#b8893a] dark:drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)]">
              Backyard
            </span>
            <span className="mt-1 block pr-2 font-serif-editorial text-[1.12em] leading-[1.02] font-semibold tracking-[0.01em] italic">
              <span className="inline-block pr-1 bg-gradient-to-b from-[#9a6b16] via-[#7c530e] to-[#5a3b08] bg-clip-text text-transparent dark:from-[#f6e1a8] dark:via-[#cfa24a] dark:to-[#9a7637]">
                Grill
              </span>
            </span>
          </h1>

          <div
            className="mt-5 h-px w-24 bg-gradient-to-r from-[#9a6b16] via-[#9a6b16]/60 to-transparent dark:from-[#cfa24a] dark:via-[#cfa24a]/60 dark:to-transparent"
            aria-hidden="true"
          />

          <p className="mt-5 max-w-xl font-serif-editorial text-[1.3rem] leading-[1.42] font-normal tracking-normal text-pretty text-stone-800 italic sm:text-[1.55rem] dark:text-[#f5ebd6] dark:drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]">
            Grill favorites, generous plates,{' '}
            <span className="text-[#8a5d10] dark:text-[#e6c47a]">and something sweet to finish.</span>
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-start gap-x-3.5 gap-y-2">
            <LiveHoursStatus />
            <span className="whitespace-nowrap text-[clamp(10.5px,2.8vw,12.5px)] font-extrabold tracking-[0.01em] text-stone-900 tabular-nums dark:text-[#f8edd2]">
              {HOURS_SUMMARY}
            </span>
          </div>

          <div className="mt-8 flex w-full flex-col items-stretch justify-start gap-3 sm:w-auto sm:flex-row sm:items-center">
            <a
              href="#menu"
              onClick={() => togglePressed('browse')}
              className={`inline-flex min-h-[46px] min-w-[210px] shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-transparent bg-gradient-to-br from-[#f7de98] via-[#e3b44e] to-[#bf8a2c] px-6 py-3 text-sm font-semibold tracking-[0.01em] text-[#1a1209] shadow-[0_8px_22px_rgba(154,107,22,0.22)] transition-all duration-150 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#cfa24a] dark:shadow-[0_8px_22px_rgba(207,162,74,0.32)] ${
                pressedCta === 'browse' ? 'ring-[3px] ring-[#f0c878]/55 brightness-110' : ''
              }`}
            >
              Browse the menu
            </a>

            <a
              href="#find-your-plate"
              onClick={() => togglePressed('find')}
              className={`inline-flex min-h-[46px] min-w-[210px] shrink-0 items-center justify-center whitespace-nowrap rounded-lg border px-6 py-3 text-sm font-medium tracking-[0.01em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#cfa24a] ${
                pressedCta === 'find'
                  ? 'border-[#9a6b16] bg-[#9a6b16]/12 text-[#7c530e] shadow-[inset_0_-2px_0_#9a6b16] dark:border-[#cfa24a] dark:bg-[#cfa24a]/20 dark:text-[#e2bd72] dark:shadow-[inset_0_-2px_0_#cfa24a]'
                  : 'border-stone-400 text-stone-800 hover:border-[#9a6b16] hover:bg-[#9a6b16]/10 hover:text-[#7c530e] dark:border-white/75 dark:text-[#efe7d8] dark:hover:border-[#cfa24a] dark:hover:bg-[#cfa24a]/15 dark:hover:text-[#e2bd72]'
              }`}
            >
              Find something you’ll love
            </a>
          </div>
        </div>
      </div>
    </section>
  );
});
