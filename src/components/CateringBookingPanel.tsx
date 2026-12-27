import {memo, useEffect, useMemo, useRef, useState, type FormEvent} from 'react';
import {
  AlertCircle,
  CalendarDays,
  Check,
  ChefHat,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Mail,
  Phone,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  CATERING_CONTACT,
  CATERING_EVENT_TYPES,
  CATERING_PACKAGES,
  MY_CATERING_STORAGE_KEY,
  buildBreakfastSpreadMenuMap,
  buildCateringBookingSummaryText,
  buildDefaultMenuSelections,
  cancelCateringReservation,
  createCateringReservation,
  formatPesoCatering,
  getCateringDisplayMenuEntries,
  getCateringPeriodLabel,
  isStationCustomizable,
  isStationPickTwo,
  lookupCateringReservationByPhone,
  lookupCateringReservationStatus,
  toggleStationMenuItem,
  type CateringPackageId,
  type StoredCateringBookingState,
} from '../data/catering';
import {getStoreHoursForDate} from '../data/hours';
import {
  addDaysToIsoDate,
  formatManilaClockTime,
  formatReservationDate,
  getManilaNowParts,
  getReservationSlotsForDate,
  isTimeSlotAvailable,
} from '../data/reservations';
import {Button, ButtonLink, getSegmentedTabClass, getSelectionButtonClass} from './ui/Button';

interface CateringBookingPanelProps {
  selectedPackageId: CateringPackageId;
  selectedPax: number;
  selectedBreakfastSpread: 'sunrise-feast' | 'morning-table';
  syncNonce?: number;
  menuSelections: Record<string, string>;
  onToggleStationItem: (stationTitle: string, item: string, pickTwo: boolean) => void;
  onBookingToast?: (title: string, description: string) => void;
}

export const CateringBookingPanel = memo(function CateringBookingPanel({
  selectedPackageId,
  selectedPax,
  selectedBreakfastSpread,
  syncNonce = 0,
  menuSelections,
  onToggleStationItem,
  onBookingToast,
}: CateringBookingPanelProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const manilaNow = useMemo(() => getManilaNowParts(new Date(nowMs)), [nowMs]);
  const todayIso = manilaNow.isoDate;
  const manilaClockLabel = useMemo(() => formatManilaClockTime(new Date(nowMs)), [nowMs]);
  const defaultEventDate = useMemo(() => addDaysToIsoDate(todayIso, 7), [todayIso]);
  const maxEventDate = useMemo(() => addDaysToIsoDate(todayIso, 365), [todayIso]);

  const [bookingPackageId, setBookingPackageId] = useState<CateringPackageId>(selectedPackageId);
  const [bookingPax, setBookingPax] = useState<number>(selectedPax);
  const [bookingBreakfastSpread, setBookingBreakfastSpread] = useState<
    'sunrise-feast' | 'morning-table'
  >(selectedBreakfastSpread);
  const [bookingMenuSelections, setBookingMenuSelections] = useState<Record<string, string>>(
    () => ({...menuSelections}),
  );

  useEffect(() => {
    setBookingPackageId(selectedPackageId);
    setBookingPax(selectedPax);
    setBookingBreakfastSpread(selectedBreakfastSpread);
    setBookingMenuSelections({...menuSelections});
  }, [selectedPackageId, selectedPax, selectedBreakfastSpread, syncNonce]);

  useEffect(() => {
    if (bookingPackageId === selectedPackageId) {
      setBookingMenuSelections({...menuSelections});
    }
  }, [bookingPackageId, selectedPackageId, menuSelections]);

  const activePackage = useMemo(
    () => CATERING_PACKAGES.find((pkg) => pkg.id === bookingPackageId) ?? CATERING_PACKAGES[1],
    [bookingPackageId],
  );

  const activeTier = useMemo(
    () => activePackage.tiers.find((tier) => tier.pax === bookingPax) ?? activePackage.tiers[0],
    [activePackage, bookingPax],
  );

  const [eventDate, setEventDate] = useState(defaultEventDate);
  const [serviceWindow, setServiceWindow] = useState<string>('Lunch · 11:30 AM');
  const [activePeriod, setActivePeriod] = useState<'Morning' | 'Lunch' | 'Afternoon' | 'Dinner'>(
    'Lunch',
  );
  const [eventType, setEventType] = useState<string>('Birthday Celebration');
  const [isOccasionOpen, setIsOccasionOpen] = useState(false);
  const [showMenuEditor, setShowMenuEditor] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [booking, setBooking] = useState<StoredCateringBookingState | null>(null);
  const [asideMode, setAsideMode] = useState<'summary' | 'lookup'>('summary');
  const [lookupCode, setLookupCode] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);

  const [confirmCancel, setConfirmCancel] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [copiedDetails, setCopiedDetails] = useState(false);

  const occasionDropdownRef = useRef<HTMLDivElement>(null);
  const lookupCodeRef = useRef<HTMLInputElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  const guestNameRef = useRef<HTMLInputElement>(null);
  const guestPhoneRef = useRef<HTMLInputElement>(null);
  const prevPackageIdRef = useRef<CateringPackageId>(activePackage.id);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOccasionOpen) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        occasionDropdownRef.current &&
        !occasionDropdownRef.current.contains(event.target as Node)
      ) {
        setIsOccasionOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOccasionOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOccasionOpen]);

  const selectedDateCloseLabel =
    getStoreHoursForDate(eventDate).close === 1440 ? '12:00 MN' : '10:00 PM';

  const scheduleOptions = useMemo(() => {
    const slots = getReservationSlotsForDate(eventDate);
    const now = new Date(nowMs);
    return slots.map((slot) => {
      const period = getCateringPeriodLabel(slot.minutes);
      const value = `${period} · ${slot.label}`;
      return {
        label: slot.label,
        period,
        value,
        available: isTimeSlotAvailable(eventDate, slot.minutes, now),
      };
    });
  }, [eventDate, nowMs]);

  const hasAnyOpenSlot = useMemo(
    () => scheduleOptions.some((s) => s.available),
    [scheduleOptions],
  );
  const selectedSlotAvailable = useMemo(
    () => scheduleOptions.some((s) => s.value === serviceWindow && s.available),
    [scheduleOptions, serviceWindow],
  );

  useEffect(() => {
    const tickClock = () => setNowMs(Date.now());
    const intervalId = window.setInterval(tickClock, 30_000);
    const handleFocusOrVisibility = () => {
      if (document.visibilityState === 'visible') {
        tickClock();
      }
    };
    window.addEventListener('focus', handleFocusOrVisibility);
    document.addEventListener('visibilitychange', handleFocusOrVisibility);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocusOrVisibility);
      document.removeEventListener('visibilitychange', handleFocusOrVisibility);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (eventDate < todayIso) {
      setEventDate(todayIso);
    } else if (eventDate > maxEventDate) {
      setEventDate(maxEventDate);
    }
  }, [eventDate, todayIso, maxEventDate]);

  const periodTabs = useMemo(() => {
    const dinnerRange =
      getStoreHoursForDate(eventDate).close === 1440 ? '5–11:30' : '5–9:30';
    const defs: ReadonlyArray<{
      id: 'Morning' | 'Lunch' | 'Afternoon' | 'Dinner';
      label: string;
      range: string;
    }> = [
      {id: 'Morning', label: 'Morning', range: '10–10:30'},
      {id: 'Lunch', label: 'Lunch', range: '11–1:30'},
      {id: 'Afternoon', label: 'Afternoon', range: '2–4:30'},
      {id: 'Dinner', label: 'Dinner', range: dinnerRange},
    ];
    return defs.map((def) => {
      const openCount = scheduleOptions.filter((s) => s.period === def.id && s.available).length;
      return {...def, openCount};
    });
  }, [eventDate, scheduleOptions]);

  const slotsForActivePeriod = useMemo(
    () => scheduleOptions.filter((s) => s.period === activePeriod),
    [scheduleOptions, activePeriod],
  );

  // Suggest 10:00 AM when switching to breakfast, or keep slot valid for selected date
  useEffect(() => {
    const prevId = prevPackageIdRef.current;
    prevPackageIdRef.current = activePackage.id;

    if (prevId !== activePackage.id) {
      if (activePackage.id === 'breakfast') {
        const morningSlot = scheduleOptions.find((s) => s.available && s.period === 'Morning');
        if (morningSlot) {
          setServiceWindow(morningSlot.value);
          setActivePeriod(morningSlot.period);
          return;
        }
      } else if (prevId === 'breakfast' && serviceWindow.startsWith('Morning')) {
        const lunchSlot = scheduleOptions.find((s) => s.available && s.period === 'Lunch');
        if (lunchSlot) {
          setServiceWindow(lunchSlot.value);
          setActivePeriod(lunchSlot.period);
          return;
        }
      }
    }

    const currentStillOpen = scheduleOptions.some(
      (s) => s.value === serviceWindow && s.available,
    );
    if (!currentStillOpen) {
      const firstOpen = scheduleOptions.find((s) => s.available);
      if (firstOpen) {
        setServiceWindow(firstOpen.value);
        setActivePeriod(firstOpen.period);
      } else if (serviceWindow !== '') {
        setServiceWindow('');
      }
    }
  }, [activePackage.id, scheduleOptions, serviceWindow]);

  // Restore saved catering reservation from localStorage and verify live status
  useEffect(() => {
    const controller = new AbortController();
    let parsedBooking: StoredCateringBookingState | null = null;
    try {
      const saved = window.localStorage.getItem(MY_CATERING_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as StoredCateringBookingState;
        if (parsed?.reservation?.referenceCode && typeof parsed.manageToken === 'string') {
          parsedBooking = parsed;
          setBooking(parsed);
        }
      }
    } catch {
      // Ignore storage access errors
    }

    if (parsedBooking?.manageToken) {
      void lookupCateringReservationStatus(
        parsedBooking.reservation.referenceCode,
        parsedBooking.manageToken,
        controller.signal,
      )
        .then((latest) => {
          if (controller.signal.aborted) return;
          if (!latest) {
            setBooking((current) => {
              if (
                !current ||
                current.reservation.referenceCode !== parsedBooking.reservation.referenceCode
              ) {
                return current;
              }
              try {
                window.localStorage.removeItem(MY_CATERING_STORAGE_KEY);
              } catch {
                // Ignore
              }
              return null;
            });
            return;
          }
          setBooking((current) => {
            if (!current || current.reservation.referenceCode !== latest.referenceCode) {
              return current;
            }
            const nextState: StoredCateringBookingState = {...current, reservation: latest};
            try {
              window.localStorage.setItem(MY_CATERING_STORAGE_KEY, JSON.stringify(nextState));
            } catch {
              // Ignore
            }
            return nextState;
          });
        })
        .catch(() => {
          // Ignore transient network errors
        });
    }

    return () => controller.abort();
  }, []);

  const customizableStations = useMemo(
    () => activePackage.stations.filter(isStationCustomizable),
    [activePackage],
  );

  const completedStationsCount = useMemo(() => {
    return customizableStations.filter((station) => {
      const picked = (bookingMenuSelections[station.title] ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      return isStationPickTwo(station) ? picked.length >= 2 : picked.length >= 1;
    }).length;
  }, [customizableStations, bookingMenuSelections]);

  const handleToggleBookingDish = (stationTitle: string, item: string, pickTwo: boolean) => {
    setBookingMenuSelections((prev) =>
      toggleStationMenuItem(prev, stationTitle, item, pickTwo),
    );
    if (bookingPackageId === selectedPackageId) {
      onToggleStationItem(stationTitle, item, pickTwo);
    }
    if (errorMsg) setErrorMsg('');
  };

  const activePackageLabel =
    activePackage.id === 'breakfast'
      ? bookingBreakfastSpread === 'morning-table'
        ? 'Breakfast Package B (Morning Table)'
        : 'Breakfast Package A (Sunrise Feast)'
      : `${activePackage.name} (${activePackage.code})`;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!eventDate || eventDate < todayIso || eventDate > maxEventDate) {
      setErrorMsg('Please select an event date from today up to 12 months ahead.');
      return;
    }
    if (!selectedSlotAvailable || !serviceWindow) {
      setErrorMsg(
        'No remaining service times for this date. Please select tomorrow or another future date.',
      );
      return;
    }

    const trimmedName = guestName.trim();
    const trimmedPhone = guestPhone.trim();
    const digits = trimmedPhone.replace(/\D/g, '');

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      guestNameRef.current?.focus();
      return;
    }
    if (digits.length < 7 || digits.length > 15 || /^(\d)\1+$/.test(digits)) {
      setErrorMsg('Please enter a valid mobile or telephone number (e.g. 09XX XXX XXXX).');
      guestPhoneRef.current?.focus();
      return;
    }
    if (
      /(https?:\/\/|www\.)/i.test(trimmedName) ||
      /(https?:\/\/|www\.)/i.test(notes)
    ) {
      setErrorMsg('Website links are not allowed in catering reservation fields.');
      return;
    }

    for (const station of customizableStations) {
      const picked = (bookingMenuSelections[station.title] ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const requiredCount = isStationPickTwo(station) ? 2 : 1;
      if (picked.length < requiredCount) {
        setShowMenuEditor(true);
        setErrorMsg(
          requiredCount === 2
            ? `Please choose 2 dishes for ${station.title}.`
            : `Please choose 1 dish for ${station.title}.`,
        );
        return;
      }
    }

    setIsSubmitting(true);
    setErrorMsg('');

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15_000);

    try {
      const created = await createCateringReservation(
        {
          packageId: activePackage.id,
          ...(activePackage.id === 'breakfast' ? {breakfastSpread: bookingBreakfastSpread} : {}),
          pax: activeTier.pax,
          eventDate,
          serviceWindow,
          eventType,
          venueArrangement: 'at-backyard-grill',
          venueAddress: 'Backyard Grill, Astoria Heights Subd., Brgy. Abang, Lucban',
          menuSelections:
            activePackage.id === 'breakfast'
              ? buildBreakfastSpreadMenuMap(bookingBreakfastSpread)
              : customizableStations.length > 0
                ? bookingMenuSelections
                : {},
          name: trimmedName,
          phone: trimmedPhone,
          notes: notes.trim(),
          website: honeypot.trim() || undefined,
        },
        controller.signal,
      );

      setBooking(created);
      setConfirmCancel(false);
      setCancelError('');
      setCopiedDetails(false);

      try {
        window.localStorage.setItem(MY_CATERING_STORAGE_KEY, JSON.stringify(created));
      } catch {
        // Ignore storage errors
      }

      onBookingToast?.(
        `Catering request ${created.reservation.referenceCode} saved`,
        `${created.reservation.packageName} · ${created.reservation.pax} PAX on ${formatReservationDate(created.reservation.eventDate)}`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.name === 'AbortError'
          ? `Request timed out. Please try again or call ${CATERING_CONTACT.phoneDisplay}.`
          : err instanceof Error && err.message
            ? err.message
            : `Unable to submit catering reservation. Please call ${CATERING_CONTACT.phoneDisplay}.`,
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsSubmitting(false);
    }
  };

  const handleLookupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isLookingUp) return;

    const code = lookupCode.trim().toUpperCase();
    const phone = lookupPhone.trim();
    const digits = phone.replace(/\D/g, '');

    if (!/^CAT-\d{4}$/.test(code)) {
      setLookupError('Please enter a valid catering reference code (example: CAT-1234).');
      return;
    }
    if (digits.length < 7 || digits.length > 15) {
      setLookupError('Please enter the mobile number used for this catering reservation.');
      return;
    }

    setIsLookingUp(true);
    setLookupError('');
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15_000);

    try {
      const found = await lookupCateringReservationByPhone(code, phone, controller.signal);
      setBooking({reservation: found, lookupPhone: phone});
      setConfirmCancel(false);
      setCancelError('');
      setCopiedDetails(false);
    } catch (err) {
      setLookupError(
        err instanceof Error && err.name === 'AbortError'
          ? 'Lookup timed out. Please try again.'
          : err instanceof Error && err.message
            ? err.message
            : 'No catering booking matched that reference code and mobile number.',
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsLookingUp(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!booking || isCancelling) return;
    setIsCancelling(true);
    setCancelError('');
    try {
      const auth = booking.manageToken
        ? {manageToken: booking.manageToken}
        : {phone: booking.lookupPhone ?? booking.reservation.phone};
      await cancelCateringReservation(booking.reservation.referenceCode, auth);
      const updated: StoredCateringBookingState = {
        ...booking,
        reservation: {...booking.reservation, status: 'cancelled'},
      };
      setBooking(updated);
      setConfirmCancel(false);
      if (updated.manageToken) {
        try {
          window.localStorage.setItem(MY_CATERING_STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // Ignore
        }
      }
    } catch (err) {
      setCancelError(
        err instanceof Error && err.message
          ? err.message
          : `Could not cancel online. Please call ${CATERING_CONTACT.phoneDisplay}.`,
      );
    } finally {
      setIsCancelling(false);
    }
  };

  const handleStartNewBooking = () => {
    setBooking(null);
    setAsideMode('summary');
    setConfirmCancel(false);
    setCancelError('');
    setErrorMsg('');
    try {
      window.localStorage.removeItem(MY_CATERING_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleCopySummary = async () => {
    if (!booking || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(buildCateringBookingSummaryText(booking.reservation));
      setCopiedDetails(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedDetails(false), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  const inputClass =
    'min-h-[46px] w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 outline-none transition-colors focus:border-[#9a6b16] focus:ring-[3px] focus:ring-[#9a6b16]/15 dark:border-[#cfa24a]/25 dark:bg-black/45 dark:text-[#efe7d8] dark:placeholder:text-[#8d826f] dark:focus:border-[#cfa24a] dark:focus:ring-[#cfa24a]/15';

  const mobilizesFreeLucban =
    activePackage.id === 'select' ||
    activePackage.id === 'prime' ||
    activePackage.id === 'breakfast';

  return (
    <div id="catering-reserve" className="mt-12 scroll-mt-24 border-t border-stone-200 pt-10 dark:border-white/[0.08]">
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-3 text-xs font-semibold tracking-[0.22em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
            <ChefHat className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Dedicated Catering Booking</span>
          </div>

          <h3 className="mt-2 font-serif-editorial text-2xl font-bold text-stone-900 sm:text-3xl dark:text-[#f8edd2]">
            Reserve your catering event
          </h3>

          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-stone-600 dark:text-[#b5aa9c]">
            Book catering dates up to 12 months ahead and customize your Choice of stations—completely separate from dine-in table reservations.
          </p>
        </div>

        {!booking && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setAsideMode('lookup');
              setLookupError('');
              asideRef.current?.scrollIntoView({behavior: 'smooth', block: 'nearest'});
              window.setTimeout(() => lookupCodeRef.current?.focus(), 180);
            }}
            leftIcon={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
            className="self-start sm:self-end"
          >
            Check or cancel catering
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] 2xl:gap-10">
        {/* Left: Catering Reservation Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="min-w-0 rounded-2xl border border-[#9a6b16]/25 bg-white p-4 min-[390px]:p-5 shadow-[0_18px_48px_rgba(43,29,14,0.08)] sm:p-7 dark:border-[#cfa24a]/30 dark:bg-gradient-to-b dark:from-[#17120e] dark:to-[#0f0c09] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
        >
          {/* 1. Package & PAX */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                1. Package &amp; Guest Count
              </span>
              <span className="text-xs font-semibold text-[#7c530e] tabular-nums dark:text-[#e2bd72]">
                {formatPesoCatering(activeTier.totalPrice)} · {activeTier.pax} PAX
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:grid-cols-4">
                {CATERING_PACKAGES.map((pkg) => {
                  const isActive = pkg.id === activePackage.id;
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        setBookingPackageId(pkg.id);
                        setBookingMenuSelections(
                          pkg.id === selectedPackageId
                            ? {...menuSelections}
                            : buildDefaultMenuSelections(pkg),
                        );
                        if (!pkg.tiers.some((t) => t.pax === bookingPax)) {
                          setBookingPax(pkg.tiers[0]?.pax ?? 35);
                        }
                      }}
                      className={`${getSelectionButtonClass({active: isActive, size: 'sm'})} w-full !px-2 text-center text-xs leading-tight min-[375px]:whitespace-nowrap`}
                    >
                      {pkg.shortLabel}
                    </button>
                  );
                })}
              </div>

              {activePackage.id === 'breakfast' && (
                <div className="grid grid-cols-1 gap-2 min-[375px]:grid-cols-2">
                  {(['sunrise-feast', 'morning-table'] as const).map((spreadId) => {
                    const isActive = bookingBreakfastSpread === spreadId;
                    return (
                      <button
                        key={spreadId}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setBookingBreakfastSpread(spreadId)}
                        className={`${getSelectionButtonClass({active: isActive, size: 'sm'})} w-full !px-3 text-center text-xs whitespace-nowrap`}
                      >
                        {spreadId === 'sunrise-feast' ? 'Sunrise Feast' : 'Morning Table'}
                      </button>
                    );
                  })}
                </div>
              )}

              <div
                role="radiogroup"
                aria-label="Guest count"
                className={`grid grid-cols-2 gap-2 ${
                  activePackage.tiers.length === 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-5'
                }`}
              >
                {activePackage.tiers.map((tier, idx) => {
                  const isActive = tier.pax === activeTier.pax;
                  const spansMobileRow =
                    activePackage.tiers.length % 2 === 1 && idx === activePackage.tiers.length - 1;
                  return (
                    <button
                      key={tier.pax}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => setBookingPax(tier.pax)}
                      className={`${getSelectionButtonClass({active: isActive, size: 'sm'})} w-full flex-col items-center justify-center !px-2 !py-2 text-center tabular-nums ${
                        spansMobileRow ? 'col-span-2 sm:col-span-1' : ''
                      }`}
                    >
                      <span className="text-[11px] font-semibold tracking-wider text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                        {tier.pax} PAX
                      </span>
                      <span className="mt-0.5 text-[13px] leading-tight font-bold whitespace-nowrap text-stone-900 dark:text-[#f8edd2]">
                        {formatPesoCatering(tier.totalPrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. Event Date & Service Schedule */}
          <div className="mt-6 border-t border-stone-200 pt-6 dark:border-white/[0.08]">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-end">
              <div className="min-w-0">
                <label
                  htmlFor="catering-event-date"
                  className="mb-2 block text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]"
                >
                  2. Event Date
                </label>
                <div className="relative flex min-h-[46px] w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded-lg border border-stone-300 bg-[#faf7f2] px-3.5 py-2.5 text-sm text-stone-900 transition-colors focus-within:border-[#9a6b16] focus-within:ring-[3px] focus-within:ring-[#9a6b16]/15 dark:border-[#cfa24a]/25 dark:bg-black/45 dark:text-[#efe7d8] dark:focus-within:border-[#cfa24a] dark:focus-within:ring-[#cfa24a]/15">
                  <span className="flex min-w-0 flex-1 items-center gap-2.5">
                    <CalendarDays
                      className="h-4 w-4 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 truncate font-medium tabular-nums">
                      {formatReservationDate(eventDate)}
                    </span>
                  </span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]"
                    aria-hidden="true"
                  />
                  <input
                    id="catering-event-date"
                    type="date"
                    value={eventDate}
                    min={todayIso}
                    max={maxEventDate}
                    onClick={(e) => {
                      try {
                        e.currentTarget.showPicker?.();
                      } catch {
                        // Browser fallback handles tap/click natively
                      }
                    }}
                    onChange={(e) => {
                      if (e.target.value) {
                        setEventDate(e.target.value);
                        setErrorMsg('');
                      }
                    }}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </div>
              </div>

              <div ref={occasionDropdownRef} className="relative min-w-0">
                <label
                  id="catering-event-type-label"
                  htmlFor="catering-event-type"
                  className="mb-2 block text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]"
                >
                  Occasion
                </label>

                <button
                  id="catering-event-type"
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={isOccasionOpen}
                  aria-labelledby="catering-event-type-label catering-event-type"
                  onClick={() => setIsOccasionOpen((open) => !open)}
                  onKeyDown={(e) => {
                    const currentIdx = CATERING_EVENT_TYPES.indexOf(
                      eventType as (typeof CATERING_EVENT_TYPES)[number],
                    );
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      const nextIdx =
                        currentIdx < CATERING_EVENT_TYPES.length - 1 ? currentIdx + 1 : 0;
                      setEventType(CATERING_EVENT_TYPES[nextIdx]);
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      const prevIdx =
                        currentIdx > 0 ? currentIdx - 1 : CATERING_EVENT_TYPES.length - 1;
                      setEventType(CATERING_EVENT_TYPES[prevIdx]);
                    }
                  }}
                  className={`${inputClass} flex cursor-pointer items-center justify-between gap-2 text-left`}
                >
                  <span className="min-w-0 flex-1 truncate font-medium">{eventType}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#8a5d10] transition-transform duration-200 dark:text-[#cfa24a] ${
                      isOccasionOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isOccasionOpen && (
                  <div
                    role="listbox"
                    aria-labelledby="catering-event-type-label"
                    className="absolute top-full right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-[#9a6b16]/30 bg-white py-1.5 shadow-[0_18px_40px_-10px_rgba(28,20,10,0.28)] dark:border-[#cfa24a]/35 dark:bg-[#19130e] dark:shadow-[0_22px_48px_-8px_rgba(0,0,0,0.85)]"
                  >
                    {CATERING_EVENT_TYPES.map((evt) => {
                      const isSelected = evt === eventType;
                      return (
                        <button
                          key={evt}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            setEventType(evt);
                            setIsOccasionOpen(false);
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm transition-colors ${
                            isSelected
                              ? 'bg-[#9a6b16]/12 font-semibold text-[#7c530e] dark:bg-[#cfa24a]/16 dark:text-[#f8edd2]'
                              : 'font-normal text-stone-700 hover:bg-stone-100/90 dark:text-[#e2d4b7] dark:hover:bg-white/[0.06]'
                          }`}
                        >
                          <span className="min-w-0 flex-1 truncate">{evt}</span>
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
            </div>

            <div className="mt-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span className="block text-xs font-semibold tracking-[0.16em] text-stone-700 uppercase dark:text-[#d2c4aa]">
                  Preferred Service Schedule
                </span>
                <span className="text-xs text-stone-600 tabular-nums dark:text-[#b5aa9c]">
                  {manilaClockLabel} PH Time · Closes {selectedDateCloseLabel}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-stone-600 tabular-nums dark:text-[#b5aa9c]">
                Selected:{' '}
                <span className="font-semibold text-stone-900 dark:text-[#f8edd2]">
                  {selectedSlotAvailable ? serviceWindow : 'No remaining slots on this date'}
                </span>
              </p>
              <div
                role="tablist"
                aria-label="Catering service period"
                className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl border border-[#9a6b16]/25 bg-[#faf7f2] p-1.5 min-[414px]:grid-cols-4 dark:border-[#cfa24a]/25 dark:bg-black/45"
              >
                {periodTabs.map((tab) => {
                  const isTabActive = activePeriod === tab.id;
                  const isTabEmpty = tab.openCount === 0;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isTabActive}
                      onClick={() => setActivePeriod(tab.id)}
                      className={`${getSegmentedTabClass(isTabActive)} min-w-0 flex-col !gap-0.5 border !px-1.5 !py-1.5 text-center ${
                        isTabActive
                          ? 'border-[#7c530e]/35 dark:border-[#f5dc99]/40'
                          : 'border-stone-200/90 bg-white/85 hover:border-[#9a6b16]/45 dark:border-[#cfa24a]/20 dark:bg-[#16110d] dark:hover:border-[#cfa24a]/45'
                      } ${isTabEmpty && !isTabActive ? 'opacity-55' : ''}`}
                    >
                      <span className="text-[11px] leading-tight font-semibold sm:text-xs">
                        {tab.label}
                      </span>
                      <span className="text-[9.5px] leading-none opacity-80 tabular-nums sm:text-[10px]">
                        {tab.range}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                role="radiogroup"
                aria-label="Catering service schedule"
                className="mt-2.5 grid grid-cols-2 gap-2 min-[390px]:grid-cols-3 sm:grid-cols-4"
              >
                {slotsForActivePeriod.map((slot) => {
                  const isActive = serviceWindow === slot.value;
                  const cardClass = !slot.available
                    ? 'cursor-not-allowed border-stone-200/70 bg-stone-50/80 text-stone-500 opacity-85 dark:border-white/[0.06] dark:bg-[#0e0b09]/75 dark:text-[#8e8274]'
                    : isActive
                      ? 'border-[#9a6b16] bg-gradient-to-br from-[#fbf3e4] via-[#f5e7cb] to-[#eddcb8] text-[#2b1d0e] shadow-[0_0_0_1px_rgba(154,107,22,0.22),0_10px_24px_-10px_rgba(154,107,22,0.32),inset_0_1px_0_rgba(255,255,255,0.75)] dark:border-[#cfa24a] dark:bg-gradient-to-br dark:from-[#2b1f12] dark:via-[#1f160d] dark:to-[#140e09] dark:text-[#fbf0d4] dark:shadow-[0_0_0_1px_rgba(207,162,74,0.38),0_12px_28px_-10px_rgba(207,162,74,0.42),inset_0_1px_0_rgba(248,237,210,0.14)]'
                      : 'border-stone-200/95 bg-white text-stone-900 shadow-[0_1px_2px_rgba(28,25,23,0.04)] hover:-translate-y-0.5 hover:border-[#9a6b16]/60 hover:bg-[#faf7f2] hover:shadow-[0_8px_20px_-8px_rgba(43,29,14,0.14)] active:translate-y-0 active:scale-[0.985] dark:border-[#cfa24a]/18 dark:bg-gradient-to-b dark:from-[#17120e] dark:to-[#100c09] dark:text-[#efe7d8] dark:hover:border-[#cfa24a]/60 dark:hover:from-[#211912] dark:hover:to-[#15100c] dark:hover:shadow-[0_10px_24px_-10px_rgba(207,162,74,0.24)]';

                  return (
                    <button
                      key={slot.value}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      disabled={!slot.available}
                      onClick={() => setServiceWindow(slot.value)}
                      className={`group relative flex min-h-[54px] w-full cursor-pointer flex-col justify-between rounded-xl border px-2.5 py-2 text-left select-none transition-[transform,color,background-color,border-color,box-shadow,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a6b16] disabled:cursor-not-allowed motion-reduce:transform-none motion-reduce:transition-none sm:min-h-[58px] sm:px-3 dark:focus-visible:outline-[#cfa24a] ${cardClass}`}
                    >
                      <span
                        className={`block text-[13.5px] leading-tight font-semibold tracking-tight whitespace-nowrap tabular-nums sm:text-sm ${
                          !slot.available
                            ? 'text-stone-500 dark:text-[#968a7c]'
                            : isActive
                              ? 'text-[#2b1d0e] dark:text-[#fbf0d4]'
                              : 'text-stone-900 dark:text-[#f5ebd6]'
                        }`}
                      >
                        {slot.label}
                      </span>

                      <span
                        className={`mt-1.5 flex w-full items-center gap-1 truncate text-[10.5px] leading-none font-medium ${
                          !slot.available
                            ? 'text-stone-600 dark:text-[#8f8375]'
                            : isActive
                              ? 'text-[#7c530e] dark:text-[#e8c77c]'
                              : 'text-stone-600 dark:text-[#b5aa9c]'
                        }`}
                      >
                        {isActive && slot.available && (
                          <Check className="h-3 w-3 shrink-0" strokeWidth={2.75} aria-hidden="true" />
                        )}
                        <span className="truncate">
                          {!slot.available
                            ? 'Passed'
                            : isActive
                              ? 'Selected'
                              : 'Available'}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {!hasAnyOpenSlot && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/80 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/30 dark:text-amber-200">
                  <span>
                    No remaining service times for this date — select tomorrow or pick a future date.
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={() => {
                      setEventDate(addDaysToIsoDate(todayIso, 1));
                      setErrorMsg('');
                    }}
                  >
                    Select Tomorrow
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* 3. Customizable Station Choices */}
          {customizableStations.length > 0 && (
            <div className="mt-6 border-t border-stone-200 pt-6 dark:border-white/[0.08]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                    3. Menu Selections ({completedStationsCount}/{customizableStations.length})
                  </span>
                  <p className="mt-0.5 text-xs text-stone-500 dark:text-[#a1968a]">
                    Customize your Choice of dishes below — adjustable anytime with our coordinator
                  </p>
                </div>

                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => setShowMenuEditor((prev) => !prev)}
                  rightIcon={
                    showMenuEditor ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )
                  }
                >
                  {showMenuEditor ? 'Hide Dish Options' : 'Edit Dishes'}
                </Button>
              </div>

              {!showMenuEditor ? (
                <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 rounded-xl border border-stone-200/90 bg-[#faf7f2]/75 px-3.5 py-3 text-xs sm:grid-cols-2 dark:border-white/[0.08] dark:bg-white/[0.02]">
                  {customizableStations.map((station) => (
                    <div key={station.title} className="min-w-0 truncate">
                      <dt className="inline font-medium text-[#8a5d10] dark:text-[#cfa24a]">
                        {station.title}:{' '}
                      </dt>
                      <dd className="inline font-bold text-stone-950 dark:text-[#fbf0d4]">
                        {bookingMenuSelections[station.title] || 'Coordinator to assist'}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <div className="mt-4 space-y-4">
                  {customizableStations.map((station) => {
                    const pickTwo = isStationPickTwo(station);
                    const currentValue = bookingMenuSelections[station.title] ?? '';
                    const pickedSet = new Set(
                      currentValue
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    );

                    return (
                      <div key={station.title}>
                        <p className="text-xs font-semibold text-stone-800 dark:text-[#efe7d8]">
                          {station.title}{' '}
                          {station.selectionRule && (
                            <span className="font-normal text-stone-500 italic dark:text-[#a1968a]">
                              ({pickTwo ? `${station.selectionRule} · ${pickedSet.size}/2` : station.selectionRule})
                            </span>
                          )}
                        </p>
                        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {station.items.map((item) => {
                            const isSelected = pickedSet.has(item);
                            return (
                              <button
                                key={item}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() =>
                                  handleToggleBookingDish(station.title, item, pickTwo)
                                }
                                className={`${getSelectionButtonClass({active: isSelected, size: 'sm'})} w-full justify-start gap-2 !px-3 !py-1.5 text-left text-xs`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`flex h-4 w-4 shrink-0 items-center justify-center border ${
                                    pickTwo ? 'rounded-[4px]' : 'rounded-full'
                                  } ${
                                    isSelected
                                      ? 'border-[#9a6b16] bg-[#9a6b16] text-white dark:border-[#cfa24a] dark:bg-[#cfa24a] dark:text-[#171109]'
                                      : 'border-stone-300 bg-white dark:border-white/25 dark:bg-transparent'
                                  }`}
                                >
                                  {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                                </span>
                                <span className="min-w-0 truncate">{item}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 4. Host Contact Details */}
          <div className="mt-6 border-t border-stone-200 pt-6 dark:border-white/[0.08]">
            <span className="block text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
              {customizableStations.length > 0 ? '4.' : '3.'} Your Details &amp; Notes
            </span>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="cat-name"
                  className="mb-1.5 block text-xs text-stone-700 dark:text-[#d2c4aa]"
                >
                  Contact Name <span className="text-[#8a5d10] dark:text-[#cfa24a]">*</span>
                </label>
                <input
                  ref={guestNameRef}
                  id="cat-name"
                  type="text"
                  required
                  maxLength={60}
                  value={guestName}
                  onChange={(e) => {
                    setGuestName(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="Enter your full name"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="cat-phone"
                  className="mb-1.5 block text-xs text-stone-700 dark:text-[#d2c4aa]"
                >
                  Mobile Number <span className="text-[#8a5d10] dark:text-[#cfa24a]">*</span>
                </label>
                <input
                  ref={guestPhoneRef}
                  id="cat-phone"
                  type="tel"
                  inputMode="tel"
                  required
                  maxLength={24}
                  value={guestPhone}
                  onChange={(e) => {
                    setGuestPhone(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="09XX XXX XXXX"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-3">
              <label
                htmlFor="cat-notes"
                className="mb-1.5 block text-xs text-stone-700 dark:text-[#d2c4aa]"
              >
                Event Notes, Theme, or Dietary Requests (Optional)
              </label>
              <textarea
                id="cat-notes"
                rows={2}
                maxLength={300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add notes or special requests"
                className={`${inputClass} resize-y`}
              />
              <p className="mt-1 text-right text-xs text-stone-500 tabular-nums dark:text-[#a1968a]">
                {notes.length}/300
              </p>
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

          <p aria-live="polite" className="mt-1 min-h-[20px] text-xs font-medium text-red-600 dark:text-red-300">
            {errorMsg}
          </p>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={isSubmitting}
            loadingText="Submitting Catering Request…"
            disabled={!selectedSlotAvailable}
            leftIcon={<ChefHat className="h-4 w-4" aria-hidden="true" />}
            className="mt-2"
          >
            Submit Catering Reservation
          </Button>
          <p className="mt-2.5 text-center text-xs text-stone-500 dark:text-[#a1968a]">
            No payment required today — our catering coordinator will confirm availability &amp; setup details with you.
          </p>
        </form>

        {/* Right: Ticket / Event Summary / Lookup */}
        <aside
          ref={asideRef}
          className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#9a6b16]/25 bg-white p-4 min-[390px]:p-5 shadow-sm sm:p-7 lg:sticky lg:top-24 dark:border-[#cfa24a]/30 dark:bg-gradient-to-br dark:from-[#1f150d] dark:via-[#15100b] dark:to-[#0e0a07] dark:shadow-none"
        >
          {booking ? (
            <div className="flex h-full flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold tracking-[0.22em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                    {booking.reservation.status === 'confirmed'
                      ? 'Catering Confirmed'
                      : booking.reservation.status === 'cancelled'
                        ? 'Catering Cancelled'
                        : 'Catering Request Saved'}
                  </span>
                  <span className="font-mono text-sm font-bold text-[#7c530e] tabular-nums dark:text-[#e8c77c]">
                    {booking.reservation.referenceCode}
                  </span>
                </div>

                <h4 className="mt-2 font-serif-editorial text-2xl font-bold text-stone-900 dark:text-[#f8edd2]">
                  {booking.reservation.packageName}
                </h4>
                <p className="mt-1 text-sm font-semibold text-[#7c530e] tabular-nums dark:text-[#e2bd72]">
                  {booking.reservation.pax} PAX · {formatPesoCatering(booking.reservation.totalPrice)}
                </p>

                <dl className="mt-5 divide-y divide-stone-200 border-y border-stone-200 text-xs dark:divide-white/[0.08] dark:border-white/[0.08]">
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-stone-500 dark:text-[#a1968a]">Status</dt>
                    <dd
                      className={`font-semibold ${
                        booking.reservation.status === 'confirmed'
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : booking.reservation.status === 'cancelled'
                            ? 'text-rose-700 dark:text-rose-300'
                            : 'text-[#8a5d10] dark:text-[#e8c77c]'
                      }`}
                    >
                      {booking.reservation.status === 'confirmed'
                        ? 'Confirmed by coordinator'
                        : booking.reservation.status === 'cancelled'
                          ? 'Cancelled'
                          : 'Pending coordinator review'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-stone-500 dark:text-[#a1968a]">Event Date</dt>
                    <dd className="text-right font-medium text-stone-900 tabular-nums dark:text-[#f5ebd6]">
                      {formatReservationDate(booking.reservation.eventDate)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-stone-500 dark:text-[#a1968a]">Schedule</dt>
                    <dd className="text-right font-medium text-stone-900 tabular-nums dark:text-[#f5ebd6]">
                      {booking.reservation.serviceWindow}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-stone-500 dark:text-[#a1968a]">Occasion</dt>
                    <dd className="text-right font-medium text-stone-900 dark:text-[#f5ebd6]">
                      {booking.reservation.eventType}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-stone-500 dark:text-[#a1968a]">Venue</dt>
                    <dd className="max-w-[65%] text-right font-medium text-stone-900 dark:text-[#f5ebd6]">
                      {booking.reservation.venueAddress}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-stone-500 dark:text-[#a1968a]">Host</dt>
                    <dd className="text-right font-medium text-stone-900 tabular-nums dark:text-[#f5ebd6]">
                      {booking.reservation.name} · {booking.reservation.phone}
                    </dd>
                  </div>
                </dl>

                {(() => {
                  const displayEntries = getCateringDisplayMenuEntries(booking.reservation);
                  if (displayEntries.length === 0) return null;
                  return (
                    <div className="mt-4">
                      <p className="text-[11px] font-bold tracking-[0.16em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                        Chosen Menu Stations
                      </p>
                      <ul className="mt-1.5 space-y-1 text-xs text-stone-700 dark:text-[#d2c4aa]">
                        {displayEntries.map(([station, choice]) => (
                          <li key={station}>
                            <span className="font-medium text-stone-600 dark:text-[#c7baa3]">{station}:</span>{' '}
                            <span className="font-bold text-stone-950 dark:text-[#fbf0d4]">{choice}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })()}

                {booking.reservation.notes && (
                  <p className="mt-3 text-xs leading-relaxed text-stone-600 italic dark:text-[#b5aa9c]">
                    Notes: “{booking.reservation.notes}”
                  </p>
                )}
              </div>

              <div className="mt-6 space-y-2.5 border-t border-stone-200 pt-5 dark:border-white/[0.08]">
                <div className="grid grid-cols-1 gap-2.5 min-[375px]:grid-cols-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    fullWidth
                    onClick={handleCopySummary}
                    isSuccess={copiedDetails}
                    successText="Copied"
                    leftIcon={<Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Copy Details
                  </Button>

                  <ButtonLink
                    href={CATERING_CONTACT.phoneHref}
                    variant="outline"
                    size="sm"
                    fullWidth
                    leftIcon={<Phone className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Call Coordinator
                  </ButtonLink>
                </div>

                {booking.reservation.status !== 'cancelled' && (
                  <div>
                    {confirmCancel ? (
                      <div className="rounded-xl border border-rose-300/80 bg-rose-50/80 p-3 text-xs dark:border-rose-500/30 dark:bg-rose-950/30">
                        <p className="font-medium text-rose-900 dark:text-rose-200">
                          Cancel catering booking {booking.reservation.referenceCode}?
                        </p>
                        {cancelError && (
                          <p className="mt-1 text-rose-700 dark:text-rose-300">{cancelError}</p>
                        )}
                        <div className="mt-2.5 flex gap-2">
                          <Button
                            variant="danger"
                            size="xs"
                            isLoading={isCancelling}
                            onClick={() => void handleCancelBooking()}
                          >
                            Yes, Cancel
                          </Button>
                          <Button
                            variant="secondary"
                            size="xs"
                            disabled={isCancelling}
                            onClick={() => setConfirmCancel(false)}
                          >
                            Keep Event
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        variant="dangerOutline"
                        size="sm"
                        fullWidth
                        onClick={() => setConfirmCancel(true)}
                      >
                        Cancel Catering Booking
                      </Button>
                    )}
                  </div>
                )}

                <Button
                  variant="ghost"
                  size="sm"
                  fullWidth
                  onClick={handleStartNewBooking}
                >
                  Book Another Catering Event
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-stone-200 pb-4 dark:border-white/[0.08]">
                  <div className="grid w-full grid-cols-2 gap-1 rounded-xl border border-stone-200 bg-[#faf7f2] p-1 sm:inline-flex sm:w-auto dark:border-white/10 dark:bg-black/40">
                    <button
                      type="button"
                      onClick={() => setAsideMode('summary')}
                      className={`${getSegmentedTabClass(asideMode === 'summary')} min-w-0 justify-center !px-2 text-[11px] min-[390px]:!px-3 min-[390px]:text-xs`}
                    >
                      <span className="truncate">Event Summary</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAsideMode('lookup');
                        window.setTimeout(() => lookupCodeRef.current?.focus(), 40);
                      }}
                      className={`${getSegmentedTabClass(asideMode === 'lookup')} min-w-0 justify-center !px-2 text-[11px] min-[390px]:!px-3 min-[390px]:text-xs`}
                    >
                      <span className="truncate">Check / Cancel</span>
                    </button>
                  </div>
                </div>

                {asideMode === 'lookup' ? (
                  <form onSubmit={handleLookupSubmit} className="mt-5 space-y-3.5" noValidate>
                    <p className="text-xs leading-relaxed text-stone-600 dark:text-[#b5aa9c]">
                      Enter your catering reference code (<span className="font-mono font-semibold">CAT-XXXX</span>) and mobile number to check or cancel an event request.
                    </p>

                    <div>
                      <label
                        htmlFor="cat-lookup-code"
                        className="mb-1.5 block text-xs text-stone-700 dark:text-[#d2c4aa]"
                      >
                        Catering Reference Code
                      </label>
                      <input
                        ref={lookupCodeRef}
                        id="cat-lookup-code"
                        type="text"
                        maxLength={12}
                        value={lookupCode}
                        onChange={(e) => {
                          setLookupCode(e.target.value.toUpperCase());
                          if (lookupError) setLookupError('');
                        }}
                        placeholder="CAT-4821"
                        className={`${inputClass} font-mono uppercase`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cat-lookup-phone"
                        className="mb-1.5 block text-xs text-stone-700 dark:text-[#d2c4aa]"
                      >
                        Mobile Number
                      </label>
                      <input
                        id="cat-lookup-phone"
                        type="tel"
                        inputMode="tel"
                        maxLength={24}
                        value={lookupPhone}
                        onChange={(e) => {
                          setLookupPhone(e.target.value);
                          if (lookupError) setLookupError('');
                        }}
                        placeholder="09XX XXX XXXX"
                        className={inputClass}
                      />
                    </div>

                    {lookupError && (
                      <p role="alert" className="flex items-start gap-1.5 text-xs font-medium text-red-600 dark:text-red-300">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{lookupError}</span>
                      </p>
                    )}

                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      fullWidth
                      isLoading={isLookingUp}
                      loadingText="Checking…"
                      leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
                    >
                      Find Catering Booking
                    </Button>
                  </form>
                ) : (
                  <div className="mt-5">
                    <span className="text-[11px] font-semibold tracking-[0.2em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                      Ready to Reserve
                    </span>
                    <h4 className="mt-1.5 font-serif-editorial text-2xl font-bold text-stone-900 dark:text-[#f8edd2]">
                      {activePackageLabel}
                    </h4>
                    <p className="mt-1 font-serif-editorial text-3xl font-bold text-[#7c530e] tabular-nums dark:text-[#e8c77c]">
                      {formatPesoCatering(activeTier.totalPrice)}
                    </p>

                    <dl className="mt-5 divide-y divide-stone-200 border-y border-stone-200 text-xs dark:divide-white/[0.08] dark:border-white/[0.08]">
                      <div className="flex items-center justify-between gap-3 py-2.5">
                        <dt className="flex items-center gap-1.5 text-stone-500 dark:text-[#a1968a]">
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Guests</span>
                        </dt>
                        <dd className="font-semibold text-stone-900 tabular-nums dark:text-[#f5ebd6]">
                          {activeTier.pax} PAX ({formatPesoCatering(Math.round(activeTier.totalPrice / activeTier.pax))} / guest)
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3 py-2.5">
                        <dt className="flex items-center gap-1.5 text-stone-500 dark:text-[#a1968a]">
                          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Event Date</span>
                        </dt>
                        <dd className="font-semibold text-stone-900 tabular-nums dark:text-[#f5ebd6]">
                          {formatReservationDate(eventDate)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3 py-2.5">
                        <dt className="flex items-center gap-1.5 text-stone-500 dark:text-[#a1968a]">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Schedule</span>
                        </dt>
                        <dd className="font-semibold text-stone-900 tabular-nums dark:text-[#f5ebd6]">
                          {serviceWindow}
                        </dd>
                      </div>
                    </dl>

                    {customizableStations.length > 0 && Object.keys(bookingMenuSelections).length > 0 ? (
                      <div className="mt-4 rounded-xl border border-stone-200/80 bg-[#faf7f2]/75 px-3.5 py-2.5 dark:border-white/[0.08] dark:bg-white/[0.02]">
                        <p className="text-[11px] font-bold tracking-[0.16em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                          Selected Dishes ({customizableStations.length})
                        </p>
                        <ul className="mt-1.5 space-y-1 text-xs text-stone-700 dark:text-[#d2c4aa]">
                          {customizableStations.map((station) => (
                            <li key={station.title} className="truncate">
                              <span className="font-medium text-stone-600 dark:text-[#c7baa3]">{station.title}:</span>{' '}
                              <span className="font-bold text-stone-950 dark:text-[#fbf0d4]">
                                {bookingMenuSelections[station.title] || 'Pending choice'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <div className="mt-4 rounded-xl border border-stone-200/80 bg-[#faf7f2]/75 px-3.5 py-2.5 text-xs text-stone-700 dark:border-white/[0.08] dark:bg-white/[0.02] dark:text-[#d2c4aa]">
                        <p className="text-[11px] font-bold tracking-[0.16em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                          Included Spread Dishes
                        </p>
                        <ul className="mt-1.5 space-y-1 text-xs">
                          {Object.entries(
                            buildBreakfastSpreadMenuMap(bookingBreakfastSpread),
                          ).map(([station, dishes]) => (
                            <li key={station} className="leading-snug">
                              <span className="font-medium text-stone-600 dark:text-[#c7baa3]">{station}:</span>{' '}
                              <span className="font-bold text-stone-950 dark:text-[#fbf0d4]">{dishes}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="mt-4 space-y-2 text-xs leading-relaxed text-stone-600 dark:text-[#b5aa9c]">
                      <p className="flex items-start gap-2">
                        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                        <span>
                          Includes styled buffet setup, electric warmers, chilled ice tanks, ambient heat lamps, full glassware &amp; cutlery, and uniformed staff.
                        </span>
                      </p>
                      <p className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                        <span>
                          {mobilizesFreeLucban
                            ? 'Free transport & mobilization within Lucban for this package.'
                            : 'Mobilization within Lucban can be coordinated with our team upon confirmation.'}
                        </span>
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 border-t border-stone-200 pt-4 text-xs text-stone-600 dark:border-white/[0.08] dark:text-[#b5aa9c]">
                <p className="font-medium text-stone-800 dark:text-[#efe7d8]">
                  Prefer direct coordination?
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  <a
                    href={CATERING_CONTACT.phoneHref}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#7c530e] tabular-nums hover:underline dark:text-[#e2bd72]"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{CATERING_CONTACT.phoneDisplay}</span>
                  </a>
                  <a
                    href={`mailto:${CATERING_CONTACT.email}`}
                    className="inline-flex min-w-0 items-center gap-1.5 break-all hover:underline"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{CATERING_CONTACT.email}</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
});
