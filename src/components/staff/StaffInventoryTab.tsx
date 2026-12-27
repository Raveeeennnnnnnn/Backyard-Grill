import {useMemo, useState, type FormEvent} from 'react';
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Download,
  Minus,
  PackageX,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {InventoryItem, StaffRole} from '../../data/admin';
import {formatPeso} from '../../data/orders';
import {exportInventoryCsv} from '../../utils/csvExport';

interface StaffInventoryTabProps {
  role: StaffRole;
  items: InventoryItem[];
  compactTables: boolean;
  onCreateItem: (input: {
    sku: string;
    name: string;
    category: string;
    unit: string;
    stockQty: number;
    reorderLevel: number;
    unitCost: number;
    supplier: string;
  }) => Promise<boolean>;
  onAdjustStock: (itemId: string, patch: {delta?: number; stockQty?: number}) => Promise<boolean>;
  onDeleteItem: (itemId: string) => Promise<boolean>;
  onExported?: (count: number) => void;
}

export function StaffInventoryTab({
  role,
  items,
  compactTables,
  onCreateItem,
  onAdjustStock,
  onDeleteItem,
  onExported,
}: StaffInventoryTabProps) {
  const canManageCatalog = role === 'admin' || role === 'manager';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'healthy' | 'low' | 'out'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Proteins');
  const [unit, setUnit] = useState('kg');
  const [stockQty, setStockQty] = useState('10');
  const [reorderLevel, setReorderLevel] = useState('5');
  const [unitCost, setUnitCost] = useState('250');
  const [supplier, setSupplier] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const categories = useMemo(
    () => Array.from(new Set(items.map((i) => i.category))).sort(),
    [items],
  );

  const stats = useMemo(() => {
    let healthy = 0;
    let low = 0;
    let out = 0;
    let totalValue = 0;
    for (const item of items) {
      totalValue += item.stockQty * item.unitCost;
      if (item.stockQty <= 0) out += 1;
      else if (item.stockQty <= item.reorderLevel) low += 1;
      else healthy += 1;
    }
    return {
      totalSkus: items.length,
      healthy,
      low,
      out,
      totalValue: Math.round(totalValue),
    };
  }, [items]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return items.filter((item) => {
      const state =
        item.stockQty <= 0 ? 'out' : item.stockQty <= item.reorderLevel ? 'low' : 'healthy';
      if (statusFilter !== 'all' && state !== statusFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!needle) return true;
      return `${item.sku} ${item.name} ${item.category} ${item.supplier}`.toLowerCase().includes(needle);
    });
  }, [items, search, statusFilter, categoryFilter]);

  const handleDelta = async (itemId: string, delta: number) => {
    if (busyItemId) return;
    setBusyItemId(itemId);
    try {
      await onAdjustStock(itemId, {delta});
    } finally {
      setBusyItemId(null);
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!canManageCatalog || isSubmitting) return;
    const cleanSku = sku.trim().toUpperCase();
    const cleanName = name.trim();
    if (!cleanSku || cleanName.length < 2) {
      setFormError('SKU and item name are required.');
      return;
    }
    setIsSubmitting(true);
    setFormError('');
    try {
      const ok = await onCreateItem({
        sku: cleanSku,
        name: cleanName,
        category: category.trim() || 'Pantry',
        unit: unit.trim() || 'pcs',
        stockQty: Math.max(0, Number(stockQty) || 0),
        reorderLevel: Math.max(0, Number(reorderLevel) || 0),
        unitCost: Math.max(0, Number(unitCost) || 0),
        supplier: supplier.trim() || 'Local Supplier',
      });
      if (ok) {
        setSku('');
        setName('');
        setSupplier('');
        setShowAddForm(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const rowPad = compactTables ? 'py-2.5' : 'py-3.5';
  const inputClass =
    'min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500';

  const statusBadge = (item: InventoryItem) => {
    if (item.stockQty <= 0) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
          <PackageX className="h-3 w-3" /> Out of Stock
        </span>
      );
    }
    if (item.stockQty <= item.reorderLevel) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
          <AlertTriangle className="h-3 w-3" /> Low Stock
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3" /> In Stock
      </span>
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Tracked SKUs</span>
            <Boxes className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {stats.totalSkus}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {stats.healthy} healthy items
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Low Stock Alerts</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-600 tabular-nums dark:text-amber-400">
            {stats.low}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            At or below reorder threshold
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Out of Stock</span>
            <PackageX className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-600 tabular-nums dark:text-rose-400">
            {stats.out}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Requires urgent restock
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Stock Value</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {formatPeso(stats.totalValue)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Current pantry valuation
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative min-w-0 w-full lg:flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search inventory"
              className={`${inputClass} pl-9`}
            />
          </div>

          <div className="grid w-full grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            <select
              aria-label="Filter by stock status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'healthy' | 'low' | 'out')}
              className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 outline-none sm:w-auto dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200"
            >
              <option value="all">All Stock Levels</option>
              <option value="low">Low Stock</option>
              <option value="out">Out of Stock</option>
              <option value="healthy">In Stock</option>
            </select>

            <select
              aria-label="Filter by inventory category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 outline-none sm:w-auto dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() => {
                exportInventoryCsv(filtered);
                onExported?.(filtered.length);
              }}
              className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:w-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>

            {canManageCatalog && (
              <button
                type="button"
                onClick={() => {
                  setShowAddForm((prev) => !prev);
                  setFormError('');
                }}
                className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-700 sm:w-auto"
              >
                {showAddForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                <span>{showAddForm ? 'Close' : 'Add SKU'}</span>
              </button>
            )}
          </div>
        </div>

        {showAddForm && canManageCatalog && (
          <form
            noValidate
            onSubmit={handleCreate}
            className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800"
          >
            <input
              type="text"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="SKU"
              maxLength={24}
              className={inputClass}
            />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Item Name"
              maxLength={80}
              className={inputClass}
            />
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              maxLength={40}
              className={inputClass}
            />
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="Unit (kg, pcs, bags)"
              maxLength={20}
              className={inputClass}
            />
            <input
              type="number"
              min={0}
              value={stockQty}
              onChange={(e) => setStockQty(e.target.value)}
              placeholder="Starting Stock"
              className={inputClass}
            />
            <input
              type="number"
              min={0}
              value={reorderLevel}
              onChange={(e) => setReorderLevel(e.target.value)}
              placeholder="Reorder Level"
              className={inputClass}
            />
            <input
              type="number"
              min={0}
              value={unitCost}
              onChange={(e) => setUnitCost(e.target.value)}
              placeholder="Unit Cost (PHP)"
              className={inputClass}
            />
            <input
              type="text"
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              placeholder="Supplier"
              maxLength={60}
              className={inputClass}
            />
            {formError && (
              <p className="text-xs font-medium text-red-600 sm:col-span-2 lg:col-span-4 dark:text-red-400">
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-4">
              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-[36px] cursor-pointer rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {isSubmitting ? 'Saving…' : 'Save Inventory SKU'}
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="space-y-3 md:hidden">
        {filtered.map((item) => {
          const isBusy = busyItemId === item.id;
          return (
            <article
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {item.sku}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.category}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold break-words text-slate-900 dark:text-white">
                    {item.name}
                  </p>
                </div>
                <div className="shrink-0">{statusBadge(item)}</div>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-bold text-slate-900 tabular-nums dark:text-white">
                    {item.stockQty} {item.unit}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    Reorder at {item.reorderLevel} {item.unit}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-slate-900 tabular-nums dark:text-white">
                    {formatPeso(item.unitCost)}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {item.supplier}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  By {item.updatedBy}
                </span>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isBusy || item.stockQty <= 0}
                    onClick={() => void handleDelta(item.id, -1)}
                    aria-label={`Decrease ${item.name} stock by 1`}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDelta(item.id, 1)}
                    aria-label={`Increase ${item.name} stock by 1`}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDelta(item.id, 5)}
                    className="inline-flex h-8 cursor-pointer items-center rounded-md border border-indigo-200 bg-indigo-50 px-2.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-40 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
                  >
                    +5
                  </button>

                  {canManageCatalog &&
                    (confirmDeleteId === item.id ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setBusyItemId(item.id);
                          try {
                            const ok = await onDeleteItem(item.id);
                            if (ok) setConfirmDeleteId(null);
                          } finally {
                            setBusyItemId(null);
                          }
                        }}
                        className="inline-flex h-8 cursor-pointer items-center rounded-md bg-rose-600 px-2.5 text-xs font-semibold text-white"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Delete ${item.name}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:border-rose-300 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ))}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs md:block dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <th className="px-4 py-3 font-medium">SKU / Item</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Stock Level</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Unit Cost</th>
                <th className="px-4 py-3 text-right font-medium">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((item) => {
                const isBusy = busyItemId === item.id;
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className={`px-4 ${rowPad}`}>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {item.sku}
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {item.name}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        Supplier: {item.supplier} · Updated by {item.updatedBy}
                      </p>
                    </td>
                    <td className={`px-4 ${rowPad} whitespace-nowrap text-slate-600 dark:text-slate-300`}>
                      {item.category}
                    </td>
                    <td className={`px-4 ${rowPad} whitespace-nowrap`}>
                      <p className="font-bold text-slate-900 tabular-nums dark:text-white">
                        {item.stockQty} {item.unit}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        Reorder at {item.reorderLevel} {item.unit}
                      </p>
                    </td>
                    <td className={`px-4 ${rowPad} whitespace-nowrap`}>{statusBadge(item)}</td>
                    <td className={`px-4 ${rowPad} whitespace-nowrap text-slate-700 tabular-nums dark:text-slate-300`}>
                      {formatPeso(item.unitCost)}
                    </td>
                    <td className={`px-4 ${rowPad} text-right whitespace-nowrap`}>
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy || item.stockQty <= 0}
                          onClick={() => void handleDelta(item.id, -1)}
                          aria-label={`Decrease ${item.name} stock by 1`}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelta(item.id, 1)}
                          aria-label={`Increase ${item.name} stock by 1`}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelta(item.id, 5)}
                          className="inline-flex h-7 cursor-pointer items-center rounded-md border border-indigo-200 bg-indigo-50 px-2 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-40 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
                        >
                          +5
                        </button>

                        {canManageCatalog &&
                          (confirmDeleteId === item.id ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                setBusyItemId(item.id);
                                try {
                                  const ok = await onDeleteItem(item.id);
                                  if (ok) setConfirmDeleteId(null);
                                } finally {
                                  setBusyItemId(null);
                                }
                              }}
                              className="inline-flex h-7 cursor-pointer items-center rounded-md bg-rose-600 px-2 text-[11px] font-semibold text-white"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(item.id)}
                              aria-label={`Delete ${item.name}`}
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:border-rose-300 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          ))}
                      </div>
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
