import {useCallback, useEffect, useRef, useState, type PointerEvent} from 'react';
import {MotionConfig, motion} from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  ShoppingBag,
  X,
} from 'lucide-react';
import type {DishOption, MenuItem} from '../data/menu';
import {VAT_EXCLUSIVE_NOTICE, formatPeso} from '../data/orders';
import {Button, IconButton, getSelectionButtonClass} from './ui/Button';
import {DishPosterImage, isFourFiveDishCategory} from './ui/DishPosterImage';

function getDishAltText(dish: MenuItem): string {
  if (dish.category === 'Frappe') return `${dish.name} Frappe`;
  if (dish.category === 'Smoothies') return `${dish.name} Smoothie`;
  if (dish.category === 'Tea' && !dish.name.endsWith('Tea')) return `${dish.name} Tea`;
  return dish.name;
}

interface DishDetailModalProps {
  dish: MenuItem | null;
  siblings?: MenuItem[];
  trayCount?: number;
  totalTrayCount?: number;
  canJumpToMenu?: boolean;
  onSelectDish?: (dish: MenuItem) => void;
  onJumpToDish?: (dish: MenuItem) => void;
  onOpenTray?: () => void;
  onClose: () => void;
  onConfirmAdd: (dish: MenuItem, option: DishOption, quantity: number) => void;
}

const SLIDE_DURATION_MS = 240;

export function DishDetailModal({
  dish,
  siblings = [],
  trayCount = 0,
  totalTrayCount = 0,
  canJumpToMenu = false,
  onSelectDish,
  onJumpToDish,
  onOpenTray,
  onClose,
  onConfirmAdd,
}: DishDetailModalProps) {
  const [selectedLabel, setSelectedLabel] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [trackOffsetPx, setTrackOffsetPx] = useState(0);
  const [isTrackAnimating, setIsTrackAnimating] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const settleTimerRef = useRef<number | null>(null);
  const pendingTargetRef = useRef<MenuItem | null>(null);

  const swipeRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    viewportWidth: number;
    axis: 'pending' | 'x' | 'y';
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startTime: 0,
    viewportWidth: 320,
    axis: 'pending',
  });

  const clearSettleTimer = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!dish) {
      clearSettleTimer();
      pendingTargetRef.current = null;
      setTrackOffsetPx(0);
      setIsTrackAnimating(false);
      return;
    }
    setSelectedLabel(dish.options[0]?.label ?? 'Regular');
    setQuantity(1);
  }, [dish, clearSettleTimer]);

  useEffect(() => {
    return () => {
      clearSettleTimer();
    };
  }, [clearSettleTimer]);

  useEffect(() => {
    if (!dish) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [dish]);

  const currentIdx = dish ? siblings.findIndex((item) => item.id === dish.id) : -1;
  const hasMultipleSiblings = siblings.length > 1 && currentIdx >= 0 && Boolean(onSelectDish);

  const prevDish = hasMultipleSiblings
    ? siblings[(currentIdx - 1 + siblings.length) % siblings.length]
    : null;
  const nextDish = hasMultipleSiblings
    ? siblings[(currentIdx + 1) % siblings.length]
    : null;

  const commitPendingSlideIfAny = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
      const pending = pendingTargetRef.current;
      pendingTargetRef.current = null;
      setIsTrackAnimating(false);
      setTrackOffsetPx(0);
      if (pending && onSelectDish) {
        onSelectDish(pending);
        return true;
      }
    }
    return false;
  }, [onSelectDish]);

  const animateToDirection = useCallback(
    (direction: 1 | -1, explicitTarget?: MenuItem | null) => {
      if (!hasMultipleSiblings || !onSelectDish) return;
      const targetDish = explicitTarget ?? (direction === 1 ? nextDish : prevDish);
      if (!targetDish) return;

      clearSettleTimer();
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion) {
        pendingTargetRef.current = null;
        setIsTrackAnimating(false);
        setTrackOffsetPx(0);
        onSelectDish(targetDish);
        return;
      }

      const width = viewportRef.current?.clientWidth || swipeRef.current.viewportWidth || 320;
      pendingTargetRef.current = targetDish;
      setIsTrackAnimating(true);
      setTrackOffsetPx(-direction * width);

      settleTimerRef.current = window.setTimeout(() => {
        settleTimerRef.current = null;
        const settledTarget = pendingTargetRef.current ?? targetDish;
        pendingTargetRef.current = null;
        setIsTrackAnimating(false);
        setTrackOffsetPx(0);
        onSelectDish(settledTarget);
      }, SLIDE_DURATION_MS);
    },
    [clearSettleTimer, hasMultipleSiblings, nextDish, onSelectDish, prevDish],
  );

  useEffect(() => {
    if (!dish || !hasMultipleSiblings) return;
    for (const candidate of [prevDish, nextDish]) {
      if (candidate?.image) {
        const img = new Image();
        img.src = candidate.image;
      }
    }
  }, [dish, hasMultipleSiblings, prevDish, nextDish]);

  const handlePhotoPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!hasMultipleSiblings) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as HTMLElement | null)?.closest('button')) return;

    // If user grabs while a slide animation is finishing, settle it cleanly first
    if (settleTimerRef.current !== null) {
      commitPendingSlideIfAny();
    }

    const width = viewportRef.current?.clientWidth || 320;
    swipeRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      viewportWidth: width,
      axis: 'pending',
    };
  };

  const handlePhotoPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const state = swipeRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    if (state.axis === 'pending') {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.05) {
        state.axis = 'x';
        setIsTrackAnimating(false);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors on synthetic events
        }
      } else {
        state.axis = 'y';
        state.active = false;
        return;
      }
    }

    if (state.axis === 'x') {
      const limit = state.viewportWidth;
      const clamped = Math.max(-limit, Math.min(limit, dx));
      setTrackOffsetPx(clamped);
    }
  };

  const finishPhotoSwipe = (e: PointerEvent<HTMLDivElement>) => {
    const state = swipeRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startX;
    const elapsed = Date.now() - state.startTime;
    const wasHorizontal = state.axis === 'x';
    const width = state.viewportWidth || viewportRef.current?.clientWidth || 320;

    state.active = false;
    state.axis = 'pending';

    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore pointer capture cleanup errors
    }

    if (!wasHorizontal) return;

    const distanceThreshold = Math.min(56, width * 0.18);
    const isFlick = Math.abs(dx) >= 22 && elapsed < 260;

    if (hasMultipleSiblings && (Math.abs(dx) >= distanceThreshold || isFlick)) {
      animateToDirection(dx < 0 ? 1 : -1);
    } else {
      setIsTrackAnimating(true);
      setTrackOffsetPx(0);
      clearSettleTimer();
      settleTimerRef.current = window.setTimeout(() => {
        settleTimerRef.current = null;
        setIsTrackAnimating(false);
      }, SLIDE_DURATION_MS);
    }
  };

  useEffect(() => {
    if (!dish) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      const target = event.target as HTMLElement | null;
      if (target?.closest('[role="radiogroup"]')) return;
      if (event.key === 'ArrowLeft') {
        if (settleTimerRef.current !== null) return;
        animateToDirection(-1);
      } else if (event.key === 'ArrowRight') {
        if (settleTimerRef.current !== null) return;
        animateToDirection(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [animateToDirection, dish, onClose]);

  if (!dish) return null;

  const isUnavailable = dish.availabilityStatus === 'unavailable';
  const isLowStock = dish.availabilityStatus === 'low_stock';
  const activeOption =
    dish.options.find((opt) => opt.label === selectedLabel) ?? dish.options[0];
  const unitPrice = activeOption?.price ?? dish.minPrice;
  const lineTotal = unitPrice * quantity;

  const renderSlide = (slideDish: MenuItem, isCenter: boolean) => {
    const aspectClass = isFourFiveDishCategory(slideDish.category)
      ? 'aspect-[4/5]'
      : 'aspect-[3/4]';
    return (
      <div className="flex w-1/3 shrink-0 items-center justify-center px-1">
        <div
          className={`relative w-full max-w-[min(240px,36dvh)] min-[390px]:max-w-[min(290px,42dvh)] md:max-w-[360px] ${aspectClass} overflow-hidden rounded-xl border border-[#9a6b16]/25 bg-[#faf7f2] dark:border-[#cfa24a]/30 dark:bg-[#120e0b]`}
        >
          <DishPosterImage
            src={slideDish.image}
            alt={isCenter ? getDishAltText(slideDish) : ''}
            name={slideDish.name}
            category={slideDish.category}
            variant="detail"
            loading="eager"
            decoding="sync"
            className="absolute inset-0"
          />
        </div>
      </div>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 sm:items-center sm:p-5"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dish-detail-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          initial={{opacity: 0, y: 18, scale: 0.985}}
          animate={{opacity: 1, y: 0, scale: 1}}
          transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
          className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl border border-[#9a6b16]/35 bg-white text-stone-900 shadow-2xl sm:rounded-2xl 2xl:max-w-5xl dark:border-[#cfa24a]/35 dark:bg-gradient-to-b dark:from-[#191410] dark:to-[#0f0c09] dark:text-[#efe7d8]"
        >
          {/* Header bar */}
          <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-4 py-3 min-[390px]:px-5 sm:py-3.5 dark:border-white/[0.08]">
            <div className="flex min-w-0 items-center gap-2 text-xs text-stone-600 dark:text-[#b7ab98]">
              <span className="truncate font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                {dish.category}
              </span>
              {dish.tag && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="shrink-0 font-semibold text-stone-800 dark:text-[#f6ecd6]">
                    {dish.tag}
                  </span>
                </>
              )}
              {hasMultipleSiblings && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="shrink-0 tabular-nums">
                    {currentIdx + 1} of {siblings.length}
                  </span>
                </>
              )}
            </div>

            <div className="flex shrink-0 items-center">
              <IconButton
                variant="secondary"
                size="sm"
                onClick={onClose}
                aria-label="Close dish details"
                className="h-8 w-8"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </div>
          </div>

          {/* Main split content */}
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Left: Smooth 3-Panel Swipeable Photo Showcase */}
              <div
                onPointerDown={handlePhotoPointerDown}
                onPointerMove={handlePhotoPointerMove}
                onPointerUp={finishPhotoSwipe}
                onPointerCancel={finishPhotoSwipe}
                className={`relative flex flex-col items-center justify-center overflow-hidden overscroll-x-contain border-b border-stone-200 bg-[#f6f1e7] p-4 touch-pan-y select-none sm:p-5 md:col-span-6 md:border-r md:border-b-0 md:p-6 dark:border-white/[0.08] dark:bg-[#0b0908] ${
                  hasMultipleSiblings ? 'cursor-grab active:cursor-grabbing' : ''
                }`}
              >
                {hasMultipleSiblings && (
                  <>
                    <IconButton
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        if (settleTimerRef.current !== null) return;
                        animateToDirection(-1);
                      }}
                      aria-label="Previous dish photo"
                      className="absolute top-1/2 left-2.5 z-10 inline-flex h-8 w-8 -translate-y-1/2 rounded-full bg-white/95 shadow-md sm:left-3.5 sm:h-9 sm:w-9 dark:bg-[#17120e]/95"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </IconButton>
                    <IconButton
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        if (settleTimerRef.current !== null) return;
                        animateToDirection(1);
                      }}
                      aria-label="Next dish photo"
                      className="absolute top-1/2 right-2.5 z-10 inline-flex h-8 w-8 -translate-y-1/2 rounded-full bg-white/95 shadow-md sm:right-3.5 sm:h-9 sm:w-9 dark:bg-[#17120e]/95"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </IconButton>
                  </>
                )}

                <div ref={viewportRef} className="w-full overflow-hidden">
                  {hasMultipleSiblings && prevDish && nextDish ? (
                    <div
                      style={{
                        transform: `translate3d(calc(-33.333333% + ${trackOffsetPx}px), 0, 0)`,
                      }}
                      className={`flex w-[300%] items-center will-change-transform ${
                        isTrackAnimating
                          ? 'transition-transform duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
                          : ''
                      }`}
                    >
                      {renderSlide(prevDish, false)}
                      {renderSlide(dish, true)}
                      {renderSlide(nextDish, false)}
                    </div>
                  ) : (
                    <div className="flex w-full items-center justify-center">
                      <div
                        className={`relative w-full max-w-[min(240px,36dvh)] min-[390px]:max-w-[min(290px,42dvh)] md:max-w-[360px] ${
                          isFourFiveDishCategory(dish.category) ? 'aspect-[4/5]' : 'aspect-[3/4]'
                        } overflow-hidden rounded-xl border border-[#9a6b16]/25 bg-[#faf7f2] dark:border-[#cfa24a]/30 dark:bg-[#120e0b]`}
                      >
                        <DishPosterImage
                          src={dish.image}
                          alt={getDishAltText(dish)}
                          name={dish.name}
                          category={dish.category}
                          variant="detail"
                          loading="eager"
                          decoding="sync"
                          className="absolute inset-0"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {hasMultipleSiblings && (
                  <p className="mt-3 text-[11px] font-medium tracking-[0.14em] text-stone-500 uppercase tabular-nums dark:text-[#a1968a]">
                    Swipe photo · {currentIdx + 1} of {siblings.length}
                  </p>
                )}
              </div>

              {/* Right: Contiguous Dish Details & Ordering Module */}
              <div className="flex flex-col justify-between p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] min-[390px]:p-5 sm:p-6 md:col-span-6">
                <motion.div
                  key={`details-${dish.id}`}
                  initial={{opacity: 0.45}}
                  animate={{opacity: 1}}
                  transition={{duration: 0.16}}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <h3
                      id="dish-detail-title"
                      className="min-w-0 flex-1 font-serif-editorial text-2xl leading-tight font-bold text-balance text-stone-900 sm:text-[2.1rem] dark:text-[#fbf0d4]"
                    >
                      {dish.name}
                    </h3>
                    <span className="shrink-0 whitespace-nowrap text-right font-serif-editorial text-xl font-bold text-[#8a5d10] tabular-nums sm:text-2xl dark:text-[#e2bd72]">
                      {activeOption?.priceText ?? dish.priceDisplay}
                    </span>
                  </div>

                  {dish.options.length > 1 && (
                    <p className="mt-1 text-xs text-stone-500 tabular-nums dark:text-[#a1968a]">
                      Full range: {dish.priceDisplay}
                      {dish.basePriceDisplay && (
                        <span className="ml-2 text-stone-400 line-through dark:text-[#8d826f]">
                          {dish.basePriceDisplay}
                        </span>
                      )}
                    </p>
                  )}
                  {dish.options.length <= 1 && dish.basePriceDisplay && (
                    <p className="mt-1 text-xs text-stone-400 tabular-nums dark:text-[#8d826f]">
                      Regular price: <span className="line-through">{dish.basePriceDisplay}</span>
                    </p>
                  )}

                  {(isUnavailable || isLowStock || dish.staffNote) && (
                    <div
                      className={`mt-3 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                        isUnavailable
                          ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/35 dark:bg-rose-950/30 dark:text-rose-200'
                          : isLowStock
                            ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/30 dark:text-amber-200'
                            : 'border-[#9a6b16]/30 bg-[#faf7f2] text-[#7c530e] dark:border-[#cfa24a]/30 dark:bg-[#cfa24a]/10 dark:text-[#e8c77c]'
                      }`}
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-semibold">
                          {isUnavailable
                            ? 'Currently Sold Out'
                            : isLowStock
                              ? 'Low Stock · Limited servings available'
                              : 'Kitchen Note'}
                        </p>
                        {dish.staffNote && <p className="mt-0.5 opacity-90">{dish.staffNote}</p>}
                      </div>
                    </div>
                  )}

                  {dish.description ? (
                    <p className="mt-4 font-serif-editorial text-lg leading-relaxed text-stone-700 italic dark:text-[#d8cbb2]">
                      {dish.description}
                    </p>
                  ) : (
                    <p className="mt-4 text-sm text-stone-500 dark:text-[#a1968a]">
                      Prepared fresh to order at Backyard Grill Lucban.
                    </p>
                  )}

                  {/* Portion / serving selector */}
                  {dish.options.length > 1 ? (
                    <div className="mt-6 border-t border-stone-200 pt-5 dark:border-white/[0.08]">
                      <span className="block text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                        Choose Serving / Portion
                      </span>
                      <div
                        role="radiogroup"
                        aria-label="Serving and portion choices"
                        className="mt-3 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:gap-2.5 md:grid-cols-2 lg:grid-cols-3"
                      >
                        {dish.options.map((opt) => {
                          const active = opt.label === activeOption?.label;
                          return (
                            <button
                              key={opt.label}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setSelectedLabel(opt.label)}
                              className={`${getSelectionButtonClass({active})} min-h-[52px] flex-col items-start justify-center px-3 py-2 text-left`}
                            >
                              <span className="text-xs font-semibold leading-tight">{opt.label}</span>
                              <span className="mt-0.5 text-[11px] opacity-85 tabular-nums">
                                {opt.priceText}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    activeOption && (
                      <div className="mt-6 flex items-center justify-between border-t border-stone-200 pt-4 text-sm dark:border-white/[0.08]">
                        <span className="text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                          Serving
                        </span>
                        <span className="font-medium text-stone-800 tabular-nums dark:text-[#efe7d8]">
                          {activeOption.label} · {activeOption.priceText}
                        </span>
                      </div>
                    )
                  )}

                  {/* Quantity stepper */}
                  <div className="mt-5 flex items-center justify-between gap-4 border-t border-stone-200 pt-4 dark:border-white/[0.08]">
                    <div>
                      <span className="block text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                        Quantity
                      </span>
                      {trayCount > 0 && (
                        <span className="mt-0.5 block text-xs text-stone-500 tabular-nums dark:text-[#a1968a]">
                          Currently in tray: {trayCount}
                        </span>
                      )}
                    </div>
                    <div className="inline-flex items-center rounded-xl border border-[#9a6b16]/35 bg-[#faf7f2] p-0.5 dark:border-[#cfa24a]/35 dark:bg-black/45">
                      <IconButton
                        variant="ghost"
                        size="sm"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={isUnavailable || quantity <= 1}
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-4 w-4 text-[#7c530e] dark:text-[#e2bd72]" aria-hidden="true" />
                      </IconButton>
                      <span className="min-w-[38px] text-center text-sm font-bold text-stone-900 tabular-nums dark:text-[#f8edd2]">
                        {quantity}
                      </span>
                      <IconButton
                        variant="ghost"
                        size="sm"
                        onClick={() => setQuantity((q) => Math.min(25, q + 1))}
                        disabled={isUnavailable || quantity >= 25}
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-4 w-4 text-[#7c530e] dark:text-[#e2bd72]" aria-hidden="true" />
                      </IconButton>
                    </div>
                  </div>
                </motion.div>

                {/* Action cluster */}
                <div className="mt-6 space-y-2.5 border-t border-stone-200 pt-5 dark:border-white/[0.08]">
                  <div className="flex items-center justify-between text-xs text-stone-600 tabular-nums dark:text-[#a1968a]">
                    <span>Item subtotal ({quantity}×)</span>
                    <span className="font-semibold text-stone-900 dark:text-[#f8edd2]">
                      {formatPeso(lineTotal)}
                    </span>
                  </div>

                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    disabled={isUnavailable}
                    onClick={() => {
                      if (!isUnavailable && activeOption) {
                        onConfirmAdd(dish, activeOption, quantity);
                      }
                    }}
                    leftIcon={!isUnavailable ? <ShoppingBag className="h-4 w-4" aria-hidden="true" /> : undefined}
                  >
                    {isUnavailable
                      ? 'Currently Sold Out'
                      : `Add to Tray · ${formatPeso(lineTotal)}`}
                  </Button>

                  <p className="text-center text-[11px] leading-snug text-stone-500 dark:text-[#a1968a]">
                    {VAT_EXCLUSIVE_NOTICE}
                  </p>

                  {(canJumpToMenu && onJumpToDish) || (totalTrayCount > 0 && onOpenTray) ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      {canJumpToMenu && onJumpToDish && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            onClose();
                            onJumpToDish(dish);
                          }}
                          rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                        >
                          View in full menu
                        </Button>
                      )}
                      {totalTrayCount > 0 && onOpenTray && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            onClose();
                            onOpenTray();
                          }}
                          className="ml-auto tabular-nums"
                        >
                          Checkout &amp; Pay ({totalTrayCount})
                        </Button>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </MotionConfig>
  );
}
