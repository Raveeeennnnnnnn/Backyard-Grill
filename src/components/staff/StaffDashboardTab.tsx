import {useMemo} from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Boxes,
  Calendar,
  ChefHat,
  Clock,
  Megaphone,
  MessageSquare,
  Pin,
  Receipt,
  ShieldAlert,
  ShoppingBag,
} from 'lucide-react';
import type {
  ActivityEntry,
  AnnouncementRecord,
  InventoryItem,
  ManualSaleRecord,
  StaffRole,
} from '../../data/admin';
import type {CateringReservationRecord} from '../../data/catering';
import {formatPeso, type PickupOrderRecord} from '../../data/orders';
import {
  RESERVATION_TIME_SLOTS,
  formatReservationDate,
  getManilaNowParts,
  type ReservationRecord,
} from '../../data/reservations';
import type {GuestReview} from '../../data/reviews';

export type StaffTab =
  | 'dashboard'
  | 'sales'
  | 'orders'
  | 'reservations'
  | 'inventory'
  | 'products'
  | 'reports'
  | 'attendance'
  | 'announcements'
  | 'team'
  | 'reviews'
  | 'activity'
  | 'settings';

interface StaffDashboardTabProps {
  role: StaffRole;
  sales: ManualSaleRecord[];
  inventory: InventoryItem[];
  announcements: AnnouncementRecord[];
  reservations: ReservationRecord[];
  cateringReservations?: CateringReservationRecord[];
  orders: PickupOrderRecord[];
  reviews: GuestReview[];
  activity: ActivityEntry[];
  pendingActionsCount: number;
  onNavigateTab: (tab: StaffTab) => void;
  onOpenCatering?: () => void;
}

const SLOT_MINUTE_LOOKUP = new Map<string, number>(
  RESERVATION_TIME_SLOTS.map((slot) => [slot.label, slot.minutes]),
);

function getRecentManilaDates(days = 7): string[] {
  const {isoDate} = getManilaNowParts();
  const base = new Date(`${isoDate}T12:00:00Z`);
  const list: string[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const dt = new Date(base.getTime() - i * 86_400_000);
    list.push(dt.toISOString().slice(0, 10));
  }
  return list;
}

export function StaffDashboardTab({
  role,
  sales,
  inventory,
  announcements,
  reservations,
  cateringReservations = [],
  orders,
  reviews,
  activity,
  pendingActionsCount,
  onNavigateTab,
  onOpenCatering,
}: StaffDashboardTabProps) {
  const {isoDate: todayIso} = getManilaNowParts();
  const canViewReports = role === 'admin' || role === 'manager';
  const pendingCateringCount = useMemo(
    () => cateringReservations.filter((c) => c.status === 'pending').length,
    [cateringReservations],
  );

  const activePickupOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.status === 'pending' || o.status === 'preparing' || o.status === 'ready',
      ),
    [orders],
  );
  const activeOrdersTotal = useMemo(
    () => activePickupOrders.reduce((sum, o) => sum + o.totalAmount, 0),
    [activePickupOrders],
  );

  const inventoryAlerts = useMemo(() => {
    const low = inventory.filter((item) => item.stockQty > 0 && item.stockQty <= item.reorderLevel);
    const out = inventory.filter((item) => item.stockQty <= 0);
    return {
      lowCount: low.length,
      outCount: out.length,
      totalAlerts: low.length + out.length,
      flagged: [...out, ...low].slice(0, 4),
    };
  }, [inventory]);

  const kpis = useMemo(() => {
    const confirmed = reservations.filter((r) => r.status === 'confirmed');
    const todayConfirmed = confirmed.filter((r) => r.date === todayIso);
    const upcomingConfirmed = confirmed.filter((r) => r.date >= todayIso);

    const todayPosSales = sales.filter((s) => s.status === 'paid' && s.saleDate === todayIso);
    const todayOnlineOrders = orders.filter(
      (o) => o.status !== 'cancelled' && o.pickupDate === todayIso,
    );
    const todaySalesTotal =
      todayPosSales.reduce((sum, s) => sum + s.amount, 0) +
      todayOnlineOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const todayTxCount = todayPosSales.length + todayOnlineOrders.length;

    const avgRating =
      reviews.length > 0
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        : 0;

    return {
      todaySalesTotal,
      todayTxCount,
      todayBookings: todayConfirmed.length,
      todayCovers: todayConfirmed.reduce((s, r) => s + r.partySize, 0),
      upcomingBookings: upcomingConfirmed.length,
      avgRating,
      reviewCount: reviews.length,
    };
  }, [reservations, reviews, sales, orders, todayIso]);

  const weeklyRevenue = useMemo(() => {
    const dates = getRecentManilaDates(7);
    const map = new Map<string, number>(dates.map((d) => [d, 0]));
    for (const sale of sales) {
      if (sale.status === 'paid' && map.has(sale.saleDate)) {
        map.set(sale.saleDate, (map.get(sale.saleDate) ?? 0) + sale.amount);
      }
    }
    for (const order of orders) {
      if (order.status !== 'cancelled' && map.has(order.pickupDate)) {
        map.set(order.pickupDate, (map.get(order.pickupDate) ?? 0) + order.totalAmount);
      }
    }
    const rows = dates.map((date) => ({
      date,
      shortDay: date.slice(5),
      revenue: map.get(date) ?? 0,
    }));
    const maxRevenue = Math.max(1, ...rows.map((r) => r.revenue));
    const totalRevenue = rows.reduce((sum, r) => sum + r.revenue, 0);
    return {rows, maxRevenue, totalRevenue};
  }, [sales, orders]);

  const upcomingQueue = useMemo(() => {
    return reservations
      .filter((r) => r.status === 'confirmed' && r.date >= todayIso)
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return (SLOT_MINUTE_LOOKUP.get(a.time) ?? 0) - (SLOT_MINUTE_LOOKUP.get(b.time) ?? 0);
      })
      .slice(0, 4);
  }, [reservations, todayIso]);

  const pinnedAnnouncements = useMemo(() => {
    const pinned = announcements.filter((a) => a.pinned);
    return (pinned.length > 0 ? pinned : announcements).slice(0, 3);
  }, [announcements]);

  const cardClass =
    'rounded-xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900';

  return (
    <div className="space-y-5">
      {/* Top Operational Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
              Operations Overview
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatReservationDate(todayIso)}</span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl dark:text-slate-100">
            {formatPeso(kpis.todaySalesTotal)} recorded today across {kpis.todayTxCount}{' '}
            {kpis.todayTxCount === 1 ? 'transaction' : 'transactions'}
          </h2>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {activePickupOrders.length} active pickup{' '}
            {activePickupOrders.length === 1 ? 'order' : 'orders'} · {kpis.todayBookings}{' '}
            confirmed {kpis.todayBookings === 1 ? 'table' : 'tables'} today ·{' '}
            {pendingCateringCount > 0 ? `${pendingCateringCount} catering pending · ` : ''}
            {inventoryAlerts.totalAlerts} stock alerts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {pendingCateringCount > 0 && (
            <button
              type="button"
              onClick={() => (onOpenCatering ? onOpenCatering() : onNavigateTab('reservations'))}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300"
            >
              <ChefHat className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{pendingCateringCount} Catering Pending</span>
            </button>
          )}
          {pendingActionsCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigateTab('team')}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300"
            >
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{pendingActionsCount} Team Alerts</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigateTab('sales')}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Record Sale</span>
          </button>
          {canViewReports && (
            <button
              type="button"
              onClick={() => onNavigateTab('reports')}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Daily Reports</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigateTab('sales')}
          className={`${cardClass} cursor-pointer text-left transition-colors hover:border-indigo-400 dark:hover:border-indigo-500`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Today&apos;s Total Sales
            </span>
            <Receipt className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {formatPeso(kpis.todaySalesTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {kpis.todayTxCount} POS &amp; online tickets today
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className={`${cardClass} cursor-pointer text-left transition-colors hover:border-indigo-400 dark:hover:border-indigo-500`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Active Pickup Queue
            </span>
            <ShoppingBag className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {activePickupOrders.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {formatPeso(activeOrdersTotal)} open queue value
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('reservations')}
          className={`${cardClass} cursor-pointer text-left transition-colors hover:border-indigo-400 dark:hover:border-indigo-500`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Today&apos;s Reservations
            </span>
            <Calendar className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {kpis.todayBookings}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {kpis.todayCovers} guests · {kpis.upcomingBookings} upcoming total
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('inventory')}
          className={`${cardClass} cursor-pointer text-left transition-colors hover:border-indigo-400 dark:hover:border-indigo-500`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Inventory Alerts
            </span>
            <Boxes
              className={`h-4 w-4 ${
                inventoryAlerts.totalAlerts > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {inventoryAlerts.totalAlerts}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {inventoryAlerts.outCount} out of stock · {inventoryAlerts.lowCount} low stock
          </p>
        </button>
      </div>

      {/* Revenue Chart & Stock Alerts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className={`${cardClass} lg:col-span-7`}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                7-Day Revenue Trend
              </h3>
              <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {formatPeso(weeklyRevenue.totalRevenue)} across last 7 days
              </p>
            </div>
            {canViewReports && (
              <button
                type="button"
                onClick={() => onNavigateTab('reports')}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                <span>Full Reports</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="mt-5 overflow-x-auto border-b border-slate-200 pt-4 pb-2 dark:border-slate-800">
            <div className="grid min-w-[280px] grid-cols-7 items-end gap-1 min-[390px]:gap-1.5 sm:gap-2">
              {weeklyRevenue.rows.map((row) => {
                const heightPct = Math.max(6, Math.round((row.revenue / weeklyRevenue.maxRevenue) * 100));
                const isToday = row.date === todayIso;
                return (
                  <div key={row.date} className="flex min-w-0 flex-col items-center gap-2">
                    <span className="max-w-full truncate text-[9px] font-medium text-slate-500 tabular-nums min-[390px]:text-[10px] dark:text-slate-400">
                      {row.revenue > 0 ? formatPeso(row.revenue) : '—'}
                    </span>
                    <div className="flex h-28 w-full max-w-[36px] items-end justify-center rounded bg-slate-100 p-0.5 dark:bg-slate-800">
                      <div
                        className={`w-full rounded-sm transition-all ${
                          isToday
                            ? 'bg-indigo-600 dark:bg-indigo-500'
                            : 'bg-slate-400 dark:bg-slate-600'
                        }`}
                        style={{height: `${row.revenue > 0 ? heightPct : 4}%`}}
                      />
                    </div>
                    <span
                      className={`text-[10px] tabular-nums sm:text-[11px] ${
                        isToday
                          ? 'font-bold text-indigo-600 dark:text-indigo-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {row.shortDay}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className={`${cardClass} lg:col-span-5`}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Stock Threshold Watchlist
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Items at or below reorder quantity
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('inventory')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <span>Inventory</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {inventoryAlerts.flagged.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              All tracked inventory items are above reorder thresholds.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {inventoryAlerts.flagged.map((item) => {
                const isOut = item.stockQty <= 0;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        {item.sku} · Reorder at {item.reorderLevel} {item.unit}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                        isOut
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                          : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                      }`}
                    >
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      {item.stockQty} {item.unit}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Announcements, Upcoming Reservations, Recent Activity */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
        <div className={`${cardClass} lg:col-span-4`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Internal Notices
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('announcements')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {pinnedAnnouncements.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              No internal notices posted yet.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {pinnedAnnouncements.map((notice) => (
                <div key={notice.id} className="py-2.5 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                    {notice.pinned && (
                      <Pin className="h-3 w-3 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                    )}
                    <span className="truncate">{notice.title}</span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-slate-600 dark:text-slate-400">
                    {notice.body}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`${cardClass} lg:col-span-4`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Upcoming Tables
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('reservations')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <span>Schedule</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {upcomingQueue.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              No upcoming confirmed table bookings.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {upcomingQueue.map((item) => (
                <div
                  key={item.referenceCode}
                  className="flex items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                      {item.date === todayIso ? 'Today' : formatReservationDate(item.date)} ·{' '}
                      {item.time}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                    {item.partySize} pax
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`${cardClass} md:col-span-2 lg:col-span-4`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recent Audit Trail
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('activity')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <span>Audit Log</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {activity.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Recent staff operations will appear here automatically.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {activity.slice(0, 4).map((entry) => (
                <div key={entry.id} className="py-2.5 text-xs">
                  <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                    {entry.action}
                  </p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {entry.detail} · {entry.actor}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {reviews.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
          <div className="flex min-w-0 items-center gap-2.5 text-slate-600 dark:text-slate-300">
            <MessageSquare className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <span className="truncate">
              Latest guest feedback:{' '}
              <strong className="text-slate-900 dark:text-slate-100">{reviews[0].name}</strong> (
              {reviews[0].rating}/5, avg {kpis.avgRating.toFixed(1)}★)
              {reviews[0].comment ? ` — "${reviews[0].comment}"` : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('reviews')}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            <span>Inspect Reviews</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
