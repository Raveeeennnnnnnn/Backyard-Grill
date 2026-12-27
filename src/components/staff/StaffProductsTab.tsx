import {useMemo, useState} from 'react';
import {AlertTriangle, CheckCircle2, Search, Star, UtensilsCrossed, XCircle} from 'lucide-react';
import type {
  ProductAvailabilityStatus,
  ProductOverride,
  StaffRole,
} from '../../data/admin';
import {ALL_DISHES, MENU_CATEGORIES} from '../../data/menu';
import {applyProductOverrideToDish} from '../../data/products';

interface StaffProductsTabProps {
  role: StaffRole;
  productOverrides: Record<string, ProductOverride>;
  onUpdateProduct: (
    dishId: string,
    patch: Partial<{
      status: ProductAvailabilityStatus;
      featured: boolean;
      priceOverride: number | null;
      staffNote: string;
    }>,
  ) => Promise<boolean>;
}

export function StaffProductsTab({
  role,
  productOverrides,
  onUpdateProduct,
}: StaffProductsTabProps) {
  const canEditPricing = role === 'admin' || role === 'manager';

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ProductAvailabilityStatus>('all');
  const [busyDishId, setBusyDishId] = useState<string | null>(null);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [priceError, setPriceError] = useState('');

  const summary = useMemo(() => {
    let low = 0;
    let unavailable = 0;
    let featured = 0;
    for (const dish of ALL_DISHES) {
      const ov = productOverrides[dish.id];
      if (!ov) continue;
      if (ov.status === 'low_stock') low += 1;
      if (ov.status === 'unavailable') unavailable += 1;
      if (ov.featured) featured += 1;
    }
    return {total: ALL_DISHES.length, low, unavailable, featured};
  }, [productOverrides]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return ALL_DISHES.filter((dish) => {
      const ov = productOverrides[dish.id];
      const status: ProductAvailabilityStatus = ov?.status ?? 'available';
      if (categoryFilter !== 'all' && dish.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (!needle) return true;
      return `${dish.name} ${dish.category} ${dish.description ?? ''}`.toLowerCase().includes(needle);
    });
  }, [productOverrides, categoryFilter, statusFilter, search]);

  const handleUpdate = async (
    dishId: string,
    patch: Partial<{
      status: ProductAvailabilityStatus;
      featured: boolean;
      priceOverride: number | null;
      staffNote: string;
    }>,
  ) => {
    if (busyDishId) return;
    setBusyDishId(dishId);
    try {
      await onUpdateProduct(dishId, patch);
    } finally {
      setBusyDishId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Menu Catalog</span>
            <UtensilsCrossed className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {summary.total}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {MENU_CATEGORIES.length} active categories
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Featured Items</span>
            <Star className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {summary.featured}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Flagged by Admin/Manager
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Low Stock Dishes</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-600 tabular-nums dark:text-amber-400">
            {summary.low}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Kitchen warning</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>86&apos;d / Sold Out</span>
            <XCircle className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-600 tabular-nums dark:text-rose-400">
            {summary.unavailable}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Marked unavailable
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:flex-wrap sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="relative min-w-0 flex-1 sm:min-w-[200px]">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu"
            className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
          />
        </div>

        <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:flex sm:items-center">
          <select
            aria-label="Filter products by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 outline-none sm:w-auto dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200"
          >
            <option value="all">All Categories ({ALL_DISHES.length})</option>
            {MENU_CATEGORIES.map((cat) => (
              <option key={cat.name} value={cat.name}>
                {cat.name} ({cat.items.length})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter products by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ProductAvailabilityStatus)}
            className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 outline-none sm:w-auto dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200"
          >
            <option value="all">All Statuses</option>
            <option value="available">Available</option>
            <option value="low_stock">Low Stock</option>
            <option value="unavailable">Sold Out</option>
          </select>
        </div>
      </div>

      <div className="space-y-3 md:hidden">
        {filtered.map((dish) => {
          const ov = productOverrides[dish.id];
          const effectiveDish = applyProductOverrideToDish(dish, ov);
          const status: ProductAvailabilityStatus = ov?.status ?? 'available';
          const isBusy = busyDishId === dish.id;
          const isEditing = editingPriceId === dish.id;

          return (
            <article
              key={dish.id}
              className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-semibold break-words text-slate-900 dark:text-white">
                      {dish.name}
                    </p>
                    {ov?.featured && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                        <Star className="h-2.5 w-2.5 fill-current" /> Featured
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {dish.category}
                  </p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {effectiveDish.priceDisplay}
                  </p>
                  {effectiveDish.basePriceDisplay && (
                    <p className="text-[11px] text-slate-400 line-through">
                      {effectiveDish.basePriceDisplay}
                    </p>
                  )}
                </div>
              </div>

              {ov?.staffNote && (
                <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] break-words text-slate-600 italic dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-300">
                  Note: {ov.staffNote}
                </p>
              )}

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                {status === 'available' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" /> Available
                  </span>
                )}
                {status === 'low_stock' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="h-3 w-3" /> Low Stock
                  </span>
                )}
                {status === 'unavailable' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                    <XCircle className="h-3 w-3" /> Sold Out
                  </span>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    aria-label={`Set status for ${dish.name}`}
                    disabled={isBusy}
                    value={status}
                    onChange={(e) =>
                      void handleUpdate(dish.id, {
                        status: e.target.value as ProductAvailabilityStatus,
                      })
                    }
                    className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <option value="available">Available</option>
                    <option value="low_stock">Low Stock</option>
                    <option value="unavailable">Sold Out</option>
                  </select>

                  {canEditPricing && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleUpdate(dish.id, {featured: !ov?.featured})}
                        className={`h-8 cursor-pointer rounded-md border px-2.5 text-xs font-medium ${
                          ov?.featured
                            ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {ov?.featured ? 'Unfeature' : 'Feature'}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          if (isEditing) {
                            setEditingPriceId(null);
                            setPriceError('');
                          } else {
                            setEditingPriceId(dish.id);
                            setPriceDraft(ov?.priceOverride ? String(ov.priceOverride) : '');
                            setNoteDraft(ov?.staffNote ?? '');
                            setPriceError('');
                          }
                        }}
                        className="h-8 cursor-pointer rounded-md border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                      >
                        {isEditing ? 'Close' : 'Edit Price/Note'}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {isEditing && canEditPricing && (
                <div className="mt-3 space-y-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  <div className="grid grid-cols-1 gap-2 min-[390px]:grid-cols-2">
                    <input
                      type="number"
                      min={1}
                      max={50000}
                      value={priceDraft}
                      onChange={(e) => {
                        setPriceDraft(e.target.value);
                        if (priceError) setPriceError('');
                      }}
                      placeholder="Override PHP"
                      aria-label={`Override price in PHP for ${dish.name}`}
                      className="min-h-[36px] w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      maxLength={120}
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Kitchen note"
                      aria-label={`Kitchen note for ${dish.name}`}
                      className="min-h-[36px] w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                  {priceError && (
                    <p role="alert" className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                      {priceError}
                    </p>
                  )}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        const trimmedPrice = priceDraft.trim();
                        let parsedPrice: number | null = null;
                        if (trimmedPrice) {
                          const num = Number(trimmedPrice);
                          if (!Number.isFinite(num) || num < 1 || num > 50000) {
                            setPriceError('Override price must be between ₱1 and ₱50,000.');
                            return;
                          }
                          parsedPrice = Math.round(num);
                        }
                        setPriceError('');
                        const ok = await onUpdateProduct(dish.id, {
                          priceOverride: parsedPrice,
                          staffNote: noteDraft.trim(),
                        });
                        if (ok) setEditingPriceId(null);
                      }}
                      className="min-h-[34px] cursor-pointer rounded-md bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs md:block dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Base / Override Price</th>
                <th className="px-4 py-3 font-medium">Availability</th>
                <th className="px-4 py-3 text-right font-medium">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((dish) => {
                const ov = productOverrides[dish.id];
                const effectiveDish = applyProductOverrideToDish(dish, ov);
                const status: ProductAvailabilityStatus = ov?.status ?? 'available';
                const isBusy = busyDishId === dish.id;
                const isEditing = editingPriceId === dish.id;

                return (
                  <tr key={dish.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {dish.name}
                        </span>
                        {ov?.featured && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                            <Star className="h-2.5 w-2.5 fill-current" /> Featured
                          </span>
                        )}
                      </div>
                      {ov?.staffNote && (
                        <p className="mt-0.5 text-[11px] text-slate-500 italic dark:text-slate-400">
                          Note: {ov.staffNote}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                      {dish.category}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {effectiveDish.priceDisplay}
                      </span>
                      {effectiveDish.basePriceDisplay && (
                        <span className="ml-1.5 text-[11px] text-slate-400 line-through">
                          {effectiveDish.basePriceDisplay}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {status === 'available' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Available
                        </span>
                      )}
                      {status === 'low_stock' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                          <AlertTriangle className="h-3 w-3" /> Low Stock
                        </span>
                      )}
                      {status === 'unavailable' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                          <XCircle className="h-3 w-3" /> Sold Out
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <select
                          aria-label={`Set status for ${dish.name}`}
                          disabled={isBusy}
                          value={status}
                          onChange={(e) =>
                            void handleUpdate(dish.id, {
                              status: e.target.value as ProductAvailabilityStatus,
                            })
                          }
                          className="h-7 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <option value="available">Available</option>
                          <option value="low_stock">Low Stock</option>
                          <option value="unavailable">Sold Out</option>
                        </select>

                        {canEditPricing && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleUpdate(dish.id, {featured: !ov?.featured})
                              }
                              className={`h-7 cursor-pointer rounded-md border px-2 text-[11px] font-medium ${
                                ov?.featured
                                  ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200'
                                  : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {ov?.featured ? 'Unfeature' : 'Feature'}
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                if (isEditing) {
                                  setEditingPriceId(null);
                                  setPriceError('');
                                } else {
                                  setEditingPriceId(dish.id);
                                  setPriceDraft(
                                    ov?.priceOverride ? String(ov.priceOverride) : '',
                                  );
                                  setNoteDraft(ov?.staffNote ?? '');
                                  setPriceError('');
                                }
                              }}
                              className="h-7 cursor-pointer rounded-md border border-slate-200 px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                            >
                              {isEditing ? 'Close' : 'Edit Price/Note'}
                            </button>
                          </>
                        )}
                      </div>

                      {isEditing && canEditPricing && (
                        <div className="mt-2 space-y-1 text-right">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <input
                              type="number"
                              min={1}
                              max={50000}
                              value={priceDraft}
                              onChange={(e) => {
                                setPriceDraft(e.target.value);
                                if (priceError) setPriceError('');
                              }}
                              placeholder="Override PHP"
                              aria-label={`Override price in PHP for ${dish.name}`}
                              className="h-7 w-24 rounded-md border border-slate-200 bg-slate-50 px-2 text-[11px] dark:border-slate-700 dark:bg-slate-950"
                            />
                            <input
                              type="text"
                              maxLength={120}
                              value={noteDraft}
                              onChange={(e) => setNoteDraft(e.target.value)}
                              placeholder="Kitchen note"
                              aria-label={`Kitchen note for ${dish.name}`}
                              className="h-7 w-36 rounded-md border border-slate-200 bg-slate-50 px-2 text-[11px] dark:border-slate-700 dark:bg-slate-950"
                            />
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                const trimmedPrice = priceDraft.trim();
                                let parsedPrice: number | null = null;
                                if (trimmedPrice) {
                                  const num = Number(trimmedPrice);
                                  if (!Number.isFinite(num) || num < 1 || num > 50000) {
                                    setPriceError('Override price must be between ₱1 and ₱50,000.');
                                    return;
                                  }
                                  parsedPrice = Math.round(num);
                                }
                                setPriceError('');
                                const ok = await onUpdateProduct(dish.id, {
                                  priceOverride: parsedPrice,
                                  staffNote: noteDraft.trim(),
                                });
                                if (ok) setEditingPriceId(null);
                              }}
                              className="h-7 cursor-pointer rounded-md bg-indigo-600 px-2.5 text-[11px] font-semibold text-white hover:bg-indigo-700"
                            >
                              Save
                            </button>
                          </div>
                          {priceError && (
                            <p role="alert" className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                              {priceError}
                            </p>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
