import {useMemo, useState} from 'react';
import {CheckCircle2, Download, Search, X, XCircle} from 'lucide-react';
import {
  RESERVATION_TIME_SLOTS,
  formatReservationDate,
  getManilaNowParts,
  type ReservationRecord,
  type SeatingPreference,
} from '../../data/reservations';
import {exportReservationsCsv} from '../../utils/csvExport';
import type {ReservationScope} from '../../utils/preferences';
import {Button, IconButton, getSegmentedTabClass} from '../ui/Button';

type DateScopeFilter = ReservationScope | 'past';
type ReservationStatusFilter = 'all' | 'confirmed' | 'cancelled';
type ReservationSortMode = 'schedule' | 'newest' | 'party';

const SLOT_MINUTE_LOOKUP = new Map<string, number>(
  RESERVATION_TIME_SLOTS.map((slot) => [slot.label, slot.minutes]),
);

interface StaffReservationsTabProps {
  reservations: ReservationRecord[];
  defaultScope: ReservationScope;
  compactTables: boolean;
  busyBookingCode: string | null;
  onToggleStatus: (referenceCode: string, nextStatus: 'confirmed' | 'cancelled') => Promise<boolean>;
  onExported?: (count: number) => void;
}

export function StaffReservationsTab({
  reservations,
  defaultScope,
  compactTables,
  busyBookingCode,
  onToggleStatus,
  onExported,
}: StaffReservationsTabProps) {
  const [dateScope, setDateScope] = useState<DateScopeFilter>(defaultScope);
  const [statusFilter, setStatusFilter] = useState<ReservationStatusFilter>('all');
  const [seatingFilter, setSeatingFilter] = useState<'all' | SeatingPreference>('all');
  const [sortMode, setSortMode] = useState<ReservationSortMode>('schedule');
  const [search, setSearch] = useState('');
  const [confirmCancelCode, setConfirmCancelCode] = useState<string | null>(null);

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
      return `${item.referenceCode} ${item.name} ${item.phone ?? ''} ${item.date} ${item.time} ${item.seating} ${item.notes ?? ''}`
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

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-4 dark:border-white/[0.08] dark:bg-[#0f0c09]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-[#a1968a]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference code, guest name, phone, or notes…"
              aria-label="Search reservations"
              className="min-h-[40px] w-full rounded-lg border border-stone-200 bg-[#faf7f2] py-2 pr-9 pl-10 text-xs text-stone-900 placeholder:text-stone-400 outline-none focus:border-[#9a6b16] dark:border-white/12 dark:bg-black/40 dark:text-[#efe7d8] dark:placeholder:text-[#8d826f] dark:focus:border-[#cfa24a]"
            />
            {search && (
              <IconButton
                variant="ghost"
                size="sm"
                onClick={() => setSearch('')}
                aria-label="Clear reservation search"
                className="absolute top-1/2 right-1.5 h-7 w-7 -translate-y-1/2"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </IconButton>
            )}
          </div>

          <Button
            variant="secondary"
            size="sm"
            disabled={filtered.length === 0}
            onClick={() => {
              exportReservationsCsv(filtered, dateScope);
              onExported?.(filtered.length);
            }}
            leftIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Export CSV ({filtered.length})
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-stone-200 bg-[#faf7f2] p-1 dark:border-white/10 dark:bg-black/35">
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
                className={getSegmentedTabClass(dateScope === key)}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by reservation status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ReservationStatusFilter)}
            className="min-h-[36px] rounded-lg border border-stone-200 bg-[#faf7f2] px-2.5 py-1.5 text-xs text-stone-800 outline-none focus:border-[#9a6b16] dark:border-white/12 dark:bg-black/35 dark:text-[#efe7d8]"
          >
            <option value="all">All statuses</option>
            <option value="confirmed">Confirmed only</option>
            <option value="cancelled">Cancelled only</option>
          </select>

          <select
            aria-label="Filter by seating area"
            value={seatingFilter}
            onChange={(e) => setSeatingFilter(e.target.value as 'all' | SeatingPreference)}
            className="min-h-[36px] rounded-lg border border-stone-200 bg-[#faf7f2] px-2.5 py-1.5 text-xs text-stone-800 outline-none focus:border-[#9a6b16] dark:border-white/12 dark:bg-black/35 dark:text-[#efe7d8]"
          >
            <option value="all">All seating</option>
            <option value="Any">Best available</option>
            <option value="Indoor">Indoor</option>
            <option value="Backyard Patio">Backyard Patio</option>
          </select>

          <select
            aria-label="Sort reservations"
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as ReservationSortMode)}
            className="ml-auto min-h-[36px] rounded-lg border border-stone-200 bg-[#faf7f2] px-2.5 py-1.5 text-xs text-stone-800 outline-none focus:border-[#9a6b16] dark:border-white/12 dark:bg-black/35 dark:text-[#efe7d8]"
          >
            <option value="schedule">Sort: Schedule</option>
            <option value="newest">Sort: Most recent</option>
            <option value="party">Sort: Party size</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-white/[0.08] dark:bg-[#0f0c09] dark:text-[#a1968a]">
          <p>
            {reservations.length === 0
              ? 'No table reservations recorded yet.'
              : 'No reservations match the selected filters.'}
          </p>
          {reservations.length > 0 && (
            <Button
              variant="outline"
              size="xs"
              onClick={() => {
                setDateScope('all');
                setStatusFilter('all');
                setSeatingFilter('all');
                setSearch('');
              }}
              className="mt-3"
            >
              Show all reservations
            </Button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-white/[0.08] dark:bg-[#0f0c09]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50 text-stone-500 dark:border-white/[0.08] dark:bg-white/[0.02] dark:text-[#a1968a]">
                  <th className="px-4 py-3 font-medium">Reference</th>
                  <th className="px-4 py-3 font-medium">Guest</th>
                  <th className="px-4 py-3 font-medium">Date &amp; Time</th>
                  <th className="px-4 py-3 font-medium">Party / Seating</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-white/[0.06]">
                {filtered.map((item) => {
                  const isBusy = busyBookingCode === item.referenceCode;
                  const isConfirmed = item.status === 'confirmed';
                  return (
                    <tr
                      key={item.referenceCode}
                      className="transition-colors hover:bg-stone-50/80 dark:hover:bg-white/[0.02]"
                    >
                      <td className={`px-4 ${rowPad} align-top font-mono font-semibold text-stone-900 tabular-nums dark:text-[#f8edd2]`}>
                        {item.referenceCode}
                      </td>
                      <td className={`px-4 ${rowPad} align-top`}>
                        <p className="font-semibold text-stone-900 dark:text-[#f8edd2]">{item.name}</p>
                        <p className="mt-0.5 text-stone-500 tabular-nums dark:text-[#a1968a]">
                          {item.phone}
                        </p>
                        {item.notes && (
                          <p className="mt-1 max-w-xs break-words text-stone-600 italic dark:text-[#d2c4aa]">
                            “{item.notes}”
                          </p>
                        )}
                      </td>
                      <td className={`px-4 ${rowPad} align-top text-stone-700 tabular-nums dark:text-[#d2c4aa]`}>
                        <p className="font-medium text-stone-900 dark:text-[#f8edd2]">
                          {formatReservationDate(item.date)}
                        </p>
                        <p className="mt-0.5 text-stone-500 dark:text-[#a1968a]">{item.time}</p>
                      </td>
                      <td className={`px-4 ${rowPad} align-top text-stone-700 tabular-nums dark:text-[#d2c4aa]`}>
                        <p>
                          {item.partySize} {item.partySize === 1 ? 'guest' : 'guests'}
                        </p>
                        <p className="mt-0.5 text-stone-500 dark:text-[#a1968a]">
                          {item.seating === 'Any' ? 'Best available' : item.seating}
                        </p>
                      </td>
                      <td className={`px-4 ${rowPad} align-top`}>
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium ${
                            isConfirmed
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-red-700 dark:text-red-300'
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
                      <td className={`px-4 ${rowPad} text-right align-top`}>
                        {isConfirmed ? (
                          confirmCancelCode === item.referenceCode ? (
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <Button
                                variant="danger"
                                size="xs"
                                isLoading={isBusy}
                                disabled={Boolean(busyBookingCode && !isBusy)}
                                loadingText="Cancelling…"
                                onClick={async () => {
                                  const ok = await onToggleStatus(item.referenceCode, 'cancelled');
                                  if (ok) setConfirmCancelCode(null);
                                }}
                              >
                                Confirm cancel
                              </Button>
                              <Button
                                variant="secondary"
                                size="xs"
                                disabled={Boolean(busyBookingCode)}
                                onClick={() => setConfirmCancelCode(null)}
                              >
                                Keep
                              </Button>
                            </div>
                          ) : (
                            <Button
                              variant="dangerOutline"
                              size="xs"
                              isLoading={isBusy}
                              disabled={Boolean(busyBookingCode && !isBusy)}
                              loadingText="Saving…"
                              onClick={() => setConfirmCancelCode(item.referenceCode)}
                            >
                              Cancel
                            </Button>
                          )
                        ) : (
                          <Button
                            variant="outline"
                            size="xs"
                            isLoading={isBusy}
                            disabled={Boolean(busyBookingCode && !isBusy)}
                            loadingText="Saving…"
                            onClick={() => void onToggleStatus(item.referenceCode, 'confirmed')}
                          >
                            Restore
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
