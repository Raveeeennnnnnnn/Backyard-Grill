import {memo, useState, type KeyboardEvent} from 'react';
import {ArrowRight, Search} from 'lucide-react';
import {SAMPLE_CRAVINGS, matchCravings, type CravingMatch} from '../data/cravings';
import type {MenuItem} from '../data/menu';
import {Button, getSelectionButtonClass} from './ui/Button';

interface CravingFinderProps {
  onJumpToDish: (item: MenuItem) => void;
}

export const CravingFinder = memo(function CravingFinder({onJumpToDish}: CravingFinderProps) {
  const [input, setInput] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [matches, setMatches] = useState<CravingMatch[]>([]);
  const [selectedDishId, setSelectedDishId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const runSearch = (raw: string) => {
    const trimmed = raw.trim();
    setSubmittedQuery(trimmed);
    setSelectedDishId(null);
    if (!trimmed) {
      setMatches([]);
      return;
    }
    setMatches(matchCravings(trimmed));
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
      className="mx-auto max-w-[1144px] scroll-mt-20 px-5 pt-20 pb-8 sm:px-6"
    >
      <div className="mb-8">
        <div className="flex items-center gap-3 text-xs font-medium tracking-[0.28em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
          <span className="inline-block h-px w-7 bg-[#8a5d10] dark:bg-[#cfa24a]" aria-hidden="true" />
          <span>01. Table &amp; Flame</span>
        </div>

        <p className="mt-3 font-serif-editorial text-xl text-[#8a5d10] italic dark:text-[#e2bd72]">
          A little help choosing
        </p>

        <h2 className="mt-2 inline-block bg-gradient-to-r from-[#2b1d0e] via-[#7c530e] to-[#9a6b16] bg-clip-text font-serif-editorial text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.06] font-bold text-balance text-transparent dark:from-[#f8edd2] dark:via-[#e8c77c] dark:to-[#cfa24a]">
          What are you craving?
        </h2>

        <div className="mt-4 h-px w-16 bg-[#9a6b16] dark:bg-[#cfa24a]" aria-hidden="true" />

        <p className="mt-4 max-w-xl text-sm text-stone-600 sm:text-base dark:text-[#a1968a]">
          Describe the flavors, ingredients, budget, or kind of meal you have in mind.
        </p>
      </div>

      <div className="max-w-[740px] rounded-xl border border-[#9a6b16]/25 bg-white p-6 shadow-[0_18px_48px_rgba(43,29,14,0.08)] sm:p-8 dark:border-[#cfa24a]/30 dark:bg-gradient-to-b dark:from-[#17120e] dark:to-[#0f0c09] dark:shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
        <div className="mb-6 text-center">
          <h3 className="font-serif-editorial text-2xl font-bold text-stone-900 sm:text-3xl dark:text-[#f8edd2]">
            Your Personal Menu Guide
          </h3>
          <p className="mt-1 font-serif-editorial text-lg text-stone-500 italic dark:text-[#a1968a]">
            Tell us what you’re craving
          </p>
          <div
            className="mx-auto mt-4 h-px w-16 bg-gradient-to-r from-transparent via-[#9a6b16] to-transparent dark:via-[#cfa24a]"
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
                setMatches([]);
              }
            }}
            onKeyDown={handleKeyDown}
            placeholder="Describe the food you are looking for"
            className="min-h-[96px] w-full resize-y rounded-lg border border-stone-300 bg-[#faf7f2] p-4 text-base text-stone-900 placeholder:font-serif-editorial placeholder:text-lg placeholder:text-stone-400 placeholder:italic focus:border-[#9a6b16] focus:ring-2 focus:ring-[#9a6b16]/20 focus:outline-none dark:border-[#cfa24a]/25 dark:bg-black/45 dark:text-[#efe7d8] dark:placeholder:text-[#8d826f] dark:focus:border-[#cfa24a] dark:focus:ring-[#cfa24a]/20"
          />
        </div>

        <div className="mt-3 flex items-center justify-between gap-4 text-xs text-stone-500 dark:text-[#a1968a]">
          <span>Press Enter to search · Recommendations matched from our full menu.</span>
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
          <p className="text-[11px] font-medium tracking-[0.26em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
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
                  className={`${getSelectionButtonClass({active: isSelectedSample})} w-full justify-start px-4 py-2.5 text-left text-sm`}
                >
                  <span className="leading-snug">{sample}</span>
                </button>
              );
            })}
          </div>
        </div>

        {submittedQuery && (
          <div className="mt-7 border-t border-stone-200 pt-6 dark:border-white/[0.08]">
            {matches.length === 0 ? (
              <p className="font-serif-editorial text-lg text-stone-600 italic dark:text-[#a1968a]">
                No matches found for “{submittedQuery}”. Try naming an ingredient (e.g. shrimp,
                beef, truffle) or a flavor (spicy, creamy, sweet).
              </p>
            ) : (
              <div className="grid gap-3.5">
                {matches.map(({item, reasons}) => {
                  const isSelected = selectedDishId === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedDishId((prev) => (prev === item.id ? null : item.id))}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSelected}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedDishId((prev) => (prev === item.id ? null : item.id));
                        }
                      }}
                      className={`group flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#cfa24a] sm:gap-4 sm:p-4 ${
                        isSelected
                          ? 'border-[#9a6b16] bg-[#9a6b16]/12 dark:border-[#cfa24a] dark:bg-[#cfa24a]/20'
                          : 'border-stone-200 bg-[#faf7f2] hover:border-[#9a6b16]/60 hover:bg-[#9a6b16]/6 dark:border-[#cfa24a]/25 dark:bg-[#cfa24a]/[0.05] dark:hover:border-[#cfa24a]/70 dark:hover:bg-[#cfa24a]/10'
                      }`}
                    >
                      {item.image && !brokenImages[item.id] && (
                        <div
                          className={`${
                            item.category === 'Frappe' ||
                            item.category === 'Smoothies' ||
                            item.category === 'Juices' ||
                            item.category === 'Cold Drinks' ||
                            item.category === 'Dessert' ||
                            item.category === 'Good to Share' ||
                            item.category === 'From the Grill' ||
                            item.category === 'Kebabs' ||
                            item.category === 'Filipino-Style BBQ' ||
                            item.category === 'Appetizers' ||
                            item.category === 'Tomato-Based Pasta' ||
                            item.category === 'Pesto Cream Pasta' ||
                            item.category === 'Entree' ||
                            item.category === 'All Day Breakfast' ||
                            item.category === 'Filipino Entree'
                              ? 'aspect-[3/4]'
                              : 'aspect-[4/5]'
                          } w-[84px] shrink-0 overflow-hidden rounded-[10px] border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[96px] dark:border-[#cfa24a]/35 dark:bg-[#0b0908]`}
                        >
                          <img
                            src={item.image}
                            loading="lazy"
                            decoding="async"
                            alt={
                              item.category === 'Frappe'
                                ? `${item.name} Frappe`
                                : item.category === 'Smoothies'
                                  ? `${item.name} Smoothie`
                                  : item.category === 'Tea' && !item.name.endsWith('Tea')
                                    ? `${item.name} Tea`
                                    : item.name
                            }
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenImages((prev) => ({...prev, [item.id]: true}))
                            }
                            className={`h-full w-full ${
                              item.category === 'Frappe' ||
                              item.category === 'Smoothies' ||
                              item.category === 'Juices' ||
                              item.category === 'Cold Drinks' ||
                              item.category === 'Dessert' ||
                              item.category === 'Good to Share' ||
                              item.category === 'From the Grill' ||
                              item.category === 'Kebabs' ||
                              item.category === 'Filipino-Style BBQ' ||
                              item.category === 'Appetizers' ||
                              item.category === 'Tomato-Based Pasta' ||
                              item.category === 'Pesto Cream Pasta' ||
                              item.category === 'Entree' ||
                              item.category === 'All Day Breakfast' ||
                              item.category === 'Filipino Entree'
                                ? 'object-contain'
                                : 'object-cover'
                            }`}
                          />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                          <span className="text-[11px] font-medium tracking-[0.18em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                            {item.category}
                          </span>
                          <span className="shrink-0 font-serif-editorial text-lg font-semibold text-[#7c530e] tabular-nums dark:text-[#e2bd72]">
                            {item.priceDisplay}
                          </span>
                        </div>

                        <h4 className="mt-1 break-words font-serif-editorial text-xl font-bold text-stone-900 transition-colors group-hover:text-[#7c530e] sm:text-2xl dark:text-[#f6ecd6] dark:group-hover:text-[#e2bd72]">
                          {item.name}
                        </h4>

                        {item.description && (
                          <p className="mt-1 break-words font-serif-editorial text-base leading-normal text-stone-600 italic dark:text-[#d2c4aa]">
                            {item.description}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                          {reasons.length > 0 && (
                            <span className="text-xs text-stone-500 dark:text-[#a1968a]">
                              {reasons.join(' · ')}
                            </span>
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
    </section>
  );
});
