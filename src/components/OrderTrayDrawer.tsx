import {useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent} from 'react';
import {MotionConfig, motion} from 'motion/react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Image as ImageIcon,
  MapPin,
  Minus,
  Phone,
  Plus,
  RefreshCw,
  ShoppingBag,
  Smartphone,
  Trash2,
  Upload,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {ALL_DISHES, type MenuItem} from '../data/menu';
import {
  ASAP_PICKUP_LABEL,
  DEFAULT_GCASH_CONFIG,
  MY_ORDER_STORAGE_KEY,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  cancelPickupOrder,
  computeTrayTotals,
  createPickupOrder,
  fetchPaymentConfig,
  formatPeso,
  getDefaultPickupSchedule,
  isPickupSlotAvailable,
  lookupPickupOrderStatus,
  submitOrderGcashReference,
  type FulfillmentType,
  type GCashPaymentConfig,
  type PaymentChannel,
  type StoredOrderState,
  type TrayItem,
} from '../data/orders';
import {
  RESERVATION_TIME_SLOTS,
  formatReservationDate,
  getUpcomingDateOptions,
} from '../data/reservations';
import {RESTAURANT_PHONE} from '../data/reviews';
import {compressRasterImageToDataUrl, isSafeRasterDataUrl} from '../utils/imageUpload';
import {GCashPaymentCard} from './GCashPaymentCard';
import {Button, IconButton, getSegmentedTabClass, getSelectionButtonClass} from './ui/Button';
import {DishPosterImage, isFourFiveDishCategory} from './ui/DishPosterImage';

const DISH_CATEGORY_BY_ID = new Map(ALL_DISHES.map((d) => [d.id, d.category]));

const QUICK_ADDON_IDS = [
  'side-dish-add-ons--plain-rice',
  'side-dish-add-ons--java-rice',
  'sauce-add-ons--bbq-sauce',
  'sauce-add-ons--garlic-aioli',
] as const;

const QUICK_ADDONS: MenuItem[] = QUICK_ADDON_IDS.map((id) =>
  ALL_DISHES.find((d) => d.id === id),
).filter((d): d is MenuItem => Boolean(d));

interface OrderTrayDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  dishesById?: Map<string, MenuItem>;
  onRefreshProducts?: () => void;
  trayItems: TrayItem[];
  onUpdateQty: (dishId: string, optionLabel: string, delta: number) => void;
  onRemoveItem: (dishId: string, optionLabel: string) => void;
  onQuickAddAddon: (dish: MenuItem) => void;
  onClearTray: () => void;
  activeOrder: StoredOrderState | null;
  onOrderCreated: (state: StoredOrderState) => void;
  onOrderUpdated: (state: StoredOrderState | null) => void;
  onJumpToMenu: () => void;
}

export function OrderTrayDrawer({
  isOpen,
  onClose,
  dishesById,
  onRefreshProducts,
  trayItems,
  onUpdateQty,
  onRemoveItem,
  onQuickAddAddon,
  onClearTray,
  activeOrder,
  onOrderCreated,
  onOrderUpdated,
  onJumpToMenu,
}: OrderTrayDrawerProps) {
  const [scheduleTick, setScheduleTick] = useState(0);
  const defaultSchedule = useMemo(() => {
    void scheduleTick;
    return getDefaultPickupSchedule();
  }, [scheduleTick]);
  const dateOptions = useMemo(() => {
    void scheduleTick;
    return getUpcomingDateOptions(7);
  }, [scheduleTick]);
  const todayIso = dateOptions[0]?.iso ?? defaultSchedule.date;
  const wasOpenRef = useRef(false);

  const liveQuickAddons = useMemo(() => {
    const source = dishesById
      ? QUICK_ADDON_IDS.map((id) => dishesById.get(id)).filter((d): d is MenuItem => Boolean(d))
      : QUICK_ADDONS;
    return source.filter((addon) => addon.availabilityStatus !== 'unavailable');
  }, [dishesById]);

  const soldOutTrayItems = useMemo(
    () =>
      trayItems.filter((item) => dishesById?.get(item.dishId)?.availabilityStatus === 'unavailable'),
    [trayItems, dishesById],
  );
  const hasSoldOutItems = soldOutTrayItems.length > 0;

  const [viewMode, setViewMode] = useState<'tray' | 'ticket'>(() =>
    trayItems.length === 0 && activeOrder ? 'ticket' : 'tray',
  );
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('pickup');
  const [pickupDate, setPickupDate] = useState(defaultSchedule.date);
  const [pickupTime, setPickupTime] = useState(defaultSchedule.time);
  const [isPickupTimeOpen, setIsPickupTimeOpen] = useState(false);
  const isPickupTimeOpenRef = useRef(false);
  const pickupTimeDropdownRef = useRef<HTMLDivElement | null>(null);
  const pickupTimeListboxRef = useRef<HTMLDivElement | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [gcashConfig, setGcashConfig] = useState<GCashPaymentConfig>(DEFAULT_GCASH_CONFIG);
  const [paymentChannel, setPaymentChannel] = useState<PaymentChannel>('counter');
  const [gcashReference, setGcashReference] = useState('');
  const [gcashSenderName, setGcashSenderName] = useState('');
  const [gcashReceiptDataUrl, setGcashReceiptDataUrl] = useState('');
  const [isProcessingReceipt, setIsProcessingReceipt] = useState(false);
  const checkoutReceiptInputRef = useRef<HTMLInputElement | null>(null);

  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isRefreshingOrder, setIsRefreshingOrder] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [ticketError, setTicketError] = useState('');
  const [showTicketGcashForm, setShowTicketGcashForm] = useState(false);
  const [ticketGcashRef, setTicketGcashRef] = useState('');
  const [ticketGcashSender, setTicketGcashSender] = useState('');
  const [ticketGcashReceiptDataUrl, setTicketGcashReceiptDataUrl] = useState('');
  const [isProcessingTicketReceipt, setIsProcessingTicketReceipt] = useState(false);
  const [isSavingTicketGcash, setIsSavingTicketGcash] = useState(false);
  const ticketReceiptInputRef = useRef<HTMLInputElement | null>(null);

  const {totalCount, subtotal, vatAmount, totalAmount} = useMemo(
    () => computeTrayTotals(trayItems),
    [trayItems],
  );

  useEffect(() => {
    const isDateValid = dateOptions.some((opt) => opt.iso === pickupDate);
    if (!isDateValid) {
      setPickupDate(defaultSchedule.date);
      setPickupTime(defaultSchedule.time);
    }
  }, [dateOptions, pickupDate, defaultSchedule.date, defaultSchedule.time]);

  const timeSlotsForDate = useMemo(() => {
    const slots: Array<{label: string; available: boolean}> = [];
    if (pickupDate === todayIso) {
      slots.push({
        label: ASAP_PICKUP_LABEL,
        available: isPickupSlotAvailable(pickupDate, ASAP_PICKUP_LABEL),
      });
    }
    for (const slot of RESERVATION_TIME_SLOTS) {
      slots.push({
        label: slot.label,
        available: isPickupSlotAvailable(pickupDate, slot.label),
      });
    }
    return slots;
  }, [pickupDate, todayIso]);

  const availableTimeSlots = useMemo(
    () => timeSlotsForDate.filter((s) => s.available),
    [timeSlotsForDate],
  );
  const hasOpenPickupSlot = availableTimeSlots.length > 0;

  useEffect(() => {
    const valid = timeSlotsForDate.some((s) => s.label === pickupTime && s.available);
    if (!valid) {
      const firstOpen = availableTimeSlots[0];
      if (firstOpen) setPickupTime(firstOpen.label);
    }
  }, [timeSlotsForDate, availableTimeSlots, pickupTime]);

  useEffect(() => {
    if (!isPickupTimeOpen) return;
    const rafId = window.requestAnimationFrame(() => {
      pickupTimeListboxRef.current?.scrollIntoView({block: 'nearest', behavior: 'smooth'});
    });
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (target && pickupTimeDropdownRef.current && !pickupTimeDropdownRef.current.contains(target)) {
        setIsPickupTimeOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [isPickupTimeOpen]);

  useEffect(() => {
    isPickupTimeOpenRef.current = isPickupTimeOpen;
  }, [isPickupTimeOpen]);

  useEffect(() => {
    setIsPickupTimeOpen(false);
  }, [isOpen, viewMode, pickupDate]);

  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (!justOpened) return;

    onRefreshProducts?.();
    setScheduleTick((n) => n + 1);
    setConfirmCancel(false);
    setTicketError('');

    if (trayItems.length > 0) {
      setViewMode('tray');
    } else if (activeOrder) {
      setViewMode('ticket');
    } else {
      setViewMode('tray');
    }
  }, [isOpen, onRefreshProducts, trayItems.length, activeOrder]);

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    void fetchPaymentConfig(controller.signal).then((cfg) => {
      if (controller.signal.aborted) return;
      setGcashConfig(cfg);
      if (!cfg.enabled) {
        setPaymentChannel('counter');
      }
    });

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isPickupTimeOpenRef.current) {
          setIsPickupTimeOpen(false);
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      controller.abort();
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  const handleRefreshTicket = async () => {
    if (!activeOrder || isRefreshingOrder) return;
    setIsRefreshingOrder(true);
    setTicketError('');
    try {
      const latest = await lookupPickupOrderStatus(
        activeOrder.order.orderCode,
        activeOrder.manageToken,
      );
      if (latest) {
        const next: StoredOrderState = {...activeOrder, order: latest};
        onOrderUpdated(next);
        try {
          window.localStorage.setItem(MY_ORDER_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
      } else {
        setTicketError('This pickup order record is no longer active on the server.');
        try {
          window.localStorage.removeItem(MY_ORDER_STORAGE_KEY);
        } catch {
          // Ignore storage errors
        }
      }
    } catch (err) {
      setTicketError(
        err instanceof Error && err.message
          ? err.message
          : 'Unable to refresh order status right now.',
      );
    } finally {
      setIsRefreshingOrder(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!activeOrder || isCancelling) return;
    setIsCancelling(true);
    setTicketError('');
    try {
      await cancelPickupOrder(activeOrder.order.orderCode, activeOrder.manageToken);
      const next: StoredOrderState = {
        ...activeOrder,
        order: {
          ...activeOrder.order,
          status: 'cancelled',
          updatedAt: new Date().toISOString(),
        },
      };
      onOrderUpdated(next);
      setConfirmCancel(false);
      try {
        window.localStorage.setItem(MY_ORDER_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      setTicketError(
        err instanceof Error && err.message
          ? err.message
          : `Could not cancel online. Please call ${RESTAURANT_PHONE}.`,
      );
    } finally {
      setIsCancelling(false);
    }
  };

  const handleCheckoutReceiptChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsProcessingReceipt(true);
    setSubmitError('');
    try {
      const compressed = await compressRasterImageToDataUrl(file, {
        maxDim: 760,
        preferPng: false,
        label: 'GCash receipt',
      });
      setGcashReceiptDataUrl(compressed);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to process your GCash receipt screenshot.',
      );
    } finally {
      setIsProcessingReceipt(false);
    }
  };

  const handleTicketReceiptChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsProcessingTicketReceipt(true);
    setTicketError('');
    try {
      const compressed = await compressRasterImageToDataUrl(file, {
        maxDim: 760,
        preferPng: false,
        label: 'GCash receipt',
      });
      setTicketGcashReceiptDataUrl(compressed);
    } catch (err) {
      setTicketError(
        err instanceof Error ? err.message : 'Unable to process your GCash receipt screenshot.',
      );
    } finally {
      setIsProcessingTicketReceipt(false);
    }
  };

  const handleSaveTicketGcash = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeOrder || isSavingTicketGcash) return;
    const cleanedRef = ticketGcashRef.trim().replace(/\s+/g, '').toUpperCase();
    const hasSafeReceipt = isSafeRasterDataUrl(ticketGcashReceiptDataUrl);
    if (cleanedRef && !/^[A-Z0-9-]{6,24}$/.test(cleanedRef)) {
      setTicketError('Please enter a valid GCash Reference No. (6 to 24 letters/numbers).');
      return;
    }
    if (!cleanedRef && !hasSafeReceipt) {
      setTicketError('Please enter your GCash Reference No. or upload your GCash receipt screenshot.');
      return;
    }

    setIsSavingTicketGcash(true);
    setTicketError('');
    try {
      const updated = await submitOrderGcashReference(
        activeOrder.order.orderCode,
        activeOrder.manageToken,
        {
          ...(cleanedRef ? {gcashReference: cleanedRef} : {}),
          ...(ticketGcashSender.trim() ? {gcashSenderName: ticketGcashSender.trim()} : {}),
          ...(hasSafeReceipt ? {gcashReceiptDataUrl: ticketGcashReceiptDataUrl} : {}),
        },
      );
      const next: StoredOrderState = {...activeOrder, order: updated};
      onOrderUpdated(next);
      setShowTicketGcashForm(false);
      setTicketGcashRef('');
      setTicketGcashSender('');
      setTicketGcashReceiptDataUrl('');
      try {
        window.localStorage.setItem(MY_ORDER_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      setTicketError(
        err instanceof Error && err.message
          ? err.message
          : 'Unable to save your GCash payment proof right now.',
      );
    } finally {
      setIsSavingTicketGcash(false);
    }
  };

  const handleSubmitOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting || trayItems.length === 0) return;

    const trimmedName = customerName.trim();
    const trimmedPhone = customerPhone.trim();
    const phoneDigits = trimmedPhone.replace(/\D/g, '');
    const cleanedGcashRef = gcashReference.trim().replace(/\s+/g, '').toUpperCase();
    const hasSafeReceipt = isSafeRasterDataUrl(gcashReceiptDataUrl);

    if (hasSoldOutItems) {
      setSubmitError('Please remove sold-out items from your tray before placing your order.');
      return;
    }
    if (!hasOpenPickupSlot) {
      setSubmitError('No remaining pickup slots for this date. Please pick Tomorrow.');
      return;
    }
    if (trimmedName.length < 2) {
      setSubmitError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (
      phoneDigits.length < 7 ||
      phoneDigits.length > 15 ||
      /^(\d)\1+$/.test(phoneDigits)
    ) {
      setSubmitError('Please enter a valid mobile or phone number.');
      return;
    }
    if (paymentChannel === 'gcash') {
      if (!gcashConfig.enabled) {
        setSubmitError('Pay via GCash is temporarily unavailable. Please choose Pay at Counter.');
        return;
      }
      if (cleanedGcashRef && !/^[A-Z0-9-]{6,24}$/.test(cleanedGcashRef)) {
        setSubmitError('Please enter a valid 6–24 character GCash Reference No.');
        return;
      }
      if (!cleanedGcashRef && !hasSafeReceipt) {
        setSubmitError(
          'Please enter your GCash Reference No. or upload your GCash receipt screenshot after sending payment.',
        );
        return;
      }
    }
    if (
      /(https?:\/\/|www\.)/i.test(trimmedName) ||
      /(https?:\/\/|www\.)/i.test(notes) ||
      /(https?:\/\/|www\.)/i.test(gcashSenderName)
    ) {
      setSubmitError('Website links are not allowed in your name or special instructions.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15_000);

    try {
      const created = await createPickupOrder(
        {
          customerName: trimmedName,
          customerPhone: trimmedPhone,
          fulfillmentType,
          pickupDate,
          pickupTime,
          items: trayItems.map((i) => ({
            dishId: i.dishId,
            optionLabel: i.optionLabel,
            quantity: i.quantity,
          })),
          notes: notes.trim(),
          paymentMethodChoice: paymentChannel,
          ...(paymentChannel === 'gcash'
            ? {
                ...(cleanedGcashRef ? {gcashReference: cleanedGcashRef} : {}),
                ...(gcashSenderName.trim() ? {gcashSenderName: gcashSenderName.trim()} : {}),
                ...(hasSafeReceipt ? {gcashReceiptDataUrl} : {}),
              }
            : {}),
          website: honeypot.trim() || undefined,
        },
        controller.signal,
      );

      onOrderCreated(created);
      onClearTray();
      setNotes('');
      setGcashReference('');
      setGcashSenderName('');
      setGcashReceiptDataUrl('');
      setConfirmCancel(false);
      setTicketError('');
      setShowTicketGcashForm(false);
      setViewMode('ticket');
    } catch (err) {
      setSubmitError(
        err instanceof Error && err.name === 'AbortError'
          ? `Order request timed out. Please try again or call ${RESTAURANT_PHONE}.`
          : err instanceof Error && err.message
            ? err.message
            : `Unable to place pickup order. Please try again or call ${RESTAURANT_PHONE}.`,
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const inputClass =
    'min-h-[44px] w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 outline-none transition-colors focus:border-[#9a6b16] focus:ring-[3px] focus:ring-[#9a6b16]/15 dark:border-[#cfa24a]/25 dark:bg-black/45 dark:text-[#efe7d8] dark:placeholder:text-[#8d826f] dark:focus:border-[#cfa24a] dark:focus:ring-[#cfa24a]/15';

  const statusMeta = activeOrder ? ORDER_STATUS_META[activeOrder.order.status] : null;
  const ticketSteps = [
    {key: 'pending', label: 'Received'},
    {key: 'preparing', label: 'Preparing'},
    {key: 'ready', label: 'Ready'},
    {key: 'completed', label: 'Picked Up'},
  ] as const;
  const activeStepIdx = activeOrder
    ? ticketSteps.findIndex((s) => s.key === activeOrder.order.status)
    : -1;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="fixed inset-0 z-50 flex justify-end bg-black/75"
        role="dialog"
        aria-modal="true"
        aria-label="Backyard Grill Order Tray"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.aside
          initial={{x: '100%'}}
          animate={{x: 0}}
          exit={{x: '100%'}}
          transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
          className="flex h-full w-full max-w-[480px] flex-col border-l border-[#9a6b16]/25 bg-white text-stone-900 shadow-2xl dark:border-[#cfa24a]/30 dark:bg-[#120e0b] dark:text-[#efe7d8]"
        >
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-stone-200 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3.5 min-[390px]:px-5 sm:py-4 dark:border-white/[0.08]">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#9a6b16]/25 bg-[#9a6b16]/10 text-[#8a5d10] dark:border-[#cfa24a]/30 dark:bg-[#cfa24a]/15 dark:text-[#e2bd72]">
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="truncate font-serif-editorial text-xl font-bold text-stone-900 dark:text-[#fbf0d4]">
                  Pickup Order Tray
                </h2>
                <p className="truncate text-[11px] text-stone-500 dark:text-[#a1968a]">
                  In-store pickup &amp; dine-in pre-order · Counter or GCash
                </p>
              </div>
            </div>

            <IconButton
              variant="secondary"
              size="sm"
              onClick={onClose}
              aria-label="Close order tray"
              className="h-9 w-9 shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </header>

          {activeOrder && (
            <div className="shrink-0 border-b border-stone-200 bg-[#faf7f2] px-4 py-2.5 min-[390px]:px-5 dark:border-white/[0.08] dark:bg-black/30">
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-stone-200 bg-white p-1 dark:border-white/10 dark:bg-[#17120e]">
                <button
                  type="button"
                  onClick={() => setViewMode('tray')}
                  className={`${getSegmentedTabClass(viewMode === 'tray')} min-w-0 justify-center px-2 text-[11px] min-[390px]:px-3 min-[390px]:text-xs`}
                >
                  <span className="truncate">Order Tray ({totalCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('ticket')}
                  className={`${getSegmentedTabClass(viewMode === 'ticket')} min-w-0 justify-center px-2 text-[11px] min-[390px]:px-3 min-[390px]:text-xs`}
                >
                  <span className="truncate">Ticket ({activeOrder.order.orderCode})</span>
                </button>
              </div>
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] min-[390px]:px-5 min-[390px]:pt-5">
            {viewMode === 'ticket' && activeOrder && statusMeta ? (
              <div className="space-y-5">
                <div className="rounded-2xl border border-[#9a6b16]/30 bg-[#faf7f2] p-4.5 dark:border-[#cfa24a]/35 dark:bg-[#17120e]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-base font-bold text-stone-900 tabular-nums dark:text-[#fbf0d4]">
                      {activeOrder.order.orderCode}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{statusMeta.label}</span>
                    </span>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-[#d2c4aa]">
                    {statusMeta.description}
                  </p>

                  {activeOrder.order.status !== 'cancelled' && (
                    <div className="mt-4 grid grid-cols-4 gap-1.5">
                      {ticketSteps.map((step, idx) => {
                        const reached = activeStepIdx >= idx;
                        return (
                          <div key={step.key} className="space-y-1">
                            <div
                              className={`h-1.5 rounded-full transition-colors ${
                                reached
                                  ? 'bg-gradient-to-r from-[#9a6b16] to-[#cfa24a] dark:from-[#cfa24a] dark:to-[#e8c77c]'
                                  : 'bg-stone-200 dark:bg-white/10'
                              }`}
                            />
                            <p
                              className={`text-center text-[10px] font-medium ${
                                reached
                                  ? 'text-[#7c530e] dark:text-[#e2bd72]'
                                  : 'text-stone-400 dark:text-[#7d7367]'
                              }`}
                            >
                              {step.label}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-3 dark:border-white/[0.08]">
                    <span className="text-[11px] text-stone-500 dark:text-[#a1968a]">
                      Last updated{' '}
                      {new Date(activeOrder.order.updatedAt).toLocaleTimeString('en-PH', {
                        timeZone: 'Asia/Manila',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </span>
                    <Button
                      variant="secondary"
                      size="xs"
                      isLoading={isRefreshingOrder}
                      loadingText="Checking…"
                      onClick={() => void handleRefreshTicket()}
                      leftIcon={<RefreshCw className="h-3 w-3" aria-hidden="true" />}
                    >
                      Refresh status
                    </Button>
                  </div>
                </div>

                {ticketError && (
                  <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-400/35 dark:bg-red-950/25 dark:text-red-200">
                    {ticketError}
                  </p>
                )}

                <dl className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white px-4 text-xs dark:divide-white/[0.08] dark:border-white/[0.08] dark:bg-[#0f0c09]">
                  <div className="flex justify-between gap-4 py-3">
                    <dt className="text-stone-500 dark:text-[#a1968a]">Order Type</dt>
                    <dd className="font-semibold text-stone-900 dark:text-[#f8edd2]">
                      {activeOrder.order.fulfillmentType === 'dine-in'
                        ? 'Dine-in Pre-order'
                        : 'In-store Pickup'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-3">
                    <dt className="text-stone-500 dark:text-[#a1968a]">Schedule</dt>
                    <dd className="text-right font-semibold text-stone-900 tabular-nums dark:text-[#f8edd2]">
                      {formatReservationDate(activeOrder.order.pickupDate)} ·{' '}
                      {activeOrder.order.pickupTime}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-3">
                    <dt className="text-stone-500 dark:text-[#a1968a]">Customer</dt>
                    <dd className="text-right font-medium text-stone-900 dark:text-[#f8edd2]">
                      {activeOrder.order.customerName} · {activeOrder.order.customerPhone}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-3">
                    <dt className="text-stone-500 dark:text-[#a1968a]">Payment</dt>
                    <dd className="text-right font-medium text-stone-900 dark:text-[#f8edd2]">
                      <p>{activeOrder.order.paymentMethod}</p>
                      {activeOrder.order.paymentStatus && (
                        <span
                          className={`mt-1 inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                            PAYMENT_STATUS_META[activeOrder.order.paymentStatus].badgeClass
                          }`}
                        >
                          {PAYMENT_STATUS_META[activeOrder.order.paymentStatus].shortLabel}
                        </span>
                      )}
                      {activeOrder.order.gcashReference && (
                        <p className="mt-1 font-mono text-[11px] text-stone-600 tabular-nums dark:text-[#d2c4aa]">
                          Ref: {activeOrder.order.gcashReference}
                          {activeOrder.order.gcashSenderName
                            ? ` (${activeOrder.order.gcashSenderName})`
                            : ''}
                        </p>
                      )}
                      {isSafeRasterDataUrl(activeOrder.order.gcashReceiptDataUrl) && (
                        <div className="mt-2 flex items-center justify-end gap-2">
                          <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                            Receipt screenshot sent
                          </span>
                          <img
                            src={activeOrder.order.gcashReceiptDataUrl}
                            alt="Submitted GCash payment receipt"
                            referrerPolicy="no-referrer"
                            className="h-10 w-10 rounded-md border border-[#007DFE]/30 bg-white object-cover"
                          />
                        </div>
                      )}
                    </dd>
                  </div>
                </dl>

                {gcashConfig.enabled &&
                  activeOrder.order.status !== 'cancelled' &&
                  activeOrder.order.status !== 'completed' &&
                  activeOrder.order.paymentStatus !== 'verified' && (
                    <div className="rounded-xl border border-[#007DFE]/30 bg-[#f4f8ff] p-3.5 dark:border-[#3b9bff]/30 dark:bg-[#0d1829]">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#004c9e] dark:text-[#8cc3ff]">
                          <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            {activeOrder.order.gcashReference || activeOrder.order.gcashReceiptDataUrl
                              ? 'Update GCash Payment Proof'
                              : 'Pay via GCash Now'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setShowTicketGcashForm((prev) => !prev);
                            setTicketGcashRef(activeOrder.order.gcashReference ?? '');
                            setTicketGcashSender(activeOrder.order.gcashSenderName ?? '');
                            setTicketGcashReceiptDataUrl(
                              isSafeRasterDataUrl(activeOrder.order.gcashReceiptDataUrl)
                                ? (activeOrder.order.gcashReceiptDataUrl ?? '')
                                : '',
                            );
                            setTicketError('');
                          }}
                          className="cursor-pointer rounded-md border border-[#007DFE]/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0058b8] hover:bg-[#007DFE]/10 dark:border-[#3b9bff]/35 dark:bg-slate-900 dark:text-[#8cc3ff]"
                        >
                          {showTicketGcashForm
                            ? 'Hide'
                            : activeOrder.order.gcashReference ||
                                activeOrder.order.gcashReceiptDataUrl
                              ? 'Update Proof'
                              : 'Send Payment'}
                        </button>
                      </div>

                      {showTicketGcashForm && (
                        <form onSubmit={handleSaveTicketGcash} className="mt-3 space-y-3">
                          <GCashPaymentCard
                            gcash={gcashConfig}
                            amount={activeOrder.order.totalAmount}
                            orderCode={activeOrder.order.orderCode}
                            referenceValue={ticketGcashRef}
                            senderNameValue={ticketGcashSender}
                            receiptDataUrl={ticketGcashReceiptDataUrl}
                            onSyncProof={(proof) => {
                              if (proof.gcashReference !== undefined) {
                                setTicketGcashRef(proof.gcashReference);
                              }
                              if (proof.gcashSenderName !== undefined) {
                                setTicketGcashSender(proof.gcashSenderName);
                              }
                              if (proof.gcashReceiptDataUrl !== undefined) {
                                setTicketGcashReceiptDataUrl(proof.gcashReceiptDataUrl);
                              }
                              setTicketError('');
                            }}
                          />
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor="ticket-gcash-ref"
                                className="mb-1 block text-[11px] font-medium text-slate-700 dark:text-slate-200"
                              >
                                GCash Reference No.
                              </label>
                              <input
                                id="ticket-gcash-ref"
                                type="text"
                                maxLength={24}
                                value={ticketGcashRef}
                                onChange={(e) => {
                                  setTicketGcashRef(e.target.value.toUpperCase());
                                  if (ticketError) setTicketError('');
                                }}
                                placeholder="e.g. 1023456789012"
                                className={`${inputClass} font-mono tabular-nums`}
                              />
                            </div>
                            <div>
                              <label
                                htmlFor="ticket-gcash-sender"
                                className="mb-1 block text-[11px] font-medium text-slate-700 dark:text-slate-200"
                              >
                                GCash Sender Name (Optional)
                              </label>
                              <input
                                id="ticket-gcash-sender"
                                type="text"
                                maxLength={60}
                                value={ticketGcashSender}
                                onChange={(e) => setTicketGcashSender(e.target.value)}
                                placeholder="Account name on GCash"
                                className={inputClass}
                              />
                            </div>
                          </div>

                          <div className="rounded-xl border border-[#007DFE]/25 bg-white p-3 dark:border-[#3b9bff]/25 dark:bg-slate-900/75">
                            <input
                              ref={ticketReceiptInputRef}
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={(e) => void handleTicketReceiptChange(e)}
                              className="sr-only"
                              aria-label="Upload GCash payment receipt screenshot"
                            />
                            <div className="flex flex-wrap items-center justify-between gap-2.5">
                              <div className="flex items-center gap-2.5">
                                {isSafeRasterDataUrl(ticketGcashReceiptDataUrl) ? (
                                  <img
                                    src={ticketGcashReceiptDataUrl}
                                    alt="GCash receipt preview"
                                    referrerPolicy="no-referrer"
                                    className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                                  />
                                ) : (
                                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#007DFE]/10 text-[#007DFE]">
                                    <ImageIcon className="h-4 w-4" aria-hidden="true" />
                                  </span>
                                )}
                                <div className="text-[11px]">
                                  <p className="font-semibold text-slate-800 dark:text-white">
                                    GCash Receipt Screenshot
                                  </p>
                                  <p className="text-slate-500 dark:text-slate-400">
                                    {isSafeRasterDataUrl(ticketGcashReceiptDataUrl)
                                      ? 'Screenshot attached & ready to verify'
                                      : 'Attach screenshot of your GCash transfer'}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isProcessingTicketReceipt || isSavingTicketGcash}
                                  onClick={() => ticketReceiptInputRef.current?.click()}
                                  className="inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-md border border-[#007DFE]/35 bg-[#f0f7ff] px-2.5 py-1 text-[11px] font-semibold text-[#0058b8] hover:bg-[#007DFE] hover:text-white disabled:opacity-60 dark:border-[#3b9bff]/40 dark:bg-[#007DFE]/15 dark:text-[#8cc3ff]"
                                >
                                  <Upload className="h-3 w-3" aria-hidden="true" />
                                  <span>
                                    {isProcessingTicketReceipt
                                      ? 'Processing…'
                                      : isSafeRasterDataUrl(ticketGcashReceiptDataUrl)
                                        ? 'Replace'
                                        : 'Upload Receipt'}
                                  </span>
                                </button>
                                {isSafeRasterDataUrl(ticketGcashReceiptDataUrl) && (
                                  <button
                                    type="button"
                                    disabled={isSavingTicketGcash}
                                    onClick={() => setTicketGcashReceiptDataUrl('')}
                                    aria-label="Remove receipt screenshot"
                                    className="inline-flex min-h-[30px] cursor-pointer items-center rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-rose-700 hover:bg-rose-100 dark:border-rose-900/40 dark:bg-rose-950/35 dark:text-rose-300"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          <Button
                            type="submit"
                            variant="primary"
                            size="sm"
                            fullWidth
                            isLoading={isSavingTicketGcash}
                            loadingText="Sending GCash Payment Proof…"
                          >
                            Send GCash Payment Proof
                          </Button>
                        </form>
                      )}
                    </div>
                  )}

                <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-white/[0.08] dark:bg-[#0f0c09]">
                  <p className="text-xs font-semibold tracking-[0.16em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                    Order Summary
                  </p>
                  <ul className="mt-3 divide-y divide-stone-100 text-xs dark:divide-white/[0.06]">
                    {activeOrder.order.items.map((item) => (
                      <li
                        key={`${item.dishId}::${item.optionLabel}`}
                        className="flex items-start justify-between gap-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-stone-900 dark:text-[#f8edd2]">
                            {item.quantity}× {item.dishName}
                          </p>
                          <p className="text-[11px] text-stone-500 dark:text-[#a1968a]">
                            {item.optionLabel} · {formatPeso(item.unitPrice)} each
                          </p>
                        </div>
                        <span className="shrink-0 font-semibold text-stone-900 tabular-nums dark:text-[#e2bd72]">
                          {formatPeso(item.lineTotal)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {activeOrder.order.notes && (
                    <p className="mt-2 border-t border-stone-100 pt-2.5 text-xs text-stone-600 italic dark:border-white/[0.06] dark:text-[#d2c4aa]">
                      Note: “{activeOrder.order.notes}”
                    </p>
                  )}
                  <div className="mt-3 space-y-1.5 border-t border-stone-200 pt-3 dark:border-white/[0.08]">
                    <div className="flex items-center justify-between text-xs text-stone-600 dark:text-[#a1968a]">
                      <span>Subtotal (VAT Exclusive)</span>
                      <span className="font-medium tabular-nums">
                        {formatPeso(activeOrder.order.subtotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-stone-600 dark:text-[#a1968a]">
                      <span>12% VAT</span>
                      <span className="font-medium tabular-nums">
                        {formatPeso(
                          activeOrder.order.vatAmount ??
                            Math.max(
                              0,
                              Math.round(
                                (activeOrder.order.totalAmount - activeOrder.order.subtotal) * 100,
                              ) / 100,
                            ),
                        )}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between border-t border-stone-100 pt-2 dark:border-white/[0.06]">
                      <div>
                        <span className="text-xs font-semibold text-stone-800 dark:text-[#efe7d8]">
                          {activeOrder.order.paymentStatus === 'verified'
                            ? 'Total Paid (GCash)'
                            : activeOrder.order.paymentChannel === 'gcash'
                              ? 'Total Amount (GCash)'
                              : 'Total Due at Counter'}
                        </span>
                        <p className="text-[11px] text-stone-500 dark:text-[#8f8477]">
                          Includes 12% VAT
                        </p>
                      </div>
                      <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] tabular-nums dark:text-[#e2bd72]">
                        {formatPeso(activeOrder.order.totalAmount)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-stone-200 bg-[#faf7f2] p-3.5 text-xs text-stone-600 dark:border-white/[0.08] dark:bg-black/30 dark:text-[#a1968a]">
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]" />
                    <span>Pickup at Backyard Grill, Astoria Heights Subd., Brgy. Abang, Lucban</span>
                  </p>
                  <p className="mt-1.5 flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]" />
                    <span>Questions? Call or text {RESTAURANT_PHONE}</span>
                  </p>
                </div>

                <div className="space-y-2.5">
                  {activeOrder.order.status === 'pending' &&
                    (confirmCancel ? (
                      <div className="rounded-xl border border-red-300 bg-red-50/90 p-3.5 dark:border-red-400/35 dark:bg-red-950/25">
                        <p className="text-xs font-medium text-stone-800 dark:text-[#f5ebd6]">
                          Cancel pickup order {activeOrder.order.orderCode}?
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <Button
                            variant="danger"
                            size="sm"
                            isLoading={isCancelling}
                            loadingText="Cancelling…"
                            onClick={() => void handleCancelOrder()}
                          >
                            Yes, cancel order
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isCancelling}
                            onClick={() => setConfirmCancel(false)}
                          >
                            Keep order
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        variant="dangerOutline"
                        size="md"
                        fullWidth
                        onClick={() => setConfirmCancel(true)}
                      >
                        Cancel pickup order
                      </Button>
                    ))}

                  <Button
                    variant="outline"
                    size="md"
                    fullWidth
                    onClick={() => {
                      onOrderUpdated(null);
                      setConfirmCancel(false);
                      setTicketError('');
                      setSubmitError('');
                      try {
                        window.localStorage.removeItem(MY_ORDER_STORAGE_KEY);
                      } catch {
                        // Ignore storage errors
                      }
                      setViewMode('tray');
                    }}
                  >
                    Start a new pickup order
                  </Button>
                </div>
              </div>
            ) : trayItems.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#9a6b16]/25 bg-[#9a6b16]/10 text-[#8a5d10] dark:border-[#cfa24a]/30 dark:bg-[#cfa24a]/15 dark:text-[#e2bd72]">
                  <UtensilsCrossed className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-serif-editorial text-2xl font-bold text-stone-900 dark:text-[#fbf0d4]">
                  Your order tray is empty
                </h3>
                <p className="mt-2 max-w-xs text-xs leading-relaxed text-stone-600 dark:text-[#a1968a]">
                  Tap <strong className="text-stone-800 dark:text-[#efe7d8]">+ Add</strong> on any
                  dish from our menu or craving finder to place an in-store pickup or dine-in
                  pre-order.
                </p>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => {
                    onClose();
                    onJumpToMenu();
                  }}
                  className="mt-5"
                >
                  Browse the menu
                </Button>
              </div>
            ) : (
              <div className="space-y-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                      Selected Dishes ({totalCount})
                    </span>
                    <button
                      type="button"
                      onClick={onClearTray}
                      className="cursor-pointer text-xs font-medium text-stone-500 underline-offset-4 hover:text-red-600 hover:underline dark:text-[#a1968a] dark:hover:text-red-300"
                    >
                      Clear tray
                    </button>
                  </div>

                  <ul className="mt-3 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-[#faf7f2] px-3.5 dark:divide-white/[0.08] dark:border-white/[0.08] dark:bg-[#17120e]">
                    {trayItems.map((item) => {
                      const liveDish = dishesById?.get(item.dishId);
                      const isSoldOut = liveDish?.availabilityStatus === 'unavailable';
                      const category = liveDish?.category ?? DISH_CATEGORY_BY_ID.get(item.dishId) ?? 'Entree';
                      return (
                      <li
                        key={`${item.dishId}::${item.optionLabel}`}
                        className={`flex items-start justify-between gap-3 py-3.5 ${isSoldOut ? 'opacity-85' : ''}`}
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          {item.image && (
                            <div
                              className={`relative ${
                                isFourFiveDishCategory(category) ? 'aspect-[4/5]' : 'aspect-[3/4]'
                              } w-11 shrink-0 overflow-hidden rounded-lg border border-[#9a6b16]/20 bg-white dark:border-[#cfa24a]/25 dark:bg-[#0b0908]`}
                            >
                              <DishPosterImage
                                src={item.image}
                                alt={item.dishName}
                                name={item.dishName}
                                category={category}
                                variant="thumb"
                                className={`absolute inset-0 ${isSoldOut ? 'opacity-55 grayscale-[40%]' : ''}`}
                              />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-stone-900 dark:text-[#f8edd2]">
                              {item.dishName}
                            </p>
                            <p className="text-[11px] text-stone-500 dark:text-[#a1968a]">
                              {item.optionLabel} · {formatPeso(item.unitPrice)}
                            </p>
                            {isSoldOut && (
                              <p className="mt-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                                Sold out — remove item to checkout
                              </p>
                            )}

                            <div className="mt-2 flex items-center gap-2">
                              <div className="inline-flex items-center rounded-lg border border-stone-300 bg-white dark:border-white/15 dark:bg-black/45">
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(item.dishId, item.optionLabel, -1)}
                                  aria-label={`Decrease quantity of ${item.dishName}`}
                                  className="flex h-9 w-9 cursor-pointer items-center justify-center text-stone-700 hover:text-[#7c530e] sm:h-8 sm:w-8 dark:text-[#efe7d8] dark:hover:text-[#e2bd72]"
                                >
                                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <span className="min-w-[26px] text-center text-xs font-bold tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(item.dishId, item.optionLabel, 1)}
                                  disabled={isSoldOut || item.quantity >= 25}
                                  aria-label={`Increase quantity of ${item.dishName}`}
                                  className="flex h-9 w-9 cursor-pointer items-center justify-center text-stone-700 hover:text-[#7c530e] disabled:opacity-40 sm:h-8 sm:w-8 dark:text-[#efe7d8] dark:hover:text-[#e2bd72]"
                                >
                                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => onRemoveItem(item.dishId, item.optionLabel)}
                                aria-label={`Remove ${item.dishName}`}
                                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-stone-400 hover:bg-red-50 hover:text-red-600 sm:h-8 sm:w-8 dark:text-[#8f8477] dark:hover:bg-red-950/30 dark:hover:text-red-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </div>

                        <span className="shrink-0 font-serif-editorial text-lg font-bold text-[#7c530e] tabular-nums dark:text-[#e2bd72]">
                          {formatPeso(item.unitPrice * item.quantity)}
                        </span>
                      </li>
                      );
                    })}
                  </ul>
                </div>

                {liveQuickAddons.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                      Quick Rice &amp; Sauce Add-ons
                    </p>
                    <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-1">
                      {liveQuickAddons.map((addon) => (
                        <button
                          key={addon.id}
                          type="button"
                          onClick={() => onQuickAddAddon(addon)}
                          className="btn-interactive inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-[#faf7f2] px-2.5 py-1.5 text-xs font-medium text-stone-800 hover:border-[#9a6b16]/50 hover:text-[#7c530e] dark:border-white/12 dark:bg-black/35 dark:text-[#efe7d8] dark:hover:border-[#cfa24a]/50 dark:hover:text-[#e2bd72]"
                        >
                          <Plus className="h-3 w-3 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                          <span>{addon.name}</span>
                          <span className="text-[11px] text-stone-500 tabular-nums dark:text-[#a1968a]">
                            {addon.priceDisplay}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <form
                  id="pickup-order-form"
                  onSubmit={handleSubmitOrder}
                  noValidate
                  className="space-y-4 border-t border-stone-200 pt-5 dark:border-white/[0.08]"
                >
                  <div>
                    <span className="block text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                      1. Order Type
                    </span>
                    <div className="mt-2 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2" role="radiogroup" aria-label="Order type">
                      {(
                        [
                          ['pickup', 'In-store Pickup'],
                          ['dine-in', 'Dine-in Pre-order'],
                        ] as const
                      ).map(([type, label]) => (
                        <button
                          key={type}
                          type="button"
                          role="radio"
                          aria-checked={fulfillmentType === type}
                          onClick={() => setFulfillmentType(type)}
                          className={`${getSelectionButtonClass({active: fulfillmentType === type, size: 'sm'})} w-full justify-center text-xs`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                      2. {fulfillmentType === 'dine-in' ? 'Arrival Date & Time' : 'Pickup Date & Time'}
                    </span>
                    <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto pb-1">
                      {dateOptions.map((opt) => (
                        <button
                          key={opt.iso}
                          type="button"
                          onClick={() => {
                            setPickupDate(opt.iso);
                            setSubmitError('');
                          }}
                          className={`${getSelectionButtonClass({active: pickupDate === opt.iso, size: 'sm'})} shrink-0 flex-col items-start px-3 py-1.5 text-left`}
                        >
                          <span className="text-[10px] font-semibold text-[#8a5d10] dark:text-[#cfa24a]">
                            {opt.kicker}
                          </span>
                          <span className="text-xs font-medium tabular-nums">{opt.shortDate}</span>
                        </button>
                      ))}
                    </div>

                    {!hasOpenPickupSlot ? (
                      <p className="mt-2 rounded-lg border border-stone-200 bg-[#faf7f2] p-3 text-xs text-stone-700 dark:border-white/10 dark:bg-black/35 dark:text-[#d2c4aa]">
                        No remaining slots today. Select{' '}
                        <button
                          type="button"
                          onClick={() => setPickupDate(dateOptions[1]?.iso ?? pickupDate)}
                          className="font-semibold text-[#7c530e] underline dark:text-[#e2bd72]"
                        >
                          Tomorrow
                        </button>{' '}
                        or call {RESTAURANT_PHONE}.
                      </p>
                    ) : (
                      <div ref={pickupTimeDropdownRef} className="relative mt-2.5 min-w-0">
                        <button
                          type="button"
                          aria-label={fulfillmentType === 'dine-in' ? 'Arrival time' : 'Pickup time'}
                          aria-haspopup="listbox"
                          aria-expanded={isPickupTimeOpen}
                          onClick={() => setIsPickupTimeOpen((open) => !open)}
                          onKeyDown={(e) => {
                            if (availableTimeSlots.length === 0) return;
                            const currentIdx = availableTimeSlots.findIndex(
                              (slot) => slot.label === pickupTime,
                            );
                            if (e.key === 'ArrowDown') {
                              e.preventDefault();
                              const nextIdx =
                                currentIdx < availableTimeSlots.length - 1 ? currentIdx + 1 : 0;
                              setPickupTime(availableTimeSlots[nextIdx].label);
                              setSubmitError('');
                            } else if (e.key === 'ArrowUp') {
                              e.preventDefault();
                              const prevIdx =
                                currentIdx > 0 ? currentIdx - 1 : availableTimeSlots.length - 1;
                              setPickupTime(availableTimeSlots[prevIdx].label);
                              setSubmitError('');
                            }
                          }}
                          className={`${inputClass} flex cursor-pointer items-center justify-between gap-2.5 text-left ${
                            isPickupTimeOpen
                              ? 'border-[#9a6b16] ring-[3px] ring-[#9a6b16]/15 dark:border-[#cfa24a] dark:ring-[#cfa24a]/15'
                              : ''
                          }`}
                        >
                          <span className="flex min-w-0 flex-1 items-center gap-2.5">
                            <Clock
                              className="h-4 w-4 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]"
                              aria-hidden="true"
                            />
                            <span className="min-w-0 flex-1 truncate font-medium tabular-nums">
                              {pickupTime}
                            </span>
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-[#8a5d10] transition-transform duration-200 dark:text-[#cfa24a] ${
                              isPickupTimeOpen ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>

                        {isPickupTimeOpen && (
                          <div
                            ref={pickupTimeListboxRef}
                            role="listbox"
                            aria-label={
                              fulfillmentType === 'dine-in'
                                ? 'Available arrival times'
                                : 'Available pickup times'
                            }
                            className="absolute top-full right-0 left-0 z-30 mt-1.5 max-h-60 overflow-y-auto overscroll-contain rounded-xl border border-[#9a6b16]/30 bg-white py-1.5 shadow-[0_18px_40px_-10px_rgba(28,20,10,0.28)] dark:border-[#cfa24a]/35 dark:bg-[#19130e] dark:shadow-[0_22px_48px_-8px_rgba(0,0,0,0.85)]"
                          >
                            {availableTimeSlots.map((slot) => {
                              const isSelected = slot.label === pickupTime;
                              return (
                                <button
                                  key={slot.label}
                                  type="button"
                                  role="option"
                                  aria-selected={isSelected}
                                  onClick={() => {
                                    setPickupTime(slot.label);
                                    setSubmitError('');
                                    setIsPickupTimeOpen(false);
                                  }}
                                  className={`flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm transition-colors ${
                                    isSelected
                                      ? 'bg-[#9a6b16]/12 font-semibold text-[#7c530e] dark:bg-[#cfa24a]/16 dark:text-[#f8edd2]'
                                      : 'font-normal text-stone-700 hover:bg-stone-100/90 dark:text-[#e2d4b7] dark:hover:bg-white/[0.06]'
                                  }`}
                                >
                                  <span className="min-w-0 flex-1 truncate tabular-nums">
                                    {slot.label}
                                  </span>
                                  {isSelected && (
                                    <Check
                                      className="h-4 w-4 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]"
                                      strokeWidth={2.5}
                                      aria-hidden="true"
                                    />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <span className="block text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                      3. Payment Method
                    </span>
                    <div
                      className="grid grid-cols-1 gap-2.5 min-[375px]:grid-cols-2"
                      role="radiogroup"
                      aria-label="Payment method"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={paymentChannel === 'counter'}
                        onClick={() => {
                          setPaymentChannel('counter');
                          if (submitError) setSubmitError('');
                        }}
                        className={`flex min-h-[60px] cursor-pointer flex-col items-start justify-center rounded-xl border px-3.5 py-2.5 text-left transition-all duration-150 ${
                          paymentChannel === 'counter'
                            ? 'border-[#9a6b16] bg-[#9a6b16]/10 text-[#7c530e] shadow-xs ring-2 ring-[#9a6b16]/20 dark:border-[#cfa24a] dark:bg-[#cfa24a]/15 dark:text-[#f8edd2] dark:ring-[#cfa24a]/25'
                            : 'border-stone-200 bg-[#faf7f2] text-stone-700 hover:border-stone-300 dark:border-white/10 dark:bg-black/30 dark:text-[#d2c4aa] dark:hover:border-white/25'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 text-xs font-bold">
                          <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Pay at Counter</span>
                        </span>
                        <span className="mt-0.5 text-[10px] opacity-80">
                          Cash or QR upon pickup
                        </span>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={paymentChannel === 'gcash'}
                        disabled={!gcashConfig.enabled}
                        onClick={() => {
                          setPaymentChannel('gcash');
                          if (submitError) setSubmitError('');
                        }}
                        className={`flex min-h-[60px] cursor-pointer flex-col items-start justify-center rounded-xl border px-3.5 py-2.5 text-left transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${
                          paymentChannel === 'gcash'
                            ? 'border-[#007DFE] bg-[#007DFE]/10 text-[#0050b3] shadow-xs ring-2 ring-[#007DFE]/20 dark:border-[#3b9bff] dark:bg-[#007DFE]/18 dark:text-[#9eccff] dark:ring-[#3b9bff]/25'
                            : 'border-stone-200 bg-[#faf7f2] text-stone-700 hover:border-[#007DFE]/45 dark:border-white/10 dark:bg-black/30 dark:text-[#d2c4aa] dark:hover:border-[#3b9bff]/45'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 text-xs font-bold">
                          <Smartphone className="h-3.5 w-3.5 shrink-0 text-[#007DFE] dark:text-[#66b2ff]" aria-hidden="true" />
                          <span>Pay via GCash</span>
                        </span>
                        <span className="mt-0.5 text-[10px] opacity-80">
                          {gcashConfig.enabled ? 'Send payment & receipt here' : 'Currently unavailable'}
                        </span>
                      </button>
                    </div>

                    {paymentChannel === 'gcash' && gcashConfig.enabled && (
                      <div className="space-y-3">
                        <GCashPaymentCard
                          gcash={gcashConfig}
                          amount={totalAmount}
                          referenceValue={gcashReference}
                          senderNameValue={gcashSenderName}
                          receiptDataUrl={gcashReceiptDataUrl}
                          onSyncProof={(proof) => {
                            if (proof.gcashReference !== undefined) {
                              setGcashReference(proof.gcashReference);
                            }
                            if (proof.gcashSenderName !== undefined) {
                              setGcashSenderName(proof.gcashSenderName);
                            }
                            if (proof.gcashReceiptDataUrl !== undefined) {
                              setGcashReceiptDataUrl(proof.gcashReceiptDataUrl);
                            }
                            setSubmitError('');
                          }}
                        />

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <div className="mb-1 flex items-center justify-between gap-1">
                              <label
                                htmlFor="order-gcash-ref"
                                className="block text-xs text-stone-700 dark:text-[#d2c4aa]"
                              >
                                GCash Reference No.
                              </label>
                              {/^[A-Z0-9-]{6,24}$/.test(
                                gcashReference.trim().replace(/\s+/g, '').toUpperCase(),
                              ) && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                  Valid
                                </span>
                              )}
                            </div>
                            <input
                              id="order-gcash-ref"
                              type="text"
                              maxLength={24}
                              value={gcashReference}
                              onChange={(e) => {
                                setGcashReference(e.target.value.toUpperCase());
                                if (submitError) setSubmitError('');
                              }}
                              placeholder="e.g. 1023456789012"
                              className={`${inputClass} font-mono tabular-nums`}
                            />
                            <p className="mt-1 text-[10px] text-stone-500 dark:text-[#8f8477]">
                              From your GCash Inbox/SMS, or upload screenshot below.
                            </p>
                          </div>
                          <div>
                            <label
                              htmlFor="order-gcash-sender"
                              className="mb-1 block text-xs text-stone-700 dark:text-[#d2c4aa]"
                            >
                              GCash Sender Name (Optional)
                            </label>
                            <input
                              id="order-gcash-sender"
                              type="text"
                              maxLength={60}
                              value={gcashSenderName}
                              onChange={(e) => {
                                setGcashSenderName(e.target.value);
                                if (submitError) setSubmitError('');
                              }}
                              placeholder="Account name on GCash"
                              className={inputClass}
                            />
                          </div>
                        </div>

                        <div className="rounded-xl border border-dashed border-[#007DFE]/40 bg-[#f5f9ff]/90 p-3 dark:border-[#3b9bff]/40 dark:bg-[#0d1829]/80">
                          <input
                            ref={checkoutReceiptInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) => void handleCheckoutReceiptChange(e)}
                            className="sr-only"
                            aria-label="Upload GCash payment receipt screenshot"
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2.5">
                            <div className="flex min-w-0 items-center gap-2.5">
                              {isSafeRasterDataUrl(gcashReceiptDataUrl) ? (
                                <img
                                  src={gcashReceiptDataUrl}
                                  alt="GCash receipt preview"
                                  referrerPolicy="no-referrer"
                                  className="h-12 w-12 shrink-0 rounded-lg border border-[#007DFE]/30 bg-white object-cover"
                                />
                              ) : (
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#007DFE]/12 text-[#007DFE] dark:text-[#7dbbff]">
                                  <ImageIcon className="h-4 w-4" aria-hidden="true" />
                                </span>
                              )}
                              <div className="min-w-0 text-[11px]">
                                <p className="font-semibold text-slate-900 dark:text-white">
                                  Send GCash Receipt Screenshot
                                </p>
                                <p className="text-slate-600 dark:text-slate-300">
                                  {isSafeRasterDataUrl(gcashReceiptDataUrl)
                                    ? 'Receipt image attached and ready to send'
                                    : 'Optional if you entered Ref No. (PNG, JPG, WebP)'}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isProcessingReceipt || isSubmitting}
                                onClick={() => checkoutReceiptInputRef.current?.click()}
                                className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#007DFE]/35 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0058b8] transition-colors hover:bg-[#007DFE] hover:text-white disabled:opacity-60 dark:border-[#3b9bff]/40 dark:bg-slate-900 dark:text-[#8cc3ff] dark:hover:bg-[#007DFE] dark:hover:text-white"
                              >
                                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>
                                  {isProcessingReceipt
                                    ? 'Processing…'
                                    : isSafeRasterDataUrl(gcashReceiptDataUrl)
                                      ? 'Change Photo'
                                      : 'Upload Receipt'}
                                </span>
                              </button>
                              {isSafeRasterDataUrl(gcashReceiptDataUrl) && (
                                <button
                                  type="button"
                                  disabled={isSubmitting}
                                  onClick={() => setGcashReceiptDataUrl('')}
                                  aria-label="Remove uploaded GCash receipt"
                                  className="inline-flex min-h-[32px] cursor-pointer items-center justify-center rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-rose-700 hover:bg-rose-100 dark:border-rose-900/40 dark:bg-rose-950/35 dark:text-rose-300"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <span className="block text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                      4. Contact Details
                    </span>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="order-name" className="mb-1 block text-xs text-stone-700 dark:text-[#d2c4aa]">
                          Full Name <span className="text-[#8a5d10] dark:text-[#cfa24a]">*</span>
                        </label>
                        <input
                          id="order-name"
                          type="text"
                          required
                          maxLength={60}
                          value={customerName}
                          onChange={(e) => {
                            setCustomerName(e.target.value);
                            if (submitError) setSubmitError('');
                          }}
                          placeholder="Enter your full name"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="order-phone" className="mb-1 block text-xs text-stone-700 dark:text-[#d2c4aa]">
                          Mobile Number <span className="text-[#8a5d10] dark:text-[#cfa24a]">*</span>
                        </label>
                        <input
                          id="order-phone"
                          type="tel"
                          inputMode="tel"
                          required
                          maxLength={24}
                          value={customerPhone}
                          onChange={(e) => {
                            setCustomerPhone(e.target.value);
                            if (submitError) setSubmitError('');
                          }}
                          placeholder="09XX XXX XXXX"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="order-notes" className="mb-1 block text-xs text-stone-700 dark:text-[#d2c4aa]">
                        Flavors &amp; Special Instructions (Optional)
                      </label>
                      <textarea
                        id="order-notes"
                        rows={2}
                        maxLength={240}
                        value={notes}
                        onChange={(e) => {
                          setNotes(e.target.value);
                          if (submitError) setSubmitError('');
                        }}
                        placeholder="Add flavors or special notes"
                        className={`${inputClass} resize-y`}
                      />
                    </div>
                  </div>

                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                    className="pointer-events-none absolute top-0 left-0 -z-10 h-0 w-0 opacity-0"
                  />

                  {submitError && (
                    <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-300">
                      {submitError}
                    </p>
                  )}
                </form>
              </div>
            )}
          </div>

          {viewMode === 'tray' && trayItems.length > 0 && (
            <footer className="shrink-0 border-t border-stone-200 bg-[#faf7f2] px-4 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] min-[390px]:px-5 dark:border-white/[0.08] dark:bg-[#0f0c09]">
              <div className="mb-3 space-y-1">
                <div className="flex items-center justify-between text-xs text-stone-600 dark:text-[#a1968a]">
                  <span>
                    Subtotal ({totalCount} {totalCount === 1 ? 'item' : 'items'})
                  </span>
                  <span className="font-medium tabular-nums">{formatPeso(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-stone-600 dark:text-[#a1968a]">
                  <span>12% VAT (on subtotal)</span>
                  <span className="font-medium tabular-nums">{formatPeso(vatAmount)}</span>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-t border-stone-200 pt-2 dark:border-white/[0.08]">
                  <div>
                    <p className="text-xs font-semibold text-stone-900 dark:text-[#f8edd2]">
                      Total Bill (VAT Incl.)
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-[#8f8477]">
                      {paymentChannel === 'gcash'
                        ? 'GCash payment · Verified by counter staff'
                        : 'Pay via Cash or GCash at counter upon pickup'}
                    </p>
                  </div>
                  <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] tabular-nums dark:text-[#e2bd72]">
                    {formatPeso(totalAmount)}
                  </span>
                </div>
              </div>
              {hasSoldOutItems && (
                <p
                  role="alert"
                  className="mb-3 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 dark:border-rose-500/35 dark:bg-rose-950/30 dark:text-rose-200"
                >
                  Remove sold-out items above to continue with checkout.
                </p>
              )}
              <Button
                type="submit"
                form="pickup-order-form"
                variant="primary"
                size="lg"
                fullWidth
                isLoading={isSubmitting}
                loadingText="Placing Order…"
                disabled={!hasOpenPickupSlot || hasSoldOutItems}
                leftIcon={
                  paymentChannel === 'gcash' ? (
                    <Smartphone className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  )
                }
              >
                {paymentChannel === 'gcash'
                  ? `Confirm Order & Submit GCash · ${formatPeso(totalAmount)}`
                  : `Place ${fulfillmentType === 'dine-in' ? 'Pre-order' : 'Pickup Order'} · ${formatPeso(totalAmount)}`}
              </Button>
            </footer>
          )}
        </motion.aside>
      </div>
    </MotionConfig>
  );
}
