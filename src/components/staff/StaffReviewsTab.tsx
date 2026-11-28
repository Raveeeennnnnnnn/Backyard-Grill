import {useMemo, useState} from 'react';
import {Download, Search, Star, Trash2, X} from 'lucide-react';
import type {GuestReview} from '../../data/reviews';
import {exportReviewsCsv} from '../../utils/csvExport';
import {Button, IconButton, getSegmentedTabClass} from '../ui/Button';

type ReviewRatingFilter = 'all' | '5' | '4' | 'low';
type ReviewSortMode = 'recent' | 'lowest' | 'highest';

interface StaffReviewsTabProps {
  reviews: GuestReview[];
  busyDeleteReviewId: string | null;
  onDeleteReview: (reviewId: string) => Promise<boolean>;
  onExported?: (count: number) => void;
}

export function StaffReviewsTab({
  reviews,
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
              placeholder="Search guest name, dish, or review text…"
              aria-label="Search guest reviews"
              className="min-h-[40px] w-full rounded-lg border border-stone-200 bg-[#faf7f2] py-2 pr-9 pl-10 text-xs text-stone-900 placeholder:text-stone-400 outline-none focus:border-[#9a6b16] dark:border-white/12 dark:bg-black/40 dark:text-[#efe7d8] dark:placeholder:text-[#8d826f] dark:focus:border-[#cfa24a]"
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

          <Button
            variant="secondary"
            size="sm"
            disabled={filtered.length === 0}
            onClick={() => {
              exportReviewsCsv(filtered);
              onExported?.(filtered.length);
            }}
            leftIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Export CSV ({filtered.length})
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-stone-200 bg-[#faf7f2] p-1 dark:border-white/10 dark:bg-black/35">
            {(
              [
                ['all', 'All ratings'],
                ['5', '5★'],
                ['4', '4★'],
                ['low', '1–3★'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRatingFilter(key)}
                className={getSegmentedTabClass(ratingFilter === key)}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="Sort guest reviews"
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as ReviewSortMode)}
            className="min-h-[36px] rounded-lg border border-stone-200 bg-[#faf7f2] px-2.5 py-1.5 text-xs text-stone-800 outline-none focus:border-[#9a6b16] dark:border-white/12 dark:bg-black/35 dark:text-[#efe7d8]"
          >
            <option value="recent">Sort: Most recent</option>
            <option value="lowest">Sort: Lowest rating</option>
            <option value="highest">Sort: Highest rating</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-white/[0.08] dark:bg-[#0f0c09] dark:text-[#a1968a]">
          <p>
            {reviews.length === 0
              ? 'No guest reviews submitted yet.'
              : 'No guest reviews matched those filters.'}
          </p>
          {reviews.length > 0 && (
            <Button
              variant="outline"
              size="xs"
              onClick={() => {
                setRatingFilter('all');
                setSearch('');
              }}
              className="mt-3"
            >
              Show all reviews
            </Button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-stone-200 overflow-hidden rounded-xl border border-stone-200 bg-white dark:divide-white/[0.06] dark:border-white/[0.08] dark:bg-[#0f0c09]">
          {filtered.map((review, idx) => {
            const id = review.id;
            const isConfirming = Boolean(id && confirmDeleteId === id);
            const isDeleting = Boolean(id && busyDeleteReviewId === id);

            return (
              <div
                key={id ?? `${review.name}-${idx}`}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-start"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#7c530e] tabular-nums dark:text-[#e2bd72]">
                      <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      {review.rating}/5
                    </span>
                    <span className="text-stone-400">·</span>
                    <span className="break-words font-semibold text-stone-900 dark:text-[#f8edd2]">
                      {review.name}
                    </span>
                    {review.dish && (
                      <>
                        <span className="text-stone-400">·</span>
                        <span className="break-words text-stone-600 dark:text-[#d2c4aa]">
                          {review.dish}
                        </span>
                      </>
                    )}
                    <span className="text-stone-400">·</span>
                    <span className="text-stone-500 dark:text-[#a1968a]">{review.date}</span>
                  </div>

                  {review.comment && (
                    <p className="mt-2 break-words font-serif-editorial text-lg leading-snug text-stone-800 italic dark:text-[#efe7d8]">
                      “{review.comment}”
                    </p>
                  )}
                </div>

                {id && (
                  <div className="flex shrink-0 items-center gap-2">
                    {isConfirming ? (
                      <>
                        <Button
                          variant="danger"
                          size="xs"
                          isLoading={isDeleting}
                          loadingText="Removing…"
                          onClick={async () => {
                            const deleted = await onDeleteReview(id);
                            if (deleted) setConfirmDeleteId(null);
                          }}
                        >
                          Confirm delete
                        </Button>
                        <Button
                          variant="secondary"
                          size="xs"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="dangerOutline"
                        size="xs"
                        disabled={Boolean(busyDeleteReviewId && busyDeleteReviewId !== id)}
                        onClick={() => setConfirmDeleteId(id)}
                        leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                      >
                        Remove
                      </Button>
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
