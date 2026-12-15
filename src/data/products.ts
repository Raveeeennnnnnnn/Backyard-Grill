import type {DishOption, MenuCategory, MenuItem} from './menu';

export type ProductAvailabilityStatus = 'available' | 'low_stock' | 'unavailable';

export interface PublicProductOverride {
  status: ProductAvailabilityStatus;
  featured: boolean;
  priceOverride: number | null;
  staffNote: string;
  updatedAt: string;
}

export function resolveEffectiveOptionPrices(
  options: ReadonlyArray<Pick<DishOption, 'label' | 'price' | 'priceText'>>,
  priceOverride: number | null | undefined,
): number[] {
  if (typeof priceOverride !== 'number' || !Number.isFinite(priceOverride) || priceOverride <= 0) {
    return options.map((opt) => opt.price);
  }
  const roundedOverride = Math.round(priceOverride);
  if (options.length <= 1) {
    return options.map(() => roundedOverride);
  }
  const baseMin = Math.min(...options.map((opt) => opt.price));
  if (baseMin <= 0) {
    return options.map(() => roundedOverride);
  }
  const ratio = roundedOverride / baseMin;
  return options.map((opt) => Math.max(1, Math.round(opt.price * ratio)));
}

function formatCatalogPrice(amount: number, suffix: string): string {
  return `₱${Math.round(amount).toLocaleString('en-PH')}${suffix}`;
}

export function applyProductOverrideToDish(
  dish: MenuItem,
  override?: PublicProductOverride | null,
): MenuItem {
  if (!override) return dish;

  const status: ProductAvailabilityStatus = override.status ?? 'available';
  const hasPriceOverride =
    typeof override.priceOverride === 'number' &&
    Number.isFinite(override.priceOverride) &&
    override.priceOverride > 0;

  let nextOptions = dish.options;
  let nextPriceDisplay = dish.priceDisplay;
  let nextMinPrice = dish.minPrice;
  let basePriceDisplay: string | undefined;

  if (hasPriceOverride && dish.options.length > 0) {
    const effectivePrices = resolveEffectiveOptionPrices(dish.options, override.priceOverride);
    nextOptions = dish.options.map((opt, idx) => {
      const suffix = opt.priceText.endsWith('/pc')
        ? '/pc'
        : opt.priceText.endsWith('/scoop')
          ? '/scoop'
          : '';
      const nextPrice = effectivePrices[idx] ?? opt.price;
      return {
        ...opt,
        price: nextPrice,
        priceText: formatCatalogPrice(nextPrice, suffix),
      };
    });
    nextMinPrice = Math.min(...nextOptions.map((o) => o.price));
    nextPriceDisplay = nextOptions.map((o) => o.priceText).join(' · ');
    if (nextPriceDisplay !== dish.priceDisplay) {
      basePriceDisplay = dish.priceDisplay;
    }
  }

  return {
    ...dish,
    options: nextOptions,
    minPrice: nextMinPrice,
    priceDisplay: nextPriceDisplay,
    ...(basePriceDisplay ? {basePriceDisplay} : {}),
    availabilityStatus: status,
    isFeatured: Boolean(override.featured),
    staffNote: override.staffNote?.trim() || '',
  };
}

export function applyProductOverridesToCategories(
  categories: ReadonlyArray<MenuCategory>,
  overrides: Readonly<Record<string, PublicProductOverride>>,
): MenuCategory[] {
  return categories.map((category) => ({
    ...category,
    items: category.items.map((dish) => applyProductOverrideToDish(dish, overrides[dish.id])),
  }));
}

export async function fetchPublicProductOverrides(
  signal?: AbortSignal,
): Promise<Record<string, PublicProductOverride>> {
  try {
    const res = await fetch('/api/products', {signal});
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.ok !== true || !data.overrides || typeof data.overrides !== 'object') {
      return {};
    }
    const clean: Record<string, PublicProductOverride> = {};
    for (const [dishId, raw] of Object.entries(data.overrides as Record<string, unknown>)) {
      if (!raw || typeof raw !== 'object') continue;
      const r = raw as Record<string, unknown>;
      const status =
        r.status === 'low_stock' || r.status === 'unavailable' ? r.status : 'available';
      clean[dishId] = {
        status,
        featured: Boolean(r.featured),
        priceOverride:
          typeof r.priceOverride === 'number' && Number.isFinite(r.priceOverride) && r.priceOverride > 0
            ? Math.round(r.priceOverride)
            : null,
        staffNote: typeof r.staffNote === 'string' ? r.staffNote : '',
        updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : '',
      };
    }
    return clean;
  } catch {
    return {};
  }
}
