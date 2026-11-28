import {memo, useEffect, useMemo, useState, type FormEvent} from 'react';
import {CalendarDays, Check, Clock, MapPin, Minus, Phone, Plus, Users} from 'lucide-react';
import {HOURS_SUMMARY} from '../data/hours';
import {RESTAURANT_PHONE} from '../data/reviews';
import {Button, IconButton, getSelectionButtonClass} from './ui/Button';
import {
  MY_RESERVATION_STORAGE_KEY,
  RESERVATION_TIME_SLOTS,
  SEATING_PREFERENCES,
  addDaysToIsoDate,
  cancelReservation,
  createReservation,
  formatReservationDate,
  getDefaultReservationDateAndTime,
  getManilaNowParts,
  getUpcomingDateOptions,
  isTimeSlotAvailable,
  isValidReservationRecord,
  lookupReservationStatus,
  type SeatingPreference,
  type StoredBookingState,
} from '../data/reservations';

const QUICK_PARTY_SIZES = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export const ReservationSection = memo(function ReservationSection() {
  const defaults = useMemo(() => getDefaultReservationDateAndTime(), []);
  const dateOptions = useMemo(() => getUpcomingDateOptions(7), []);
  const todayIso = useMemo(() => getManilaNowParts().isoDate, []);
  const maxDateIso = useMemo(() => addDaysToIsoDate(todayIso, 60), [todayIso]);

  const [selectedDate, setSelectedDate] = useState(defaults.date);
  const [selectedTime, setSelectedTime] = useState(defaults.time);
  const [partySize, setPartySize] = useState(2);
  const [groupInput, setGroupInput] = useState('10');
  const [isGroupMode, setIsGroupMode] = useState(false);
  const [seating, setSeating] = useState<SeatingPreference>('Any');
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [booking, setBooking] = useState<StoredBookingState | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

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

    if (parsedBooking) {
      void lookupReservationStatus(
        parsedBooking.reservation.referenceCode,
        parsedBooking.manageToken,
        controller.signal,
      )
        .then((latest) => {
          if (!latest) return;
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

  const availableSlots = useMemo(
    () =>
      RESERVATION_TIME_SLOTS.map((slot) => ({
        ...slot,
        available: isTimeSlotAvailable(selectedDate, slot.minutes),
      })),
    [selectedDate],
  );

  const hasAvailableSlotOnDate = availableSlots.some((s) => s.available);

  useEffect(() => {
    const currentIsValid = availableSlots.some(
      (s) => s.label === selectedTime && s.available,
    );
    if (!currentIsValid) {
      const firstOpen = availableSlots.find((s) => s.available);
      if (firstOpen) {
        setSelectedTime(firstOpen.label);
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
    const nextSize = partySize < 9 ? 10 : partySize;
    setPartySize(nextSize);
    setGroupInput(String(nextSize));
    setErrorMsg('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (selectedDate < todayIso || selectedDate > maxDateIso) {
      setErrorMsg('Reservations can be booked from today up to 60 days in advance.');
      return;
    }

    if (!hasAvailableSlotOnDate) {
      setErrorMsg('No remaining dining slots for this date. Please choose another day.');
      return;
    }

    const effectivePartySize = isGroupMode ? Math.max(9, partySize) : partySize;
    if (!Number.isInteger(effectivePartySize) || effectivePartySize < 1) {
      setErrorMsg('Party size must be at least 1 guest.');
      return;
    }

    const trimmedName = guestName.trim();
    const trimmedPhone = guestPhone.trim();
    const digitCount = trimmedPhone.replace(/\D/g, '').length;

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your name (at least 2 characters).');
      return;
    }
    if (digitCount < 7 || digitCount > 15) {
      setErrorMsg('Please enter a valid mobile or phone number.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15_000);

    try {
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

      try {
        window.localStorage.setItem(MY_RESERVATION_STORAGE_KEY, JSON.stringify(created));
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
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

  const handleCancelBooking = async () => {
    if (!booking || isCancelling) return;
    setIsCancelling(true);
    setCancelError('');

    try {
      await cancelReservation(booking.reservation.referenceCode, booking.manageToken);
      const updated: StoredBookingState = {
        ...booking,
        reservation: {
          ...booking.reservation,
          status: 'cancelled',
        },
      };
      setBooking(updated);
      setConfirmCancel(false);
      try {
        window.localStorage.setItem(MY_RESERVATION_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage errors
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
    try {
      window.localStorage.removeItem(MY_RESERVATION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const inputClass =
    'min-h-[46px] w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 outline-none transition-colors focus:border-[#9a6b16] focus:ring-[3px] focus:ring-[#9a6b16]/15 dark:border-[#cfa24a]/25 dark:bg-black/45 dark:text-[#efe7d8] dark:placeholder:text-[#8d826f] dark:focus:border-[#cfa24a] dark:focus:ring-[#cfa24a]/15';

  return (
    <section
      id="reserve"
      className="scroll-mt-20 border-t border-stone-200 bg-[#faf7f2] dark:border-white/[0.06] dark:bg-[#0d0a08]"
    >
      <div className="mx-auto max-w-[1144px] px-5 py-16 sm:px-6 lg:py-20">
        <div className="mb-8">
          <div className="flex items-center gap-3 text-xs font-medium tracking-[0.28em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
            <span className="inline-block h-px w-7 bg-[#8a5d10] dark:bg-[#cfa24a]" aria-hidden="true" />
            <span>04. Reserve a Table</span>
          </div>

          <h2 className="mt-3 inline-block bg-gradient-to-r from-[#2b1d0e] via-[#7c530e] to-[#9a6b16] bg-clip-text font-serif-editorial text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.06] font-bold text-balance text-transparent dark:from-[#f8edd2] dark:via-[#e8c77c] dark:to-[#cfa24a]">
            Book your table
          </h2>

          <div className="mt-4 h-px w-16 bg-[#9a6b16] dark:bg-[#cfa24a]" aria-hidden="true" />

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-stone-600 dark:text-[#a1968a]">
            Pick your preferred date, dining time, and party size. Open daily from 10:00 AM to
            12:00 AM in Lucban, Quezon.
          </p>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="min-w-0 rounded-2xl border border-[#9a6b16]/25 bg-white p-5 shadow-[0_18px_48px_rgba(43,29,14,0.08)] sm:p-7 dark:border-[#cfa24a]/30 dark:bg-gradient-to-b dark:from-[#17120e] dark:to-[#0f0c09] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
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
                  className={`${inputClass} max-w-[220px] tabular-nums`}
                />
              </div>
            </div>

            <div className="mt-6 border-t border-stone-200 pt-6 dark:border-white/[0.08]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                  2. Select Time
                </span>
                <span className="text-xs text-stone-500 dark:text-[#a1968a]">Philippine Time</span>
              </div>

              {selectedDate < todayIso || selectedDate > maxDateIso ? (
                <p className="mt-3 rounded-lg border border-stone-200 bg-[#faf7f2] p-3.5 text-sm text-stone-700 dark:border-white/10 dark:bg-black/35 dark:text-[#d2c4aa]">
                  Online reservations are available from today up to 60 days ahead. Select{' '}
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => {
                      setSelectedDate(defaults.date);
                      setErrorMsg('');
                    }}
                    className="inline-flex h-auto min-h-0 px-1.5 py-0.5 text-sm font-semibold text-[#7c530e] underline underline-offset-4 dark:text-[#e2bd72]"
                  >
                    an upcoming date
                  </Button>
                  .
                </p>
              ) : !hasAvailableSlotOnDate ? (
                <p className="mt-3 rounded-lg border border-stone-200 bg-[#faf7f2] p-3.5 text-sm text-stone-700 dark:border-white/10 dark:bg-black/35 dark:text-[#d2c4aa]">
                  Today’s online booking slots have passed. Select{' '}
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => setSelectedDate(addDaysToIsoDate(todayIso, 1))}
                    className="inline-flex h-auto min-h-0 px-1.5 py-0.5 text-sm font-semibold text-[#7c530e] underline underline-offset-4 dark:text-[#e2bd72]"
                  >
                    Tomorrow
                  </Button>{' '}
                  or call {RESTAURANT_PHONE} for same-night walk-in availability.
                </p>
              ) : (
                <div
                  role="radiogroup"
                  aria-label="Dining time"
                  className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4"
                >
                  {availableSlots.map((slot) => {
                    const isActive = selectedTime === slot.label && slot.available;
                    return (
                      <button
                        key={slot.label}
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        disabled={!slot.available}
                        onClick={() => {
                          setSelectedTime(slot.label);
                          setErrorMsg('');
                        }}
                        className={`${getSelectionButtonClass({active: isActive, disabled: !slot.available})} px-2.5 whitespace-nowrap tabular-nums`}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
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

              <div className="mt-3 flex flex-wrap gap-2">
                {QUICK_PARTY_SIZES.map((size) => {
                  const isActive = !isGroupMode && partySize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => handleSelectQuickParty(size)}
                      aria-pressed={isActive}
                      className={`${getSelectionButtonClass({active: isActive})} min-w-[48px] text-sm tabular-nums`}
                    >
                      {size}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={handleEnableGroupMode}
                  aria-pressed={isGroupMode}
                  className={`${getSelectionButtonClass({active: isGroupMode})} text-sm whitespace-nowrap`}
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
                        aria-label="Number of guests"
                        value={groupInput}
                        onChange={(e) => {
                          const digitsOnly = e.target.value.replace(/\D/g, '');
                          setGroupInput(digitsOnly);
                          if (digitsOnly) {
                            const parsed = Number.parseInt(digitsOnly, 10);
                            if (Number.isFinite(parsed) && parsed >= 1) {
                              setPartySize(parsed);
                            }
                          }
                        }}
                        onBlur={() => {
                          const parsed = Number.parseInt(groupInput, 10);
                          const normalized = Number.isFinite(parsed) && parsed >= 9 ? parsed : 9;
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
                        const next = partySize + 1;
                        setPartySize(next);
                        setGroupInput(String(next));
                      }}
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

              <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Seating preference">
                {SEATING_PREFERENCES.map((option) => {
                  const isActive = seating === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => setSeating(option)}
                      className={`${getSelectionButtonClass({active: isActive, size: 'sm'})} whitespace-nowrap`}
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
                    placeholder="Juan Dela Cruz"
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
                    placeholder="0917 123 4567"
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
                  placeholder="Birthday celebration, high chair, or platter notes"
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
              disabled={!hasAvailableSlotOnDate}
              leftIcon={<CalendarDays className="h-4 w-4" aria-hidden="true" />}
              className="mt-2"
            >
              Reserve Table
            </Button>
          </form>

          <aside className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#9a6b16]/25 bg-white p-6 shadow-sm sm:p-7 dark:border-[#cfa24a]/30 dark:bg-gradient-to-br dark:from-[#1f150d] dark:via-[#15100b] dark:to-[#0e0a07] dark:shadow-none">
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
                    <p className="mt-2 flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Your table request is saved with Backyard Grill.</span>
                    </p>
                  )}

                  <dl className="mt-6 divide-y divide-stone-200 border-y border-stone-200 text-sm dark:divide-white/[0.08] dark:border-white/[0.08]">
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
                    {booking.reservation.notes && (
                      <div className="py-3">
                        <dt className="text-stone-500 dark:text-[#a1968a]">Notes</dt>
                        <dd className="mt-1 break-words font-serif-editorial text-lg text-[#7c530e] italic dark:text-[#e2bd72]">
                          “{booking.reservation.notes}”
                        </dd>
                      </div>
                    )}
                  </dl>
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
                            onClick={() => setConfirmCancel(false)}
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
                        onClick={() => setConfirmCancel(true)}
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
                        {hasAvailableSlotOnDate ? selectedTime : 'Select next day'}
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
                </div>

                <div className="mt-6 space-y-3 border-t border-stone-200 pt-5 text-xs leading-relaxed text-stone-600 dark:border-white/[0.08] dark:text-[#a1968a]">
                  <p className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                    <span>Astoria Heights Subdivision, Brgy. Abang, Lucban, Quezon</span>
                  </p>
                  <p className="flex items-center gap-2.5">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-[#8a5d10] dark:text-[#cfa24a]" aria-hidden="true" />
                    <span className="tabular-nums">{HOURS_SUMMARY}</span>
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
