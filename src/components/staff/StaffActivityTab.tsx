import {useMemo, useState} from 'react';
import {Calendar, Clock, MessageSquare, Search, Users, X} from 'lucide-react';
import type {ActivityCategory, ActivityEntry} from '../../data/admin';
import {IconButton, getSegmentedTabClass} from '../ui/Button';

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
    if (category === 'reservation') {
      return <Calendar className="h-4 w-4 text-[#9a6b16] dark:text-[#cfa24a]" aria-hidden="true" />;
    }
    if (category === 'review') {
      return (
        <MessageSquare className="h-4 w-4 text-[#9a6b16] dark:text-[#cfa24a]" aria-hidden="true" />
      );
    }
    return <Users className="h-4 w-4 text-[#9a6b16] dark:text-[#cfa24a]" aria-hidden="true" />;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:flex-row sm:items-center dark:border-white/[0.08] dark:bg-[#0f0c09]">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-[#a1968a]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search audit events, guest names, or staff actor…"
            aria-label="Search activity history"
            className="min-h-[40px] w-full rounded-lg border border-stone-200 bg-[#faf7f2] py-2 pr-9 pl-10 text-xs text-stone-900 placeholder:text-stone-400 outline-none focus:border-[#9a6b16] dark:border-white/12 dark:bg-black/40 dark:text-[#efe7d8] dark:placeholder:text-[#8d826f] dark:focus:border-[#cfa24a]"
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

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-stone-200 bg-[#faf7f2] p-1 dark:border-white/10 dark:bg-black/35">
          {(
            [
              ['all', 'All'],
              ['reservation', 'Reservations'],
              ['review', 'Reviews'],
              ['team', 'Team'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setCategoryFilter(key)}
              className={getSegmentedTabClass(categoryFilter === key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-white/[0.08] dark:bg-[#0f0c09] dark:text-[#a1968a]">
          No activity history recorded for these filters yet.
        </div>
      ) : (
        <div className="divide-y divide-stone-100 overflow-hidden rounded-xl border border-stone-200 bg-white dark:divide-white/[0.06] dark:border-white/[0.08] dark:bg-[#0f0c09]">
          {filtered.map((entry) => (
            <div key={entry.id} className="flex items-start gap-3.5 p-4 text-xs">
              <div className="mt-0.5 shrink-0">{iconForCategory(entry.category)}</div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold text-stone-900 dark:text-[#f8edd2]">
                    {entry.action}
                  </span>
                  <span className="flex items-center gap-1 text-stone-400 tabular-nums dark:text-[#a1968a]">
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
                <p className="mt-0.5 text-stone-600 dark:text-[#d2c4aa]">{entry.detail}</p>
                <p className="mt-1 text-[11px] text-stone-400 dark:text-[#a1968a]">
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
