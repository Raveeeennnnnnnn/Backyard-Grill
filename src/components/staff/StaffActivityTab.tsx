import {useMemo, useState} from 'react';
import {
  Boxes,
  Calendar,
  Clock,
  Megaphone,
  MessageSquare,
  Receipt,
  Search,
  Settings,
  ShoppingBag,
  UserCheck,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type {ActivityCategory, ActivityEntry} from '../../data/admin';
import {IconButton} from '../ui/Button';

interface StaffActivityTabProps {
  activity: ActivityEntry[];
}

export function StaffActivityTab({activity}: StaffActivityTabProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | ActivityCategory>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return activity.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
      if (!needle) return true;
      return `${entry.action} ${entry.detail} ${entry.actor}`.toLowerCase().includes(needle);
    });
  }, [activity, categoryFilter, search]);

  const iconForCategory = (category: ActivityCategory) => {
    const cls = 'h-4 w-4 text-indigo-600 dark:text-indigo-400';
    switch (category) {
      case 'sale':
        return <Receipt className={cls} aria-hidden="true" />;
      case 'order':
        return <ShoppingBag className={cls} aria-hidden="true" />;
      case 'reservation':
        return <Calendar className={cls} aria-hidden="true" />;
      case 'inventory':
        return <Boxes className={cls} aria-hidden="true" />;
      case 'product':
        return <UtensilsCrossed className={cls} aria-hidden="true" />;
      case 'attendance':
        return <UserCheck className={cls} aria-hidden="true" />;
      case 'announcement':
        return <Megaphone className={cls} aria-hidden="true" />;
      case 'review':
        return <MessageSquare className={cls} aria-hidden="true" />;
      case 'settings':
        return <Settings className={cls} aria-hidden="true" />;
      default:
        return <Users className={cls} aria-hidden="true" />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search audit events, guest names, or staff actor…"
            aria-label="Search activity history"
            className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-9 pl-10 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          {search && (
            <IconButton
              variant="ghost"
              size="sm"
              onClick={() => setSearch('')}
              aria-label="Clear activity search"
              className="absolute top-1/2 right-1.5 h-7 w-7 -translate-y-1/2"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </IconButton>
          )}
        </div>

        <select
          aria-label="Filter activity category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | ActivityCategory)}
          className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
        >
          <option value="all">All categories</option>
          <option value="sale">Sales &amp; POS</option>
          <option value="order">Pickup Orders</option>
          <option value="reservation">Reservations</option>
          <option value="inventory">Inventory</option>
          <option value="product">Products</option>
          <option value="attendance">Attendance</option>
          <option value="announcement">Announcements</option>
          <option value="review">Reviews</option>
          <option value="team">Team &amp; Roles</option>
          <option value="settings">Settings</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No activity history recorded for these filters yet.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {filtered.map((entry) => (
            <div key={entry.id} className="flex items-start gap-3.5 p-4 text-xs">
              <div className="mt-0.5 shrink-0">{iconForCategory(entry.category)}</div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {entry.action}
                  </span>
                  <span className="flex items-center gap-1 text-slate-400 tabular-nums dark:text-slate-500">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {new Date(entry.createdAt).toLocaleString('en-PH', {
                      timeZone: 'Asia/Manila',
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="mt-0.5 text-slate-600 dark:text-slate-300">{entry.detail}</p>
                <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                  Actor: {entry.actor} · {entry.category}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
