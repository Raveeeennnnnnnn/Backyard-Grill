import {useMemo} from 'react';
import {ArrowRight, Calendar, Clock, MessageSquare, Star, TrendingUp, Users} from 'lucide-react';
import type {ActivityEntry} from '../../data/admin';
import {RESERVATION_TIME_SLOTS, getManilaNowParts, type ReservationRecord} from '../../data/reservations';
import type {GuestReview} from '../../data/reviews';
import {Button} from '../ui/Button';

export type StaffTab =
  | 'dashboard'
  | 'reservations'
  | 'reviews'
  | 'team'
  | 'activity'
  | 'settings';

interface StaffDashboardTabProps {
  reservations: ReservationRecord[];
  reviews: GuestReview[];
  activity: ActivityEntry[];
  pendingActionsCount: number;
  onNavigateTab: (tab: StaffTab) => void;
}

export function StaffDashboardTab({
  reservations,
  reviews,
  activity,
  pendingActionsCount,
  onNavigateTab,
}: StaffDashboardTabProps) {
  const todayIso = getManilaNowParts().isoDate;

  const kpis = useMemo(() => {
    const confirmed = reservations.filter((r) => r.status === 'confirmed');
    const todayConfirmed = confirmed.filter((r) => r.date === todayIso);
    const upcomingConfirmed = confirmed.filter((r) => r.date >= todayIso);
    const cancelledCount = reservations.filter((r) => r.status === 'cancelled').length;
    const cancelRate =
      reservations.length > 0 ? Math.round((cancelledCount / reservations.length) * 100) : 0;

    const avgRating =
      reviews.length > 0
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        : 0;
    const fiveStarPct =
      reviews.length > 0
        ? Math.round((reviews.filter((r) => r.rating === 5).length / reviews.length) * 100)
        : 0;

    return {
      todayBookings: todayConfirmed.length,
      todayCovers: todayConfirmed.reduce((s, r) => s + r.partySize, 0),
      upcomingBookings: upcomingConfirmed.length,
      upcomingCovers: upcomingConfirmed.reduce((s, r) => s + r.partySize, 0),
      avgRating,
      reviewCount: reviews.length,
      fiveStarPct,
      cancelRate,
      cancelledCount,
    };
  }, [reservations, reviews, todayIso]);

  const slotDistribution = useMemo(() => {
    const confirmed = reservations.filter((r) => r.status === 'confirmed');
    const counts = new Map<string, number>();
    confirmed.forEach((r) => {
      counts.set(r.time, (counts.get(r.time) ?? 0) + r.partySize);
    });
    const rows = RESERVATION_TIME_SLOTS.map((slot) => ({
      label: slot.label,
      period: slot.period,
      covers: counts.get(slot.label) ?? 0,
    })).filter((row) => row.covers > 0);
    const maxCovers = Math.max(1, ...rows.map((r) => r.covers));
    return {rows, maxCovers};
  }, [reservations]);

  const seatingBreakdown = useMemo(() => {
    const confirmed = reservations.filter((r) => r.status === 'confirmed');
    const total = Math.max(1, confirmed.length);
    return (['Any', 'Indoor', 'Backyard Patio'] as const).map((area) => {
      const count = confirmed.filter((r) => r.seating === area).length;
      return {
        label: area === 'Any' ? 'Best available' : area,
        count,
        pct: Math.round((count / total) * 100),
      };
    });
  }, [reservations]);

  const ratingHistogram = useMemo(() => {
    const total = Math.max(1, reviews.length);
    return [5, 4, 3, 2, 1].map((star) => {
      const count = reviews.filter((r) => r.rating === star).length;
      return {
        star,
        count,
        pct: Math.round((count / total) * 100),
      };
    });
  }, [reviews]);

  const cardClass =
    'rounded-xl border border-stone-200 bg-white p-5 dark:border-white/[0.08] dark:bg-[#0f0c09]';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className={cardClass}>
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-[#a1968a]">
            <span>Today&apos;s bookings</span>
            <Calendar className="h-4 w-4 text-[#9a6b16] dark:text-[#cfa24a]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-serif-editorial text-3xl font-bold text-stone-900 tabular-nums dark:text-[#f8edd2]">
            {kpis.todayBookings}
          </p>
          <p className="mt-1 text-xs text-stone-600 tabular-nums dark:text-[#a1968a]">
            {kpis.todayCovers} confirmed covers today
          </p>
        </div>

        <div className={cardClass}>
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-[#a1968a]">
            <span>Upcoming schedule</span>
            <Users className="h-4 w-4 text-[#9a6b16] dark:text-[#cfa24a]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-serif-editorial text-3xl font-bold text-stone-900 tabular-nums dark:text-[#f8edd2]">
            {kpis.upcomingBookings}
          </p>
          <p className="mt-1 text-xs text-stone-600 tabular-nums dark:text-[#a1968a]">
            {kpis.upcomingCovers} total upcoming guests
          </p>
        </div>

        <div className={cardClass}>
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-[#a1968a]">
            <span>Guest satisfaction</span>
            <Star className="h-4 w-4 text-[#9a6b16] dark:text-[#cfa24a]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-serif-editorial text-3xl font-bold text-stone-900 tabular-nums dark:text-[#f8edd2]">
            {kpis.reviewCount > 0 ? kpis.avgRating.toFixed(1) : '—'}
          </p>
          <p className="mt-1 text-xs text-stone-600 tabular-nums dark:text-[#a1968a]">
            {kpis.reviewCount} reviews · {kpis.fiveStarPct}% five-star
          </p>
        </div>

        <div className={cardClass}>
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-[#a1968a]">
            <span>Cancellation rate</span>
            <TrendingUp className="h-4 w-4 text-[#9a6b16] dark:text-[#cfa24a]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-serif-editorial text-3xl font-bold text-stone-900 tabular-nums dark:text-[#f8edd2]">
            {kpis.cancelRate}%
          </p>
          <p className="mt-1 text-xs text-stone-600 tabular-nums dark:text-[#a1968a]">
            {kpis.cancelledCount} cancelled · {pendingActionsCount} team alerts
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className={`${cardClass} lg:col-span-7`}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-[#f8edd2]">
                Dining slot demand
              </h3>
              <p className="text-xs text-stone-500 dark:text-[#a1968a]">
                Confirmed covers distributed by seating hour
              </p>
            </div>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => onNavigateTab('reservations')}
              rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
              className="text-[#7c530e] dark:text-[#e2bd72]"
            >
              Manage bookings
            </Button>
          </div>

          {slotDistribution.rows.length === 0 ? (
            <div className="py-10 text-center text-xs text-stone-500 dark:text-[#a1968a]">
              No confirmed reservations recorded yet. Bookings made by guests will appear here by
              dining hour.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {slotDistribution.rows.map((slot) => (
                <div key={slot.label} className="flex items-center gap-3 text-xs">
                  <span className="w-20 shrink-0 font-medium text-stone-700 tabular-nums dark:text-[#d2c4aa]">
                    {slot.label}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-stone-100 dark:bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-[#9a6b16] transition-all duration-300 dark:bg-[#cfa24a]"
                      style={{width: `${(slot.covers / slotDistribution.maxCovers) * 100}%`}}
                    />
                  </div>
                  <span className="w-20 shrink-0 text-right text-stone-500 tabular-nums dark:text-[#a1968a]">
                    {slot.covers} guests
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`${cardClass} space-y-6 lg:col-span-5`}>
          <div>
            <h3 className="text-sm font-semibold text-stone-900 dark:text-[#f8edd2]">
              Seating preferences
            </h3>
            <div className="mt-3 space-y-2.5">
              {seatingBreakdown.map((area) => (
                <div key={area.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-stone-700 dark:text-[#d2c4aa]">{area.label}</span>
                    <span className="font-medium text-stone-900 tabular-nums dark:text-[#f8edd2]">
                      {area.count} ({area.pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-stone-100 dark:bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-[#9a6b16] dark:bg-[#cfa24a]"
                      style={{width: `${area.pct}%`}}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-stone-200 pt-5 dark:border-white/[0.08]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-stone-900 dark:text-[#f8edd2]">
                Review ratings breakdown
              </h3>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onNavigateTab('reviews')}
                rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                className="text-[#7c530e] dark:text-[#e2bd72]"
              >
                All reviews
              </Button>
            </div>
            <div className="mt-3 space-y-2">
              {ratingHistogram.map((row) => (
                <div key={row.star} className="flex items-center gap-2.5 text-xs">
                  <span className="w-7 text-stone-600 tabular-nums dark:text-[#d2c4aa]">
                    {row.star}★
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-100 dark:bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-[#9a6b16] dark:bg-[#e2bd72]"
                      style={{width: `${row.pct}%`}}
                    />
                  </div>
                  <span className="w-8 text-right text-stone-500 tabular-nums dark:text-[#a1968a]">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className={cardClass}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#9a6b16] dark:text-[#cfa24a]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-stone-900 dark:text-[#f8edd2]">
              Recent operational activity
            </h3>
          </div>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => onNavigateTab('activity')}
            rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
            className="text-[#7c530e] dark:text-[#e2bd72]"
          >
            View audit log
          </Button>
        </div>

        {activity.length === 0 ? (
          <p className="mt-4 text-xs text-stone-500 dark:text-[#a1968a]">
            Operational changes (new bookings, cancellations, reviews, and staff actions) will be
            recorded here automatically.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-stone-100 dark:divide-white/[0.06]">
            {activity.slice(0, 6).map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col justify-between gap-1 py-2.5 text-xs sm:flex-row sm:items-center"
              >
                <div className="min-w-0 break-words">
                  <span className="font-semibold text-stone-900 dark:text-[#f8edd2]">
                    {entry.action}
                  </span>
                  <span className="mx-1.5 text-stone-400">·</span>
                  <span className="text-stone-600 dark:text-[#d2c4aa]">{entry.detail}</span>
                </div>
                <span className="shrink-0 text-stone-400 tabular-nums dark:text-[#a1968a]">
                  {entry.actor} ·{' '}
                  {new Date(entry.createdAt).toLocaleString('en-PH', {
                    timeZone: 'Asia/Manila',
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {reviews.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white px-5 py-3.5 text-xs sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.08] dark:bg-[#0f0c09]">
          <span className="flex min-w-0 items-start gap-2 text-stone-600 sm:items-center dark:text-[#a1968a]">
            <MessageSquare
              className="mt-0.5 h-4 w-4 shrink-0 text-[#9a6b16] sm:mt-0 dark:text-[#cfa24a]"
              aria-hidden="true"
            />
            <span className="min-w-0 break-words">
              Latest guest comment:{' '}
              <strong className="text-stone-900 dark:text-[#f8edd2]">{reviews[0].name}</strong> (
              {reviews[0].rating}/5)
              {reviews[0].comment ? ` — “${reviews[0].comment}”` : ''}
            </span>
          </span>
          <Button
            variant="outline"
            size="xs"
            onClick={() => onNavigateTab('reviews')}
            rightIcon={<ArrowRight className="h-3 w-3" aria-hidden="true" />}
            className="self-end sm:self-auto"
          >
            Inspect
          </Button>
        </div>
      )}
    </div>
  );
}
