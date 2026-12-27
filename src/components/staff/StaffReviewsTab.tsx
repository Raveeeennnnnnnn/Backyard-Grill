import {useMemo, useState} from 'react';
import {ChevronDown, Download, MessageSquare, Search, Star, Trash2, X} from 'lucide-react';
import type {GuestReview} from '../../data/reviews';
import {exportReviewsCsv} from '../../utils/csvExport';
import {IconButton} from '../ui/Button';

type ReviewRatingFilter = 'all' | '5' | '4' | 'low';
type ReviewSortMode = 'recent' | 'lowest' | 'highest';

interface StaffReviewsTabProps {
  reviews: GuestReview[];
  canModerate?: boolean;
  busyDeleteReviewId: string | null;
  onDeleteReview: (reviewId: string) => Promise<boolean>;
  onExported?: (count: number) => void;
}

export function StaffReviewsTab({
  reviews,
  canModerate = true,
  busyDeleteReviewId,
  onDeleteReview,
  onExported,
}: StaffReviewsTabProps) {
  const [ratingFilter, setRatingFilter] = useState<ReviewRatingFilter>('all');
  const [sortMode, setSortMode] = useState<ReviewSortMode>('recent');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const list = reviews.filter((review) => {
      if (ratingFilter === '5' && review.rating !== 5) return false;
      if (ratingFilter === '4' && review.rating !== 4) return false;
      if (ratingFilter === 'low' && review.rating > 3) return false;
      if (!needle) return true;
      return `${review.name} ${review.dish ?? ''} ${review.comment}`
        .toLowerCase()
        .includes(needle);
    });

    if (sortMode === 'lowest') return [...list].sort((a, b) => a.rating - b.rating);
    if (sortMode === 'highest') return [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [reviews, ratingFilter, sortMode, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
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
              placeholder="Search reviews"
              aria-label="Search guest reviews"
              className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-9 pl-10 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            {search && (
              <IconButton
                variant="ghost"
                size="sm"
                onClick={() => setSearch('')}
                aria-label="Clear review search"
                className="absolute top-1/2 right-1.5 h-7 w-7 -translate-y-1/2"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </IconButton>
            )}
          </div>

          <div className="grid w-full grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1 lg:inline-flex lg:w-auto lg:shrink-0 dark:bg-slate-800">
            {(
              [
                ['all', 'All'],
                ['5', '5★'],
                ['4', '4★'],
                ['low', '1–3★'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRatingFilter(key)}
                className={`min-h-[32px] cursor-pointer rounded-md px-1.5 py-1 text-xs font-medium min-[375px]:px-3 ${
                  ratingFilter === key
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 lg:flex lg:items-center lg:justify-between">
          <div className="relative lg:w-48">
            <select
              aria-label="Sort guest reviews"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as ReviewSortMode)}
              className="min-h-[38px] w-full appearance-none rounded-lg border border-slate-300 bg-white py-1.5 pr-8 pl-3 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="recent">Sort: Most recent</option>
              <option value="lowest">Sort: Lowest rating</option>
              <option value="highest">Sort: Highest rating</option>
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
              exportReviewsCsv(filtered);
              onExported?.(filtered.length);
            }}
            className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 lg:w-auto dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV ({filtered.length})</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <MessageSquare className="h-6 w-6 text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            {reviews.length === 0 ? 'No guest reviews yet' : 'No matching guest reviews'}
          </p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {reviews.length === 0
              ? 'Guest ratings and dining feedback submitted on the website will appear here.'
              : 'Try adjusting the rating filter or clearing your search keywords.'}
          </p>
          {reviews.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setRatingFilter('all');
                setSearch('');
              }}
              className="mt-4 cursor-pointer text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Show all reviews
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {filtered.map((review, idx) => {
            const id = review.id;
            const isConfirming = Boolean(id && confirmDeleteId === id);
            const isDeleting = Boolean(id && busyDeleteReviewId === id);

            return (
              <div
                key={id ?? `${review.name}-${idx}`}
                className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-start dark:hover:bg-slate-800/40"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700 tabular-nums dark:bg-indigo-500/15 dark:text-indigo-300">
                      <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                      {review.rating}/5
                    </span>
                    <span className="font-semibold break-words text-slate-900 dark:text-slate-100">
                      {review.name}
                    </span>
                    {review.dish && (
                      <>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                          ·
                        </span>
                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                          {review.dish}
                        </span>
                      </>
                    )}
                    <span className="text-[11px] text-slate-400 tabular-nums">{review.date}</span>
                  </div>

                  {review.comment && (
                    <p className="mt-2 text-sm leading-snug break-words text-slate-700 dark:text-slate-300">
                      “{review.comment}”
                    </p>
                  )}
                </div>

                {id && canModerate && (
                  <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-100 pt-2.5 sm:border-t-0 sm:pt-0 dark:border-slate-800">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={async () => {
                            const deleted = await onDeleteReview(id);
                            if (deleted) setConfirmDeleteId(null);
                          }}
                          className="min-h-[30px] cursor-pointer rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                        >
                          {isDeleting ? 'Removing…' : 'Confirm delete'}
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[30px] cursor-pointer rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={Boolean(busyDeleteReviewId && busyDeleteReviewId !== id)}
                        onClick={() => setConfirmDeleteId(id)}
                        className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-md border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/30"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
