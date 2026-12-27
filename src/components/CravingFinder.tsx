import {memo, useMemo, useState, type KeyboardEvent} from 'react';
import {ArrowRight, Plus, Search} from 'lucide-react';
import {SAMPLE_CRAVINGS, matchCravings} from '../data/cravings';
import {ALL_DISHES, type MenuItem} from '../data/menu';
import {Button, getSelectionButtonClass} from './ui/Button';
import {DishPosterImage, isFourFiveDishCategory} from './ui/DishPosterImage';

interface CravingFinderProps {
  dishes?: MenuItem[];
  onJumpToDish: (item: MenuItem) => void;
  trayCountByDishId?: Record<string, number>;
  onAddDish?: (item: MenuItem) => void;
  onInspectDish?: (item: MenuItem, siblings: MenuItem[]) => void;
}

export const CravingFinder = memo(function CravingFinder({
  dishes = ALL_DISHES,
  onJumpToDish,
  trayCountByDishId = {},
  onAddDish,
  onInspectDish,
}: CravingFinderProps) {
  const [input, setInput] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [selectedDishId, setSelectedDishId] = useState<string | null>(null);

  const matches = useMemo(
    () => (submittedQuery ? matchCravings(submittedQuery, dishes) : []),
    [submittedQuery, dishes],
  );

  const runSearch = (raw: string) => {
    const trimmed = raw.trim();
    setSubmittedQuery(trimmed);
    setSelectedDishId(null);
  };

  const handleSampleClick = (sample: string) => {
    setInput(sample);
    runSearch(sample);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      runSearch(input);
    }
  };

  const hasMatches = submittedQuery !== '' && matches.length > 0;

  return (
    <section
      id="find-your-plate"
      className="site-container scroll-mt-20 pt-14 pb-8 sm:pt-20 sm:pb-10"
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12 2xl:gap-16">
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="flex items-center gap-3 text-xs font-semibold tracking-[0.26em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
            <span className="inline-block h-px w-7 bg-[#8a5d10] dark:bg-[#cfa24a]" aria-hidden="true" />
            <span>01. Table &amp; Flame</span>
          </div>

          <p className="mt-3 font-serif-editorial text-lg font-medium text-[#8a5d10] italic sm:text-xl dark:text-[#e2bd72]">
            A little help choosing
          </p>

          <h2 className="mt-2 inline-block pb-1 bg-gradient-to-r from-[#2b1d0e] via-[#7c530e] to-[#9a6b16] bg-clip-text font-serif-editorial text-[clamp(2.1rem,4.4vw,3.35rem)] leading-[1.08] font-bold text-balance text-transparent dark:from-[#f8edd2] dark:via-[#e8c77c] dark:to-[#cfa24a]">
            What are you craving?
          </h2>

          <div className="mt-4 h-px w-16 bg-[#9a6b16] dark:bg-[#cfa24a]" aria-hidden="true" />

          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-stone-600 dark:text-[#b5aa9c]">
            Describe the flavors, ingredients, budget, or kind of meal you have in mind and we’ll pull the closest matches straight from our menu.
          </p>
        </div>

        <div className="min-w-0 rounded-2xl border border-[#9a6b16]/25 bg-white p-4 shadow-[0_18px_48px_rgba(43,29,14,0.08)] min-[390px]:p-5 sm:p-8 lg:col-span-7 dark:border-[#cfa24a]/30 dark:bg-gradient-to-b dark:from-[#17120e] dark:to-[#0f0c09] dark:shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
          <div className="mb-6">
            <h3 className="font-serif-editorial text-2xl font-bold tracking-tight text-stone-900 sm:text-[1.75rem] dark:text-[#f8edd2]">
              Your Personal Menu Guide
            </h3>
            <p className="mt-1 text-sm text-balance text-stone-500 dark:text-[#a1968a]">
              Tell us what you’re in the mood for, or pick a prompt below.
            </p>
            <div
              className="mt-4 h-px w-16 bg-gradient-to-r from-[#9a6b16] to-transparent dark:from-[#cfa24a]"
              aria-hidden="true"
            />
          </div>

          <div className="relative">
            <label htmlFor="craving-input" className="sr-only">
              Describe the food you are looking for
            </label>
            <textarea
              id="craving-input"
              maxLength={500}
              value={input}
              onChange={(e) => {
                const val = e.target.value;
                setInput(val);
                if (!val.trim()) {
                  setSubmittedQuery('');
                }
              }}
              onKeyDown={handleKeyDown}
              placeholder="Search anything"
              className="min-h-[84px] w-full resize-y rounded-xl border border-stone-300 bg-[#faf7f2] p-4 text-[15px] leading-relaxed text-stone-900 placeholder:text-stone-400 focus:border-[#9a6b16] focus:ring-2 focus:ring-[#9a6b16]/20 focus:outline-none sm:min-h-[96px] dark:border-[#cfa24a]/25 dark:bg-black/45 dark:text-[#efe7d8] dark:placeholder:text-[#8d826f] dark:focus:border-[#cfa24a] dark:focus:ring-[#cfa24a]/20"
            />
          </div>

          <div className="mt-3 flex items-center justify-between gap-4 text-xs text-stone-500 dark:text-[#a1968a]">
            <span>Press Enter to search · Matched from our full menu.</span>
            <span className="shrink-0 font-medium text-[#8a5d10] tabular-nums dark:text-[#cfa24a]">
              {input.length}/500
            </span>
          </div>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => runSearch(input)}
            leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
            className={`mt-4 ${hasMatches ? 'ring-2 ring-[#9a6b16]/35 dark:ring-[#cfa24a]/45' : ''}`}
          >
            Recommend for me
          </Button>

          <div className="mt-6">
            <p className="text-[11px] font-semibold tracking-[0.24em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
              Try these
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SAMPLE_CRAVINGS.map((sample) => {
                const isSelectedSample = submittedQuery === sample;
                return (
                  <button
                    key={sample}
                    type="button"
                    aria-pressed={isSelectedSample}
                    onClick={() => handleSampleClick(sample)}
                    className={`${getSelectionButtonClass({active: isSelectedSample})} min-w-0 w-full justify-start px-3.5 py-2.5 text-left text-[13.5px]`}
                  >
                    <span className="min-w-0 break-words leading-snug">{sample}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {submittedQuery && (
            <div className="mt-7 min-w-0 border-t border-stone-200 pt-6 dark:border-white/[0.08]">
              {matches.length === 0 ? (
                <p className="text-sm leading-relaxed text-stone-600 dark:text-[#b5aa9c]">
                  No matches found for “{submittedQuery}”. Try naming an ingredient (e.g. shrimp,
                  beef, truffle) or a flavor (spicy, creamy, sweet).
                </p>
              ) : (
                <div className="grid min-w-0 grid-cols-1 gap-3.5">
                  {matches.map(({item, reasons}) => {
                    const isSelected = selectedDishId === item.id;
                    const isSoldOut = item.availabilityStatus === 'unavailable';
                    const isLowStock = item.availabilityStatus === 'low_stock';
                    const openMatchDetail = () => {
                      setSelectedDishId(item.id);
                      onInspectDish?.(
                        item,
                        matches.map((m) => m.item),
                      );
                    };
                    return (
                      <div
                        key={item.id}
                        onClick={openMatchDetail}
                        role="button"
                        tabIndex={0}
                        aria-label={`View details for ${item.name}`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openMatchDetail();
                          }
                        }}
                        className={`group flex min-w-0 w-full cursor-pointer flex-col gap-3 overflow-hidden rounded-xl border p-3.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#cfa24a] sm:p-4 ${
                          isSelected
                            ? 'border-[#9a6b16] bg-[#9a6b16]/12 dark:border-[#cfa24a] dark:bg-[#cfa24a]/20'
                            : 'border-stone-200 bg-[#faf7f2] hover:border-[#9a6b16]/60 hover:bg-[#9a6b16]/6 dark:border-[#cfa24a]/25 dark:bg-[#cfa24a]/[0.05] dark:hover:border-[#cfa24a]/70 dark:hover:bg-[#cfa24a]/10'
                        } ${isSoldOut ? 'opacity-80' : ''}`}
                      >
                        <div className="flex min-w-0 items-start gap-3 min-[390px]:gap-3.5 sm:gap-4">
                          {item.image && (
                            <div
                              className={`relative ${
                                isFourFiveDishCategory(item.category) ? 'aspect-[4/5]' : 'aspect-[3/4]'
                              } w-[68px] shrink-0 overflow-hidden rounded-[10px] border border-[#9a6b16]/25 bg-[#faf7f2] min-[390px]:w-[78px] sm:w-[90px] dark:border-[#cfa24a]/35 dark:bg-[#0b0908]`}
                            >
                              <DishPosterImage
                                src={item.image}
                                alt={
                                  item.category === 'Frappe'
                                    ? `${item.name} Frappe`
                                    : item.category === 'Smoothies'
                                      ? `${item.name} Smoothie`
                                      : item.category === 'Tea' && !item.name.endsWith('Tea')
                                        ? `${item.name} Tea`
                                        : item.name
                                }
                                name={item.name}
                                category={item.category}
                                variant="thumb"
                                className={`absolute inset-0 ${isSoldOut ? 'opacity-55 grayscale-[40%]' : ''}`}
                              />
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-2.5 gap-y-0.5">
                              <span className="min-w-0 text-[10.5px] font-semibold tracking-[0.16em] text-[#8a5d10] uppercase sm:text-[11px] sm:tracking-[0.18em] dark:text-[#cfa24a]">
                                {item.category}
                              </span>
                              <div className="shrink-0 text-right tabular-nums">
                                <span className="block whitespace-nowrap font-serif-editorial text-[16px] font-bold text-[#7c530e] sm:text-lg dark:text-[#e2bd72]">
                                  {item.priceDisplay}
                                </span>
                                {item.basePriceDisplay && (
                                  <span className="block text-[11px] font-normal text-stone-400 line-through dark:text-[#8d826f]">
                                    {item.basePriceDisplay}
                                  </span>
                                )}
                              </div>
                            </div>

                            <h4 className="mt-1 break-words font-serif-editorial text-[17.5px] leading-snug font-bold text-stone-900 transition-colors group-hover:text-[#7c530e] min-[390px]:text-[18.5px] sm:text-xl dark:text-[#f6ecd6] dark:group-hover:text-[#e2bd72]">
                              {item.name}
                              {isSoldOut && (
                                <span className="ml-2 inline-block align-[1px] rounded bg-rose-500/15 px-1.5 py-0.5 font-sans text-[10px] font-bold tracking-[0.1em] text-rose-700 uppercase dark:text-rose-300">
                                  Sold Out
                                </span>
                              )}
                              {!isSoldOut && isLowStock && (
                                <span className="ml-2 inline-block align-[1px] rounded bg-amber-500/15 px-1.5 py-0.5 font-sans text-[10px] font-bold tracking-[0.1em] text-amber-800 uppercase dark:text-amber-300">
                                  Low Stock
                                </span>
                              )}
                              {!isSoldOut && item.isFeatured && (
                                <span className="ml-2 inline-block align-[1px] rounded bg-[#9a6b16]/12 px-1.5 py-0.5 font-sans text-[10px] font-bold tracking-[0.1em] text-[#8a5d10] uppercase dark:bg-[#cfa24a]/20 dark:text-[#e8c77c]">
                                  Staff Pick
                                </span>
                              )}
                            </h4>

                            {item.description && (
                              <p className="mt-1 break-words font-serif-editorial text-[15px] leading-snug text-stone-600 italic min-[390px]:text-[15.5px] sm:text-[16.5px] dark:text-[#c7baa3]">
                                {item.description}
                              </p>
                            )}
                            {item.staffNote && (
                              <p className="mt-1 break-words text-xs font-medium text-[#8a5d10] dark:text-[#e2bd72]">
                                {item.staffNote}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-stone-200/70 pt-2.5 dark:border-white/[0.07]">
                          {reasons.length > 0 && (
                            <span className="min-w-0 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                              {reasons.join(' · ')}
                            </span>
                          )}
                          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
                            {onAddDish && (
                              <Button
                                variant={
                                  isSoldOut
                                    ? 'outline'
                                    : trayCountByDishId[item.id]
                                      ? 'primary'
                                      : 'secondary'
                                }
                                size="xs"
                                disabled={isSoldOut}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (!isSoldOut) openMatchDetail();
                                }}
                                leftIcon={!isSoldOut ? <Plus className="h-3 w-3" aria-hidden="true" /> : undefined}
                              >
                                {isSoldOut
                                  ? 'Sold out'
                                  : trayCountByDishId[item.id]
                                    ? `In tray (${trayCountByDishId[item.id]})`
                                    : 'Add to tray'}
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={(e) => {
                                e.stopPropagation();
                                onJumpToDish(item);
                              }}
                              rightIcon={<ArrowRight className="h-3 w-3" aria-hidden="true" />}
                            >
                              View in menu
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
});
