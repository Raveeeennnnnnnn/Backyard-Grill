import {memo, useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type TouchEvent} from 'react';
import {
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Flame,
  MapPin,
  Maximize2,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  CATERING_BROCHURE_PDF,
  CATERING_CONTACT,
  CATERING_PACKAGES,
  CATERING_SETUP_PHOTOS,
  buildDefaultMenuSelections,
  formatPesoCatering,
  isStationCustomizable,
  isStationPickTwo,
  toggleStationMenuItem,
  type CateringPackageId,
  type CateringStation,
} from '../data/catering';
import {CateringBookingPanel} from './CateringBookingPanel';
import {Button, ButtonLink, IconButton, getSelectionButtonClass} from './ui/Button';

interface CateringSectionProps {
  onCateringBooked?: (title: string, description: string) => void;
}

function StationList({
  stations,
  menuSelections,
  onToggleItem,
}: {
  stations: CateringStation[];
  menuSelections?: Record<string, string>;
  onToggleItem?: (stationTitle: string, item: string, pickTwo: boolean) => void;
}) {
  return (
    <div className="divide-y divide-stone-200 border-y border-stone-200 dark:divide-white/[0.08] dark:border-white/[0.08]">
      {stations.map((station) => {
        const customizable = Boolean(onToggleItem && isStationCustomizable(station));
        const pickTwo = isStationPickTwo(station);
        const selectedSet = new Set(
          (menuSelections?.[station.title] ?? '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        );

        return (
          <div
            key={station.title}
            className="grid grid-cols-1 gap-2.5 py-4 sm:grid-cols-[224px_minmax(0,1fr)] sm:items-start sm:gap-8"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 sm:block sm:pt-0.5">
              <h4 className="font-display text-[11.5px] leading-snug font-bold tracking-[0.16em] text-[#8a5d10] uppercase sm:text-xs dark:text-[#e8c77c]">
                {station.title}
              </h4>
              {station.selectionRule && (
                <p className="font-serif-editorial text-[14px] leading-snug font-semibold text-[#7c530e]/85 italic min-[375px]:whitespace-nowrap sm:mt-1 sm:text-[14.5px] dark:text-[#cbb68e]">
                  {customizable && pickTwo
                    ? `${station.selectionRule} · ${selectedSet.size}/2 picked`
                    : station.selectionRule}
                </p>
              )}
            </div>

            <div className="min-w-0">
              <ul
                className={`grid grid-cols-1 ${
                  customizable ? 'gap-2 sm:grid-cols-2 sm:gap-x-3' : 'gap-y-2 sm:grid-cols-2 sm:gap-x-8'
                } text-stone-900 dark:text-[#fbf0d4]`}
              >
                {station.items.map((item) => {
                  if (customizable && onToggleItem) {
                    const isSelected = selectedSet.has(item);
                    return (
                      <li key={item}>
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => onToggleItem(station.title, item, pickTwo)}
                          className={`flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-left font-serif-editorial text-[18px] leading-snug tracking-[0.005em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a6b16] sm:text-[19px] dark:focus-visible:outline-[#cfa24a] ${
                            isSelected
                              ? 'border-[#9a6b16] bg-[#9a6b16]/10 font-bold text-[#7c530e] dark:border-[#cfa24a] dark:bg-[#cfa24a]/16 dark:text-[#fbf0d4]'
                              : 'border-stone-200/80 bg-[#faf7f2]/60 font-semibold text-stone-700 hover:border-[#9a6b16]/45 hover:bg-[#faf7f2] dark:border-white/[0.08] dark:bg-white/[0.02] dark:text-[#d8cbb2] dark:hover:border-[#cfa24a]/45 dark:hover:bg-white/[0.05]'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`flex h-4 w-4 shrink-0 items-center justify-center border transition-colors ${
                              pickTwo ? 'rounded-[4px]' : 'rounded-full'
                            } ${
                              isSelected
                                ? 'border-[#9a6b16] bg-[#9a6b16] text-white dark:border-[#cfa24a] dark:bg-[#cfa24a] dark:text-[#171109]'
                                : 'border-stone-300 bg-white dark:border-white/25 dark:bg-transparent'
                            }`}
                          >
                            {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                          </span>
                          <span className="min-w-0">{item}</span>
                        </button>
                      </li>
                    );
                  }

                  return (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 font-serif-editorial text-[19px] leading-[1.28] font-semibold tracking-[0.005em] sm:text-[20.5px]"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rotate-45 rounded-[1px] bg-[#9a6b16]/85 dark:bg-[#cfa24a]"
                      />
                      <span className="min-w-0">{item}</span>
                    </li>
                  );
                })}
              </ul>

              {station.accompaniment && (
                <p
                  className={`mt-2.5 font-serif-editorial text-[15px] leading-relaxed italic text-stone-600 sm:text-[15.5px] dark:text-[#c7baa3] ${
                    customizable ? 'pl-1' : 'pl-4'
                  }`}
                >
                  {station.accompaniment}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export const CateringSection = memo(function CateringSection({
  onCateringBooked,
}: CateringSectionProps) {
  const [selectedPackageId, setSelectedPackageId] = useState<CateringPackageId>('select');
  const [selectedPax, setSelectedPax] = useState<number>(35);
  const [selectedBreakfastSpread, setSelectedBreakfastSpread] = useState<
    'sunrise-feast' | 'morning-table'
  >('sunrise-feast');
  const [menuSelections, setMenuSelections] = useState<Record<string, string>>(() =>
    buildDefaultMenuSelections(
      CATERING_PACKAGES.find((pkg) => pkg.id === 'select') ?? CATERING_PACKAGES[0],
    ),
  );
  const [showAllInclusions, setShowAllInclusions] = useState(false);
  const [bookingSyncNonce, setBookingSyncNonce] = useState(0);
  const galleryTrackRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    isDown: boolean;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({
    isDown: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });
  const [isDraggingGallery, setIsDraggingGallery] = useState(false);
  const [galleryScrollState, setGalleryScrollState] = useState({
    canPrev: false,
    canNext: true,
    activeIndex: 0,
    progress: 0,
  });

  const updateGalleryScrollState = useCallback(() => {
    const el = galleryTrackRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const canPrev = el.scrollLeft > 4;
    const canNext = el.scrollLeft < maxScroll - 4;
    const progress = maxScroll > 0 ? Math.min(1, Math.max(0, el.scrollLeft / maxScroll)) : 0;

    const figures = Array.from(el.querySelectorAll<HTMLElement>('figure'));
    let activeIndex = 0;
    if (figures.length > 0) {
      if (!canNext && maxScroll > 4) {
        activeIndex = figures.length - 1;
      } else {
        const padLeft = parseFloat(window.getComputedStyle(el).paddingLeft) || 0;
        let closestDist = Infinity;
        figures.forEach((fig, idx) => {
          const dist = Math.abs(fig.offsetLeft - padLeft - el.scrollLeft);
          if (dist < closestDist) {
            closestDist = dist;
            activeIndex = idx;
          }
        });
      }
    }

    setGalleryScrollState((prev) =>
      prev.canPrev === canPrev &&
      prev.canNext === canNext &&
      prev.activeIndex === activeIndex &&
      Math.abs(prev.progress - progress) < 0.01
        ? prev
        : {canPrev, canNext, activeIndex, progress},
    );
  }, []);

  useEffect(() => {
    updateGalleryScrollState();
    window.addEventListener('resize', updateGalleryScrollState, {passive: true});
    return () => window.removeEventListener('resize', updateGalleryScrollState);
  }, [updateGalleryScrollState]);

  const scrollGalleryBy = useCallback((direction: -1 | 1) => {
    const el = galleryTrackRef.current;
    if (!el) return;
    const firstFigure = el.querySelector<HTMLElement>('figure');
    const cardWidth = firstFigure ? firstFigure.offsetWidth + 16 : 280;
    const step =
      el.clientWidth < 640
        ? cardWidth
        : Math.max(cardWidth, Math.round(el.clientWidth * 0.72));
    el.scrollBy({left: direction * step, behavior: 'smooth'});
  }, []);

  const handleGalleryMouseDown = useCallback((e: MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const el = galleryTrackRef.current;
    if (!el) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
    setIsDraggingGallery(true);
  }, []);

  const handleGalleryMouseMove = useCallback((e: MouseEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.isDown) return;
    const el = galleryTrackRef.current;
    if (!el) return;
    const delta = e.clientX - drag.startX;
    if (Math.abs(delta) > 3) {
      drag.moved = true;
    }
    el.scrollLeft = drag.startScrollLeft - delta;
  }, []);

  const endGalleryMouseDrag = useCallback(() => {
    if (!dragStateRef.current.isDown) return;
    dragStateRef.current.isDown = false;
    setIsDraggingGallery(false);
    updateGalleryScrollState();
  }, [updateGalleryScrollState]);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const lightboxTouchStartX = useRef<number | null>(null);

  const openPhotoLightbox = useCallback((index: number) => {
    if (dragStateRef.current.moved) {
      dragStateRef.current.moved = false;
      return;
    }
    setLightboxIndex(index);
  }, []);

  const stepLightbox = useCallback((direction: -1 | 1) => {
    setLightboxIndex((prev) => {
      if (prev === null) return null;
      const total = CATERING_SETUP_PHOTOS.length;
      return (prev + direction + total) % total;
    });
  }, []);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setLightboxIndex(null);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepLightbox(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepLightbox(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [lightboxIndex, stepLightbox]);

  const handleLightboxTouchStart = useCallback((e: TouchEvent<HTMLDivElement>) => {
    lightboxTouchStartX.current = e.touches[0]?.clientX ?? null;
  }, []);

  const handleLightboxTouchEnd = useCallback(
    (e: TouchEvent<HTMLDivElement>) => {
      if (lightboxTouchStartX.current === null) return;
      const endX = e.changedTouches[0]?.clientX;
      if (typeof endX !== 'number') return;
      const dx = endX - lightboxTouchStartX.current;
      lightboxTouchStartX.current = null;
      if (Math.abs(dx) > 40) {
        stepLightbox(dx < 0 ? 1 : -1);
      }
    },
    [stepLightbox],
  );

  const activeLightboxPhoto =
    lightboxIndex !== null ? CATERING_SETUP_PHOTOS[lightboxIndex] ?? null : null;

  const activePackage = useMemo(
    () => CATERING_PACKAGES.find((pkg) => pkg.id === selectedPackageId) ?? CATERING_PACKAGES[0],
    [selectedPackageId],
  );

  useEffect(() => {
    const tierExists = activePackage.tiers.some((tier) => tier.pax === selectedPax);
    if (!tierExists) {
      setSelectedPax(activePackage.tiers[0]?.pax ?? 35);
    }
  }, [activePackage, selectedPax]);

  useEffect(() => {
    setMenuSelections(buildDefaultMenuSelections(activePackage));
    setShowAllInclusions(false);
  }, [activePackage]);

  const handleToggleStationItem = useCallback(
    (stationTitle: string, item: string, pickTwo: boolean) => {
      setMenuSelections((prev) =>
        toggleStationMenuItem(prev, stationTitle, item, pickTwo),
      );
    },
    [],
  );

  const activeTier = useMemo(
    () =>
      activePackage.tiers.find((tier) => tier.pax === selectedPax) ?? activePackage.tiers[0],
    [activePackage, selectedPax],
  );

  const perHeadAmount = activeTier ? Math.round(activeTier.totalPrice / activeTier.pax) : 0;

  const activeSpreadMeta = useMemo(() => {
    if (!activePackage.breakfastSpreads) return null;
    return (
      activePackage.breakfastSpreads.find((s) => s.id === selectedBreakfastSpread) ??
      activePackage.breakfastSpreads[0]
    );
  }, [activePackage, selectedBreakfastSpread]);

  const effectivePackageLabel = activeSpreadMeta
    ? `${activeSpreadMeta.code} (${activeSpreadMeta.name})`
    : `${activePackage.name} (${activePackage.code})`;

  const handleJumpToCateringBooking = () => {
    setBookingSyncNonce((n) => n + 1);
    const target = document.getElementById('catering-reserve');
    if (target) {
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 78);
      window.scrollTo({top, behavior: 'smooth'});
    }
  };

  const visibleInclusions = showAllInclusions
    ? activePackage.inclusions
    : activePackage.inclusions.slice(0, 4);

  return (
    <section
      id="catering"
      className="scroll-mt-20 border-t border-stone-200 bg-[#f6f1e7] dark:border-white/[0.06] dark:bg-[#0d0a08]"
    >
      <div className="site-container py-14 sm:py-16 lg:py-20">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-3 text-xs font-semibold tracking-[0.26em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
              <span className="inline-block h-px w-7 bg-[#8a5d10] dark:bg-[#cfa24a]" aria-hidden="true" />
              <span>05. Catering &amp; Events</span>
            </div>

            <h2 className="mt-3 inline-block pb-1 bg-gradient-to-r from-[#2b1d0e] via-[#7c530e] to-[#9a6b16] bg-clip-text font-serif-editorial text-[clamp(2.25rem,4.5vw,3.35rem)] leading-[1.08] font-bold text-transparent dark:from-[#f8edd2] dark:via-[#e8c77c] dark:to-[#cfa24a]">
              Catering packages
            </h2>

            <div className="mt-4 h-px w-16 bg-[#9a6b16] dark:bg-[#cfa24a]" aria-hidden="true" />

            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-stone-600 dark:text-[#b5aa9c]">
              Full-service buffet spreads, live chef-led flame-grilling, and morning breakfast tables for
              <span className="font-semibold text-stone-800 tabular-nums dark:text-[#efe7d8]"> 25 to 100 guests</span>
              — styled and served fresh across Lucban, Quezon and nearby venues.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-end">
            <Button
              variant="primary"
              size="sm"
              onClick={handleJumpToCateringBooking}
              leftIcon={<CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Reserve Catering
            </Button>

            <ButtonLink
              href={CATERING_BROCHURE_PDF}
              target="_blank"
              rel="noopener noreferrer"
              variant="outline"
              size="sm"
              rightIcon={<ExternalLink className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />}
            >
              PDF Brochure
            </ButtonLink>
          </div>
        </div>

        {/* Simple 3-step guide */}
        <ol className="mt-7 grid grid-cols-1 gap-2.5 rounded-xl border border-[#9a6b16]/20 bg-white/75 px-4 py-3 text-xs sm:grid-cols-3 sm:gap-6 dark:border-[#cfa24a]/20 dark:bg-white/[0.03]">
          <li className="flex items-center gap-2.5 text-stone-700 dark:text-[#d2c4aa]">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#9a6b16]/15 text-[11px] font-bold text-[#7c530e] tabular-nums dark:bg-[#cfa24a]/20 dark:text-[#e8c77c]">
              1
            </span>
            <span>
              <strong className="font-semibold text-stone-900 dark:text-[#f8edd2]">Pick package &amp; PAX</strong>{' '}
              to see instant rates
            </span>
          </li>
          <li className="flex items-center gap-2.5 text-stone-700 dark:text-[#d2c4aa]">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#9a6b16]/15 text-[11px] font-bold text-[#7c530e] tabular-nums dark:bg-[#cfa24a]/20 dark:text-[#e8c77c]">
              2
            </span>
            <span>
              <strong className="font-semibold text-stone-900 dark:text-[#f8edd2]">Customize your menu</strong>{' '}
              — tap your preferred Choice of dishes per station
            </span>
          </li>
          <li className="flex items-center gap-2.5 text-stone-700 dark:text-[#d2c4aa]">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#9a6b16]/15 text-[11px] font-bold text-[#7c530e] tabular-nums dark:bg-[#cfa24a]/20 dark:text-[#e8c77c]">
              3
            </span>
            <span>
              <strong className="font-semibold text-stone-900 dark:text-[#f8edd2]">Reserve online</strong>{' '}
              with no upfront payment
            </span>
          </li>
        </ol>

        {/* Real event setup gallery — horizontal side-scroll carousel */}
        <div className="mt-8">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <p className="font-display text-[11px] font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                  Event Setup Gallery
                </p>
                <span
                  aria-live="polite"
                  className="text-[11px] font-semibold tracking-[0.08em] text-[#8a5d10]/80 tabular-nums dark:text-[#e2bd72]/80"
                >
                  {String(galleryScrollState.activeIndex + 1).padStart(2, '0')} /{' '}
                  {String(CATERING_SETUP_PHOTOS.length).padStart(2, '0')}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-stone-500 dark:text-[#a1968a]">
                Swipe, drag, or tap a photo to enlarge
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <IconButton
                variant="outline"
                size="sm"
                roundedFull
                onClick={() => scrollGalleryBy(-1)}
                disabled={!galleryScrollState.canPrev}
                aria-label="Scroll setup gallery left"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </IconButton>
              <IconButton
                variant="outline"
                size="sm"
                roundedFull
                onClick={() => scrollGalleryBy(1)}
                disabled={!galleryScrollState.canNext}
                aria-label="Scroll setup gallery right"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </div>
          </div>

          <div className="group/gallery relative mt-3.5">
            {/* Soft horizontal edge fades on wider screens when more cards lie off-screen */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-12 bg-gradient-to-r from-[#f6f1e7] via-[#f6f1e7]/80 to-transparent transition-opacity duration-300 sm:block dark:from-[#0d0a08] dark:via-[#0d0a08]/85 ${
                galleryScrollState.canPrev ? 'opacity-100' : 'opacity-0'
              }`}
            />
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-12 bg-gradient-to-l from-[#f6f1e7] via-[#f6f1e7]/80 to-transparent transition-opacity duration-300 sm:block dark:from-[#0d0a08] dark:via-[#0d0a08]/85 ${
                galleryScrollState.canNext ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Floating desktop edge scroll arrows */}
            <IconButton
              variant="secondary"
              size="md"
              roundedFull
              onClick={() => scrollGalleryBy(-1)}
              disabled={!galleryScrollState.canPrev}
              aria-label="Scroll setup gallery previous"
              className={`absolute top-[42%] left-2.5 z-20 hidden -translate-y-1/2 border-[#9a6b16]/35 bg-white/90 shadow-lg backdrop-blur-sm transition-opacity duration-200 md:inline-flex dark:border-[#cfa24a]/40 dark:bg-[#17120e]/90 ${
                galleryScrollState.canPrev
                  ? 'opacity-0 group-hover/gallery:opacity-100 focus-visible:opacity-100'
                  : 'pointer-events-none !opacity-0'
              }`}
            >
              <ChevronLeft className="h-4 w-4 text-[#7c530e] dark:text-[#e8c77c]" aria-hidden="true" />
            </IconButton>
            <IconButton
              variant="secondary"
              size="md"
              roundedFull
              onClick={() => scrollGalleryBy(1)}
              disabled={!galleryScrollState.canNext}
              aria-label="Scroll setup gallery next"
              className={`absolute top-[42%] right-2.5 z-20 hidden -translate-y-1/2 border-[#9a6b16]/35 bg-white/90 shadow-lg backdrop-blur-sm transition-opacity duration-200 md:inline-flex dark:border-[#cfa24a]/40 dark:bg-[#17120e]/90 ${
                galleryScrollState.canNext
                  ? 'opacity-0 group-hover/gallery:opacity-100 focus-visible:opacity-100'
                  : 'pointer-events-none !opacity-0'
              }`}
            >
              <ChevronRight className="h-4 w-4 text-[#7c530e] dark:text-[#e8c77c]" aria-hidden="true" />
            </IconButton>

            <div
              ref={galleryTrackRef}
              onScroll={updateGalleryScrollState}
              onMouseDown={handleGalleryMouseDown}
              onMouseMove={handleGalleryMouseMove}
              onMouseUp={endGalleryMouseDrag}
              onMouseLeave={endGalleryMouseDrag}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  scrollGalleryBy(-1);
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  scrollGalleryBy(1);
                }
              }}
              tabIndex={0}
              role="region"
              aria-roledescription="carousel"
              aria-label="Catering event setup photos"
              className={`no-scrollbar -mx-[clamp(0.875rem,3.2vw,2rem)] flex items-stretch gap-3.5 overflow-x-auto overscroll-x-contain scroll-pl-[clamp(0.875rem,3.2vw,2rem)] px-[clamp(0.875rem,3.2vw,2rem)] pt-1.5 pb-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9a6b16] sm:mx-0 sm:gap-4 sm:scroll-pl-0 sm:px-0 lg:gap-5 dark:focus-visible:outline-[#cfa24a] ${
                isDraggingGallery
                  ? 'cursor-grabbing select-none snap-none scroll-auto'
                  : 'cursor-grab snap-x snap-mandatory scroll-smooth'
              }`}
            >
              {CATERING_SETUP_PHOTOS.map((photo, index) => {
                const isCardActive = index === galleryScrollState.activeIndex;
                return (
                  <figure
                    key={photo.src}
                    className={`group flex w-[264px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border bg-white transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-[#9a6b16]/50 hover:shadow-md min-[375px]:w-[292px] sm:w-[324px] lg:w-[348px] dark:bg-[#140f0b] dark:hover:border-[#cfa24a]/55 ${
                      isCardActive
                        ? 'border-[#9a6b16]/45 shadow-[0_8px_24px_-12px_rgba(124,83,14,0.28)] dark:border-[#cfa24a]/50 dark:shadow-[0_12px_28px_-12px_rgba(0,0,0,0.75)]'
                        : 'border-[#9a6b16]/20 shadow-sm dark:border-[#cfa24a]/22'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openPhotoLightbox(index)}
                      aria-label={`Enlarge photo ${index + 1}: ${photo.caption}`}
                      className="flex flex-1 w-full cursor-pointer flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#9a6b16] dark:focus-visible:outline-[#cfa24a]"
                    >
                      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-stone-200 dark:bg-stone-900">
                        <img
                          src={photo.src}
                          alt={photo.alt}
                          loading={index < 2 ? 'eager' : 'lazy'}
                          decoding="async"
                          draggable={false}
                          referrerPolicy="no-referrer"
                          className={`h-full w-full object-cover ${
                            photo.objectPosition ?? 'object-center'
                          } transition-transform duration-500 group-hover:scale-[1.03]`}
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-[#f8edd2] opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100"
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                        </span>
                      </div>
                      <figcaption className="flex h-[64px] w-full shrink-0 items-center gap-2.5 border-t border-stone-100 px-4 py-2.5 text-xs leading-[1.4] font-medium text-stone-600 dark:border-white/[0.06] dark:text-[#c7baa3]">
                        <span className="shrink-0 font-display text-[10px] font-semibold tracking-[0.14em] text-[#8a5d10]/85 tabular-nums dark:text-[#cfa24a]/85">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="line-clamp-2 min-w-0">{photo.caption}</span>
                      </figcaption>
                    </button>
                  </figure>
                );
              })}
            </div>
          </div>

          {/* Smooth scroll progress rail */}
          <div className="mt-2.5 flex justify-center">
            <div
              aria-hidden="true"
              className="h-[3px] w-36 overflow-hidden rounded-full bg-[#9a6b16]/15 sm:w-44 dark:bg-[#cfa24a]/15"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#9a6b16] to-[#c79332] transition-[width] duration-150 dark:from-[#cfa24a] dark:to-[#f0cf7d]"
                style={{
                  width: `${Math.max(16, Math.round(galleryScrollState.progress * 100))}%`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Package selector tabs */}
        <div
          role="tablist"
          aria-label="Catering package tiers"
          className="mt-8 grid grid-cols-1 items-stretch gap-3 min-[375px]:grid-cols-2 lg:grid-cols-4 lg:gap-3.5"
        >
          {CATERING_PACKAGES.map((pkg) => {
            const isActive = pkg.id === activePackage.id;
            const startingPrice = pkg.tiers[0]?.totalPrice ?? 0;
            const minPax = pkg.tiers[0]?.pax ?? 25;
            return (
              <button
                key={pkg.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedPackageId(pkg.id)}
                className={`${getSelectionButtonClass({active: isActive})} h-full w-full !flex-col !items-start !justify-between gap-3 !px-3.5 !py-3.5 text-left sm:!px-4 sm:!py-4`}
              >
                <div className="w-full space-y-1">
                  <span className="block text-[10px] leading-none font-semibold tracking-[0.14em] whitespace-nowrap text-[#8a5d10] uppercase sm:text-[10.5px] sm:tracking-[0.18em] dark:text-[#cfa24a]">
                    {pkg.id === 'breakfast' ? 'Morning Buffet' : pkg.name}
                  </span>
                  <span className="block font-serif-editorial text-[16px] leading-tight font-bold tracking-[-0.01em] text-stone-900 sm:text-[18px] dark:text-[#f8edd2]">
                    {pkg.id === 'breakfast' ? 'Breakfast A & B' : pkg.code}
                  </span>
                </div>

                <div className="flex w-full items-baseline justify-between gap-2 border-t border-stone-200/80 pt-2.5 text-[11.5px] leading-none tabular-nums sm:text-xs dark:border-white/[0.08]">
                  <span className="font-semibold whitespace-nowrap text-stone-700 dark:text-[#e2d4b7]">
                    From ₱{startingPrice.toLocaleString('en-PH')}
                  </span>
                  <span className="font-semibold tracking-[0.06em] whitespace-nowrap text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                    {minPax} PAX
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active package details card */}
        <div className="mt-6 rounded-2xl border border-[#9a6b16]/25 bg-white p-4 min-[390px]:p-5 shadow-[0_18px_48px_rgba(43,29,14,0.08)] sm:p-8 dark:border-[#cfa24a]/30 dark:bg-gradient-to-b dark:from-[#17120e] dark:to-[#0f0c09] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
          {/* Package header & interactive guest count selector */}
          <div className="border-b border-stone-200 pb-6 dark:border-white/[0.08]">
            <div>
              <div className="flex items-center gap-2.5 text-[11px] font-semibold tracking-[0.2em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                <span className="inline-block h-px w-5 bg-[#8a5d10]/70 dark:bg-[#cfa24a]/70" aria-hidden="true" />
                <span>{activePackage.code}</span>
              </div>

              <h3 className="mt-2 font-serif-editorial text-2xl leading-[1.14] font-bold text-stone-900 sm:text-3xl dark:text-[#f8edd2]">
                {activePackage.name}
              </h3>

              {activePackage.highlight && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#7c530e] dark:text-[#e8c77c]">
                  {activePackage.preferOutdoor ? (
                    <Flame className="h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                  )}
                  <span>{activePackage.highlight}</span>
                </p>
              )}

              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-stone-600 dark:text-[#b5aa9c]">
                {activePackage.tagline}
              </p>

              {/* Interactive guest count selector */}
              <div className="mt-5 border-t border-stone-200/80 pt-5 dark:border-white/[0.08]">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[11px] font-semibold tracking-[0.16em] whitespace-nowrap text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                    Guest Count
                  </span>
                  <span className="text-xs font-medium whitespace-nowrap text-stone-600 tabular-nums dark:text-[#b5aa9c]">
                    ₱{perHeadAmount.toLocaleString('en-PH')} / guest
                  </span>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Guest count tier"
                  className="mt-3 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap"
                >
                  {activePackage.tiers.map((tier, idx) => {
                    const isSelected = tier.pax === activeTier.pax;
                    const spansMobileRow =
                      activePackage.tiers.length % 2 === 1 && idx === activePackage.tiers.length - 1;
                    return (
                      <button
                        key={tier.pax}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => setSelectedPax(tier.pax)}
                        className={`${getSelectionButtonClass({active: isSelected})} !flex-col !items-center !justify-center !px-3.5 !py-2.5 text-center sm:min-w-[116px] ${
                          spansMobileRow ? 'col-span-2 sm:col-span-1' : ''
                        }`}
                      >
                        <span className="inline-flex items-center justify-center gap-1.5 text-[11px] leading-none font-semibold tracking-[0.12em] text-[#8a5d10] uppercase tabular-nums dark:text-[#cfa24a]">
                          <span>{tier.pax} PAX</span>
                          {isSelected && (
                            <Check className="h-3 w-3 shrink-0 text-[#8a5d10] dark:text-[#e8c77c]" strokeWidth={2.75} aria-hidden="true" />
                          )}
                        </span>
                        <span className="mt-1.5 text-[15px] leading-tight font-bold whitespace-nowrap text-stone-900 tabular-nums dark:text-[#f8edd2]">
                          ₱{tier.totalPrice.toLocaleString('en-PH')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Culinary stations / spreads */}
          <div className="mt-6">
            {activePackage.breakfastSpreads && activeSpreadMeta ? (
              <div>
                <div className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h3 className="font-serif-editorial text-[1.35rem] leading-tight font-bold text-stone-900 sm:text-2xl dark:text-[#f8edd2]">
                      Morning Buffet Menu
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-stone-600 tabular-nums dark:text-[#b5aa9c]">
                      Same ₱{activeTier.totalPrice.toLocaleString('en-PH')} rate for {activeTier.pax} PAX — select a spread below:
                    </p>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="Preferred breakfast package"
                    className="grid grid-cols-1 gap-2.5 min-[375px]:grid-cols-2 sm:flex sm:shrink-0"
                  >
                    {activePackage.breakfastSpreads.map((spread) => {
                      const isChosen = spread.id === selectedBreakfastSpread;
                      return (
                        <button
                          key={spread.id}
                          type="button"
                          role="radio"
                          aria-checked={isChosen}
                          onClick={() => setSelectedBreakfastSpread(spread.id)}
                          className={`${getSelectionButtonClass({active: isChosen, size: 'sm'})} !flex-col !items-start !px-3.5 !py-2 text-left sm:min-w-[148px]`}
                        >
                          <span className="block text-[10px] leading-none font-semibold tracking-[0.16em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                            {spread.id === 'sunrise-feast' ? 'Package A' : 'Package B'}
                          </span>
                          <span className="mt-1 block font-serif-editorial text-sm leading-tight font-bold text-stone-900 sm:text-[15px] dark:text-[#f8edd2]">
                            {spread.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4">
                  <div className="mb-4 rounded-xl border border-[#9a6b16]/20 bg-[#faf7f2]/80 px-4 py-3.5 sm:px-5 dark:border-[#cfa24a]/20 dark:bg-white/[0.025]">
                    <div className="font-display flex items-center gap-2 text-[10.5px] font-semibold tracking-[0.2em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                      <span className="inline-block h-px w-4 bg-[#8a5d10]/70 dark:bg-[#cfa24a]/70" aria-hidden="true" />
                      <span>{activeSpreadMeta.code}</span>
                    </div>
                    <h4 className="mt-1.5 font-serif-editorial text-2xl leading-tight font-bold text-stone-900 dark:text-[#f8edd2]">
                      {activeSpreadMeta.name}
                    </h4>
                    <p className="mt-1 font-serif-editorial text-[16px] leading-relaxed text-stone-600 italic dark:text-[#c7baa3]">
                      {activeSpreadMeta.tagline}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1.5 font-serif-editorial text-[14.5px] font-semibold text-[#8a5d10] italic dark:text-[#e2bd72]">
                      <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>All listed dishes below are included</span>
                    </p>
                  </div>
                  <StationList stations={activeSpreadMeta.stations} />
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-serif-editorial text-[1.45rem] leading-tight font-bold text-stone-900 sm:text-[1.65rem] dark:text-[#f8edd2]">
                    Buffet Stations &amp; Choice of Menu
                  </h3>
                  <span className="inline-flex items-center gap-1.5 font-serif-editorial text-[14.5px] font-semibold text-[#8a5d10] italic dark:text-[#e2bd72]">
                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Tap to select your preferred dishes per station</span>
                  </span>
                </div>
                <StationList
                  stations={activePackage.stations}
                  menuSelections={menuSelections}
                  onToggleItem={handleToggleStationItem}
                />
              </div>
            )}
          </div>

          {/* Package inclusions + Venue contact bar */}
          <div className="mt-8 border-t border-stone-200 pt-6 dark:border-white/[0.08]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                Package Inclusions ({activePackage.inclusions.length})
              </h3>
              <span className="font-serif-editorial text-[14px] text-stone-500 italic dark:text-[#a1968a]">
                Full dining equipment &amp; uniformed hospitality team
              </span>
            </div>

            <ul className="mt-4 grid grid-cols-1 gap-x-8 gap-y-2.5 sm:grid-cols-2">
              {visibleInclusions.map((inclusion) => (
                <li
                  key={inclusion}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-stone-700 dark:text-[#d2c4aa]"
                >
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]"
                    aria-hidden="true"
                  />
                  <span>{inclusion}</span>
                </li>
              ))}
            </ul>

            {activePackage.inclusions.length > 4 && (
              <div className="mt-3">
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setShowAllInclusions((prev) => !prev)}
                  rightIcon={
                    showAllInclusions ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )
                  }
                  className="!px-2 text-[#7c530e] dark:text-[#e2bd72]"
                >
                  {showAllInclusions
                    ? 'Show fewer inclusions'
                    : `Show all ${activePackage.inclusions.length} inclusions`}
                </Button>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-5 text-xs text-stone-600 dark:border-white/[0.08] dark:text-[#b5aa9c]">
              <p className="inline-flex items-center gap-2">
                <MapPin
                  className="h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]"
                  aria-hidden="true"
                />
                <span>{CATERING_CONTACT.address}</span>
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <a
                  href={CATERING_CONTACT.phoneHref}
                  className="font-semibold text-[#7c530e] tabular-nums underline-offset-4 hover:underline dark:text-[#e2bd72]"
                >
                  {CATERING_CONTACT.phoneDisplay}
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={`mailto:${CATERING_CONTACT.email}`}
                  className="font-medium break-all text-stone-700 underline-offset-4 hover:underline dark:text-[#d2c4aa]"
                >
                  {CATERING_CONTACT.email}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Selected configuration quote & action block — right above Dedicated Catering Booking */}
        <div className="mt-8 rounded-2xl border border-[#9a6b16]/30 bg-gradient-to-b from-[#fdfaf3] via-[#f8f1e4] to-[#f1e5cf] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_12px_28px_-14px_rgba(124,83,14,0.2)] sm:p-6 dark:border-[#cfa24a]/35 dark:bg-gradient-to-b dark:from-[#21180f] dark:via-[#16100a] dark:to-[#0f0b07] dark:shadow-[inset_0_1px_0_rgba(248,237,210,0.09),0_18px_36px_-16px_rgba(0,0,0,0.7)]">
          <div className="flex items-center justify-between gap-2 border-b border-[#9a6b16]/15 pb-3 text-[11px] font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:border-[#cfa24a]/15 dark:text-[#cfa24a]">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Selected Rate
            </span>
            <span className="font-bold text-[#7c530e] tabular-nums dark:text-[#f2d085]">
              {activeTier.pax} Guests
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-8">
            <div className="min-w-0">
              <p className="font-serif-editorial text-3xl leading-none font-bold tracking-tight text-[#7c530e] tabular-nums sm:text-[2.35rem] dark:text-[#f2d085]">
                {formatPesoCatering(activeTier.totalPrice)}
              </p>
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs md:justify-start md:gap-x-4">
                <span className="font-semibold text-stone-900 dark:text-[#f8edd2]">
                  {effectivePackageLabel}
                </span>
                <span className="font-medium text-stone-600 tabular-nums dark:text-[#b5aa9c]">
                  ≈ ₱{perHeadAmount.toLocaleString('en-PH')} / guest
                </span>
              </div>

              <ul className="mt-4 grid grid-cols-1 gap-x-4 gap-y-2 border-t border-[#9a6b16]/15 pt-3.5 text-xs text-stone-700 min-[390px]:grid-cols-2 lg:grid-cols-3 dark:border-[#cfa24a]/15 dark:text-[#d5c8b3]">
                <li className="flex items-center gap-1.5">
                  <Check
                    className="h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {activePackage.stations.some(isStationCustomizable)
                      ? 'Custom station choices'
                      : 'All listed dishes'}
                  </span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check
                    className="h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]"
                    aria-hidden="true"
                  />
                  <span className="truncate">Buffet &amp; warmers</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check
                    className="h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]"
                    aria-hidden="true"
                  />
                  <span className="truncate">Uniformed staff</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check
                    className="h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]"
                    aria-hidden="true"
                  />
                  <span className="truncate">Glassware &amp; cutlery</span>
                </li>
                {activePackage.id !== 'classic' && (
                  <li className="flex items-center gap-1.5 font-medium text-[#7c530e] min-[390px]:col-span-2 lg:col-span-2 dark:text-[#e8c77c]">
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]"
                      aria-hidden="true"
                    />
                    <span>Free transportation &amp; mobilization within Lucban</span>
                  </li>
                )}
              </ul>
            </div>

            <div className="border-t border-[#9a6b16]/15 pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-8 dark:border-[#cfa24a]/15">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={handleJumpToCateringBooking}
                leftIcon={<CalendarCheck className="h-4 w-4" aria-hidden="true" />}
                className="md:w-auto md:min-w-[240px]"
              >
                Reserve Catering · {activeTier.pax} PAX
              </Button>
            </div>
          </div>
        </div>

        <CateringBookingPanel
          selectedPackageId={selectedPackageId}
          selectedPax={selectedPax}
          selectedBreakfastSpread={selectedBreakfastSpread}
          syncNonce={bookingSyncNonce}
          menuSelections={menuSelections}
          onToggleStationItem={handleToggleStationItem}
          onBookingToast={onCateringBooked}
        />
      </div>

      {/* Full-view Event Setup Photo Lightbox */}
      {activeLightboxPhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="catering-lightbox-caption"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIndex(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-xs sm:p-6"
        >
          <div className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#cfa24a]/35 bg-[#140f0b] text-[#efe7d8] shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3 sm:px-5">
              <div className="flex min-w-0 items-center gap-2.5 text-xs">
                <span className="font-display font-semibold tracking-[0.18em] text-[#cfa24a] uppercase">
                  Event Setup Gallery
                </span>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                <span className="font-semibold text-[#f8edd2] tabular-nums">
                  {String(lightboxIndex + 1).padStart(2, '0')} /{' '}
                  {String(CATERING_SETUP_PHOTOS.length).padStart(2, '0')}
                </span>
              </div>

              <IconButton
                variant="secondary"
                size="sm"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close setup photo preview"
                className="h-8 w-8"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </div>

            <div
              onTouchStart={handleLightboxTouchStart}
              onTouchEnd={handleLightboxTouchEnd}
              className="relative flex h-[52dvh] w-full shrink-0 items-center justify-center bg-[#0b0806] p-3 sm:h-[60dvh] sm:p-5"
            >
              <IconButton
                variant="secondary"
                size="md"
                roundedFull
                onClick={() => stepLightbox(-1)}
                aria-label="Previous setup photo"
                className="absolute top-1/2 left-2.5 z-10 -translate-y-1/2 bg-[#17120e]/90 shadow-lg sm:left-4"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </IconButton>

              <img
                src={activeLightboxPhoto.src}
                alt={activeLightboxPhoto.alt}
                referrerPolicy="no-referrer"
                className="h-full w-full rounded-xl object-contain select-none"
              />

              <IconButton
                variant="secondary"
                size="md"
                roundedFull
                onClick={() => stepLightbox(1)}
                aria-label="Next setup photo"
                className="absolute top-1/2 right-2.5 z-10 -translate-y-1/2 bg-[#17120e]/90 shadow-lg sm:right-4"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </div>

            <div className="border-t border-white/[0.08] px-4 py-3.5 sm:px-5">
              <p
                id="catering-lightbox-caption"
                className="text-center text-sm leading-relaxed font-medium text-[#f8edd2]"
              >
                {activeLightboxPhoto.caption}
              </p>

              <div className="mt-2.5 flex items-center justify-center gap-1">
                {CATERING_SETUP_PHOTOS.map((photo, idx) => {
                  const isCurrent = idx === lightboxIndex;
                  return (
                    <button
                      key={photo.src}
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      aria-label={`View photo ${idx + 1}`}
                      aria-current={isCurrent ? 'true' : undefined}
                      className="flex min-h-[26px] cursor-pointer items-center justify-center px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#cfa24a]"
                    >
                      <span
                        className={`block h-1.5 rounded-full transition-all duration-300 ${
                          isCurrent
                            ? 'w-7 bg-[#cfa24a]'
                            : 'w-2 bg-[#cfa24a]/30 hover:bg-[#cfa24a]/60'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
});
