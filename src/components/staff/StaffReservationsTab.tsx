import {useEffect, useMemo, useState} from 'react';
import {
  BellRing,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  Loader2,
  MapPin,
  Search,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  formatPesoCatering,
  getCateringDisplayMenuEntries,
  type CateringReservationRecord,
  type CateringReservationStatus,
} from '../../data/catering';
import {
  RESERVATION_TIME_SLOTS,
  formatReservationDate,
  getManilaNowParts,
  type ReservationRecord,
  type SeatingPreference,
} from '../../data/reservations';
import {exportReservationsCsv} from '../../utils/csvExport';
import type {ReservationScope} from '../../utils/preferences';

type DateScopeFilter = ReservationScope | 'past';
type ReservationStatusFilter = 'all' | 'confirmed' | 'cancelled';
type ReservationSortMode = 'schedule' | 'newest' | 'party';

const SLOT_MINUTE_LOOKUP = new Map<string, number>(
  RESERVATION_TIME_SLOTS.map((slot) => [slot.label, slot.minutes]),
);

const BTN_BASE =
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50';
const BTN_XS = 'min-h-[32px] px-2.5 py-1 text-xs';
const BTN_SM = 'min-h-[38px] px-3.5 py-2 text-xs';
const BTN_SECONDARY = `${BTN_BASE} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700`;
const BTN_OUTLINE_INDIGO = `${BTN_BASE} border border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25`;
const BTN_DANGER = `${BTN_BASE} bg-rose-600 text-white shadow-xs hover:bg-rose-700`;
const BTN_DANGER_OUTLINE = `${BTN_BASE} border border-slate-200 bg-white text-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-300`;

interface StaffReservationsTabProps {
  reservations: ReservationRecord[];
  cateringReservations?: CateringReservationRecord[];
  requestedView?: {view: 'tables' | 'catering'; nonce: number} | null;
  defaultScope: ReservationScope;
  compactTables: boolean;
  busyBookingCode: string | null;
  onToggleStatus: (referenceCode: string, nextStatus: 'confirmed' | 'cancelled') => Promise<boolean>;
  onToggleCateringStatus?: (
    referenceCode: string,
    nextStatus: CateringReservationStatus,
  ) => Promise<boolean>;
  onExported?: (count: number) => void;
}

export function StaffReservationsTab({
  reservations,
  cateringReservations = [],
  requestedView = null,
  defaultScope,
  compactTables,
  busyBookingCode,
  onToggleStatus,
  onToggleCateringStatus,
  onExported,
}: StaffReservationsTabProps) {
  const [bookingView, setBookingView] = useState<'tables' | 'catering'>(
    requestedView?.view ?? 'tables',
  );
  const [dateScope, setDateScope] = useState<DateScopeFilter>(defaultScope);
  const [statusFilter, setStatusFilter] = useState<ReservationStatusFilter>('all');
  const [cateringStatusFilter, setCateringStatusFilter] = useState<
    'all' | CateringReservationStatus
  >('all');
  const [seatingFilter, setSeatingFilter] = useState<'all' | SeatingPreference>('all');
  const [sortMode, setSortMode] = useState<ReservationSortMode>('schedule');
  const [search, setSearch] = useState('');
  const [confirmCancelCode, setConfirmCancelCode] = useState<string | null>(null);
  const [confirmCancelCateringCode, setConfirmCancelCateringCode] = useState<string | null>(null);

  useEffect(() => {
    if (requestedView) {
      setBookingView(requestedView.view);
    }
  }, [requestedView]);

  const todayIso = getManilaNowParts().isoDate;

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const rows = reservations.filter((item) => {
      if (dateScope === 'today' && item.date !== todayIso) return false;
      if (dateScope === 'upcoming' && item.date < todayIso) return false;
      if (dateScope === 'past' && item.date >= todayIso) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (seatingFilter !== 'all' && item.seating !== seatingFilter) return false;
      if (!needle) return true;
      return `${item.referenceCode} ${item.name} ${item.phone ?? ''} ${item.email ?? ''} ${item.date} ${item.time} ${item.seating} ${item.notes ?? ''}`
        .toLowerCase()
        .includes(needle);
    });

    if (sortMode === 'newest') {
      return [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    if (sortMode === 'party') {
      return [...rows].sort((a, b) => b.partySize - a.partySize || a.date.localeCompare(b.date));
    }
    return [...rows].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      const minA = SLOT_MINUTE_LOOKUP.get(a.time) ?? 0;
      const minB = SLOT_MINUTE_LOOKUP.get(b.time) ?? 0;
      if (minA !== minB) return minA - minB;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [reservations, dateScope, statusFilter, seatingFilter, sortMode, search, todayIso]);

  const rowPad = compactTables ? 'py-2.5' : 'py-3.5';

  const selectClass =
    'min-h-[38px] w-full appearance-none rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-8 pl-3 text-xs font-medium text-slate-700 outline-none transition-colors focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200 dark:focus:border-indigo-400';

  const renderActionControls = (item: ReservationRecord, fullWidthOnConfirm = false) => {
    const isBusy = busyBookingCode === item.referenceCode;
    const isConfirmed = item.status === 'confirmed';

    if (isConfirmed) {
      if (confirmCancelCode === item.referenceCode) {
        return (
          <div
            className={`inline-flex flex-wrap items-center gap-1.5 ${
              fullWidthOnConfirm ? 'w-full justify-end' : 'justify-end'
            }`}
          >
            <button
              type="button"
              disabled={isBusy || Boolean(busyBookingCode && !isBusy)}
              onClick={async () => {
                const ok = await onToggleStatus(item.referenceCode, 'cancelled');
                if (ok) setConfirmCancelCode(null);
              }}
              className={`${BTN_DANGER} ${BTN_XS}`}
            >
              {isBusy && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
              <span>{isBusy ? 'Cancelling…' : 'Confirm cancel'}</span>
            </button>
            <button
              type="button"
              disabled={Boolean(busyBookingCode)}
              onClick={() => setConfirmCancelCode(null)}
              className={`${BTN_SECONDARY} ${BTN_XS}`}
            >
              Keep
            </button>
          </div>
        );
      }

      return (
        <button
          type="button"
          disabled={isBusy || Boolean(busyBookingCode && !isBusy)}
          onClick={() => setConfirmCancelCode(item.referenceCode)}
          className={`${BTN_DANGER_OUTLINE} ${BTN_XS}`}
        >
          {isBusy && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
          <span>{isBusy ? 'Saving…' : 'Cancel'}</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        disabled={isBusy || Boolean(busyBookingCode && !isBusy)}
        onClick={() => void onToggleStatus(item.referenceCode, 'confirmed')}
        className={`${BTN_OUTLINE_INDIGO} ${BTN_XS}`}
      >
        {isBusy && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
        <span>{isBusy ? 'Saving…' : 'Restore'}</span>
      </button>
    );
  };

  const pendingCateringCount = useMemo(
    () => cateringReservations.filter((item) => item.status === 'pending').length,
    [cateringReservations],
  );

  const filteredCatering = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const priority = (status: CateringReservationStatus) =>
      status === 'pending' ? 0 : status === 'confirmed' ? 1 : 2;
    return [...cateringReservations]
      .filter((item) => {
        if (cateringStatusFilter !== 'all' && item.status !== cateringStatusFilter) return false;
        if (!needle) return true;
        return `${item.referenceCode} ${item.name} ${item.phone} ${item.packageName} ${item.eventDate} ${item.venueAddress} ${item.eventType}`
          .toLowerCase()
          .includes(needle);
      })
      .sort(
        (a, b) =>
          priority(a.status) - priority(b.status) ||
          a.eventDate.localeCompare(b.eventDate) ||
          b.createdAt.localeCompare(a.createdAt),
      );
  }, [cateringReservations, cateringStatusFilter, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="grid w-full grid-cols-1 gap-1 rounded-lg border border-slate-200 bg-white p-1 shadow-xs min-[375px]:grid-cols-2 sm:inline-flex sm:w-auto dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setBookingView('tables')}
            className={`inline-flex min-h-[36px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors sm:px-3 ${
              bookingView === 'tables'
                ? 'bg-indigo-600 font-semibold text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <span className="truncate">Dine-In Tables</span>
            <span className="shrink-0 tabular-nums opacity-85">({reservations.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setBookingView('catering')}
            className={`inline-flex min-h-[36px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors sm:px-3 ${
              bookingView === 'catering'
                ? 'bg-indigo-600 font-semibold text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <span className="truncate">Catering Events</span>
            <span className="shrink-0 tabular-nums opacity-85">({cateringReservations.length})</span>
            {pendingCateringCount > 0 && (
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] leading-none font-bold tabular-nums ${
                  bookingView === 'catering'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                }`}
              >
                <BellRing className="h-2.5 w-2.5" aria-hidden="true" />
                {pendingCateringCount} new
              </span>
            )}
          </button>
        </div>
      </div>

      {bookingView === 'catering' ? (
        <div className="space-y-4">
          {pendingCateringCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/80 bg-amber-50/80 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/30 dark:text-amber-200">
              <div className="flex items-center gap-2 font-medium">
                <BellRing className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <span>
                  <strong className="font-bold tabular-nums">{pendingCateringCount}</strong> catering{' '}
                  {pendingCateringCount === 1 ? 'request needs' : 'requests need'} coordinator confirmation.
                </span>
              </div>
              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                Listed first below
              </span>
            </div>
          )}

          <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search catering"
                aria-label="Search catering bookings"
                className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-9 pl-10 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear catering search"
                  className="absolute top-1/2 right-1.5 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="relative sm:w-44">
              <select
                aria-label="Filter catering by status"
                value={cateringStatusFilter}
                onChange={(e) =>
                  setCateringStatusFilter(e.target.value as 'all' | CateringReservationStatus)
                }
                className={selectClass}
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending review</option>
                <option value="confirmed">Confirmed only</option>
                <option value="cancelled">Cancelled only</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
            </div>
          </div>

          {filteredCatering.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              <p>
                {cateringReservations.length === 0
                  ? 'No catering reservations recorded yet.'
                  : 'No catering bookings match the selected filters.'}
              </p>
              {cateringReservations.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCateringStatusFilter('all');
                    setSearch('');
                  }}
                  className={`${BTN_OUTLINE_INDIGO} ${BTN_XS} mt-3`}
                >
                  Show all catering bookings
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCatering.map((cat) => {
                const isBusy = busyBookingCode === cat.referenceCode;
                const stationEntries = getCateringDisplayMenuEntries(cat);
                const isPending = cat.status === 'pending';
                return (
                  <article
                    key={cat.referenceCode}
                    className={`rounded-xl border p-4 shadow-xs ${
                      isPending
                        ? 'border-amber-300/90 bg-amber-50/35 dark:border-amber-500/40 dark:bg-amber-950/15'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700 tabular-nums dark:bg-indigo-500/15 dark:text-indigo-300">
                          {cat.referenceCode}
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {cat.packageName}
                        </span>
                        <span className="text-xs font-semibold text-indigo-700 tabular-nums dark:text-indigo-300">
                          {cat.pax} PAX · {formatPesoCatering(cat.totalPrice)}
                        </span>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          cat.status === 'confirmed'
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : cat.status === 'cancelled'
                              ? 'text-rose-700 dark:text-rose-300'
                              : 'text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {isPending && <BellRing className="h-3 w-3" aria-hidden="true" />}
                        {cat.status === 'confirmed'
                          ? 'Confirmed'
                          : cat.status === 'cancelled'
                            ? 'Cancelled'
                            : 'Pending Review'}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                      <div className="min-w-0">
                        <p className="text-slate-500 dark:text-slate-400">Customer &amp; Contact</p>
                        <p className="mt-0.5 break-words font-semibold text-slate-900 dark:text-white">
                          {cat.name}
                        </p>
                        <p className="break-all text-slate-600 tabular-nums dark:text-slate-300">
                          {cat.phone}
                          {cat.email ? ` · ${cat.email}` : ''}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-slate-500 dark:text-slate-400">Event Schedule</p>
                        <p className="mt-0.5 font-semibold text-slate-900 tabular-nums dark:text-white">
                          {formatReservationDate(cat.eventDate)}
                        </p>
                        <p className="break-words text-slate-600 tabular-nums dark:text-slate-300">
                          {cat.serviceWindow} · {cat.eventType}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-slate-500 dark:text-slate-400">Venue</p>
                        <p className="mt-0.5 break-words font-medium text-slate-900 dark:text-white">
                          {cat.venueAddress}
                        </p>
                      </div>
                    </div>

                    {stationEntries.length > 0 && (
                      <div className="mt-3 rounded-lg border border-indigo-200/80 bg-indigo-50/45 p-3 text-xs dark:border-indigo-500/25 dark:bg-indigo-950/20">
                        <p className="text-[11px] font-bold tracking-[0.14em] text-indigo-800 uppercase dark:text-indigo-300">
                          Menu Selections
                        </p>
                        <dl className="mt-2 grid grid-cols-1 gap-x-5 gap-y-1.5 sm:grid-cols-2">
                          {stationEntries.map(([st, val]) => (
                            <div key={st} className="min-w-0 leading-snug">
                              <dt className="inline font-semibold text-slate-600 dark:text-slate-300">
                                {st}:{' '}
                              </dt>
                              <dd className="inline font-bold text-slate-950 dark:text-white">
                                {val}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    )}

                    {cat.notes && (
                      <p className="mt-2 text-xs text-slate-600 italic dark:text-slate-300">
                        “{cat.notes}”
                      </p>
                    )}

                    {onToggleCateringStatus && (
                      <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                        {cat.status === 'cancelled' ? (
                          <>
                            <button
                              type="button"
                              disabled={isBusy || Boolean(busyBookingCode && !isBusy)}
                              onClick={() => void onToggleCateringStatus(cat.referenceCode, 'pending')}
                              className={`${BTN_SECONDARY} ${BTN_XS}`}
                            >
                              {isBusy && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
                              <span>{isBusy ? 'Saving…' : 'Restore to Pending'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy || Boolean(busyBookingCode && !isBusy)}
                              onClick={() => void onToggleCateringStatus(cat.referenceCode, 'confirmed')}
                              className={`${BTN_OUTLINE_INDIGO} ${BTN_XS}`}
                            >
                              {isBusy ? 'Saving…' : 'Confirm Event'}
                            </button>
                          </>
                        ) : (
                          <>
                            {cat.status !== 'confirmed' && (
                              <button
                                type="button"
                                disabled={isBusy || Boolean(busyBookingCode && !isBusy)}
                                onClick={() =>
                                  void onToggleCateringStatus(cat.referenceCode, 'confirmed')
                                }
                                className={`${BTN_OUTLINE_INDIGO} ${BTN_XS}`}
                              >
                                {isBusy ? 'Saving…' : 'Confirm Event'}
                              </button>
                            )}
                            {confirmCancelCateringCode === cat.referenceCode ? (
                              <div className="inline-flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy || Boolean(busyBookingCode && !isBusy)}
                                  onClick={async () => {
                                    const ok = await onToggleCateringStatus(
                                      cat.referenceCode,
                                      'cancelled',
                                    );
                                    if (ok) setConfirmCancelCateringCode(null);
                                  }}
                                  className={`${BTN_DANGER} ${BTN_XS}`}
                                >
                                  {isBusy && (
                                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                                  )}
                                  <span>{isBusy ? 'Cancelling…' : 'Confirm cancel'}</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={Boolean(busyBookingCode)}
                                  onClick={() => setConfirmCancelCateringCode(null)}
                                  className={`${BTN_SECONDARY} ${BTN_XS}`}
                                >
                                  Keep
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy || Boolean(busyBookingCode && !isBusy)}
                                onClick={() => setConfirmCancelCateringCode(cat.referenceCode)}
                                className={`${BTN_DANGER_OUTLINE} ${BTN_XS}`}
                              >
                                Cancel
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
      <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reservations"
              aria-label="Search reservations"
              className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-9 pl-10 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear reservation search"
                className="absolute top-1/2 right-1.5 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="grid w-full grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 min-[390px]:grid-cols-4 lg:inline-flex lg:w-auto lg:shrink-0 dark:border-slate-800 dark:bg-slate-950/60">
            {(
              [
                ['upcoming', 'Upcoming'],
                ['today', 'Today'],
                ['all', 'All'],
                ['past', 'Past'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setDateScope(key)}
                className={`inline-flex min-h-[32px] w-full cursor-pointer items-center justify-center rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors lg:w-auto lg:px-3 ${
                  dateScope === key
                    ? 'bg-indigo-600 font-semibold text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:grid-cols-4 lg:flex lg:items-center">
          <div className="relative lg:w-40">
            <select
              aria-label="Filter by reservation status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as ReservationStatusFilter)}
              className={selectClass}
            >
              <option value="all">All statuses</option>
              <option value="confirmed">Confirmed only</option>
              <option value="cancelled">Cancelled only</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>

          <div className="relative lg:w-40">
            <select
              aria-label="Filter by seating area"
              value={seatingFilter}
              onChange={(e) => setSeatingFilter(e.target.value as 'all' | SeatingPreference)}
              className={selectClass}
            >
              <option value="all">All seating</option>
              <option value="Any">Best available</option>
              <option value="Indoor">Indoor</option>
              <option value="Backyard Patio">Backyard Patio</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>

          <div className="relative lg:w-44">
            <select
              aria-label="Sort reservations"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as ReservationSortMode)}
              className={selectClass}
            >
              <option value="schedule">Sort: Schedule</option>
              <option value="newest">Sort: Most recent</option>
              <option value="party">Sort: Party size</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>

          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => {
              exportReservationsCsv(filtered, dateScope);
              onExported?.(filtered.length);
            }}
            className={`${BTN_SECONDARY} ${BTN_SM} w-full px-3 lg:ml-auto lg:w-auto`}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV ({filtered.length})</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <p>
            {reservations.length === 0
              ? 'No table reservations recorded yet.'
              : 'No reservations match the selected filters.'}
          </p>
          {reservations.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setDateScope('all');
                setStatusFilter('all');
                setSeatingFilter('all');
                setSearch('');
              }}
              className={`${BTN_OUTLINE_INDIGO} ${BTN_XS} mt-3`}
            >
              Show all reservations
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {filtered.map((item) => {
              const isConfirmed = item.status === 'confirmed';
              return (
                <article
                  key={item.referenceCode}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold tracking-wide text-indigo-700 tabular-nums dark:bg-indigo-500/15 dark:text-indigo-300">
                      {item.referenceCode}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        isConfirmed
                          ? 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'
                          : 'bg-rose-500/12 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300'
                      }`}
                    >
                      {isConfirmed ? (
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{isConfirmed ? 'Confirmed' : 'Cancelled'}</span>
                    </span>
                  </div>

                  <div className="mt-2.5">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {item.phone}
                    </p>
                    {item.email && (
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {item.email}
                      </p>
                    )}
                    {item.notes && (
                      <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs break-words text-slate-600 italic dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300">
                        “{item.notes}”
                      </p>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/50">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>Schedule</span>
                      </p>
                      <p className="mt-0.5 truncate font-semibold text-slate-900 tabular-nums dark:text-white">
                        {formatReservationDate(item.date)}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{item.time}</span>
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <Users className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>Party &amp; Area</span>
                      </p>
                      <p className="mt-0.5 font-semibold text-slate-900 tabular-nums dark:text-white">
                        {item.partySize} {item.partySize === 1 ? 'guest' : 'guests'}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                        <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {item.seating === 'Any' ? 'Best available' : item.seating}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-end border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    {renderActionControls(item, true)}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs md:block dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                    <th className="px-4 py-3 font-medium">Reference</th>
                    <th className="px-4 py-3 font-medium">Guest</th>
                    <th className="px-4 py-3 font-medium">Date &amp; Time</th>
                    <th className="px-4 py-3 font-medium">Party / Seating</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.map((item) => {
                    const isConfirmed = item.status === 'confirmed';
                    return (
                      <tr
                        key={item.referenceCode}
                        className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td
                          className={`px-4 ${rowPad} align-top font-mono font-semibold whitespace-nowrap text-indigo-700 tabular-nums dark:text-indigo-300`}
                        >
                          {item.referenceCode}
                        </td>
                        <td className={`px-4 ${rowPad} align-top`}>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {item.name}
                          </p>
                          <p className="mt-0.5 text-slate-500 tabular-nums dark:text-slate-400">
                            {item.phone}
                          </p>
                          {item.email && (
                            <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                              {item.email}
                            </p>
                          )}
                          {item.notes && (
                            <p className="mt-1 max-w-xs break-words text-slate-600 italic dark:text-slate-300">
                              “{item.notes}”
                            </p>
                          )}
                        </td>
                        <td
                          className={`px-4 ${rowPad} align-top whitespace-nowrap text-slate-700 tabular-nums dark:text-slate-300`}
                        >
                          <p className="font-medium text-slate-900 dark:text-white">
                            {formatReservationDate(item.date)}
                          </p>
                          <p className="mt-0.5 text-slate-500 dark:text-slate-400">{item.time}</p>
                        </td>
                        <td
                          className={`px-4 ${rowPad} align-top whitespace-nowrap text-slate-700 tabular-nums dark:text-slate-300`}
                        >
                          <p>
                            {item.partySize} {item.partySize === 1 ? 'guest' : 'guests'}
                          </p>
                          <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                            {item.seating === 'Any' ? 'Best available' : item.seating}
                          </p>
                        </td>
                        <td className={`px-4 ${rowPad} align-top whitespace-nowrap`}>
                          <span
                            className={`inline-flex items-center gap-1.5 font-medium ${
                              isConfirmed
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            {isConfirmed ? (
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>{isConfirmed ? 'Confirmed' : 'Cancelled'}</span>
                          </span>
                        </td>
                        <td className={`px-4 ${rowPad} text-right align-top whitespace-nowrap`}>
                          {renderActionControls(item)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
        </div>
      )}
    </div>
  );
}
