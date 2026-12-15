import {useEffect, useState} from 'react';
import {UtensilsCrossed} from 'lucide-react';

const FOUR_FIVE_CATEGORIES = new Set([
  'Classic Coffee',
  'Flavored Coffee',
  'Signature Coffee',
  'Tea',
  'Side Dish Add-ons',
  'Sauce Add-ons',
]);

const SPIRIT_AND_BAR_CATEGORIES = new Set([
  'Whisky',
  'Brandy',
  'Vodka',
  'Gin',
  'Rum',
  'Tequila',
  'Flavored',
  'Signature Cocktails',
  'Classic Cocktails',
  'Imported Beers',
  'Local Beers',
  'White Wines',
  'Red Wines',
  'Classic Coffee',
  'Flavored Coffee',
  'Signature Coffee',
  'Cold Drinks',
  'Smoothies',
  'Frappe',
  'Juices',
  'Tea',
]);

export function isFourFiveDishCategory(category: string): boolean {
  return FOUR_FIVE_CATEGORIES.has(category);
}

const SINGLE_WORD_SUBTITLE: Record<string, string> = {
  Starters: 'Starter Plate',
  Soup: 'House Soup',
  Salad: 'Fresh Salad',
  'Classic Coffee': 'Classic Brew',
  'Flavored Coffee': 'Flavored Brew',
  'Signature Coffee': 'Signature Brew',
  'Cold Drinks': 'Cold Drink',
  Smoothies: 'Fresh Smoothie',
  Frappe: 'Signature Frappe',
  Juices: 'House Cooler',
  Tea: 'Leaf Infusion',
  'Cream-Based Pasta': 'Cream Pasta',
  'Olive Oil Pasta': 'Aglio e Olio',
  'Tomato-Based Pasta': 'Tomato Pasta',
  'Pesto Cream Pasta': 'Pesto Pasta',
  'All Day Breakfast': 'House Breakfast',
  'Filipino Entree': 'Filipino Classic',
  'From the Grill': 'Backyard Grill',
  'Good to Share': 'Sharing Platter',
  'Kids’ Meal': 'Kids Favorite',
  Entree: 'Chef Entree',
  'Side Dish Add-ons': 'Side Dish',
  'Sauce Add-ons': 'House Sauce',
  Burgers: 'Burger Add-on',
  Sandwiches: 'House Sandwich',
  Pizza: 'Artisan Pizza',
  Dessert: 'House Dessert',
  'Imported Beers': 'Imported Beer',
  'Local Beers': 'Local Beer',
  'White Wines': 'White Wine',
  'Red Wines': 'Red Wine',
  Whisky: 'Whisky Selection',
  Brandy: 'Brandy Selection',
  Vodka: 'Vodka Selection',
  Gin: 'Gin Selection',
  Rum: 'Rum Selection',
  Tequila: 'Tequila Selection',
  Flavored: 'Flavored Spirit',
  'Signature Cocktails': 'Signature Cocktail',
  'Classic Cocktails': 'Classic Cocktail',
};

const LOWERCASE_CONNECTORS = new Set([
  'and',
  '&',
  'in',
  'of',
  'on',
  'with',
  'alla',
  'al',
  'con',
  'di',
  'de',
  'la',
]);

export function splitPosterTitle(
  name: string,
  category?: string,
): {primary: string; secondary: string} {
  const clean = name.trim().replace(/\s+/g, ' ');
  if (!clean) return {primary: 'Backyard', secondary: 'Special'};

  const words = clean.split(' ');
  if (words.length === 1) {
    return {
      primary: clean,
      secondary: (category && SINGLE_WORD_SUBTITLE[category]) || 'House Specialty',
    };
  }

  if (words.length === 2) {
    return {
      primary: words[0],
      secondary: words[1],
    };
  }

  let bestIdx = 1;
  let bestScore = Number.POSITIVE_INFINITY;

  for (let i = 1; i < words.length; i += 1) {
    const left = words.slice(0, i).join(' ');
    const right = words.slice(i).join(' ');
    const lastLeft = words[i - 1].toLowerCase();
    const firstRight = words[i].toLowerCase();

    let penalty =
      Math.max(left.length, right.length) * 2 + Math.abs(left.length - right.length) * 0.35;
    if (LOWERCASE_CONNECTORS.has(lastLeft)) penalty += 14;
    if (LOWERCASE_CONNECTORS.has(firstRight)) penalty -= 3;
    if (firstRight.startsWith('(')) penalty -= 8;

    if (penalty < bestScore) {
      bestScore = penalty;
      bestIdx = i;
    }
  }

  return {
    primary: words.slice(0, bestIdx).join(' '),
    secondary: words.slice(bestIdx).join(' '),
  };
}

function getTitleScale(
  primary: string,
  secondary: string,
  isThumb: boolean,
): {
  primaryClass: string;
  secondaryClass: string;
} {
  const maxLen = Math.max(primary.length, secondary.length);
  if (isThumb) {
    if (maxLen <= 6) {
      return {
        primaryClass: 'text-[clamp(7px,11.5cqw,11.5px)]',
        secondaryClass: 'text-[clamp(7.5px,12.4cqw,12.5px)]',
      };
    }
    if (maxLen <= 9) {
      return {
        primaryClass: 'text-[clamp(6.2px,10.2cqw,10.2px)]',
        secondaryClass: 'text-[clamp(6.8px,11.0cqw,11px)]',
      };
    }
    if (maxLen <= 12) {
      return {
        primaryClass: 'text-[clamp(5.6px,8.8cqw,9px)]',
        secondaryClass: 'text-[clamp(6px,9.6cqw,9.8px)]',
      };
    }
    if (maxLen <= 15) {
      return {
        primaryClass: 'text-[clamp(5px,7.6cqw,7.8px)]',
        secondaryClass: 'text-[clamp(5.4px,8.3cqw,8.5px)]',
      };
    }
    return {
      primaryClass: 'text-[clamp(4.6px,6.6cqw,6.8px)]',
      secondaryClass: 'text-[clamp(5px,7.2cqw,7.5px)]',
    };
  }

  if (maxLen <= 6) {
    return {
      primaryClass: 'text-[clamp(17px,9.2cqw,33px)]',
      secondaryClass: 'text-[clamp(19px,10.0cqw,36px)]',
    };
  }
  if (maxLen <= 9) {
    return {
      primaryClass: 'text-[clamp(15px,8.1cqw,29px)]',
      secondaryClass: 'text-[clamp(16px,8.8cqw,32px)]',
    };
  }
  if (maxLen <= 12) {
    return {
      primaryClass: 'text-[clamp(13px,6.9cqw,25px)]',
      secondaryClass: 'text-[clamp(14px,7.5cqw,27px)]',
    };
  }
  if (maxLen <= 15) {
    return {
      primaryClass: 'text-[clamp(12px,5.9cqw,21px)]',
      secondaryClass: 'text-[clamp(13px,6.4cqw,23px)]',
    };
  }
  return {
    primaryClass: 'text-[clamp(11px,5.0cqw,18px)]',
    secondaryClass: 'text-[clamp(12px,5.4cqw,20px)]',
  };
}

function renderMinimalistPriceTokens(price: string, variant: 'overlay' | 'fallback' = 'overlay') {
  const parts = price.split(/(₱|\s+[·/]\s+|\/pc\b|\/scoop\b)/gi);
  const currencyClass =
    variant === 'overlay'
      ? 'mr-[0.1em] inline-block align-[0.06em] font-sans text-[0.78em] font-semibold text-[#f2cb73]'
      : 'mr-[0.1em] inline-block align-[0.06em] font-sans text-[0.78em] font-semibold text-[#9a6b16] dark:text-[#f2cb73]';
  const separatorClass =
    variant === 'overlay'
      ? 'mx-[0.2em] font-serif-editorial font-normal text-[#f2cb73]/80'
      : 'mx-[0.2em] font-serif-editorial font-normal text-[#9a6b16]/65 dark:text-[#f2cb73]/75';
  const unitClass =
    variant === 'overlay'
      ? 'ml-[0.14em] font-serif-editorial text-[0.76em] font-semibold italic tracking-[0.02em] text-[#ecd18d]'
      : 'ml-[0.14em] font-serif-editorial text-[0.76em] font-semibold italic tracking-[0.02em] text-[#8a5d10] dark:text-[#ecd18d]';
  const numberClass =
    variant === 'overlay'
      ? 'bg-gradient-to-b from-[#fffdf7] via-[#faf0d7] to-[#e9c882] bg-clip-text text-transparent'
      : '';

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part === '₱') {
      return (
        <span key={idx} className={currencyClass}>
          ₱
        </span>
      );
    }
    if (/^\s+[·/]\s+$/.test(part)) {
      return (
        <span key={idx} className={separatorClass}>
          {part.trim()}
        </span>
      );
    }
    if (/^\/(?:pc|scoop)$/i.test(part)) {
      return (
        <span key={idx} className={unitClass}>
          {part}
        </span>
      );
    }
    return (
      <span key={idx} className={numberClass}>
        {part}
      </span>
    );
  });
}

function getPosterPriceSizeClass(price?: string): string {
  const len = price?.trim().length ?? 0;
  if (len > 16) return 'text-[clamp(12px,4.4cqw,15.5px)]';
  if (len > 9) return 'text-[clamp(14px,5.2cqw,17.5px)]';
  return 'text-[clamp(16px,6.4cqw,21px)]';
}

interface DishPosterImageProps {
  src?: string;
  alt: string;
  name: string;
  category: string;
  price?: string;
  variant?: 'thumb' | 'card' | 'detail';
  loading?: 'lazy' | 'eager';
  decoding?: 'async' | 'sync' | 'auto';
  className?: string;
  draggable?: boolean;
  onImageError?: () => void;
}

export function DishPosterImage({
  src,
  alt,
  name,
  category,
  price,
  variant = 'card',
  loading = 'lazy',
  decoding = 'async',
  className = '',
  draggable = false,
  onImageError,
}: DishPosterImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const isThumb = variant === 'thumb';
  const {primary, secondary} = splitPosterTitle(name, category);
  const {primaryClass, secondaryClass} = getTitleScale(primary, secondary, isThumb);
  const showFallback = !src || hasError;
  const positionClass = /\b(?:absolute|fixed|sticky)\b/.test(className) ? '' : 'relative';
  const priceSizeClass = getPosterPriceSizeClass(price);

  const isBarItem = SPIRIT_AND_BAR_CATEGORIES.has(category);

  if (showFallback) {
    return (
      <div
        className={`@container ${positionClass} flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#faf6ee] via-[#f4ecdc] to-[#ede1ca] p-4 text-center dark:from-[#1d1610] dark:via-[#15100c] dark:to-[#0d0a08] ${className}`}
      >
        <div className="pointer-events-none absolute inset-3 rounded-lg border border-[#9a6b16]/20 dark:border-[#cfa24a]/25" />
        {variant === 'detail' && (
          <div className="relative mb-3.5 flex h-14 w-14 items-center justify-center rounded-full border border-[#9a6b16]/35 bg-white/85 text-[#8a5d10] shadow-xs dark:border-[#cfa24a]/40 dark:bg-[#1a1410]/90 dark:text-[#e2bd72]">
            {isBarItem ? (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-6 w-6"
                aria-hidden="true"
              >
                <path d="M8 3h4v3l2 2.5V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V8.5L8 6V3Z" />
                <path d="M8 12h6" />
                <path d="M16 14h5l-.6 6a1 1 0 0 1-1 .9h-1.8a1 1 0 0 1-1-.9L16 14Z" />
                <path d="M16.3 17h4.4" />
              </svg>
            ) : (
              <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
        )}
        <span className="relative max-w-[88%] font-serif-editorial text-[clamp(11px,8cqw,28px)] leading-[1.08] font-bold text-[#6e480a] dark:text-[#f3d999]">
          {name}
        </span>
        {variant !== 'thumb' && (
          <span className="relative mt-2 max-w-[85%] text-[clamp(9px,3.2cqw,11.5px)] font-semibold tracking-[0.2em] text-stone-600 uppercase dark:text-[#b8aa98]">
            {category}
          </span>
        )}
        {price && !isThumb && (
          <div className="relative mt-3 flex flex-col items-center">
            <span
              className="mb-1.5 h-px w-8 bg-gradient-to-r from-transparent via-[#9a6b16]/55 to-transparent dark:via-[#cfa24a]/65"
              aria-hidden="true"
            />
            <span
              className={`font-display leading-none font-bold tracking-[0.04em] text-[#7c530e] lining-nums tabular-nums dark:text-[#f8edd2] ${priceSizeClass}`}
            >
              {renderMinimalistPriceTokens(price, 'fallback')}
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`@container ${positionClass} h-full w-full overflow-hidden ${className}`}>
      <img
        src={src}
        alt={alt}
        loading={loading}
        decoding={decoding}
        referrerPolicy="no-referrer"
        draggable={draggable}
        onDragStart={(e) => {
          if (!draggable) e.preventDefault();
        }}
        onError={() => {
          setHasError(true);
          onImageError?.();
        }}
        className="block h-full w-full object-cover object-top"
      />

      {/* Editorial dish title lockup rendered cleanly on all poster sizes */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-[4.5%] right-[4.5%] text-right select-none ${
          isThumb ? 'w-[52%]' : 'w-[50%]'
        }`}
      >
        <span
          className={`font-display block w-full text-right leading-tight font-semibold text-[#ecd18d] uppercase ${
            isThumb
              ? 'mb-[1.5px] text-[clamp(4px,5.2cqw,6.5px)] tracking-[0.12em]'
              : 'mb-[3px] text-[clamp(8px,2.75cqw,10.5px)] tracking-[0.18em]'
          }`}
        >
          {category}
        </span>

        <span
          className={`font-serif-editorial block w-full whitespace-normal text-right leading-[0.96] font-bold tracking-[-0.012em] text-[#fdf8ee] ${primaryClass}`}
        >
          {primary}
        </span>

        <span
          className={`font-serif-editorial -mt-[1px] block w-full whitespace-normal pr-[0.12em] text-right leading-[1.04] font-semibold italic tracking-[0.005em] text-[#f2cb73] ${secondaryClass}`}
        >
          {secondary}
        </span>
      </div>

      {price && !isThumb && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[28%] bg-gradient-to-t from-black/82 via-black/32 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[4.5%] bottom-[4.8%] left-[4.5%] flex flex-col items-start select-none"
          >
            <span className="mb-1.5 h-px w-9 bg-gradient-to-r from-[#f2cb73]/90 via-[#f2cb73]/40 to-transparent" />
            <span
              className={`font-display whitespace-nowrap text-left leading-none font-bold tracking-[0.04em] lining-nums tabular-nums drop-shadow-[0_2px_6px_rgba(0,0,0,0.92)] ${priceSizeClass}`}
            >
              {renderMinimalistPriceTokens(price, 'overlay')}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
