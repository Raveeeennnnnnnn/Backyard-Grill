import {memo, useEffect, useRef, useState} from 'react';
import {
  Clock,
  Compass,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Share2,
  UtensilsCrossed,
} from 'lucide-react';
import {HOURS_SUMMARY} from '../data/hours';
import {Button, ButtonLink} from './ui/Button';

export const VisitFooter = memo(function VisitFooter() {
  const [copiedField, setCopiedField] = useState<'address' | 'phone' | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopy = async (field: 'address' | 'phone', value: string) => {
    if (!navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2000);
    } catch {
      // Clipboard access may be restricted in embedded previews.
    }
  };

  return (
    <>
      <section
        id="visit"
        className="site-container scroll-mt-20 pt-14 pb-10 sm:pt-20 sm:pb-12"
      >
        <div className="mb-10">
          <div className="flex items-center gap-3 text-xs font-semibold tracking-[0.26em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
            <span className="inline-block h-px w-7 bg-[#8a5d10] dark:bg-[#cfa24a]" aria-hidden="true" />
            <span>06. Visit Us</span>
          </div>

          <h2 className="mt-3 inline-block pb-1 bg-gradient-to-r from-[#2b1d0e] via-[#7c530e] to-[#9a6b16] bg-clip-text font-serif-editorial text-[clamp(2.25rem,4.5vw,3.35rem)] leading-[1.08] font-bold text-transparent dark:from-[#f8edd2] dark:via-[#e8c77c] dark:to-[#cfa24a]">
            Find Backyard Grill
          </h2>

          <div className="mt-4 h-px w-16 bg-[#9a6b16] dark:bg-[#cfa24a]" aria-hidden="true" />
        </div>

        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="flex flex-col justify-between rounded-2xl border border-[#9a6b16]/25 bg-white p-4 min-[390px]:p-5 shadow-[0_18px_48px_rgba(43,29,14,0.08)] sm:p-8 lg:col-span-5 dark:border-[#cfa24a]/30 dark:bg-gradient-to-b dark:from-[#17120e] dark:to-[#0f0c09] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold tracking-[0.24em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                  Lucban, Quezon
                </span>
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() =>
                    handleCopy(
                      'address',
                      'Astoria Heights Subdivision, Brgy. Abang, Lucban, Quezon, Philippines, 4328',
                    )
                  }
                  isSuccess={copiedField === 'address'}
                  successText="Copied"
                  leftIcon={<Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Copy address
                </Button>
              </div>

              <h3 className="mt-4 font-serif-editorial text-2xl leading-tight font-bold text-stone-900 sm:text-3xl dark:text-[#f6ecd6]">
                Astoria Heights Subdivision
              </h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-stone-600 dark:text-[#c7baa3]">
                Brgy. Abang, Lucban, Quezon,
                <br />
                Philippines, <span className="tabular-nums">4328</span>
              </p>

              <div className="mt-6 flex items-center gap-3 border-t border-stone-200 pt-5 text-xs font-bold text-stone-800 sm:text-[13px] dark:border-white/[0.08] dark:text-[#f5ebd6]">
                <Clock className="h-4 w-4 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                <span className="tabular-nums">{HOURS_SUMMARY}</span>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <ButtonLink
                  href="https://www.google.com/maps/search/?api=1&query=Astoria+Heights+Subdivision+Brgy+Abang+Lucban+Quezon+Philippines"
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="primary"
                  size="md"
                  fullWidth
                  leftIcon={<MapPin className="h-4 w-4" aria-hidden="true" />}
                  rightIcon={<ExternalLink className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />}
                >
                  Google Maps
                </ButtonLink>

                <ButtonLink
                  href="https://waze.com/ul?q=Astoria+Heights+Subdivision+Brgy+Abang+Lucban+Quezon&navigate=yes"
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="secondary"
                  size="md"
                  fullWidth
                  leftIcon={<Navigation className="h-4 w-4 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />}
                  rightIcon={<ExternalLink className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />}
                >
                  Open in Waze
                </ButtonLink>
              </div>

              <ButtonLink
                href="tel:+639207975069"
                variant="outline"
                size="md"
                fullWidth
                leftIcon={<Phone className="h-4 w-4 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />}
              >
                Call for Reservations
              </ButtonLink>
            </div>
          </div>

          <div className="flex flex-col justify-center lg:col-span-7">
            <dl className="divide-y divide-stone-200 border-y border-stone-200 dark:divide-white/[0.08] dark:border-white/[0.08]">
              <div className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-[176px_minmax(0,1fr)] sm:items-baseline sm:gap-6">
                <dt className="flex items-center gap-2.5 text-[11px] font-semibold tracking-[0.24em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Address</span>
                </dt>
                <dd className="text-[15px] leading-relaxed font-medium text-stone-800 sm:text-base dark:text-[#f5ebd6]">
                  Astoria Heights Subdivision, Brgy. Abang,
                  <br />
                  Lucban, Quezon, Philippines, <span className="tabular-nums">4328</span>
                </dd>
              </div>

              <div className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-[176px_minmax(0,1fr)] sm:items-baseline sm:gap-6">
                <dt className="flex items-center gap-2.5 text-[11px] font-semibold tracking-[0.24em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                  <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Directions</span>
                </dt>
                <dd className="text-sm leading-relaxed text-stone-600 dark:text-[#c7baa3]">
                  Located inside Astoria Heights Subdivision in Brgy. Abang along the Lucban–Tayabas route—a quick drive or tricycle ride from Lucban Town Proper and Kamay ni Hesus.
                </dd>
              </div>

              <div className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-[176px_minmax(0,1fr)] sm:items-baseline sm:gap-6">
                <dt className="flex items-center gap-2.5 text-[11px] font-semibold tracking-[0.24em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                  <UtensilsCrossed className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Services</span>
                </dt>
                <dd className="text-[15px] leading-relaxed font-medium text-stone-800 sm:text-base dark:text-[#f5ebd6]">
                  Dine-in · In-store pickup · Event catering
                </dd>
              </div>

              <div className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-[176px_minmax(0,1fr)] sm:items-center sm:gap-6">
                <dt className="flex items-center gap-2.5 text-[11px] font-semibold tracking-[0.24em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                  <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Call or Text</span>
                </dt>
                <dd className="flex flex-wrap items-center gap-3">
                  <a
                    href="tel:+639207975069"
                    className="border-b border-[#9a6b16]/60 pb-0.5 text-base font-semibold tracking-wide text-stone-900 tabular-nums transition-colors hover:border-[#7c530e] hover:text-[#7c530e] sm:text-lg dark:border-[#cfa24a]/70 dark:text-[#f5ebd6] dark:hover:border-[#e2bd72] dark:hover:text-[#e2bd72]"
                  >
                    0920 797 5069
                  </a>
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => handleCopy('phone', '0920 797 5069')}
                    aria-label="Copy phone number"
                    isSuccess={copiedField === 'phone'}
                    successText="Copied"
                    leftIcon={<Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Copy
                  </Button>
                </dd>
              </div>

              <div className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-[176px_minmax(0,1fr)] sm:items-baseline sm:gap-6">
                <dt className="flex items-center gap-2.5 text-[11px] font-semibold tracking-[0.24em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                  <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Email</span>
                </dt>
                <dd className="min-w-0 text-[15px] font-medium break-all text-stone-900 sm:text-base dark:text-[#f5ebd6]">
                  <a
                    href="mailto:ourbackyardgrill@yahoo.com"
                    className="border-b border-[#9a6b16]/60 pb-0.5 transition-colors hover:border-[#7c530e] hover:text-[#7c530e] dark:border-[#cfa24a]/70 dark:hover:border-[#e2bd72] dark:hover:text-[#e2bd72]"
                  >
                    ourbackyardgrill@yahoo.com
                  </a>
                </dd>
              </div>

              <div className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-[176px_minmax(0,1fr)] sm:items-baseline sm:gap-6">
                <dt className="flex items-center gap-2.5 text-[11px] font-semibold tracking-[0.24em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                  <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Socials</span>
                </dt>
                <dd className="min-w-0 text-[15px] font-medium text-stone-900 sm:text-base dark:text-[#f5ebd6]">
                  <a
                    href="https://www.facebook.com/share/1CfxurV2GG/?mibextid=wwXIfr"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex max-w-full flex-wrap items-center gap-2 border-b border-[#9a6b16]/60 pb-0.5 transition-colors hover:border-[#7c530e] hover:text-[#7c530e] dark:border-[#cfa24a]/70 dark:hover:border-[#e2bd72] dark:hover:text-[#e2bd72]"
                  >
                    <span>Facebook · Backyard Grill Lucban</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <footer className="mt-10 border-t border-stone-200 pt-10 pb-12 dark:border-white/[0.08]">
        <div className="site-container">
          <div className="text-center">
            <img
              src="/images/logo.png"
              alt="Backyard Grill"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="mx-auto h-20 w-auto object-contain drop-shadow-[0_1px_2px_rgba(26,18,9,0.28)] dark:drop-shadow-none"
            />

            <div className="mt-3 flex items-center justify-center gap-3 text-xs font-medium tracking-[0.28em] text-[#8a5d10] uppercase min-[375px]:gap-3.5 min-[375px]:tracking-[0.45em] dark:text-[#cfa24a]">
              <span className="h-px w-7 bg-[#8a5d10]/70 dark:bg-[#cfa24a]/70" aria-hidden="true" />
              <span>ESTD 2016</span>
              <span className="h-px w-7 bg-[#8a5d10]/70 dark:bg-[#cfa24a]/70" aria-hidden="true" />
            </div>

            <p className="mt-4 font-serif-editorial text-lg text-[#7c530e] italic dark:text-[#e2bd72]">
              Lucban, Quezon · From the Backyard Grill menu
            </p>
          </div>
        </div>
      </footer>
    </>
  );
});
