import {memo, useEffect, useRef, useState, type CSSProperties} from 'react';
import {HOURS_SUMMARY, getOpenStatus} from '../data/hours';
import heroGrillImg from '../assets/images/hero_charcoal_grill_1797669319488.jpg';

const EMBERS: Array<{
  left: string;
  size: string;
  dur: string;
  delay: string;
  sway?: boolean;
  bright?: boolean;
}> = [
  {left: '14%', size: '2.5px', dur: '13s', delay: '1.1s'},
  {left: '34%', size: '3px', dur: '14s', delay: '3.2s'},
  {left: '52%', size: '3px', dur: '9.5s', delay: '0.4s', sway: true},
  {left: '61%', size: '4px', dur: '8.2s', delay: '2.1s', sway: true, bright: true},
  {left: '66%', size: '2.5px', dur: '7.4s', delay: '4.6s', bright: true},
  {left: '70%', size: '4.5px', dur: '10.8s', delay: '0.9s', sway: true, bright: true},
  {left: '74%', size: '3px', dur: '6.8s', delay: '3.1s', sway: true, bright: true},
  {left: '78%', size: '3.5px', dur: '8.8s', delay: '1.7s', bright: true},
  {left: '82%', size: '5px', dur: '11.4s', delay: '5.2s', sway: true, bright: true},
  {left: '86%', size: '3px', dur: '7.9s', delay: '2.8s', bright: true},
  {left: '90%', size: '3.5px', dur: '9.6s', delay: '0.2s', sway: true},
  {left: '94%', size: '2.5px', dur: '10.2s', delay: '4.1s'},
];

const SMOKE_WISPS: Array<{
  left: string;
  bottom: string;
  width: string;
  height: string;
  dur: string;
  delay: string;
}> = [
  {left: '44%', bottom: '28%', width: '170px', height: '240px', dur: '13s', delay: '0s'},
  {left: '58%', bottom: '24%', width: '210px', height: '280px', dur: '16s', delay: '4.5s'},
  {left: '72%', bottom: '22%', width: '190px', height: '250px', dur: '14.5s', delay: '8.8s'},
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
  const [grillImgFailed, setGrillImgFailed] = useState(false);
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
      {/* Right-anchored cinematic animated charcoal grill backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 isolate w-full overflow-hidden sm:w-[92%] lg:w-[74%] xl:w-[70%]"
        style={{
          WebkitMaskImage:
            'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.35) 18%, rgba(0,0,0,0.88) 42%, black 66%)',
          maskImage:
            'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.35) 18%, rgba(0,0,0,0.88) 42%, black 66%)',
        }}
      >
        {/* Warm charcoal glow base fallback */}
        <div
          className="absolute inset-0 opacity-75 dark:opacity-100"
          style={{
            background:
              'radial-gradient(ellipse 68% 62% at 74% 66%, rgba(209,122,28,0.32), rgba(120,62,14,0.14) 48%, transparent 74%)',
          }}
        />

        {!grillImgFailed && (
          <img
            src={heroGrillImg}
            alt=""
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
            onError={() => setGrillImgFailed(true)}
            className="grill-drift absolute inset-0 h-full w-full object-cover object-[76%_56%] opacity-[0.62] saturate-[1.18] contrast-[1.08] sm:opacity-[0.82] lg:opacity-[0.96] dark:opacity-[0.48] dark:saturate-[1.12] dark:contrast-[1.08] dark:sm:opacity-[0.74] dark:lg:opacity-[0.96]"
          />
        )}

        {/* Animated under-grate charcoal firelight pulse layers */}
        <div
          className="firelight-glow absolute right-[6%] bottom-[-10%] h-[68%] w-[56%] rounded-full opacity-75 mix-blend-screen blur-3xl dark:opacity-90"
          style={
            {
              background:
                'radial-gradient(circle, rgba(255,176,68,0.48) 0%, rgba(214,102,22,0.26) 42%, transparent 74%)',
              '--flicker-dur': '5.8s',
              '--flicker-delay': '0s',
            } as CSSProperties
          }
        />
        <div
          className="firelight-glow absolute right-[22%] bottom-[6%] h-[44%] w-[36%] rounded-full opacity-70 mix-blend-screen blur-2xl dark:opacity-85"
          style={
            {
              background:
                'radial-gradient(circle, rgba(255,214,122,0.42) 0%, rgba(235,126,34,0.24) 46%, transparent 75%)',
              '--flicker-dur': '3.9s',
              '--flicker-delay': '-1.4s',
            } as CSSProperties
          }
        />

        {/* Subtle animated flame tongues rising through the grill zone */}
        <div
          className="flame-tongue absolute right-[24%] bottom-[26%] hidden h-[28%] w-[18%] rounded-full opacity-85 mix-blend-screen blur-2xl sm:block dark:opacity-100"
          style={
            {
              background:
                'radial-gradient(ellipse 55% 75% at 50% 80%, rgba(255,204,102,0.46), rgba(224,108,24,0.26) 55%, transparent 80%)',
              '--flame-dur': '3.1s',
              '--flame-delay': '0s',
            } as CSSProperties
          }
        />
        <div
          className="flame-tongue absolute right-[36%] bottom-[30%] hidden h-[24%] w-[16%] rounded-full opacity-80 mix-blend-screen blur-2xl sm:block dark:opacity-100"
          style={
            {
              background:
                'radial-gradient(ellipse 50% 80% at 50% 82%, rgba(255,188,82,0.4), rgba(204,88,18,0.22) 56%, transparent 82%)',
              '--flame-dur': '2.6s',
              '--flame-delay': '-1.1s',
            } as CSSProperties
          }
        />

        {/* Drifting curling wood-smoke wisps */}
        {SMOKE_WISPS.map((wisp, idx) => (
          <div
            key={idx}
            className="smoke-wisp absolute hidden rounded-full blur-3xl sm:block"
            style={
              {
                left: wisp.left,
                bottom: wisp.bottom,
                width: wisp.width,
                height: wisp.height,
                background:
                  'radial-gradient(ellipse at center, rgba(255,244,224,0.32) 0%, rgba(214,162,74,0.12) 46%, transparent 74%)',
                '--smoke-dur': wisp.dur,
                '--smoke-delay': wisp.delay,
              } as CSSProperties
            }
          />
        ))}

        {/* Readability veil on small screens + soft edge feathering preserving full grill richness on the right */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#fbf7ef]/92 via-[#fbf7ef]/68 to-[#fbf7ef]/26 sm:from-[#fbf7ef]/60 sm:via-transparent sm:to-transparent lg:from-[#fbf7ef]/30 lg:via-transparent lg:to-transparent dark:from-[#0d0a08]/90 dark:via-[#0d0a08]/45 dark:to-transparent sm:dark:from-[#0d0a08]/68 sm:dark:via-transparent lg:dark:from-[#0d0a08]/36" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#f4ecdf]/35 via-transparent to-[#fbf7ef]/22 lg:from-[#f4ecdf]/18 lg:to-[#fbf7ef]/12 dark:from-[#080706]/80 dark:via-transparent dark:to-[#0d0a08]/55" />
      </div>

      {/* Soft ambient gold wash across left headline side */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 22% 108%, rgba(207,162,74,0.14), transparent 68%), radial-gradient(ellipse at 18% 20%, rgba(207,162,74,0.1), transparent 52%)',
        }}
      />

      {/* Rising ember sparks concentrated over the right charcoal grill */}
      {EMBERS.map((ember, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={`${ember.sway ? 'ember-particle-sway' : 'ember-particle'} pointer-events-none absolute -bottom-3 rounded-full ${
            ember.bright
              ? 'bg-[#ffd884] opacity-95 shadow-[0_0_12px_3px_rgba(245,148,36,0.8)] dark:bg-[#ffe19c] dark:opacity-100 dark:shadow-[0_0_12px_3px_rgba(255,164,52,0.85)]'
              : 'bg-[#e6a442] opacity-75 shadow-[0_0_8px_2px_rgba(220,136,38,0.55)] dark:bg-[#ffd57e] dark:opacity-90 dark:shadow-[0_0_8px_2px_rgba(240,160,60,0.6)]'
          }`}
          style={
            {
              left: ember.left,
              width: ember.size,
              height: ember.size,
              '--ember-dur': ember.dur,
              '--ember-delay': ember.delay,
            } as CSSProperties
          }
        />
      ))}

      <div className="site-container relative z-10 py-10 sm:py-14 lg:py-20">
        <div className="flex max-w-3xl flex-col items-start text-left">
          <div className="flex items-center gap-3 text-[11px] font-semibold tracking-[0.22em] text-[#8a5d10] uppercase sm:tracking-[0.26em] sm:text-xs dark:text-[#cfa24a]">
            <span className="inline-block h-px w-8 shrink-0 bg-[#8a5d10]/70 dark:bg-[#cfa24a]/70" aria-hidden="true" />
            <span>Lucban, Quezon · Est. 2016</span>
          </div>

          <h1 className="mt-4 font-display text-[clamp(2.75rem,9vw,6rem)] leading-[1.02] font-bold text-balance sm:mt-5">
            <span className="block tracking-[0.03em] min-[375px]:tracking-[0.05em] uppercase bg-gradient-to-b from-[#2b1d0e] via-[#8a5d10] to-[#9a6b16] bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(124,83,14,0.12)] dark:from-[#fbf0d4] dark:via-[#ecca80] dark:to-[#b8893a] dark:drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)]">
              Backyard
            </span>
            <span className="mt-1 block pr-3 font-serif-editorial text-[1.14em] leading-[1.02] font-semibold tracking-[0.01em] italic">
              <span className="inline-block pr-1.5 bg-gradient-to-b from-[#9a6b16] via-[#7c530e] to-[#5a3b08] bg-clip-text text-transparent dark:from-[#f6e1a8] dark:via-[#cfa24a] dark:to-[#9a7637]">
                Grill
              </span>
            </span>
          </h1>

          <div
            className="mt-4 h-px w-24 bg-gradient-to-r from-[#9a6b16] via-[#9a6b16]/60 to-transparent sm:mt-5 dark:from-[#cfa24a] dark:via-[#cfa24a]/60 dark:to-transparent"
            aria-hidden="true"
          />

          <p className="mt-4 max-w-xl font-serif-editorial text-[clamp(1.2rem,3.6vw,1.55rem)] leading-[1.42] font-normal tracking-normal text-pretty text-stone-800 italic sm:mt-5 dark:text-[#f5ebd6] dark:drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]">
            Grill favorites, generous plates,{' '}
            <span className="text-[#8a5d10] dark:text-[#e6c47a]">and something sweet to finish.</span>
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-start gap-x-3.5 gap-y-2 sm:mt-5">
            <LiveHoursStatus />
            <span className="min-[375px]:whitespace-nowrap text-[clamp(11px,2.8vw,12.5px)] font-extrabold tracking-[0.01em] text-stone-900 tabular-nums dark:text-[#f8edd2]">
              {HOURS_SUMMARY}
            </span>
          </div>

          <div className="mt-7 flex w-full flex-col items-stretch justify-start gap-3 sm:mt-8 sm:w-auto sm:flex-row sm:items-center">
            <a
              href="#menu"
              onClick={() => togglePressed('browse')}
              className={`inline-flex min-h-[46px] w-full shrink-0 items-center justify-center rounded-lg border border-transparent bg-gradient-to-br from-[#f7de98] via-[#e3b44e] to-[#bf8a2c] px-5 py-3 text-center text-sm font-semibold tracking-[0.01em] text-[#1a1209] shadow-[0_8px_22px_rgba(154,107,22,0.22)] transition-all duration-150 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#cfa24a] min-[360px]:whitespace-nowrap sm:w-auto sm:min-w-[210px] sm:px-6 dark:shadow-[0_8px_22px_rgba(207,162,74,0.32)] ${
                pressedCta === 'browse' ? 'ring-[3px] ring-[#f0c878]/55 brightness-110' : ''
              }`}
            >
              Browse the menu
            </a>

            <a
              href="#find-your-plate"
              onClick={() => togglePressed('find')}
              className={`inline-flex min-h-[46px] w-full shrink-0 items-center justify-center rounded-lg border px-5 py-3 text-center text-sm font-medium tracking-[0.01em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#cfa24a] min-[360px]:whitespace-nowrap sm:w-auto sm:min-w-[210px] sm:px-6 ${
                pressedCta === 'find'
                  ? 'border-[#9a6b16] bg-[#9a6b16]/12 text-[#7c530e] shadow-[inset_0_-2px_0_#9a6b16] dark:border-[#cfa24a] dark:bg-[#cfa24a]/20 dark:text-[#e2bd72] dark:shadow-[inset_0_-2px_0_#cfa24a]'
                  : 'border-stone-400 bg-[#fbf7ef]/75 text-stone-900 hover:border-[#9a6b16] hover:bg-[#9a6b16]/12 hover:text-[#7c530e] sm:bg-transparent dark:border-white/75 dark:bg-transparent dark:text-[#efe7d8] dark:hover:border-[#cfa24a] dark:hover:bg-[#cfa24a]/15 dark:hover:text-[#e2bd72]'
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
