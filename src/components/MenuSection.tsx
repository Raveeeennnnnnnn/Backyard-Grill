import {memo, useEffect, useMemo, useRef, useState} from 'react';
import {RotateCcw, Search, X} from 'lucide-react';
import {Button, IconButton, getSelectionButtonClass} from './ui/Button';
import {
  APPETIZER_ITEMS,
  BREAKFAST_ITEMS,
  COFFEE_ITEMS,
  COLD_DRINK_ITEMS,
  DESSERT_ITEMS,
  ENTREE_ITEMS,
  FILIPINO_BBQ_ITEMS,
  FILIPINO_ENTREE_ITEMS,
  FRAPPE_FLAVORS,
  FROM_THE_GRILL_ITEMS,
  GOOD_TO_SHARE_ITEMS,
  JUICE_ITEMS,
  KEBAB_ITEMS,
  MENU_CATEGORIES,
  PESTO_PASTA_ITEMS,
  SAUCE_ITEMS,
  SIDE_DISH_ITEMS,
  SMOOTHIE_ITEMS,
  TEA_ITEMS,
  TOMATO_PASTA_ITEMS,
  getAppetizerImage,
  getBreakfastImage,
  getCoffeeImage,
  getColdDrinkImage,
  getDessertImage,
  getEntreeImage,
  getFilipinoBbqImage,
  getFilipinoEntreeImage,
  getFrappeImage,
  getFromTheGrillImage,
  getGoodToShareImage,
  getJuiceImage,
  getKebabImage,
  getPestoPastaImage,
  getSauceImage,
  getSideDishImage,
  getSmoothieImage,
  getTeaImage,
  getTomatoPastaImage,
} from '../data/menu';

interface MenuSectionProps {
  activeCategory: string;
  onChangeCategory: (category: string) => void;
  highlightedDishId: string | null;
}

export const MenuSection = memo(function MenuSection({
  activeCategory,
  onChangeCategory,
  highlightedDishId,
}: MenuSectionProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [brokenStripImages, setBrokenStripImages] = useState<Record<string, boolean>>({});
  const [brokenItemImages, setBrokenItemImages] = useState<Record<string, boolean>>({});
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
  }, [highlightedDishId]);

  const isFilteredView = Boolean(searchTerm.trim());

  const visibleCategories = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    return MENU_CATEGORIES.filter((cat) => !activeCategory || cat.name === activeCategory)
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
  }, [activeCategory, searchTerm]);

  const totalVisibleDishes = useMemo(
    () => visibleCategories.reduce((sum, cat) => sum + cat.items.length, 0),
    [visibleCategories],
  );

  const handleSelectCategory = (category: string) => {
    setSearchTerm('');
    onChangeCategory(category);
    resultsRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
  };

  const resetSearch = () => {
    setSearchTerm('');
    onChangeCategory('');
  };

  return (
    <section
      id="menu"
      className="mx-auto max-w-[1144px] scroll-mt-20 px-5 pt-20 pb-8 sm:px-6"
    >
      <div className="mb-8">
        <div className="flex items-center gap-3 text-xs font-normal tracking-[0.28em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
          <span className="inline-block h-px w-7 bg-[#8a5d10] dark:bg-[#cfa24a]" aria-hidden="true" />
          <span>02. From Our Menu</span>
        </div>

        <h2 className="mt-3 inline-block bg-gradient-to-r from-[#2b1d0e] via-[#7c530e] to-[#9a6b16] bg-clip-text font-serif-editorial text-[clamp(2.5rem,6vw,3.75rem)] leading-[1.06] font-bold text-transparent dark:from-[#f8edd2] dark:via-[#e8c77c] dark:to-[#cfa24a]">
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
          placeholder="Search the menu"
          className="min-h-[48px] w-full rounded-xl border border-stone-300 bg-white py-3 pr-12 pl-11 text-base text-stone-900 placeholder:font-serif-editorial placeholder:text-lg placeholder:text-stone-400 placeholder:italic focus:border-[#9a6b16] focus:ring-2 focus:ring-[#9a6b16]/20 focus:outline-none dark:border-white/15 dark:bg-[#15110e] dark:text-[#efe7d8] dark:placeholder:text-[#8d826f] dark:focus:border-[#cfa24a] dark:focus:ring-[#cfa24a]/20"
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

        {MENU_CATEGORIES.map((cat) => {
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
                <div className="border-b border-[#9a6b16]/45 pb-3 dark:border-[#cfa24a]/60">
                  <h3 className="inline-block bg-gradient-to-r from-[#2b1d0e] via-[#7c530e] to-[#9a6b16] bg-clip-text font-serif-editorial text-4xl leading-tight font-bold tracking-[0.03em] text-transparent sm:text-[2.6rem] dark:from-[#f8edd2] dark:via-[#e8c77c] dark:to-[#cfa24a]">
                    {cat.name}
                  </h3>
                </div>

                {cat.note && (
                  <p className="mt-2 font-serif-editorial text-xl text-stone-600 italic dark:text-[#a1968a]">
                    {cat.note}
                  </p>
                )}

                {cat.name === 'Side Dish Add-ons' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {SIDE_DISH_ITEMS.map((sideName) => {
                      const imgSrc = getSideDishImage(sideName);
                      const key = `side-${sideName}`;
                      const isBroken = brokenStripImages[key] || !imgSrc;
                      return (
                        <figure
                          key={sideName}
                          className="aspect-[4/5] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                        >
                          {isBroken ? (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                              <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                {sideName}
                              </span>
                              <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                Side Dish Add-on
                              </span>
                            </div>
                          ) : (
                            <img
                              src={imgSrc}
                              alt={`${sideName} — Backyard Grill Side Dish`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenStripImages((prev) => ({...prev, [key]: true}))
                              }
                              className="block h-full w-full object-cover"
                            />
                          )}
                        </figure>
                      );
                    })}
                  </div>
                )}

                {cat.name === 'Sauce Add-ons' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {SAUCE_ITEMS.map((sauceName) => {
                      const imgSrc = getSauceImage(sauceName);
                      const key = `sauce-${sauceName}`;
                      const isBroken = brokenStripImages[key] || !imgSrc;
                      return (
                        <figure
                          key={sauceName}
                          className="aspect-[4/5] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                        >
                          {isBroken ? (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                              <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                {sauceName}
                              </span>
                              <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                Sauce Add-on
                              </span>
                            </div>
                          ) : (
                            <img
                              src={imgSrc}
                              alt={`${sauceName} — Backyard Grill Sauce`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenStripImages((prev) => ({...prev, [key]: true}))
                              }
                              className="block h-full w-full object-cover"
                            />
                          )}
                        </figure>
                      );
                    })}
                  </div>
                )}

                {cat.name === 'Dessert' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {DESSERT_ITEMS.map((dessertName) => {
                      const imgSrc = getDessertImage(dessertName);
                      const key = `dessert-${dessertName}`;
                      const isBroken = brokenStripImages[key] || !imgSrc;
                      return (
                        <figure
                          key={dessertName}
                          className="aspect-[3/4] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                        >
                          {isBroken ? (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                              <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                {dessertName}
                              </span>
                              <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                Dessert
                              </span>
                            </div>
                          ) : (
                            <img
                              src={imgSrc}
                              alt={`${dessertName} — Backyard Grill Dessert`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenStripImages((prev) => ({...prev, [key]: true}))
                              }
                              className="block h-full w-full object-contain"
                            />
                          )}
                        </figure>
                      );
                    })}
                  </div>
                )}

                {cat.name === 'Coffee' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {COFFEE_ITEMS.map((coffeeName) => {
                      const imgSrc = getCoffeeImage(coffeeName);
                      const key = `coffee-${coffeeName}`;
                      const isBroken = brokenStripImages[key] || !imgSrc;
                      return (
                        <figure
                          key={coffeeName}
                          className="aspect-[4/5] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                        >
                          {isBroken ? (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                              <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                {coffeeName}
                              </span>
                              <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                Coffee
                              </span>
                            </div>
                          ) : (
                            <img
                              src={imgSrc}
                              alt={`${coffeeName} — Backyard Grill Coffee`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenStripImages((prev) => ({...prev, [key]: true}))
                              }
                              className="block h-full w-full object-cover"
                            />
                          )}
                        </figure>
                      );
                    })}
                  </div>
                )}

                {cat.name === 'Juices' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {JUICE_ITEMS.map((juiceName) => {
                      const imgSrc = getJuiceImage(juiceName);
                      const key = `juice-${juiceName}`;
                      const isBroken = brokenStripImages[key] || !imgSrc;
                      return (
                        <figure
                          key={juiceName}
                          className="aspect-[3/4] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                        >
                          {isBroken ? (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                              <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                {juiceName}
                              </span>
                              <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                Fresh Juice
                              </span>
                            </div>
                          ) : (
                            <img
                              src={imgSrc}
                              alt={`${juiceName} — Backyard Grill Juices`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenStripImages((prev) => ({...prev, [key]: true}))
                              }
                              className="block h-full w-full object-contain"
                            />
                          )}
                        </figure>
                      );
                    })}
                  </div>
                )}

                {cat.name === 'Cold Drinks' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {COLD_DRINK_ITEMS.map((drinkName) => {
                      const imgSrc = getColdDrinkImage(drinkName);
                      const key = `cold-${drinkName}`;
                      const isBroken = brokenStripImages[key] || !imgSrc;
                      return (
                        <figure
                          key={drinkName}
                          className="aspect-[3/4] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                        >
                          {isBroken ? (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                              <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                {drinkName}
                              </span>
                              <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                Cold Drink
                              </span>
                            </div>
                          ) : (
                            <img
                              src={imgSrc}
                              alt={`${drinkName} — Backyard Grill Cold Drinks`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenStripImages((prev) => ({...prev, [key]: true}))
                              }
                              className="block h-full w-full object-contain"
                            />
                          )}
                        </figure>
                      );
                    })}
                  </div>
                )}

                {cat.name === 'Smoothies' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {SMOOTHIE_ITEMS.map((smoothieName) => {
                      const imgSrc = getSmoothieImage(smoothieName);
                      const key = `smoothie-${smoothieName}`;
                      const isBroken = brokenStripImages[key] || !imgSrc;
                      return (
                        <figure
                          key={smoothieName}
                          className="aspect-[3/4] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                        >
                          {isBroken ? (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                              <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                {smoothieName}
                              </span>
                              <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                Smoothie
                              </span>
                            </div>
                          ) : (
                            <img
                              src={imgSrc}
                              alt={`${smoothieName} Smoothie`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenStripImages((prev) => ({...prev, [key]: true}))
                              }
                              className="block h-full w-full object-contain"
                            />
                          )}
                        </figure>
                      );
                    })}
                  </div>
                )}

                {cat.name === 'Frappe' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {FRAPPE_FLAVORS.map((flavor) => {
                      const imgSrc = getFrappeImage(flavor);
                      const key = `frappe-${flavor}`;
                      const isBroken = brokenStripImages[key];
                      return (
                        <figure
                          key={flavor}
                          className="aspect-[3/4] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                        >
                          {isBroken ? (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                              <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                {flavor}
                              </span>
                              <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                Frappe
                              </span>
                            </div>
                          ) : (
                            <img
                              src={imgSrc}
                              alt={`${flavor} Frappe`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenStripImages((prev) => ({...prev, [key]: true}))
                              }
                              className="block h-full w-full object-contain"
                            />
                          )}
                        </figure>
                      );
                    })}
                  </div>
                )}

                {cat.name === 'Kebabs' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {KEBAB_ITEMS.map((kebabName) => {
                      const imgSrc = getKebabImage(kebabName);
                      const key = `kebab-${kebabName}`;
                      const isBroken = brokenStripImages[key] || !imgSrc;
                      return (
                        <figure
                          key={kebabName}
                          className="aspect-[3/4] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                        >
                          {isBroken ? (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                              <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                {kebabName}
                              </span>
                              <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                Kebabs
                              </span>
                            </div>
                          ) : (
                            <img
                              src={imgSrc}
                              alt={`${kebabName} — Backyard Grill`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenStripImages((prev) => ({...prev, [key]: true}))
                              }
                              className="block h-full w-full object-contain"
                            />
                          )}
                        </figure>
                      );
                    })}
                  </div>
                )}

                {cat.name === 'Filipino-Style BBQ' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {FILIPINO_BBQ_ITEMS.map((bbqName) => {
                      const imgSrc = getFilipinoBbqImage(bbqName);
                      const key = `filbbq-${bbqName}`;
                      const isBroken = brokenStripImages[key] || !imgSrc;
                      return (
                        <figure
                          key={bbqName}
                          className="aspect-[3/4] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                        >
                          {isBroken ? (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                              <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                {bbqName}
                              </span>
                              <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                Filipino-Style BBQ
                              </span>
                            </div>
                          ) : (
                            <img
                              src={imgSrc}
                              alt={`${bbqName} — Backyard Grill Filipino-Style BBQ`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenStripImages((prev) => ({...prev, [key]: true}))
                              }
                              className="block h-full w-full object-contain"
                            />
                          )}
                        </figure>
                      );
                    })}
                  </div>
                )}

                {cat.name === 'Appetizers' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {APPETIZER_ITEMS.filter((itemName) => Boolean(getAppetizerImage(itemName))).map(
                      (itemName) => {
                        const imgSrc = getAppetizerImage(itemName);
                        const key = `app-${itemName}`;
                        const isBroken = brokenStripImages[key] || !imgSrc;
                        return (
                          <figure
                            key={itemName}
                            className="aspect-[3/4] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                          >
                            {isBroken ? (
                              <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                                <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                  {itemName}
                                </span>
                                <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                  Appetizers
                                </span>
                              </div>
                            ) : (
                              <img
                                src={imgSrc}
                                alt={`${itemName} — Backyard Grill`}
                                loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                                onError={() =>
                                  setBrokenStripImages((prev) => ({...prev, [key]: true}))
                                }
                                className="block h-full w-full object-contain"
                              />
                            )}
                          </figure>
                        );
                      },
                    )}
                  </div>
                )}

                {cat.name === 'Tomato-Based Pasta' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {TOMATO_PASTA_ITEMS.filter((itemName) =>
                      Boolean(getTomatoPastaImage(itemName)),
                    ).map((itemName) => {
                      const imgSrc = getTomatoPastaImage(itemName);
                      const key = `tomatopasta-${itemName}`;
                      const isBroken = brokenStripImages[key] || !imgSrc;
                      return (
                        <figure
                          key={itemName}
                          className="aspect-[3/4] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                        >
                          {isBroken ? (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                              <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                {itemName}
                              </span>
                              <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                Tomato-Based Pasta
                              </span>
                            </div>
                          ) : (
                            <img
                              src={imgSrc}
                              alt={`${itemName} — Backyard Grill`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenStripImages((prev) => ({...prev, [key]: true}))
                              }
                              className="block h-full w-full object-contain"
                            />
                          )}
                        </figure>
                      );
                    })}
                  </div>
                )}

                {cat.name === 'Pesto Cream Pasta' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {PESTO_PASTA_ITEMS.filter((itemName) =>
                      Boolean(getPestoPastaImage(itemName)),
                    ).map((itemName) => {
                      const imgSrc = getPestoPastaImage(itemName);
                      const key = `pestopasta-${itemName}`;
                      const isBroken = brokenStripImages[key] || !imgSrc;
                      return (
                        <figure
                          key={itemName}
                          className="aspect-[3/4] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                        >
                          {isBroken ? (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                              <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                {itemName}
                              </span>
                              <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                Pesto Cream Pasta
                              </span>
                            </div>
                          ) : (
                            <img
                              src={imgSrc}
                              alt={`${itemName} — Backyard Grill`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenStripImages((prev) => ({...prev, [key]: true}))
                              }
                              className="block h-full w-full object-contain"
                            />
                          )}
                        </figure>
                      );
                    })}
                  </div>
                )}

                {cat.name === 'Entree' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {ENTREE_ITEMS.filter((itemName) => Boolean(getEntreeImage(itemName))).map(
                      (itemName) => {
                        const imgSrc = getEntreeImage(itemName);
                        const key = `entree-${itemName}`;
                        const isBroken = brokenStripImages[key] || !imgSrc;
                        return (
                          <figure
                            key={itemName}
                            className="aspect-[3/4] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                          >
                            {isBroken ? (
                              <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                                <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                  {itemName}
                                </span>
                                <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                  Entree
                                </span>
                              </div>
                            ) : (
                              <img
                                src={imgSrc}
                                alt={`${itemName} — Backyard Grill`}
                                loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                                onError={() =>
                                  setBrokenStripImages((prev) => ({...prev, [key]: true}))
                                }
                                className="block h-full w-full object-contain"
                              />
                            )}
                          </figure>
                        );
                      },
                    )}
                  </div>
                )}

                {cat.name === 'All Day Breakfast' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {BREAKFAST_ITEMS.filter((itemName) => Boolean(getBreakfastImage(itemName))).map(
                      (itemName) => {
                        const imgSrc = getBreakfastImage(itemName);
                        const key = `bkfst-${itemName}`;
                        const isBroken = brokenStripImages[key] || !imgSrc;
                        return (
                          <figure
                            key={itemName}
                            className="aspect-[3/4] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                          >
                            {isBroken ? (
                              <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                                <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                  {itemName}
                                </span>
                                <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                  All Day Breakfast
                                </span>
                              </div>
                            ) : (
                              <img
                                src={imgSrc}
                                alt={`${itemName} — Backyard Grill`}
                                loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                                onError={() =>
                                  setBrokenStripImages((prev) => ({...prev, [key]: true}))
                                }
                                className="block h-full w-full object-contain"
                              />
                            )}
                          </figure>
                        );
                      },
                    )}
                  </div>
                )}

                {cat.name === 'Filipino Entree' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {FILIPINO_ENTREE_ITEMS.filter((itemName) =>
                      Boolean(getFilipinoEntreeImage(itemName)),
                    ).map((itemName) => {
                      const imgSrc = getFilipinoEntreeImage(itemName);
                      const key = `filentree-${itemName}`;
                      const isBroken = brokenStripImages[key] || !imgSrc;
                      return (
                        <figure
                          key={itemName}
                          className="aspect-[3/4] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                        >
                          {isBroken ? (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                              <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                {itemName}
                              </span>
                              <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                Filipino Entree
                              </span>
                            </div>
                          ) : (
                            <img
                              src={imgSrc}
                              alt={`${itemName} — Backyard Grill`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenStripImages((prev) => ({...prev, [key]: true}))
                              }
                              className="block h-full w-full object-contain"
                            />
                          )}
                        </figure>
                      );
                    })}
                  </div>
                )}

                {cat.name === 'From the Grill' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {FROM_THE_GRILL_ITEMS.map((grillName) => {
                      const imgSrc = getFromTheGrillImage(grillName);
                      const key = `grill-${grillName}`;
                      const isBroken = brokenStripImages[key] || !imgSrc;
                      return (
                        <figure
                          key={grillName}
                          className="aspect-[3/4] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                        >
                          {isBroken ? (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                              <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                {grillName}
                              </span>
                              <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                From the Grill
                              </span>
                            </div>
                          ) : (
                            <img
                              src={imgSrc}
                              alt={`${grillName} — Backyard Grill`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenStripImages((prev) => ({...prev, [key]: true}))
                              }
                              className="block h-full w-full object-contain"
                            />
                          )}
                        </figure>
                      );
                    })}
                  </div>
                )}

                {cat.name === 'Good to Share' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {GOOD_TO_SHARE_ITEMS.filter((shareName) => Boolean(getGoodToShareImage(shareName))).map(
                      (shareName) => {
                        const imgSrc = getGoodToShareImage(shareName);
                        const key = `share-${shareName}`;
                        const isBroken = brokenStripImages[key] || !imgSrc;
                        return (
                          <figure
                            key={shareName}
                            className="aspect-[3/4] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                          >
                            {isBroken ? (
                              <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                                <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                  {shareName}
                                </span>
                                <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                  Good to Share
                                </span>
                              </div>
                            ) : (
                              <img
                                src={imgSrc}
                                alt={`${shareName} — Backyard Grill Good to Share`}
                                loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                                onError={() =>
                                  setBrokenStripImages((prev) => ({...prev, [key]: true}))
                                }
                                className="block h-full w-full object-contain"
                              />
                            )}
                          </figure>
                        );
                      },
                    )}
                  </div>
                )}

                {cat.name === 'Tea' && !isFilteredView && (
                  <div className="no-scrollbar -mx-5 mt-5 mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 dark:pb-6">
                    {TEA_ITEMS.map((teaName) => {
                      const imgSrc = getTeaImage(teaName);
                      const key = `tea-${teaName}`;
                      const isBroken = brokenStripImages[key] || !imgSrc;
                      return (
                        <figure
                          key={teaName}
                          className="aspect-[4/5] w-[72%] max-w-[340px] shrink-0 snap-center overflow-hidden rounded-2xl border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[300px] dark:border-[#cfa24a]/30 dark:bg-[#15110e] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                        >
                          {isBroken ? (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-3 text-center dark:bg-[#1c1612]">
                              <span className="font-serif-editorial text-2xl font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                {teaName}
                              </span>
                              <span className="mt-1 text-xs font-medium text-stone-500 dark:text-[#a1968a]">
                                Hot Tea
                              </span>
                            </div>
                          ) : (
                            <img
                              src={imgSrc}
                              alt={`${teaName} — Backyard Grill Tea`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenStripImages((prev) => ({...prev, [key]: true}))
                              }
                              className="block h-full w-full object-cover"
                            />
                          )}
                        </figure>
                      );
                    })}
                  </div>
                )}

                <div className="mt-2 grid grid-cols-1 gap-x-12 md:grid-cols-2">
                  {cat.items.map((item) => {
                    const isSelected = selectedDishId === item.id;
                    const isHighlighted = highlightedDishId === item.id || isSelected;
                    const isImageBroken = brokenItemImages[item.id];
                    const toggleDish = () =>
                      setSelectedDishId((prev) => (prev === item.id ? null : item.id));

                    return (
                      <div
                        key={item.id}
                        id={`dish-${item.id}`}
                        onClick={toggleDish}
                        role="button"
                        tabIndex={0}
                        aria-pressed={isSelected}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleDish();
                          }
                        }}
                        className={`group flex scroll-mt-40 cursor-pointer items-start gap-3 rounded-lg border px-2.5 py-4 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#cfa24a] sm:gap-4 sm:px-3 ${
                          isHighlighted
                            ? 'border-[#9a6b16]/60 bg-[#9a6b16]/10 shadow-[inset_3px_0_0_#9a6b16] dark:border-[#cfa24a]/60 dark:bg-[#cfa24a]/15 dark:shadow-[inset_3px_0_0_#cfa24a]'
                            : 'border-transparent border-b-stone-200 hover:bg-stone-100/70 dark:border-b-white/[0.08] dark:hover:bg-white/[0.02]'
                        }`}
                      >
                        {item.image && (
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
                            } w-[84px] shrink-0 overflow-hidden rounded-[10px] border border-[#9a6b16]/25 bg-[#faf7f2] sm:w-[96px] dark:border-[#cfa24a]/30 dark:bg-[#0b0908]`}
                          >
                            {isImageBroken ? (
                              <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e7] p-2 text-center dark:bg-[#1c1612]">
                                <span className="font-serif-editorial text-xs font-bold text-[#7c530e] dark:text-[#e2bd72]">
                                  {item.name}
                                </span>
                              </div>
                            ) : (
                              <img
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
                                loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                                onError={() =>
                                  setBrokenItemImages((prev) => ({...prev, [item.id]: true}))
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
                            )}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                            <h4
                              className={`max-w-full break-words font-serif-editorial text-[19px] leading-snug font-bold tracking-[0.015em] sm:text-[22px] ${
                                isHighlighted
                                  ? 'text-[#7c530e] dark:text-[#e2bd72]'
                                  : 'text-stone-900 dark:text-[#f6ecd6]'
                              }`}
                            >
                              {item.name}
                              {item.tag && (
                                <span className="ml-2 inline-block align-[1px] font-sans text-[10px] font-semibold tracking-[0.14em] text-[#8a5d10] uppercase dark:text-[#cfa24a]">
                                  · {item.tag}
                                </span>
                              )}
                            </h4>

                            <span className="shrink-0 font-serif-editorial text-[19px] font-bold tracking-[0.02em] text-[#8a5d10] tabular-nums sm:text-[22px] dark:text-[#cfa24a]">
                              {item.priceDisplay}
                            </span>
                          </div>

                          {item.description && (
                            <p className="mt-1.5 break-words font-serif-editorial text-[16px] leading-normal font-medium text-stone-600 italic sm:text-[17px] dark:text-[#d2c4aa]">
                              {item.description}
                            </p>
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
