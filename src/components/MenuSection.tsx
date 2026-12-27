import {memo, useEffect, useMemo, useRef, useState} from 'react';
import {Plus, RotateCcw, Search, X} from 'lucide-react';
import {Button, IconButton, getSelectionButtonClass} from './ui/Button';
import {DishPosterImage, isFourFiveDishCategory} from './ui/DishPosterImage';
import {MENU_CATEGORIES, type MenuCategory, type MenuItem} from '../data/menu';

interface CategoryStripStyle {
  aspectClass: 'aspect-[3/4]' | 'aspect-[4/5]';
  altSuffix: string;
}

const DEFAULT_STRIP_STYLE: CategoryStripStyle = {
  aspectClass: 'aspect-[3/4]',
  altSuffix: ' — Backyard Grill',
};

const CATEGORY_STRIP_STYLE: Record<string, CategoryStripStyle> = {
  'Side Dish Add-ons': {
    aspectClass: 'aspect-[4/5]',
    altSuffix: ' — Backyard Grill Side Dish',
  },
  'Sauce Add-ons': {
    aspectClass: 'aspect-[4/5]',
    altSuffix: ' — Backyard Grill Sauce',
  },
  Dessert: {
    aspectClass: 'aspect-[3/4]',
    altSuffix: ' — Backyard Grill Dessert',
  },
  'Classic Coffee': {
    aspectClass: 'aspect-[4/5]',
    altSuffix: ' — Backyard Grill Classic Coffee',
  },
  'Flavored Coffee': {
    aspectClass: 'aspect-[4/5]',
    altSuffix: ' — Backyard Grill Flavored Coffee',
  },
  'Signature Coffee': {
    aspectClass: 'aspect-[4/5]',
    altSuffix: ' — Backyard Grill Signature Coffee',
  },
  Juices: {
    aspectClass: 'aspect-[3/4]',
    altSuffix: ' — Backyard Grill Juices',
  },
  'Cold Drinks': {
    aspectClass: 'aspect-[3/4]',
    altSuffix: ' — Backyard Grill Cold Drinks',
  },
  Smoothies: {
    aspectClass: 'aspect-[3/4]',
    altSuffix: ' Smoothie',
  },
  Frappe: {
    aspectClass: 'aspect-[3/4]',
    altSuffix: ' Frappe',
  },
  'Good to Share': {
    aspectClass: 'aspect-[3/4]',
    altSuffix: ' — Backyard Grill Good to Share',
  },
  Tea: {
    aspectClass: 'aspect-[4/5]',
    altSuffix: ' — Backyard Grill Tea',
  },
};

interface MenuSectionProps {
  categories?: MenuCategory[];
  activeCategory: string;
  onChangeCategory: (category: string) => void;
  highlightedDishId: string | null;
  jumpNonce?: number;
  trayCountByDishId?: Record<string, number>;
  onAddDish?: (dish: MenuItem) => void;
  onInspectDish?: (dish: MenuItem, siblings: MenuItem[]) => void;
}

export const MenuSection = memo(function MenuSection({
  categories = MENU_CATEGORIES,
  activeCategory,
  onChangeCategory,
  highlightedDishId,
  jumpNonce = 0,
  trayCountByDishId = {},
  onAddDish,
  onInspectDish,
}: MenuSectionProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDishId, setSelectedDishId] = useState<string | null>(null);

  const tabListRef = useRef<HTMLDivElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = tabListRef.current;
    if (!container) return;
    const activeTab = container.querySelector<HTMLElement>('[data-active="true"]');
    if (activeTab) {
      const left = activeTab.offsetLeft - container.clientWidth / 2 + activeTab.offsetWidth / 2;
      container.scrollTo({left, behavior: 'smooth'});
    }
  }, [activeCategory]);

  useEffect(() => {
    if (highlightedDishId) {
      setSearchTerm('');
    }
  }, [highlightedDishId, jumpNonce]);

  const isFilteredView = Boolean(searchTerm.trim());

  const visibleCategories = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    return categories
      .filter((cat) => !activeCategory || cat.name === activeCategory)
      .map((cat) => ({
        ...cat,
        items: needle
          ? cat.items.filter((item) =>
              `${item.name} ${item.description} ${item.category} ${item.tag ?? ''}`
                .toLowerCase()
                .includes(needle),
            )
          : cat.items,
      }))
      .filter((cat) => cat.items.length > 0);
  }, [categories, activeCategory, searchTerm]);

  const allVisibleDishes = useMemo(
    () => visibleCategories.flatMap((cat) => cat.items),
    [visibleCategories],
  );

  const totalVisibleDishes = allVisibleDishes.length;

  const handleSelectCategory = (category: string) => {
    setSearchTerm('');
    onChangeCategory(category);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
      });
    });
  };

  const resetSearch = () => {
    setSearchTerm('');
    onChangeCategory('');
  };

  return (
    <section
      id="menu"
      className="site-container scroll-mt-20 pt-14 pb-8 sm:pt-20 sm:pb-10"
    >
      <div className="mb-8">
        <div className="flex items-center gap-3 text-xs font-semibold tracking-[0.26em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
          <span className="inline-block h-px w-7 bg-[#8a5d10] dark:bg-[#cfa24a]" aria-hidden="true" />
          <span>02. From Our Menu</span>
        </div>

        <h2 className="mt-3 inline-block pr-1 pb-1 bg-gradient-to-r from-[#2b1d0e] via-[#7c530e] to-[#9a6b16] bg-clip-text font-serif-editorial text-[clamp(2.35rem,5vw,3.5rem)] leading-[1.08] font-bold text-transparent dark:from-[#f8edd2] dark:via-[#e8c77c] dark:to-[#cfa24a]">
          The menu
        </h2>

        <div className="mt-4 h-px w-16 bg-[#9a6b16] dark:bg-[#cfa24a]" aria-hidden="true" />
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-[#a1968a]"
          aria-hidden="true"
        />
        <label htmlFor="menu-search" className="sr-only">
          Search the menu
        </label>
        <input
          id="menu-search"
          type="text"
          inputMode="search"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            if (activeCategory) onChangeCategory('');
          }}
          placeholder="Search menu"
          className="min-h-[48px] w-full rounded-xl border border-stone-300 bg-white py-3 pr-12 pl-11 text-[15px] text-stone-900 placeholder:text-stone-400 focus:border-[#9a6b16] focus:ring-2 focus:ring-[#9a6b16]/20 focus:outline-none dark:border-white/15 dark:bg-[#15110e] dark:text-[#efe7d8] dark:placeholder:text-[#8d826f] dark:focus:border-[#cfa24a] dark:focus:ring-[#cfa24a]/20"
        />
        {searchTerm && (
          <IconButton
            variant="ghost"
            size="sm"
            onClick={() => setSearchTerm('')}
            aria-label="Clear menu search"
            className="absolute top-1/2 right-2.5 -translate-y-1/2"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </IconButton>
        )}
      </div>

      <div
        ref={tabListRef}
        role="tablist"
        aria-label="Menu categories"
        className="no-scrollbar sticky top-16 z-20 mt-6 flex gap-2 overflow-x-auto border-y border-stone-200 bg-[#faf7f2] py-3 dark:border-white/[0.08] dark:bg-[#0b0908]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === ''}
          data-active={activeCategory === ''}
          onClick={() => handleSelectCategory('')}
          className={`${getSelectionButtonClass({active: activeCategory === '', size: 'sm'})} shrink-0 whitespace-nowrap tracking-[0.02em]`}
        >
          Full menu
        </button>

        {categories.map((cat) => {
          const isActive = activeCategory === cat.name;
          return (
            <button
              key={cat.slug}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-active={isActive}
              onClick={() => handleSelectCategory(cat.name)}
              className={`${getSelectionButtonClass({active: isActive, size: 'sm'})} shrink-0 whitespace-nowrap tracking-[0.02em]`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      {isFilteredView && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 dark:text-[#a1968a]">
          <p className="tabular-nums">
            Showing <span className="font-semibold text-[#7c530e] dark:text-[#e2bd72]">{totalVisibleDishes}</span>{' '}
            {totalVisibleDishes === 1 ? 'dish' : 'dishes'}
            {activeCategory ? ` in ${activeCategory}` : ''}
          </p>
          <Button
            variant="ghost"
            size="xs"
            onClick={resetSearch}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Clear search
          </Button>
        </div>
      )}

      <div ref={resultsRef} id="menu-results" className="mt-10 scroll-mt-40">
        {visibleCategories.length === 0 ? (
          <div className="rounded-xl border border-stone-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#15110e]">
            <p className="font-serif-editorial text-xl text-stone-600 italic dark:text-[#a1968a]">
              No dishes matched your search.
            </p>
            <Button
              variant="outline"
              size="md"
              onClick={resetSearch}
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
              className="mt-4"
            >
              Show full menu
            </Button>
          </div>
        ) : (
          <div className="space-y-14">
            {visibleCategories.map((cat) => (
              <div key={cat.slug} id={`cat-${cat.slug}`} className="menu-category-block scroll-mt-40">
                <div className="flex items-baseline justify-between gap-4 border-b border-[#9a6b16]/35 pb-3 dark:border-[#cfa24a]/45">
                  <h3 className="inline-block pr-1 pb-0.5 bg-gradient-to-r from-[#2b1d0e] via-[#7c530e] to-[#9a6b16] bg-clip-text font-serif-editorial text-3xl leading-tight font-bold tracking-tight text-transparent sm:text-[2.25rem] dark:from-[#f8edd2] dark:via-[#e8c77c] dark:to-[#cfa24a]">
                    {cat.name}
                  </h3>
                  <span className="shrink-0 text-xs font-medium text-stone-500 tabular-nums dark:text-[#a1968a]">
                    {cat.items.length} {cat.items.length === 1 ? 'item' : 'items'}
                  </span>
                </div>

                {cat.note && (
                  <p className="mt-2.5 text-sm leading-relaxed text-stone-600 sm:text-[15px] dark:text-[#b5aa9c]">
                    {cat.note}
                  </p>
                )}

                {(() => {
                  const strip = CATEGORY_STRIP_STYLE[cat.name] ?? DEFAULT_STRIP_STYLE;
                  if (isFilteredView || !cat.items.some((item) => item.image)) return null;
                  const swipeTargets = activeCategory ? cat.items : allVisibleDishes;
                  return (
                    <div className="no-scrollbar -mx-[clamp(0.875rem,3.2vw,2rem)] mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-[clamp(0.875rem,3.2vw,2rem)] pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                      {cat.items
                        .filter((dish) => Boolean(dish.image))
                        .map((dish) => {
                        const isSoldOut = dish.availabilityStatus === 'unavailable';
                        const isLowStock = dish.availabilityStatus === 'low_stock';
                        return (
                          <button
                            key={dish.id}
                            type="button"
                            onClick={() => {
                              setSelectedDishId(dish.id);
                              onInspectDish?.(dish, swipeTargets);
                            }}
                            aria-label={`View details for ${dish.name}, ${dish.priceDisplay}`}
                            className={`relative block ${strip.aspectClass} w-[76%] max-w-[310px] shrink-0 snap-center cursor-pointer overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#9a6b16]/55 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#cfa24a] min-[414px]:w-[68%] sm:w-[275px] md:w-[290px] lg:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:hover:border-[#cfa24a]/65 dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]`}
                          >
                            <DishPosterImage
                              src={dish.image}
                              alt={`${dish.name}${strip.altSuffix}`}
                              name={dish.name}
                              category={cat.name}
                              price={dish.priceDisplay}
                              variant="card"
                              className={`absolute inset-0 ${isSoldOut ? 'opacity-60 grayscale-[35%]' : ''}`}
                            />
                            {(isSoldOut || isLowStock || dish.isFeatured) && (
                              <span
                                className={`pointer-events-none absolute top-2.5 left-2.5 z-10 rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase shadow-sm ${
                                  isSoldOut
                                    ? 'bg-rose-700/95 text-white'
                                    : isLowStock
                                      ? 'bg-amber-500/95 text-stone-950'
                                      : 'bg-[#17120e]/85 text-[#f7de98]'
                                }`}
                              >
                                {isSoldOut ? 'Sold Out' : isLowStock ? 'Low Stock' : 'Staff Pick'}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}

                <div className="mt-2 grid grid-cols-1 gap-x-6 md:grid-cols-2 xl:gap-x-10 2xl:grid-cols-3 2xl:gap-x-8">
                  {cat.items.map((item) => {
                    const isSelected = selectedDishId === item.id;
                    const isHighlighted = highlightedDishId === item.id || isSelected;
                    const isSoldOut = item.availabilityStatus === 'unavailable';
                    const isLowStock = item.availabilityStatus === 'low_stock';
                    const openDishPopup = () => {
                      setSelectedDishId(item.id);
                      const swipeTargets =
                        activeCategory && !isFilteredView ? cat.items : allVisibleDishes;
                      onInspectDish?.(item, swipeTargets);
                    };

                    return (
                      <div
                        key={item.id}
                        id={`dish-${item.id}`}
                        onClick={openDishPopup}
                        role="button"
                        tabIndex={0}
                        aria-label={`View details for ${item.name}`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openDishPopup();
                          }
                        }}
                        className={`group flex h-full scroll-mt-40 cursor-pointer items-stretch gap-3 rounded-xl border px-2 py-3.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#cfa24a] min-[390px]:gap-3.5 min-[390px]:px-3 sm:gap-4 sm:px-3.5 sm:py-4 ${
                          isHighlighted
                            ? 'border-[#9a6b16]/60 bg-[#9a6b16]/10 shadow-[inset_3px_0_0_#9a6b16] dark:border-[#cfa24a]/60 dark:bg-[#cfa24a]/15 dark:shadow-[inset_3px_0_0_#cfa24a]'
                            : 'border-transparent border-b-stone-200 hover:bg-stone-100/70 dark:border-b-white/[0.08] dark:hover:bg-white/[0.02]'
                        } ${isSoldOut ? 'opacity-80' : ''}`}
                      >
                        {item.image && (
                          <div
                            className={`relative ${
                              isFourFiveDishCategory(item.category) ? 'aspect-[4/5]' : 'aspect-[3/4]'
                            } w-[72px] shrink-0 self-start overflow-hidden rounded-[10px] border border-[#9a6b16]/25 bg-[#faf7f2] min-[390px]:w-[84px] sm:w-[94px] dark:border-[#cfa24a]/30 dark:bg-[#0b0908]`}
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
                              category={cat.name}
                              variant="thumb"
                              className={`absolute inset-0 ${isSoldOut ? 'opacity-55 grayscale-[40%]' : ''}`}
                            />
                          </div>
                        )}

                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div>
                            <div className="flex items-baseline justify-between gap-2.5 sm:gap-3">
                              <h4
                                className={`min-w-0 flex-1 font-serif-editorial text-[18px] leading-snug font-bold tracking-tight sm:text-[21px] ${
                                  isHighlighted
                                    ? 'text-[#7c530e] dark:text-[#e2bd72]'
                                    : 'text-stone-900 dark:text-[#f6ecd6]'
                                }`}
                              >
                                {item.name}
                                {item.tag && (
                                  <span className="ml-2 inline-block align-[1px] whitespace-nowrap font-sans text-[10px] font-semibold tracking-[0.14em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                                    · {item.tag}
                                  </span>
                                )}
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

                              <div className="shrink-0 text-right tabular-nums">
                                <span className="block whitespace-nowrap font-serif-editorial text-[16.5px] font-bold text-[#8a5d10] sm:text-[20px] dark:text-[#cfa24a]">
                                  {item.priceDisplay}
                                </span>
                                {item.basePriceDisplay && (
                                  <span className="block text-[11px] font-normal text-stone-400 line-through dark:text-[#8d826f]">
                                    {item.basePriceDisplay}
                                  </span>
                                )}
                              </div>
                            </div>

                            {item.description && (
                              <p className="mt-1.5 font-serif-editorial text-[15.5px] leading-snug text-stone-600 italic sm:text-[16.5px] dark:text-[#c7baa3]">
                                {item.description}
                              </p>
                            )}
                            {item.staffNote && (
                              <p className="mt-1 text-xs font-medium text-[#8a5d10] dark:text-[#e2bd72]">
                                {item.staffNote}
                              </p>
                            )}
                          </div>

                          {onAddDish && (
                            <div className="mt-3 flex items-center justify-end">
                              <Button
                                variant={
                                  isSoldOut
                                    ? 'outline'
                                    : trayCountByDishId[item.id]
                                      ? 'primary'
                                      : 'outline'
                                }
                                size="xs"
                                disabled={isSoldOut}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (!isSoldOut) openDishPopup();
                                }}
                                leftIcon={!isSoldOut ? <Plus className="h-3 w-3" aria-hidden="true" /> : undefined}
                                className="min-h-[34px] px-2.5 text-[11px] sm:min-h-[32px]"
                              >
                                {isSoldOut
                                  ? 'Sold out'
                                  : trayCountByDishId[item.id]
                                    ? `In tray (${trayCountByDishId[item.id]})`
                                    : 'Add to tray'}
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
});
