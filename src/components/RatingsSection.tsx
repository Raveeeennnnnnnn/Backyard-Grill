import {memo, useCallback, useEffect, useMemo, useState} from 'react';
import {RotateCcw, Send} from 'lucide-react';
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

    const urlSpamPattern = /(https?:\/\/|www\.)/i;
    if (urlSpamPattern.test(name) || urlSpamPattern.test(comment)) {
      setErrorMsg('Website links are not allowed in guest reviews.');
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
    setComment('');
    setErrorMsg('');
    try {
      window.localStorage.removeItem(MY_RATING_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const inputClass =
    'min-h-[46px] w-full rounded-xl border border-stone-300/90 bg-[#faf7f2] px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 outline-none transition-colors focus:border-[#9a6b16] focus:ring-[3px] focus:ring-[#9a6b16]/15 dark:border-white/12 dark:bg-black/45 dark:text-[#efe7d8] dark:placeholder:text-[#7c7265] dark:focus:border-[#cfa24a] dark:focus:ring-[#cfa24a]/15';

  return (
    <section
      id="ratings"
      className="scroll-mt-20 border-t border-stone-200 bg-[#faf7f2] dark:border-white/[0.06] dark:bg-[#0b0908]"
    >
      <div className="site-container py-14 sm:py-16 lg:py-20">
        <div className="flex items-center gap-3 text-xs font-semibold tracking-[0.26em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
          <span className="inline-block h-px w-7 bg-[#8a5d10] dark:bg-[#cfa24a]" aria-hidden="true" />
          <span>04. Guest Ratings</span>
        </div>

        <h2 className="mt-3 inline-block pb-1 bg-gradient-to-r from-[#2b1d0e] via-[#7c530e] to-[#9a6b16] bg-clip-text font-serif-editorial text-[clamp(2.25rem,4.5vw,3.35rem)] leading-[1.08] font-bold text-transparent dark:from-[#f8edd2] dark:via-[#e8c77c] dark:to-[#cfa24a]">
          How was your visit?
        </h2>

        <div className="mt-4 h-px w-16 bg-[#9a6b16] dark:bg-[#cfa24a]" aria-hidden="true" />

        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-stone-600 dark:text-[#b5aa9c]">
          Tell us how we did. Your rating is saved and helps fellow guests choose their next favorite plate.
        </p>

        <div className="mt-8 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] 2xl:gap-10">
          <div className="min-w-0 rounded-2xl border border-[#9a6b16]/25 bg-white p-4 min-[390px]:p-5 shadow-sm sm:p-7 dark:border-[#cfa24a]/30 dark:bg-gradient-to-br dark:from-[#1f150d] dark:via-[#15100b] dark:to-[#0e0a07] dark:shadow-none">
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

          <div className="min-w-0 rounded-2xl border border-[#9a6b16]/25 bg-white p-4 min-[390px]:p-5 shadow-sm sm:p-7 dark:border-[#cfa24a]/30 dark:bg-gradient-to-b dark:from-[#17120e] dark:to-[#0f0c09] dark:shadow-none">
            {submittedReview ? (
              <div className="flex h-full flex-col items-center justify-center py-4 text-center">
                <p className="font-serif-editorial text-3xl font-bold text-stone-900 dark:text-[#fbf0d4]">
                  Thank you{submittedReview.name !== 'Guest' ? `, ${submittedReview.name}` : ''}!
                </p>
                <div className="mt-3 flex justify-center">
                  <StarRatingDisplay value={submittedReview.rating} size="h-7 w-7" />
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[#7c530e] dark:text-[#e2bd72]">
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
              <div className="relative flex h-full flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-serif-editorial text-2xl font-bold text-stone-900 dark:text-[#fbf0d4]">
                      Rate your experience
                    </h3>
                    <span className="text-xs font-medium text-[#8a5d10] tabular-nums dark:text-[#cfa24a]">
                      {activeStarPreview ? `${activeStarPreview}/5 · ${RATING_LABELS[activeStarPreview]}` : 'Tap a star to rate'}
                    </span>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="Your rating"
                    className="mt-3 flex items-center justify-between rounded-xl border border-stone-200/80 bg-[#faf7f2]/80 px-2 py-2 min-[390px]:px-3 sm:justify-start sm:gap-2 sm:px-4 dark:border-white/[0.08] dark:bg-black/35"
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
                        className="btn-interactive cursor-pointer rounded-lg p-1 min-[360px]:p-1.5 transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#9a6b16]/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a6b16] active:scale-90 dark:hover:bg-[#cfa24a]/12 dark:focus-visible:outline-[#cfa24a]"
                      >
                        <StarIcon
                          className={`h-7 w-7 min-[360px]:h-8 min-[360px]:w-8 transition-colors sm:h-9 sm:w-9 ${
                            stars <= activeStarPreview
                              ? 'text-[#c9922a] drop-shadow-[0_0_8px_rgba(201,146,42,0.35)] dark:text-[#e2bd72] dark:drop-shadow-[0_0_8px_rgba(226,189,114,0.35)]'
                              : 'text-stone-300 dark:text-white/15'
                          }`}
                        />
                      </button>
                    ))}
                  </div>

                  <div className="mt-4">
                    <label htmlFor="rating-name" className="mb-1.5 block text-xs font-medium text-stone-700 dark:text-[#d2c4aa]">
                      Your name <span className="font-normal text-stone-400 dark:text-[#7c7265]">(optional)</span>
                    </label>
                    <input
                      id="rating-name"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      placeholder="Enter your name"
                      maxLength={60}
                      className={inputClass}
                    />
                  </div>

                  <div className="mt-3.5">
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                      <label htmlFor="rating-comment" className="font-medium text-stone-700 dark:text-[#d2c4aa]">
                        Your review <span className="font-normal text-stone-400 dark:text-[#7c7265]">(optional)</span>
                      </label>
                      <span className="text-[11px] text-stone-500 tabular-nums dark:text-[#8f8477]">
                        {comment.length}/400
                      </span>
                    </div>
                    <textarea
                      id="rating-comment"
                      value={comment}
                      onChange={(e) => {
                        setComment(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      placeholder="How were the food, grill flavor, and service?"
                      maxLength={400}
                      rows={3}
                      className={`${inputClass} resize-y`}
                    />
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

                <div className="mt-5 border-t border-stone-200/80 pt-4 dark:border-white/[0.08]">
                  {errorMsg && (
                    <p
                      role="alert"
                      aria-live="polite"
                      className="mb-3 rounded-lg border border-red-300/70 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-400/30 dark:bg-red-950/35 dark:text-red-200"
                    >
                      {errorMsg}
                    </p>
                  )}

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-stone-500 dark:text-[#8f8477]">
                      {rating > 0
                        ? `Ready to submit your ${rating}-star review`
                        : 'Select 1–5 stars above to submit'}
                    </p>
                    <Button
                      variant="primary"
                      size="md"
                      onClick={handleSubmit}
                      isLoading={isSubmitting}
                      loadingText="Sending…"
                      leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
                      className="w-full sm:w-auto sm:min-w-[176px]"
                    >
                      Submit rating
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {totalCount > 0 && (
          <div className="mt-8 grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {reviews.map((review, index) => (
              <figure
                key={review.id ?? `${review.name}-${index}`}
                className="review-card-block min-w-0 rounded-xl border border-stone-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-gradient-to-br dark:from-[#1a120c] dark:to-[#100c08] dark:shadow-none"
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
