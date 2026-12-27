import {memo, useCallback, useEffect, useMemo, useRef, useState, type FormEvent} from 'react';
import {
  AlertCircle,
  CalendarDays,
  CalendarPlus,
  Check,
  Clock,
  Copy,
  Download,
  Mail,
  MapPin,
  MessageSquareText,
  Minus,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import {HOURS_SUMMARY, getStoreHoursForDate} from '../data/hours';
import {RESTAURANT_PHONE} from '../data/reviews';
import {
  buildConfirmationMailtoUrl,
  buildConfirmationSmsUrl,
  buildGoogleCalendarUrl,
  buildReservationConfirmationText,
  downloadReservationIcs,
} from '../utils/calendar';
import {Button, ButtonLink, IconButton, getSegmentedTabClass, getSelectionButtonClass} from './ui/Button';
import {
  DEFAULT_MAX_TABLES_PER_SLOT,
  MY_RESERVATION_STORAGE_KEY,
  RESERVATION_TIME_SLOTS,
  SEATING_PREFERENCES,
  addDaysToIsoDate,
  cancelReservation,
  createReservation,
  fetchReservationAvailability,
  formatManilaClockTime,
  formatReservationDate,
  getDefaultReservationDateAndTime,
  getManilaNowParts,
  getReservationSlotsForDate,
  getSlotAvailabilityStatus,
  getUpcomingDateOptions,
  isTimeSlotAvailable,
  isValidReservationRecord,
  lookupReservationByPhone,
  lookupReservationStatus,
  type SeatingPreference,
  type SlotAvailabilityInfo,
  type SlotAvailabilityStatus,
  type StoredBookingState,
  type TimeSlot,
} from '../data/reservations';

const QUICK_PARTY_SIZES = [1, 2, 3, 4, 5, 6, 7, 8] as const;
const MAX_GROUP_SIZE = 100;

const TIME_SLOT_STYLES: Record<
  SlotAvailabilityStatus,
  {
    cardClass: string;
    timeClass: string;
    statusClass: string;
    countClass: string;
  }
> = {
  selected: {
    cardClass:
      'border-[#9a6b16] bg-gradient-to-br from-[#fbf3e4] via-[#f5e7cb] to-[#eddcb8] text-[#2b1d0e] shadow-[0_0_0_1px_rgba(154,107,22,0.22),0_10px_24px_-10px_rgba(154,107,22,0.32),inset_0_1px_0_rgba(255,255,255,0.75)] dark:border-[#cfa24a] dark:bg-gradient-to-br dark:from-[#2b1f12] dark:via-[#1f160d] dark:to-[#140e09] dark:text-[#fbf0d4] dark:shadow-[0_0_0_1px_rgba(207,162,74,0.38),0_12px_28px_-10px_rgba(207,162,74,0.42),inset_0_1px_0_rgba(248,237,210,0.14)]',
    timeClass: 'text-[#2b1d0e] dark:text-[#fbf0d4]',
    statusClass: 'text-[#7c530e] dark:text-[#e8c77c]',
    countClass: 'text-[#7c530e] dark:text-[#e8c77c]',
  },
  few_slots_left: {
    cardClass:
      'border-[#b7791f]/45 bg-[#fffaf0] text-stone-900 shadow-[0_1px_2px_rgba(154,107,22,0.08)] hover:-translate-y-0.5 hover:border-[#9a6b16] hover:bg-[#fef3dc] hover:shadow-[0_8px_20px_-8px_rgba(154,107,22,0.25)] active:translate-y-0 active:scale-[0.985] dark:border-[#cfa24a]/35 dark:bg-gradient-to-b dark:from-[#1d150d] dark:to-[#130e09] dark:text-[#f5ebd6] dark:hover:border-[#e2bd72]/75 dark:hover:from-[#271d12] dark:hover:to-[#18120c] dark:hover:shadow-[0_10px_24px_-10px_rgba(226,199,124,0.28)]',
    timeClass: 'text-stone-900 dark:text-[#f8edd2]',
    statusClass: 'text-[#9a5409] dark:text-[#f0c46c]',
    countClass: 'text-[#8a5d10] dark:text-[#e2bd72]',
  },
  available: {
    cardClass:
      'border-stone-200/95 bg-white text-stone-900 shadow-[0_1px_2px_rgba(28,25,23,0.04)] hover:-translate-y-0.5 hover:border-[#9a6b16]/60 hover:bg-[#faf7f2] hover:shadow-[0_8px_20px_-8px_rgba(43,29,14,0.14)] active:translate-y-0 active:scale-[0.985] dark:border-[#cfa24a]/18 dark:bg-gradient-to-b dark:from-[#17120e] dark:to-[#100c09] dark:text-[#efe7d8] dark:hover:border-[#cfa24a]/60 dark:hover:from-[#211912] dark:hover:to-[#15100c] dark:hover:shadow-[0_10px_24px_-10px_rgba(207,162,74,0.24)]',
    timeClass: 'text-stone-900 dark:text-[#f5ebd6]',
    statusClass: 'text-stone-600 dark:text-[#b5aa9c]',
    countClass: 'text-stone-600 dark:text-[#c8bca9]',
  },
  fully_booked: {
    cardClass:
      'cursor-not-allowed border-stone-200/85 bg-stone-100/80 text-stone-500 dark:border-white/[0.08] dark:bg-[#120e0b]/85 dark:text-[#a19280]',
    timeClass: 'text-stone-500 dark:text-[#a89987]',
    statusClass: 'text-rose-700/85 dark:text-[#e09f94]',
    countClass: 'text-stone-500 dark:text-[#9c8d7b]',
  },
  unavailable: {
    cardClass:
      'cursor-not-allowed border-stone-200/70 bg-stone-50/80 text-stone-500 opacity-85 dark:border-white/[0.06] dark:bg-[#0e0b09]/75 dark:text-[#8e8274]',
    timeClass: 'text-stone-500 dark:text-[#968a7c]',
    statusClass: 'text-stone-600 dark:text-[#8f8375]',
    countClass: 'text-stone-500 dark:text-[#8f8375]',
  },
};

export const ReservationSection = memo(function ReservationSection() {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const defaults = useMemo(() => getDefaultReservationDateAndTime(), []);
  const manilaNow = useMemo(() => getManilaNowParts(new Date(nowMs)), [nowMs]);
  const todayIso = manilaNow.isoDate;
  const manilaClockLabel = useMemo(() => formatManilaClockTime(new Date(nowMs)), [nowMs]);
  const maxDateIso = useMemo(() => addDaysToIsoDate(todayIso, 60), [todayIso]);
  const dateOptions = useMemo(() => getUpcomingDateOptions(7, new Date(nowMs)), [nowMs]);

  const [selectedDate, setSelectedDate] = useState(defaults.date);
  const [selectedTime, setSelectedTime] = useState(defaults.time);
  const [activePeriod, setActivePeriod] = useState<TimeSlot['period']>(
    () => RESERVATION_TIME_SLOTS.find((s) => s.label === defaults.time)?.period ?? 'Dinner',
  );
  const [partySize, setPartySize] = useState(2);
  const [groupInput, setGroupInput] = useState('10');
  const [isGroupMode, setIsGroupMode] = useState(false);
  const [seating, setSeating] = useState<SeatingPreference>('Any');
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [maxTablesPerSlot, setMaxTablesPerSlot] = useState<number>(DEFAULT_MAX_TABLES_PER_SLOT);
  const [slotAvailability, setSlotAvailability] = useState<Record<string, SlotAvailabilityInfo>>({});
  const [loadedDate, setLoadedDate] = useState<string | null>(null);
  const [isLoadingAvailability, setIsLoadingAvailability] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const [availabilityNonce, setAvailabilityNonce] = useState(0);

  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [booking, setBooking] = useState<StoredBookingState | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [copiedDetails, setCopiedDetails] = useState(false);

  const [asideMode, setAsideMode] = useState<'summary' | 'lookup'>('summary');
  const [lookupCode, setLookupCode] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);

  const lookupCodeInputRef = useRef<HTMLInputElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const lookupFocusTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (lookupFocusTimerRef.current !== null) window.clearTimeout(lookupFocusTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let parsedBooking: StoredBookingState | null = null;
    try {
      const saved = window.localStorage.getItem(MY_RESERVATION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed &&
          isValidReservationRecord(parsed.reservation) &&
          typeof parsed.manageToken === 'string'
        ) {
          parsedBooking = parsed;
          setBooking(parsed);
        }
      }
    } catch {
      // Ignore storage access errors
    }

    if (parsedBooking?.manageToken) {
      void lookupReservationStatus(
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
                window.localStorage.removeItem(MY_RESERVATION_STORAGE_KEY);
              } catch {
                // Ignore storage errors
              }
              return null;
            });
            return;
          }
          setBooking((current) => {
            if (!current || current.reservation.referenceCode !== latest.referenceCode) {
              return current;
            }
            const nextState: StoredBookingState = {...current, reservation: latest};
            try {
              window.localStorage.setItem(MY_RESERVATION_STORAGE_KEY, JSON.stringify(nextState));
            } catch {
              // Ignore storage errors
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

  useEffect(() => {
    const tickClock = () => setNowMs(Date.now());
    const intervalId = window.setInterval(tickClock, 30_000);
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        tickClock();
        setAvailabilityNonce((n) => n + 1);
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, []);

  useEffect(() => {
    const refreshTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setAvailabilityNonce((n) => n + 1);
      }
    }, 60_000);
    return () => window.clearInterval(refreshTimer);
  }, []);

  useEffect(() => {
    if (selectedDate < todayIso || selectedDate > maxDateIso) {
      setSlotAvailability({});
      setLoadedDate(null);
      setIsLoadingAvailability(false);
      setAvailabilityError('');
      return;
    }
    const controller = new AbortController();
    setIsLoadingAvailability(true);
    setAvailabilityError('');

    void fetchReservationAvailability(selectedDate, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setMaxTablesPerSlot(res.maxTablesPerSlot);
        setSlotAvailability(res.slots);
        setLoadedDate(selectedDate);
        setAvailabilityError('');
      })
      .catch((err) => {
        if (controller.signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
          return;
        }
        setAvailabilityError(
          err instanceof Error && err.message
            ? err.message
            : 'Unable to load live table availability right now.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingAvailability(false);
        }
      });

    return () => controller.abort();
  }, [selectedDate, todayIso, maxDateIso, availabilityNonce]);

  const refreshAvailability = useCallback(() => {
    setNowMs(Date.now());
    setAvailabilityNonce((n) => n + 1);
  }, []);

  const selectedDateCloseLabel =
    getStoreHoursForDate(selectedDate).close === 1440 ? '12:00 MN' : '10:00 PM';

  const hasLoadedSelectedDate = loadedDate === selectedDate;

  const availableSlots = useMemo(() => {
    const currentNow = new Date(nowMs);
    return getReservationSlotsForDate(selectedDate).map((slot) => {
      const timeOpen = isTimeSlotAvailable(selectedDate, slot.minutes, currentNow);
      const capInfo = hasLoadedSelectedDate ? slotAvailability[slot.label] : undefined;
      const remaining = Math.max(
        0,
        Math.min(maxTablesPerSlot, capInfo ? capInfo.remaining : maxTablesPerSlot),
      );
      const isFull = Boolean(capInfo && (capInfo.full || remaining <= 0));
      const available = timeOpen && !isFull;
      const status = getSlotAvailabilityStatus({
        selected: selectedTime === slot.label && available,
        timeOpen,
        isFull,
        remaining,
        maxTablesPerSlot,
      });

      return {
        ...slot,
        timeOpen,
        isFull,
        remaining,
        available,
        status,
      };
    });
  }, [selectedDate, slotAvailability, maxTablesPerSlot, nowMs, selectedTime, hasLoadedSelectedDate]);

  const hasTimeOpenOnDate = availableSlots.some((s) => s.timeOpen);
  const hasAvailableSlotOnDate = availableSlots.some((s) => s.available);
  const selectedSlotInfo = useMemo(
    () => availableSlots.find((s) => s.label === selectedTime && s.available) ?? null,
    [availableSlots, selectedTime],
  );

  const slotsForActivePeriod = useMemo(
    () => availableSlots.filter((slot) => slot.period === activePeriod),
    [availableSlots, activePeriod],
  );

  const periodTabs = useMemo(() => {
    const dinnerRange =
      getStoreHoursForDate(selectedDate).close === 1440 ? '5–11:30' : '5–9:30';
    const meta: ReadonlyArray<{id: TimeSlot['period']; label: string; range: string}> = [
      {id: 'Morning', label: 'Morning', range: '10–10:30'},
      {id: 'Lunch', label: 'Lunch', range: '11–1:30'},
      {id: 'Afternoon', label: 'Afternoon', range: '2–4:30'},
      {id: 'Dinner', label: 'Dinner', range: dinnerRange},
    ];
    return meta.map((item) => {
      const matching = availableSlots.filter((s) => s.period === item.id);
      const openCount = matching.filter((s) => s.available).length;
      return {
        ...item,
        openCount,
        totalCount: matching.length,
      };
    });
  }, [availableSlots, selectedDate]);

  useEffect(() => {
    const currentIsValid = availableSlots.some(
      (s) => s.label === selectedTime && s.available,
    );
    if (!currentIsValid) {
      const firstOpen = availableSlots.find((s) => s.available);
      if (firstOpen) {
        setSelectedTime(firstOpen.label);
        setActivePeriod(firstOpen.period);
      }
    }
  }, [availableSlots, selectedTime]);

  const handleSelectQuickParty = (size: number) => {
    setIsGroupMode(false);
    setPartySize(size);
    setErrorMsg('');
  };

  const handleEnableGroupMode = () => {
    setIsGroupMode(true);
    const nextSize = Math.min(MAX_GROUP_SIZE, partySize < 9 ? 10 : partySize);
    setPartySize(nextSize);
    setGroupInput(String(nextSize));
    setErrorMsg('');
  };

  const handleOpenLookupTab = () => {
    setBooking(null);
    setAsideMode('lookup');
    setLookupError('');
    if (lookupFocusTimerRef.current !== null) {
      window.clearTimeout(lookupFocusTimerRef.current);
    }
    lookupFocusTimerRef.current = window.setTimeout(() => {
      lookupCodeInputRef.current?.focus();
    }, 50);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (selectedDate < todayIso || selectedDate > maxDateIso) {
      setErrorMsg('Reservations can be booked from today up to 60 days in advance.');
      return;
    }

    if (!hasAvailableSlotOnDate || !selectedSlotInfo) {
      setErrorMsg('Please select an available dining time before confirming your reservation.');
      return;
    }

    let effectivePartySize = partySize;
    if (isGroupMode) {
      const parsedGroup = Number.parseInt(groupInput.trim(), 10);
      if (!Number.isInteger(parsedGroup) || parsedGroup < 9 || parsedGroup > MAX_GROUP_SIZE) {
        setErrorMsg(`Group reservations must be between 9 and ${MAX_GROUP_SIZE} guests.`);
        return;
      }
      effectivePartySize = parsedGroup;
    } else if (!Number.isInteger(effectivePartySize) || effectivePartySize < 1) {
      setErrorMsg('Party size must be at least 1 guest.');
      return;
    }

    const trimmedName = guestName.trim();
    const trimmedPhone = guestPhone.trim();
    const phoneDigits = trimmedPhone.replace(/\D/g, '');

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your name (at least 2 characters).');
      return;
    }
    if (phoneDigits.length < 7 || phoneDigits.length > 15 || /^(\d)\1+$/.test(phoneDigits)) {
      setErrorMsg('Please enter a valid mobile or phone number.');
      return;
    }
    if (/(https?:\/\/|www\.)/i.test(trimmedName) || /(https?:\/\/|www\.)/i.test(notes)) {
      setErrorMsg('Website links are not allowed in your name or special requests.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15_000);

    try {
      const freshAvailability = await fetchReservationAvailability(
        selectedDate,
        controller.signal,
      );
      setMaxTablesPerSlot(freshAvailability.maxTablesPerSlot);
      setSlotAvailability(freshAvailability.slots);
      setLoadedDate(selectedDate);
      setAvailabilityError('');

      const freshNow = new Date();
      setNowMs(freshNow.getTime());
      if (!isTimeSlotAvailable(selectedDate, selectedSlotInfo.minutes, freshNow)) {
        setErrorMsg(
          `${selectedTime} is no longer available within operating hours. Please pick another time slot.`,
        );
        return;
      }

      const freshSlotCap = freshAvailability.slots[selectedTime];
      if (!freshSlotCap || freshSlotCap.full || freshSlotCap.remaining <= 0) {
        setErrorMsg(
          `${selectedTime} just filled up (0 tables left). Please select another available time slot.`,
        );
        return;
      }

      const created = await createReservation(
        {
          date: selectedDate,
          time: selectedTime,
          partySize: effectivePartySize,
          name: trimmedName,
          phone: trimmedPhone,
          seating,
          notes: notes.trim(),
          website: honeypot.trim() || undefined,
        },
        controller.signal,
      );

      setBooking(created);
      setConfirmCancel(false);
      setCancelError('');
      setCopiedDetails(false);

      setSlotAvailability((prev) => {
        const current = prev[selectedTime];
        const prevBooked = current ? current.booked : freshSlotCap.booked;
        const limit = freshAvailability.maxTablesPerSlot;
        const nextBooked = Math.min(limit, prevBooked + 1);
        const nextRemaining = Math.max(0, limit - nextBooked);
        return {
          ...prev,
          [selectedTime]: {
            booked: nextBooked,
            remaining: nextRemaining,
            full: nextRemaining <= 0,
          },
        };
      });
      refreshAvailability();

      try {
        window.localStorage.setItem(MY_RESERVATION_STORAGE_KEY, JSON.stringify(created));
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      refreshAvailability();
      const msg =
        err instanceof Error && err.name === 'AbortError'
          ? `Reservation request timed out. Please try again or call ${RESTAURANT_PHONE}.`
          : err instanceof Error && err.message
            ? err.message
            : `Unable to save your reservation. Please try again or call ${RESTAURANT_PHONE}.`;
      setErrorMsg(msg);
    } finally {
      window.clearTimeout(timeoutId);
      setIsSubmitting(false);
    }
  };

  const handleLookupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isLookingUp) return;

    const normalizedCode = lookupCode.trim().toUpperCase();
    const trimmedPhone = lookupPhone.trim();
    const digits = trimmedPhone.replace(/\D/g, '');

    if (!/^BG-\d{4}$/.test(normalizedCode)) {
      setLookupError('Please enter a valid reference code (example: BG-1234).');
      return;
    }
    if (digits.length < 7 || digits.length > 15) {
      setLookupError('Please enter the mobile number used for your booking.');
      return;
    }

    setIsLookingUp(true);
    setLookupError('');

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15_000);

    try {
      const found = await lookupReservationByPhone(
        normalizedCode,
        trimmedPhone,
        controller.signal,
      );
      setBooking({
        reservation: found,
        lookupPhone: trimmedPhone,
      });
      setConfirmCancel(false);
      setCancelError('');
      setCopiedDetails(false);
    } catch (err) {
      setLookupError(
        err instanceof Error && err.name === 'AbortError'
          ? 'Lookup timed out. Please try again.'
          : err instanceof Error && err.message
            ? err.message
            : 'No reservation matched that reference code and mobile number.',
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
      const authPayload = booking.manageToken
        ? {manageToken: booking.manageToken}
        : {phone: booking.lookupPhone ?? booking.reservation.phone};

      await cancelReservation(booking.reservation.referenceCode, authPayload);
      const updated: StoredBookingState = {
        ...booking,
        reservation: {
          ...booking.reservation,
          status: 'cancelled',
        },
      };
      setBooking(updated);
      setConfirmCancel(false);
      if (booking.reservation.date === selectedDate) {
        const cancelledTime = booking.reservation.time;
        setSlotAvailability((prev) => {
          const current = prev[cancelledTime];
          if (!current) return prev;
          const nextBooked = Math.max(0, current.booked - 1);
          const nextRemaining = Math.min(maxTablesPerSlot, Math.max(0, maxTablesPerSlot - nextBooked));
          return {
            ...prev,
            [cancelledTime]: {
              booked: nextBooked,
              remaining: nextRemaining,
              full: nextRemaining <= 0,
            },
          };
        });
      }
      refreshAvailability();

      if (updated.manageToken) {
        try {
          window.localStorage.setItem(MY_RESERVATION_STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // Ignore storage errors
        }
      }
    } catch (err) {
      setCancelError(
        err instanceof Error && err.message
          ? err.message
          : `Could not cancel online. Please call ${RESTAURANT_PHONE}.`,
      );
    } finally {
      setIsCancelling(false);
    }
  };

  const handleStartNewBooking = () => {
    setBooking(null);
    setConfirmCancel(false);
    setCancelError('');
    setNotes('');
    setErrorMsg('');
    setAsideMode('summary');
    setCopiedDetails(false);
    try {
      window.localStorage.removeItem(MY_RESERVATION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleCopyBookingDetails = async () => {
    if (!booking || !navigator.clipboard?.writeText) return;
    const text = buildReservationConfirmationText(booking.reservation);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDetails(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedDetails(false), 2200);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const inputClass =
    'min-h-[46px] w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 outline-none transition-colors focus:border-[#9a6b16] focus:ring-[3px] focus:ring-[#9a6b16]/15 dark:border-[#cfa24a]/25 dark:bg-black/45 dark:text-[#efe7d8] dark:placeholder:text-[#8d826f] dark:focus:border-[#cfa24a] dark:focus:ring-[#cfa24a]/15';

  return (
    <section
      id="reserve"
      className="scroll-mt-20 border-t border-stone-200 bg-[#f6f1e7] dark:border-white/[0.06] dark:bg-[#0d0a08]"
    >
      <div className="site-container py-14 sm:py-16 lg:py-20">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-3 text-xs font-semibold tracking-[0.26em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
              <span className="inline-block h-px w-7 bg-[#8a5d10] dark:bg-[#cfa24a]" aria-hidden="true" />
              <span>03. Reserve a Table</span>
            </div>

            <h2 className="mt-3 inline-block pb-1 bg-gradient-to-r from-[#2b1d0e] via-[#7c530e] to-[#9a6b16] bg-clip-text font-serif-editorial text-[clamp(2.25rem,4.5vw,3.35rem)] leading-[1.08] font-bold text-balance text-transparent dark:from-[#f8edd2] dark:via-[#e8c77c] dark:to-[#cfa24a]">
              Book your table
            </h2>

            <div className="mt-4 h-px w-16 bg-[#9a6b16] dark:bg-[#cfa24a]" aria-hidden="true" />

            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-stone-600 dark:text-[#b5aa9c]">
              Pick your preferred date, dining time, and party size for dine-in tables. Open Mon–Thu 10:00 AM – 10:00 PM
              and Fri–Sun 10:00 AM – 12:00 MN in Lucban, Quezon.{' '}
              <a
                href="#catering-reserve"
                className="font-semibold text-[#7c530e] underline-offset-4 hover:underline dark:text-[#e2bd72]"
              >
                Booking a catering event instead?
              </a>
            </p>
          </div>

          {!booking && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenLookupTab}
              leftIcon={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
              className="self-start sm:self-end"
            >
              Check or cancel booking
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] 2xl:gap-10">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="min-w-0 rounded-2xl border border-[#9a6b16]/25 bg-white p-4 min-[390px]:p-5 shadow-[0_18px_48px_rgba(43,29,14,0.08)] sm:p-7 dark:border-[#cfa24a]/30 dark:bg-gradient-to-b dark:from-[#17120e] dark:to-[#0f0c09] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="reservation-date-input"
                  className="text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]"
                >
                  1. Select Date
                </label>
                <span className="text-xs text-stone-500 tabular-nums dark:text-[#a1968a]">
                  {formatReservationDate(selectedDate)}
                </span>
              </div>

              <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
                {dateOptions.map((opt) => {
                  const isActive = selectedDate === opt.iso;
                  return (
                    <button
                      key={opt.iso}
                      type="button"
                      onClick={() => {
                        setSelectedDate(opt.iso);
                        setErrorMsg('');
                      }}
                      aria-pressed={isActive}
                      className={`${getSelectionButtonClass({active: isActive})} min-h-[56px] min-w-[86px] shrink-0 flex-col items-start justify-center px-3.5 py-2 text-left`}
                    >
                      <span className="block text-[11px] font-semibold tracking-wide text-[#8a5d10] dark:text-[#cfa24a]">
                        {opt.kicker}
                      </span>
                      <span className="mt-0.5 block text-xs font-medium whitespace-nowrap tabular-nums">
                        {opt.shortDate}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-2.5 flex items-center gap-3">
                <CalendarDays className="h-4 w-4 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                <input
                  id="reservation-date-input"
                  type="date"
                  value={selectedDate}
                  min={todayIso}
                  max={maxDateIso}
                  onChange={(e) => {
                    if (e.target.value) {
                      setSelectedDate(e.target.value);
                      setErrorMsg('');
                    }
                  }}
                  aria-label="Choose a custom reservation date"
                  className={`${inputClass} max-w-full min-[360px]:max-w-[220px] tabular-nums`}
                />
              </div>
            </div>

            <div className="mt-6 border-t border-stone-200 pt-6 dark:border-white/[0.08]">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span className="text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                  2. Select Time
                </span>
                <span className="text-xs text-stone-600 tabular-nums dark:text-[#b5aa9c]">
                  Max {maxTablesPerSlot} tables per slot · {manilaClockLabel} PH Time · Closes{' '}
                  {selectedDateCloseLabel}
                </span>
              </div>

              {selectedDate < todayIso || selectedDate > maxDateIso ? (
                <div className="mt-3.5 rounded-xl border border-stone-200 bg-[#faf7f2] p-4 text-sm text-stone-700 dark:border-white/10 dark:bg-black/35 dark:text-[#d2c4aa]">
                  <p>
                    Online reservations are open from today up to 60 days ahead in Philippine
                    Standard Time.
                  </p>
                  <div className="mt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedDate(defaults.date);
                        setErrorMsg('');
                      }}
                    >
                      Jump to nearest open date
                    </Button>
                  </div>
                </div>
              ) : availabilityError && !hasLoadedSelectedDate ? (
                <div
                  role="alert"
                  className="mt-3.5 rounded-xl border border-rose-300/80 bg-rose-50/70 p-4 text-xs text-rose-900 dark:border-rose-400/30 dark:bg-rose-950/25 dark:text-rose-200"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">Unable to load real-time table availability</p>
                      <p className="mt-1 text-rose-800/90 dark:text-rose-200/85">
                        {availabilityError}
                      </p>
                      <div className="mt-3">
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={refreshAvailability}
                          leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                        >
                          Retry availability
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : isLoadingAvailability && !hasLoadedSelectedDate ? (
                <div className="mt-3.5" aria-busy="true" aria-live="polite">
                  <span className="sr-only">Loading available dining times…</span>
                  <div className="grid grid-cols-2 gap-2 min-[390px]:grid-cols-3 sm:grid-cols-4">
                    {Array.from({length: 6}, (_, idx) => (
                      <div
                        key={idx}
                        className="h-[54px] animate-pulse rounded-xl border border-stone-200/80 bg-stone-100/80 px-2.5 py-2 sm:h-[58px] dark:border-[#cfa24a]/12 dark:bg-[#17120e]/85"
                      >
                        <div className="h-3.5 w-14 rounded bg-stone-200 dark:bg-white/10" />
                        <div className="mt-2.5 h-2.5 w-10 rounded bg-stone-200/80 dark:bg-white/[0.06]" />
                      </div>
                    ))}
                  </div>
                </div>
              ) : !hasTimeOpenOnDate ? (
                <div className="mt-3.5 rounded-xl border border-stone-200 bg-[#faf7f2] p-4 text-sm text-stone-700 dark:border-[#cfa24a]/20 dark:bg-[#140f0b] dark:text-[#d2c4aa]">
                  <p className="font-semibold text-stone-900 dark:text-[#f8edd2]">
                    No remaining dining slots today
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-[#a1968a]">
                    All online booking cutoffs for {formatReservationDate(selectedDate)} have passed
                    (closing time {selectedDateCloseLabel} PH Time).
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedDate(addDaysToIsoDate(todayIso, 1));
                        setErrorMsg('');
                      }}
                    >
                      Book for Tomorrow
                    </Button>
                    <span className="text-xs text-stone-500 dark:text-[#a1968a]">
                      or call{' '}
                      <a
                        href="tel:+639207975069"
                        className="font-semibold text-[#7c530e] underline-offset-4 hover:underline tabular-nums dark:text-[#e2bd72]"
                      >
                        {RESTAURANT_PHONE}
                      </a>
                    </span>
                  </div>
                </div>
              ) : (
                <>
                  {availabilityError && (
                    <div
                      role="status"
                      className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/70 bg-amber-50/75 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-400/25 dark:bg-amber-950/25 dark:text-amber-200"
                    >
                      <span>Showing last synced slots · Live check paused.</span>
                      <button
                        type="button"
                        onClick={refreshAvailability}
                        className="inline-flex cursor-pointer items-center gap-1 font-semibold underline underline-offset-4 hover:opacity-80"
                      >
                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
                        <span>Refresh</span>
                      </button>
                    </div>
                  )}

                  {!hasAvailableSlotOnDate ? (
                    <div className="mt-3 rounded-xl border border-amber-300/70 bg-amber-50/80 p-3.5 text-xs text-amber-950 dark:border-[#cfa24a]/35 dark:bg-[#1b140d] dark:text-[#f0d89d]">
                      <p className="font-semibold">
                        All dining tables for {formatReservationDate(selectedDate)} are fully
                        booked
                      </p>
                      <p className="mt-1 text-amber-900/85 dark:text-[#c7b79b]">
                        Select another date above or call {RESTAURANT_PHONE} for waitlist inquiries.
                      </p>
                    </div>
                  ) : (
                    selectedSlotInfo && (
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 dark:text-[#b5aa9c]">
                        <p className="tabular-nums">
                          Selected:{' '}
                          <span className="font-semibold text-stone-900 dark:text-[#f8edd2]">
                            {selectedSlotInfo.label}
                          </span>{' '}
                          <span aria-hidden="true">·</span>{' '}
                          <span className="text-[#7c530e] dark:text-[#e2bd72]">
                            {selectedSlotInfo.remaining} of {maxTablesPerSlot}{' '}
                            {selectedSlotInfo.remaining === 1 ? 'table' : 'tables'} available
                          </span>
                        </p>
                        <button
                          type="button"
                          onClick={refreshAvailability}
                          disabled={isLoadingAvailability}
                          aria-label="Refresh live table availability"
                          className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#8a5d10] transition-colors hover:text-[#664308] disabled:opacity-50 dark:text-[#cfa24a] dark:hover:text-[#f8edd2]"
                        >
                          <RefreshCw
                            className={`h-3 w-3 ${isLoadingAvailability ? 'animate-spin' : ''}`}
                            aria-hidden="true"
                          />
                          <span>{isLoadingAvailability ? 'Syncing…' : 'Sync'}</span>
                        </button>
                      </div>
                    )
                  )}

                  <div
                    role="tablist"
                    aria-label="Dining time period"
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
                    aria-label="Dining time"
                    className="mt-2.5 grid grid-cols-2 gap-2 min-[390px]:grid-cols-3 sm:grid-cols-4"
                  >
                    {slotsForActivePeriod.map((slot) => {
                      const styleMeta = TIME_SLOT_STYLES[slot.status];
                      const statusLabel =
                        slot.status === 'selected'
                          ? `${slot.remaining} left`
                          : slot.status === 'few_slots_left'
                            ? `${slot.remaining} left`
                            : slot.status === 'available'
                              ? `${slot.remaining} left`
                              : slot.status === 'fully_booked'
                                ? 'Full'
                                : 'Passed';
                      const isActive = slot.status === 'selected';

                      return (
                        <button
                          key={slot.label}
                          type="button"
                          role="radio"
                          aria-checked={isActive}
                          aria-label={`${slot.label}, ${
                            slot.status === 'selected'
                              ? `Selected, ${slot.remaining} of ${maxTablesPerSlot} tables left`
                              : slot.status === 'fully_booked'
                                ? 'Fully Booked'
                                : slot.status === 'unavailable'
                                  ? 'Unavailable'
                                  : `Available, ${slot.remaining} of ${maxTablesPerSlot} tables left`
                          }`}
                          disabled={!slot.available}
                          onClick={() => {
                            setSelectedTime(slot.label);
                            setErrorMsg('');
                          }}
                          className={`group relative flex min-h-[54px] w-full cursor-pointer flex-col justify-between rounded-xl border px-2.5 py-2 text-left select-none transition-[transform,color,background-color,border-color,box-shadow,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a6b16] disabled:cursor-not-allowed motion-reduce:transform-none motion-reduce:transition-none sm:min-h-[58px] sm:px-3 dark:focus-visible:outline-[#cfa24a] ${styleMeta.cardClass}`}
                        >
                          <span
                            className={`block text-[13.5px] leading-tight font-semibold tracking-tight whitespace-nowrap tabular-nums sm:text-sm ${styleMeta.timeClass}`}
                          >
                            {slot.label}
                          </span>

                          <span
                            className={`mt-1.5 flex w-full items-center gap-1 truncate text-[10.5px] leading-none font-medium tabular-nums ${styleMeta.statusClass}`}
                          >
                            {isActive && (
                              <Check className="h-3 w-3 shrink-0" strokeWidth={2.75} aria-hidden="true" />
                            )}
                            <span className="truncate">{statusLabel}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="mt-6 border-t border-stone-200 pt-6 dark:border-white/[0.08]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                  3. Party Size
                </span>
                <span className="text-xs font-medium text-[#7c530e] tabular-nums dark:text-[#e2bd72]">
                  {partySize} {partySize === 1 ? 'guest' : 'guests'}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-2 min-[390px]:grid-cols-5">
                {QUICK_PARTY_SIZES.map((size) => {
                  const isActive = !isGroupMode && partySize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => handleSelectQuickParty(size)}
                      aria-pressed={isActive}
                      className={`${getSelectionButtonClass({active: isActive})} w-full !px-0 text-sm tabular-nums`}
                    >
                      {size}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={handleEnableGroupMode}
                  aria-pressed={isGroupMode}
                  className={`${getSelectionButtonClass({active: isGroupMode})} col-span-4 w-full !px-2 text-xs whitespace-nowrap min-[390px]:col-span-2 sm:text-sm`}
                >
                  9+ Group
                </button>
              </div>

              {isGroupMode && (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center rounded-xl border border-[#9a6b16]/35 bg-[#faf7f2] p-0.5 dark:border-[#cfa24a]/35 dark:bg-black/45">
                    <IconButton
                      variant="ghost"
                      size="md"
                      onClick={() => {
                        const next = Math.max(9, partySize - 1);
                        setPartySize(next);
                        setGroupInput(String(next));
                      }}
                      disabled={partySize <= 9}
                      aria-label="Decrease group size"
                    >
                      <Minus className="h-4 w-4 text-[#7c530e] dark:text-[#e2bd72]" aria-hidden="true" />
                    </IconButton>
                    <label className="inline-flex items-center gap-1.5 px-2 text-sm font-semibold text-stone-900 dark:text-[#f8edd2]">
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={3}
                        aria-label="Number of guests"
                        value={groupInput}
                        onChange={(e) => {
                          const digitsOnly = e.target.value.replace(/\D/g, '');
                          if (!digitsOnly) {
                            setGroupInput('');
                            if (errorMsg) setErrorMsg('');
                            return;
                          }
                          const parsed = Number.parseInt(digitsOnly, 10);
                          if (Number.isFinite(parsed)) {
                            const clampedInput = Math.min(MAX_GROUP_SIZE, Math.max(1, parsed));
                            setGroupInput(parsed > MAX_GROUP_SIZE ? String(clampedInput) : digitsOnly);
                            setPartySize(Math.min(MAX_GROUP_SIZE, Math.max(9, parsed)));
                            if (errorMsg) setErrorMsg('');
                          }
                        }}
                        onBlur={() => {
                          const parsed = Number.parseInt(groupInput, 10);
                          const normalized = Number.isFinite(parsed)
                            ? Math.min(MAX_GROUP_SIZE, Math.max(9, parsed))
                            : 9;
                          setPartySize(normalized);
                          setGroupInput(String(normalized));
                        }}
                        className="w-12 rounded bg-transparent py-1 text-center text-sm font-semibold text-stone-900 tabular-nums focus:bg-[#9a6b16]/10 focus:outline-none dark:text-[#f8edd2] dark:focus:bg-[#cfa24a]/15"
                      />
                      <span className="pr-1.5 select-none">guests</span>
                    </label>
                    <IconButton
                      variant="ghost"
                      size="md"
                      onClick={() => {
                        const next = Math.min(MAX_GROUP_SIZE, Math.max(9, partySize) + 1);
                        setPartySize(next);
                        setGroupInput(String(next));
                        if (errorMsg) setErrorMsg('');
                      }}
                      disabled={partySize >= MAX_GROUP_SIZE}
                      aria-label="Increase group size"
                    >
                      <Plus className="h-4 w-4 text-[#7c530e] dark:text-[#e2bd72]" aria-hidden="true" />
                    </IconButton>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 border-t border-stone-200 pt-6 dark:border-white/[0.08]">
              <span className="block text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                4. Guest Details
              </span>

              <div
                className="mt-3 grid grid-cols-1 gap-2 min-[360px]:grid-cols-3"
                role="radiogroup"
                aria-label="Seating preference"
              >
                {SEATING_PREFERENCES.map((option) => {
                  const isActive = seating === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => setSeating(option)}
                      className={`${getSelectionButtonClass({active: isActive, size: 'sm'})} w-full !px-2 text-xs whitespace-nowrap sm:!px-3.5`}
                    >
                      {option === 'Any' ? 'Any seating' : option}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="res-name" className="mb-1.5 block text-xs text-stone-700 dark:text-[#d2c4aa]">
                    Full Name <span className="text-[#8a5d10] dark:text-[#cfa24a]">*</span>
                  </label>
                  <input
                    id="res-name"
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
                  <label htmlFor="res-phone" className="mb-1.5 block text-xs text-stone-700 dark:text-[#d2c4aa]">
                    Mobile Number <span className="text-[#8a5d10] dark:text-[#cfa24a]">*</span>
                  </label>
                  <input
                    id="res-phone"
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
                <label htmlFor="res-notes" className="mb-1.5 block text-xs text-stone-700 dark:text-[#d2c4aa]">
                  Special Requests (Optional)
                </label>
                <textarea
                  id="res-notes"
                  rows={2}
                  maxLength={240}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Birthday, high chair, or allergies"
                  className={`${inputClass} resize-y`}
                />
                <p className="mt-1 text-right text-xs text-stone-500 tabular-nums dark:text-[#a1968a]">
                  {notes.length}/240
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
              loadingText="Confirming Reservation…"
              disabled={!hasLoadedSelectedDate || !hasAvailableSlotOnDate || !selectedSlotInfo}
              leftIcon={<CalendarDays className="h-4 w-4" aria-hidden="true" />}
              className="mt-2"
            >
              Reserve Table
            </Button>

            <p className="mt-2.5 text-center text-[11px] leading-relaxed text-stone-500 dark:text-[#a1968a]">
              Limit of 1 booking per time slot and up to 3 active upcoming bookings per mobile
              number.
            </p>
          </form>

          <aside className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#9a6b16]/25 bg-white p-4 min-[390px]:p-5 shadow-sm sm:p-7 dark:border-[#cfa24a]/30 dark:bg-gradient-to-br dark:from-[#1f150d] dark:via-[#15100b] dark:to-[#0e0a07] dark:shadow-none">
            {booking ? (
              <div className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-semibold tracking-[0.22em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                      {booking.reservation.status === 'cancelled'
                        ? 'Reservation Cancelled'
                        : 'Table Confirmed'}
                    </span>
                    <span className="font-mono text-sm font-semibold text-stone-900 tabular-nums dark:text-[#f8edd2]">
                      {booking.reservation.referenceCode}
                    </span>
                  </div>

                  <h3 className="mt-3 break-words font-serif-editorial text-3xl font-bold text-stone-900 dark:text-[#fbf0d4]">
                    {booking.reservation.status === 'cancelled'
                      ? `Cancelled for ${booking.reservation.name}`
                      : `See you soon, ${booking.reservation.name}`}
                  </h3>

                  {booking.reservation.status === 'confirmed' && (
                    <div className="mt-2 space-y-1">
                      <p className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Your table request is saved with Backyard Grill.</span>
                      </p>
                      {booking.emailConfirmationSent && booking.reservation.email && (
                        <p className="flex items-center gap-2 text-xs text-stone-600 dark:text-[#d2c4aa]">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                          <span className="break-all">
                            Confirmation email sent to {booking.reservation.email}.
                          </span>
                        </p>
                      )}
                    </div>
                  )}

                  <dl className="mt-5 divide-y divide-stone-200 border-y border-stone-200 text-sm dark:divide-white/[0.08] dark:border-white/[0.08]">
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                      <dt className="text-stone-500 dark:text-[#a1968a]">Date</dt>
                      <dd className="text-right font-medium text-stone-900 tabular-nums dark:text-[#f5ebd6]">
                        {formatReservationDate(booking.reservation.date)}
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                      <dt className="text-stone-500 dark:text-[#a1968a]">Time</dt>
                      <dd className="text-right font-medium text-stone-900 tabular-nums dark:text-[#f5ebd6]">
                        {booking.reservation.time}
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                      <dt className="text-stone-500 dark:text-[#a1968a]">Party Size</dt>
                      <dd className="text-right font-medium text-stone-900 tabular-nums dark:text-[#f5ebd6]">
                        {booking.reservation.partySize}{' '}
                        {booking.reservation.partySize === 1 ? 'guest' : 'guests'}
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                      <dt className="text-stone-500 dark:text-[#a1968a]">Seating</dt>
                      <dd className="text-right font-medium text-stone-900 dark:text-[#f5ebd6]">
                        {booking.reservation.seating === 'Any'
                          ? 'Best available'
                          : booking.reservation.seating}
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                      <dt className="text-stone-500 dark:text-[#a1968a]">Contact</dt>
                      <dd className="text-right font-medium break-all text-stone-900 tabular-nums dark:text-[#f5ebd6]">
                        {booking.reservation.phone}
                      </dd>
                    </div>
                    {booking.reservation.email && (
                      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                        <dt className="text-stone-500 dark:text-[#a1968a]">Email</dt>
                        <dd className="text-right font-medium break-all text-stone-900 dark:text-[#f5ebd6]">
                          {booking.reservation.email}
                        </dd>
                      </div>
                    )}
                    {booking.reservation.notes && (
                      <div className="py-3">
                        <dt className="text-stone-500 dark:text-[#a1968a]">Notes</dt>
                        <dd className="mt-1 break-words font-serif-editorial text-lg text-[#7c530e] italic dark:text-[#e2bd72]">
                          “{booking.reservation.notes}”
                        </dd>
                      </div>
                    )}
                  </dl>

                  {booking.reservation.status === 'confirmed' && (
                    <div className="mt-5 space-y-3 rounded-xl border border-stone-200 bg-[#faf7f2] p-3.5 dark:border-white/[0.08] dark:bg-black/30">
                      <div>
                        <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                          Add to Calendar
                        </p>
                        <div className="mt-2 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
                          <ButtonLink
                            href={buildGoogleCalendarUrl(booking.reservation)}
                            target="_blank"
                            rel="noopener noreferrer"
                            variant="secondary"
                            size="xs"
                            leftIcon={<CalendarPlus className="h-3.5 w-3.5 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />}
                          >
                            Google Calendar
                          </ButtonLink>
                          <Button
                            variant="secondary"
                            size="xs"
                            onClick={() => downloadReservationIcs(booking.reservation)}
                            leftIcon={<Download className="h-3.5 w-3.5 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />}
                          >
                            Save .ics
                          </Button>
                        </div>
                      </div>

                      <div className="border-t border-stone-200/80 pt-3 dark:border-white/[0.06]">
                        <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                          Confirmation Copy
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <ButtonLink
                            href={buildConfirmationMailtoUrl(booking.reservation)}
                            variant="secondary"
                            size="xs"
                            className="flex-1"
                            leftIcon={<Mail className="h-3.5 w-3.5 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />}
                          >
                            Email
                          </ButtonLink>
                          <ButtonLink
                            href={buildConfirmationSmsUrl(booking.reservation)}
                            variant="secondary"
                            size="xs"
                            className="flex-1"
                            leftIcon={<MessageSquareText className="h-3.5 w-3.5 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />}
                          >
                            SMS
                          </ButtonLink>
                          <Button
                            variant="secondary"
                            size="xs"
                            onClick={() => void handleCopyBookingDetails()}
                            className="flex-1"
                            leftIcon={
                              copiedDetails ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
                              ) : (
                                <Copy className="h-3.5 w-3.5 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                              )
                            }
                          >
                            {copiedDetails ? 'Copied!' : 'Copy'}
                          </Button>
                        </div>
                      </div>

                      <p className="text-[11px] leading-relaxed text-stone-500 dark:text-[#a1968a]">
                        Keep your code <strong className="font-mono text-stone-800 dark:text-[#f8edd2]">{booking.reservation.referenceCode}</strong> and mobile number handy to check or cancel from any device.
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-6 space-y-3">
                  {cancelError && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-300">{cancelError}</p>
                  )}

                  {booking.reservation.status === 'confirmed' &&
                    (confirmCancel ? (
                      <div className="rounded-xl border border-red-300 bg-red-50/90 p-3.5 dark:border-red-400/35 dark:bg-red-950/25">
                        <p className="text-xs font-medium text-stone-800 dark:text-[#f5ebd6]">
                          Cancel reservation {booking.reservation.referenceCode}?
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={handleCancelBooking}
                            isLoading={isCancelling}
                            loadingText="Cancelling…"
                          >
                            Yes, cancel booking
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isCancelling}
                            onClick={() => {
                              setConfirmCancel(false);
                              setCancelError('');
                            }}
                          >
                            Keep table
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        variant="dangerOutline"
                        size="md"
                        fullWidth
                        onClick={() => {
                          setConfirmCancel(true);
                          setCancelError('');
                        }}
                      >
                        Cancel reservation
                      </Button>
                    ))}

                  <Button
                    variant="outline"
                    size="md"
                    fullWidth
                    onClick={handleStartNewBooking}
                  >
                    Book another table
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex h-full flex-col justify-between">
                <div>
                  <div
                    role="tablist"
                    aria-label="Booking panel mode"
                    className="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-stone-200 bg-[#faf7f2] p-1 dark:border-white/10 dark:bg-black/35"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={asideMode === 'summary'}
                      onClick={() => setAsideMode('summary')}
                      className={`${getSegmentedTabClass(asideMode === 'summary')} w-full min-w-0 justify-center !px-2 text-[11px] min-[390px]:!px-3 min-[390px]:text-xs`}
                    >
                      <span className="truncate">Booking Summary</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={asideMode === 'lookup'}
                      onClick={() => {
                        setAsideMode('lookup');
                        setLookupError('');
                      }}
                      className={`${getSegmentedTabClass(asideMode === 'lookup')} w-full min-w-0 justify-center !px-2 text-[11px] min-[390px]:!px-3 min-[390px]:text-xs`}
                    >
                      <span className="truncate">Check / Cancel</span>
                    </button>
                  </div>

                  {asideMode === 'lookup' ? (
                    <form onSubmit={handleLookupSubmit} noValidate className="space-y-4">
                      <div>
                        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                          Find Your Reservation
                        </p>
                        <h3 className="mt-2 font-serif-editorial text-3xl font-bold text-stone-900 dark:text-[#fbf0d4]">
                          Check or cancel anytime
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-[#a1968a]">
                          Switched phones or cleared your browser? Enter your booking reference code
                          and the mobile number you used.
                        </p>
                      </div>

                      <div>
                        <label
                          htmlFor="lookup-ref-code"
                          className="mb-1.5 block text-xs text-stone-700 dark:text-[#d2c4aa]"
                        >
                          Reference Code <span className="text-[#8a5d10] dark:text-[#cfa24a]">*</span>
                        </label>
                        <input
                          ref={lookupCodeInputRef}
                          id="lookup-ref-code"
                          type="text"
                          required
                          maxLength={7}
                          value={lookupCode}
                          onChange={(e) => {
                            setLookupCode(e.target.value.toUpperCase());
                            if (lookupError) setLookupError('');
                          }}
                          placeholder="BG-1234"
                          className={`${inputClass} font-mono uppercase`}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="lookup-phone"
                          className="mb-1.5 block text-xs text-stone-700 dark:text-[#d2c4aa]"
                        >
                          Mobile Number <span className="text-[#8a5d10] dark:text-[#cfa24a]">*</span>
                        </label>
                        <input
                          id="lookup-phone"
                          type="tel"
                          inputMode="tel"
                          required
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
                        <p aria-live="polite" className="text-xs font-medium text-red-600 dark:text-red-300">
                          {lookupError}
                        </p>
                      )}

                      <Button
                        type="submit"
                        variant="primary"
                        size="md"
                        fullWidth
                        isLoading={isLookingUp}
                        loadingText="Checking Booking…"
                        leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
                      >
                        Find Reservation
                      </Button>
                    </form>
                  ) : (
                    <>
                      <p className="text-[11px] font-semibold tracking-[0.22em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                        Booking Summary
                      </p>
                      <h3 className="mt-2 font-serif-editorial text-3xl font-bold text-stone-900 dark:text-[#fbf0d4]">
                        Your table at Backyard Grill
                      </h3>
                      <p className="mt-2 font-serif-editorial text-lg text-stone-500 italic dark:text-[#a1968a]">
                        Fresh off the grill, waiting when you arrive.
                      </p>

                      <dl className="mt-6 divide-y divide-stone-200 border-y border-stone-200 text-sm dark:divide-white/[0.08] dark:border-white/[0.08]">
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3.5">
                          <dt className="flex items-center gap-2 text-stone-500 dark:text-[#a1968a]">
                            <CalendarDays className="h-4 w-4 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                            <span>Date</span>
                          </dt>
                          <dd className="text-right font-semibold text-stone-900 tabular-nums dark:text-[#f5ebd6]">
                            {formatReservationDate(selectedDate)}
                          </dd>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3.5">
                          <dt className="flex items-center gap-2 text-stone-500 dark:text-[#a1968a]">
                            <Clock className="h-4 w-4 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                            <span>Time</span>
                          </dt>
                          <dd className="text-right font-semibold text-stone-900 tabular-nums dark:text-[#f5ebd6]">
                            {selectedSlotInfo
                              ? selectedSlotInfo.label
                              : availabilityError && !hasLoadedSelectedDate
                                ? 'Retry availability'
                                : 'Select another slot'}
                          </dd>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3.5">
                          <dt className="flex items-center gap-2 text-stone-500 dark:text-[#a1968a]">
                            <Users className="h-4 w-4 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                            <span>Party Size</span>
                          </dt>
                          <dd className="text-right font-semibold text-stone-900 tabular-nums dark:text-[#f5ebd6]">
                            {partySize} {partySize === 1 ? 'guest' : 'guests'}
                          </dd>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3.5">
                          <dt className="text-stone-500 dark:text-[#a1968a]">Seating</dt>
                          <dd className="text-right font-semibold text-stone-900 dark:text-[#f5ebd6]">
                            {seating === 'Any' ? 'Best available' : seating}
                          </dd>
                        </div>
                      </dl>
                    </>
                  )}
                </div>

                <div className="mt-6 space-y-3 border-t border-stone-200 pt-5 text-xs leading-relaxed text-stone-600 dark:border-white/[0.08] dark:text-[#a1968a]">
                  <p className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                    <span>Astoria Heights Subdivision, Brgy. Abang, Lucban, Quezon</span>
                  </p>
                  <p className="flex items-center gap-2.5">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                    <span className="font-bold text-stone-800 tabular-nums dark:text-[#f5ebd6]">{HOURS_SUMMARY}</span>
                  </p>
                  <p className="flex items-center gap-2.5">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                    <span>
                      Tables are held for 15 minutes · Group events:{' '}
                      <a
                        href="tel:+639207975069"
                        className="font-semibold text-[#7c530e] underline-offset-4 hover:underline tabular-nums dark:text-[#e2bd72]"
                      >
                        {RESTAURANT_PHONE}
                      </a>
                    </span>
                  </p>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
});
