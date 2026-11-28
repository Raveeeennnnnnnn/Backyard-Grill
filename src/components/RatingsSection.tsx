import {memo, useCallback, useEffect, useMemo, useState} from 'react';
import {RotateCcw, Send} from 'lucide-react';
import {ALL_DISHES} from '../data/menu';
import {Button} from './ui/Button';
import {
  MY_RATING_STORAGE_KEY,
  RATING_LABELS,
  RESTAURANT_PHONE,
  fetchReviews,
  submitReview,
  type GuestReview,
} from '../data/reviews';

function StarIcon({className}: {className?: string}) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 2.5l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.52l-5.88 3.09 1.12-6.55L2.48 9.42l6.58-.96L12 2.5z" />
    </svg>
  );
}

function StarRatingDisplay({value, size = 'h-5 w-5'}: {value: number; size?: string}) {
  const percent = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span
      className="relative inline-flex"
      role="img"
      aria-label={`${value.toFixed(1)} out of 5 stars`}
    >
      <span className="flex text-stone-300 dark:text-white/15">
        {[0, 1, 2, 3, 4].map((idx) => (
          <StarIcon key={idx} className={size} />
        ))}
      </span>
      <span
        className="absolute top-0 left-0 overflow-hidden whitespace-nowrap"
        style={{width: `${percent}%`}}
      >
        <span className="flex shrink-0 text-[#c9922a] dark:text-[#e2bd72]">
          {[0, 1, 2, 3, 4].map((idx) => (
            <StarIcon key={idx} className={`${size} shrink-0`} />
          ))}
        </span>
      </span>
    </span>
  );
}

interface RatingsSectionProps {
  refreshTrigger?: number;
}

export const RatingsSection = memo(function RatingsSection({refreshTrigger = 0}: RatingsSectionProps) {
  const [reviews, setReviews] = useState<GuestReview[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [name, setName] = useState('');
  const [dish, setDish] = useState('');
  const [comment, setComment] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedReview, setSubmittedReview] = useState<GuestReview | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  const loadAllReviews = useCallback(async (signal?: AbortSignal) => {
    setIsLoadingReviews(true);
    setLoadError('');
    try {
      const loaded = await fetchReviews(signal);
      setReviews(loaded);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      setLoadError('Unable to load guest reviews right now.');
    } finally {
      setIsLoadingReviews(false);
    }
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(MY_RATING_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.rating === 'number') {
          setSubmittedReview(parsed);
        }
      }
    } catch {
      // Ignore storage access errors
    }

    const controller = new AbortController();
    void loadAllReviews(controller.signal);
    return () => controller.abort();
  }, [loadAllReviews, refreshTrigger]);

  const totalCount = reviews.length;
  const averageRating = useMemo(
    () => (totalCount ? reviews.reduce((sum, item) => sum + item.rating, 0) / totalCount : 0),
    [reviews, totalCount],
  );

  const breakdown = useMemo(
    () =>
      [5, 4, 3, 2, 1].map((stars) => ({
        stars,
        count: reviews.filter((r) => r.rating === stars).length,
      })),
    [reviews],
  );

  const activeStarPreview = hoverRating || rating;

  const handleSubmit = async () => {
    if (isSubmitting) return;
    if (rating === 0) {
      setErrorMsg('Please tap a star rating first.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15_000);

    try {
      const saved = await submitReview(
        {
          rating,
          name: name.trim(),
          dish: dish.trim(),
          comment: comment.trim(),
          website: honeypot.trim() || undefined,
        },
        controller.signal,
      );

      setSubmittedReview(saved);
      setReviews((prev) => {
        if (saved.id && prev.some((r) => r.id === saved.id)) return prev;
        return [saved, ...prev];
      });
      setErrorMsg('');

      try {
        window.localStorage.setItem(MY_RATING_STORAGE_KEY, JSON.stringify(saved));
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'AbortError'
          ? `Rating request timed out. Please try again, or call ${RESTAURANT_PHONE}.`
          : err instanceof Error && err.message
            ? err.message
            : `Sorry, your rating did not go through. Please try again, or call ${RESTAURANT_PHONE}.`;
      setErrorMsg(msg);
    } finally {
      window.clearTimeout(timeoutId);
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedReview(null);
    setRating(0);
    setHoverRating(0);
    setName('');
    setDish('');
    setComment('');
    setErrorMsg('');
    try {
      window.localStorage.removeItem(MY_RATING_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const inputClass =
    'w-full rounded-lg border border-stone-300 bg-[#faf7f2] px-3.5 py-3 text-sm text-stone-900 placeholder:text-stone-400 outline-none transition-colors focus:border-[#9a6b16] focus:ring-[3px] focus:ring-[#9a6b16]/15 dark:border-[#cfa24a]/25 dark:bg-black/40 dark:text-[#efe7d8] dark:placeholder:text-[#8d826f] dark:focus:border-[#cfa24a] dark:focus:ring-[#cfa24a]/15';

  return (
    <section
      id="ratings"
      className="scroll-mt-20 border-t border-stone-200 bg-[#f6f1e7] dark:border-white/[0.06] dark:bg-[#0b0908]"
    >
      <div className="mx-auto max-w-[1144px] px-5 py-16 sm:px-6 lg:py-20">
        <div className="flex items-center gap-3 text-xs font-medium tracking-[0.28em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
          <span className="inline-block h-px w-7 bg-[#8a5d10] dark:bg-[#cfa24a]" aria-hidden="true" />
          <span>03. Guest Ratings</span>
        </div>

        <h2 className="mt-3 inline-block bg-gradient-to-r from-[#2b1d0e] via-[#7c530e] to-[#9a6b16] bg-clip-text font-serif-editorial text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.06] font-bold text-transparent dark:from-[#f8edd2] dark:via-[#e8c77c] dark:to-[#cfa24a]">
          How was your visit?
        </h2>

        <p className="mt-3 max-w-xl text-sm leading-relaxed text-stone-600 dark:text-[#a1968a]">
          Tell us how we did. Your rating is saved and helps fellow guests choose their next favorite plate.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="min-w-0 rounded-2xl border border-[#9a6b16]/25 bg-white p-6 shadow-sm dark:border-[#cfa24a]/30 dark:bg-gradient-to-br dark:from-[#1f150d] dark:via-[#15100b] dark:to-[#0e0a07] dark:shadow-none">
            {isLoadingReviews ? (
              <div className="py-6 text-center">
                <StarRatingDisplay value={0} size="h-8 w-8" />
                <p className="mt-4 font-serif-editorial text-xl text-stone-500 italic dark:text-[#a1968a]">
                  Loading guest ratings…
                </p>
              </div>
            ) : loadError ? (
              <div className="py-4 text-center">
                <p className="text-sm text-red-600 dark:text-red-300">{loadError}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void loadAllReviews()}
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                  className="mt-4"
                >
                  Try again
                </Button>
              </div>
            ) : totalCount > 0 ? (
              <>
                <div className="flex items-end gap-4">
                  <span className="font-serif-editorial text-6xl leading-none font-bold text-[#7c530e] tabular-nums dark:text-[#e2bd72]">
                    {averageRating.toFixed(1)}
                  </span>
                  <div className="pb-1">
                    <StarRatingDisplay value={averageRating} />
                    <p className="mt-1 text-xs text-stone-500 tabular-nums dark:text-[#a1968a]">
                      {totalCount} {totalCount === 1 ? 'review' : 'reviews'}
                    </p>
                  </div>
                </div>

                <ul className="mt-5 space-y-2">
                  {breakdown.map(({stars, count}) => (
                    <li key={stars} className="flex items-center gap-3 text-xs text-stone-700 dark:text-[#d2c4aa]">
                      <span className="w-3 tabular-nums">{stars}</span>
                      <StarIcon className="h-3.5 w-3.5 text-[#c9922a] dark:text-[#e2bd72]" />
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200 dark:bg-white/10">
                        <span
                          className="block h-full rounded-full bg-gradient-to-r from-[#9a6b16] to-[#cfa24a] transition-all duration-300 dark:from-[#cfa24a] dark:to-[#e8c77c]"
                          style={{width: `${(count / totalCount) * 100}%`}}
                        />
                      </span>
                      <span className="w-5 text-right text-stone-500 tabular-nums dark:text-[#a1968a]">{count}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="py-4 text-center">
                <StarRatingDisplay value={0} size="h-8 w-8" />
                <p className="mt-4 font-serif-editorial text-2xl font-bold text-stone-900 dark:text-[#fbf0d4]">
                  Be the first to rate us
                </p>
                <p className="mt-2 text-sm text-stone-600 dark:text-[#a1968a]">
                  Dined with us? Your rating helps others decide.
                </p>
              </div>
            )}
          </div>

          <div className="min-w-0 rounded-2xl border border-[#9a6b16]/25 bg-white p-6 shadow-sm dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-none">
            {submittedReview ? (
              <div className="text-center">
                <p className="font-serif-editorial text-3xl font-bold text-stone-900 dark:text-[#fbf0d4]">
                  Thank you{submittedReview.name !== 'Guest' ? `, ${submittedReview.name}` : ''}!
                </p>
                <div className="mt-3 flex justify-center">
                  <StarRatingDisplay value={submittedReview.rating} size="h-7 w-7" />
                </div>
                <p className="mt-1 text-sm font-semibold text-[#7c530e] dark:text-[#e2bd72]">
                  {RATING_LABELS[submittedReview.rating]}
                </p>
                {submittedReview.comment && (
                  <p className="mx-auto mt-4 max-w-md font-serif-editorial text-xl leading-snug text-stone-700 italic dark:text-[#d2c4aa]">
                    “{submittedReview.comment}”
                  </p>
                )}
                <p className="mx-auto mt-4 max-w-md text-xs leading-relaxed text-stone-500 dark:text-[#a1968a]">
                  Your rating has been saved for Backyard Grill. We really appreciate it!
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleReset}
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                  className="mt-5"
                >
                  Rate again
                </Button>
              </div>
            ) : (
              <div className="relative">
                <p className="text-[11px] font-medium tracking-[0.26em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                  Rate your experience
                </p>

                <div
                  role="radiogroup"
                  aria-label="Your rating"
                  className="mt-3 flex flex-wrap items-center gap-1.5"
                  onMouseLeave={() => setHoverRating(0)}
                >
                  {[1, 2, 3, 4, 5].map((stars) => (
                    <button
                      key={stars}
                      type="button"
                      role="radio"
                      aria-checked={rating === stars}
                      aria-label={`${stars} ${stars === 1 ? 'star' : 'stars'}, ${RATING_LABELS[stars]}`}
                      onClick={() => {
                        setRating(stars);
                        setErrorMsg('');
                      }}
                      onMouseEnter={() => setHoverRating(stars)}
                      className="btn-interactive cursor-pointer rounded-lg p-1 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#9a6b16]/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a6b16] active:scale-90 dark:hover:bg-[#cfa24a]/12 dark:focus-visible:outline-[#cfa24a]"
                    >
                      <StarIcon
                        className={`h-9 w-9 transition-colors sm:h-10 sm:w-10 ${
                          stars <= activeStarPreview
                            ? 'text-[#c9922a] drop-shadow-[0_0_8px_rgba(201,146,42,0.35)] dark:text-[#e8c77c] dark:drop-shadow-[0_0_10px_rgba(232,199,124,0.45)]'
                            : 'text-stone-300 dark:text-white/15'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-1 text-sm font-semibold text-[#7c530e] sm:ml-2 sm:min-w-[5.5rem] dark:text-[#e2bd72]">
                    {activeStarPreview ? RATING_LABELS[activeStarPreview] : ''}
                  </span>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name (optional)"
                    maxLength={60}
                    aria-label="Your name (optional)"
                    className={inputClass}
                  />
                  <div>
                    <input
                      type="text"
                      list="backyard-dish-suggestions"
                      value={dish}
                      onChange={(e) => setDish(e.target.value)}
                      placeholder="What did you have? (optional)"
                      maxLength={80}
                      aria-label="What did you have? (optional)"
                      className={inputClass}
                    />
                    <datalist id="backyard-dish-suggestions">
                      {ALL_DISHES.map((item) => (
                        <option key={item.id} value={item.name} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tell us about your visit (optional)"
                  maxLength={400}
                  rows={3}
                  aria-label="Your comment (optional)"
                  className={`${inputClass} mt-3 resize-y`}
                />

                <p className="mt-1.5 text-right text-xs text-stone-500 tabular-nums dark:text-[#a1968a]">
                  {comment.length}/400
                </p>

                <p aria-live="polite" className="min-h-[18px] text-xs font-medium text-red-600 dark:text-red-300">
                  {errorMsg}
                </p>

                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  className="pointer-events-none absolute top-0 left-0 -z-10 h-0 w-0 opacity-0"
                />

                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={handleSubmit}
                  isLoading={isSubmitting}
                  loadingText="Sending…"
                  leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
                  className="mt-2"
                >
                  Submit rating
                </Button>
              </div>
            )}
          </div>
        </div>

        {totalCount > 0 && (
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {reviews.map((review, index) => (
              <figure
                key={review.id ?? `${review.name}-${index}`}
                className="review-card-block rounded-xl border border-stone-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-gradient-to-br dark:from-[#1a120c] dark:to-[#100c08] dark:shadow-none"
              >
                <StarRatingDisplay value={review.rating} size="h-4 w-4" />
                {review.comment && (
                  <blockquote className="mt-3 font-serif-editorial text-xl leading-snug text-stone-800 italic dark:text-[#efe7d8]">
                    “{review.comment}”
                  </blockquote>
                )}
                <figcaption className="mt-3 text-xs text-stone-500 dark:text-[#a1968a]">
                  <span className="font-semibold text-[#7c530e] dark:text-[#e2bd72]">{review.name}</span>
                  {review.dish ? ` · ${review.dish}` : ''} · {review.date}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  );
});
