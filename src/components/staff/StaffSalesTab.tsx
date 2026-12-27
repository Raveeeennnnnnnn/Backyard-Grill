import {useMemo, useState, type FormEvent} from 'react';
import {
  Ban,
  CheckCircle2,
  CreditCard,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  ShoppingBag,
  TrendingUp,
  X,
} from 'lucide-react';
import type {
  ManualSaleRecord,
  SaleChannel,
  SalePaymentMethod,
  StaffRole,
} from '../../data/admin';
import {formatPeso, type PickupOrderRecord} from '../../data/orders';
import {formatReservationDate, getManilaIsoFromTimestamp, getManilaNowParts} from '../../data/reservations';

interface StaffSalesTabProps {
  role: StaffRole;
  sales: ManualSaleRecord[];
  orders: PickupOrderRecord[];
  compactTables: boolean;
  onCreateSale: (input: {
    channel: SaleChannel;
    customerLabel: string;
    itemsSummary: string;
    amount: number;
    paymentMethod: SalePaymentMethod;
    saleDate?: string;
  }) => Promise<boolean>;
  onUpdateSaleStatus: (saleId: string, status: 'paid' | 'voided') => Promise<boolean>;
}

const CHANNEL_LABEL: Record<SaleChannel, string> = {
  'dine-in': 'Dine-in Table',
  'walk-in': 'Walk-in Counter',
  delivery: 'Direct Delivery',
};

export function StaffSalesTab({
  role,
  sales,
  orders,
  compactTables,
  onCreateSale,
  onUpdateSaleStatus,
}: StaffSalesTabProps) {
  const canVoid = role === 'admin' || role === 'manager';
  const todayIso = getManilaNowParts().isoDate;

  const [showForm, setShowForm] = useState(false);
  const [channel, setChannel] = useState<SaleChannel>('dine-in');
  const [customerLabel, setCustomerLabel] = useState('');
  const [itemsSummary, setItemsSummary] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<SalePaymentMethod>('Cash');
  const [saleDate, setSaleDate] = useState(todayIso);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busySaleId, setBusySaleId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState<'all' | SaleChannel>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'voided'>('all');

  const kpis = useMemo(() => {
    const todayPaidPos = sales.filter((s) => s.status === 'paid' && s.saleDate === todayIso);
    const todayOnline = orders.filter(
      (o) =>
        o.status !== 'cancelled' &&
        (o.pickupDate === todayIso || getManilaIsoFromTimestamp(o.createdAt) === todayIso),
    );
    const posRevenueToday = todayPaidPos.reduce((sum, s) => sum + s.amount, 0);
    const onlineRevenueToday = todayOnline.reduce((sum, o) => sum + o.totalAmount, 0);
    const allPaidPos = sales.filter((s) => s.status === 'paid').reduce((sum, s) => sum + s.amount, 0);

    return {
      todayTotal: posRevenueToday + onlineRevenueToday,
      posRevenueToday,
      onlineRevenueToday,
      todayTxCount: todayPaidPos.length + todayOnline.length,
      allPaidPos,
    };
  }, [sales, orders, todayIso]);

  const filteredSales = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return sales.filter((s) => {
      if (channelFilter !== 'all' && s.channel !== channelFilter) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (!needle) return true;
      return `${s.receiptNo} ${s.customerLabel} ${s.itemsSummary} ${s.paymentMethod} ${s.recordedBy}`
        .toLowerCase()
        .includes(needle);
    });
  }, [sales, channelFilter, statusFilter, search]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanItems = itemsSummary.trim();
    const numericAmount = Number(amountInput);
    if (cleanItems.length < 2) {
      setFormError('Please describe the dishes or items sold.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount < 1 || numericAmount > 500000) {
      setFormError('Amount must be between ₱1 and ₱500,000.');
      return;
    }

    setIsSubmitting(true);
    setFormError('');
    try {
      const ok = await onCreateSale({
        channel,
        customerLabel: customerLabel.trim() || 'Walk-in Guest',
        itemsSummary: cleanItems,
        amount: Math.round(numericAmount),
        paymentMethod,
        saleDate,
      });
      if (ok) {
        setCustomerLabel('');
        setItemsSummary('');
        setAmountInput('');
        setShowForm(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleVoid = async (sale: ManualSaleRecord) => {
    if (!canVoid || busySaleId) return;
    setBusySaleId(sale.id);
    try {
      await onUpdateSaleStatus(sale.id, sale.status === 'paid' ? 'voided' : 'paid');
    } finally {
      setBusySaleId(null);
    }
  };

  const rowPad = compactTables ? 'py-2.5' : 'py-3.5';
  const inputClass =
    'min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400';

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Today&apos;s Total Sales</span>
            <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {formatPeso(kpis.todayTotal)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
            {kpis.todayTxCount} combined transactions
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Counter &amp; Dine-in POS</span>
            <Receipt className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {formatPeso(kpis.posRevenueToday)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Today&apos;s POS receipts</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Online Pre-orders</span>
            <ShoppingBag className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {formatPeso(kpis.onlineRevenueToday)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Today&apos;s pickup/dine-in</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Recorded POS Total</span>
            <CreditCard className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {formatPeso(kpis.allPaidPos)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {role === 'staff' ? 'Today visible to Staff role' : 'All recorded POS entries'}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Counter &amp; Dine-in Sales Register
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Record dine-in tables, walk-in counter tickets, or direct deliveries.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowForm((prev) => !prev);
              setFormError('');
            }}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            {showForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            <span>{showForm ? 'Close Form' : 'Record POS Sale'}</span>
          </button>
        </div>

        {showForm && (
          <form
            noValidate
            onSubmit={handleSubmit}
            className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-3 dark:border-slate-800"
          >
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Channel
              </label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as SaleChannel)}
                className={inputClass}
              >
                <option value="dine-in">Dine-in Table</option>
                <option value="walk-in">Walk-in Counter</option>
                <option value="delivery">Direct Delivery</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Table / Guest Label
              </label>
              <input
                type="text"
                maxLength={60}
                value={customerLabel}
                onChange={(e) => setCustomerLabel(e.target.value)}
                placeholder="Table or guest name"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as SalePaymentMethod)}
                className={inputClass}
              >
                <option value="Cash">Cash</option>
                <option value="GCash">GCash</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Items Summary
              </label>
              <input
                type="text"
                maxLength={160}
                value={itemsSummary}
                onChange={(e) => {
                  setItemsSummary(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="Enter items ordered"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 gap-2 min-[375px]:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Total (PHP)
                </label>
                <input
                  type="number"
                  min={1}
                  max={500000}
                  value={amountInput}
                  onChange={(e) => {
                    setAmountInput(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="650"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Sale Date
                </label>
                <input
                  type="date"
                  value={saleDate}
                  onChange={(e) => setSaleDate(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            {formError && (
              <p className="text-xs font-medium text-red-600 sm:col-span-2 lg:col-span-3 dark:text-red-400">
                {formError}
              </p>
            )}

            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="min-h-[36px] cursor-pointer rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-[36px] cursor-pointer rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {isSubmitting ? 'Recording…' : 'Save POS Sale'}
              </button>
            </div>
          </form>
        )}

        <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center dark:border-slate-800">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sales"
              className={`${inputClass} pl-9`}
            />
          </div>

          <select
            aria-label="Filter by channel"
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value as 'all' | SaleChannel)}
            className="min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200"
          >
            <option value="all">All Channels</option>
            <option value="dine-in">Dine-in</option>
            <option value="walk-in">Walk-in</option>
            <option value="delivery">Delivery</option>
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'paid' | 'voided')}
            className="min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200"
          >
            <option value="all">All Statuses</option>
            <option value="paid">Paid</option>
            <option value="voided">Voided</option>
          </select>
        </div>
      </div>

      {filteredSales.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No POS sales entries recorded yet. Click &ldquo;Record POS Sale&rdquo; to log a walk-in or dine-in ticket.
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {filteredSales.map((sale) => (
              <article
                key={sale.id}
                className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
                  <div>
                    <p className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                      {sale.receiptNo}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                      {formatReservationDate(sale.saleDate)}
                    </p>
                  </div>
                  {sale.status === 'paid' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> Paid
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                      <Ban className="h-3 w-3" /> Voided
                    </span>
                  )}
                </div>

                <div className="mt-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold break-words text-slate-900 dark:text-slate-100">
                      {sale.customerLabel}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {CHANNEL_LABEL[sale.channel]} · {sale.paymentMethod} · by {sale.recordedBy}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-base font-bold tabular-nums ${
                      sale.status === 'voided'
                        ? 'text-slate-400 line-through'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {formatPeso(sale.amount)}
                  </span>
                </div>

                <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs break-words text-slate-700 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-300">
                  {sale.itemsSummary}
                </p>

                {canVoid && (
                  <div className="mt-3 flex justify-end border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    <button
                      type="button"
                      disabled={busySaleId === sale.id}
                      onClick={() => void handleToggleVoid(sale)}
                      className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {sale.status === 'paid' ? (
                        <>
                          <Ban className="h-3.5 w-3.5" /> Void Receipt
                        </>
                      ) : (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" /> Restore Receipt
                        </>
                      )}
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs md:block dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                    <th className="px-4 py-3 font-medium">Receipt</th>
                    <th className="px-4 py-3 font-medium">Channel &amp; Guest</th>
                    <th className="px-4 py-3 font-medium">Items</th>
                    <th className="px-4 py-3 font-medium">Payment</th>
                    <th className="px-4 py-3 font-medium">Amount</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    {canVoid && <th className="px-4 py-3 text-right font-medium">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredSales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className={`px-4 ${rowPad} whitespace-nowrap`}>
                        <p className="font-mono font-bold text-slate-900 dark:text-white">
                          {sale.receiptNo}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                          {formatReservationDate(sale.saleDate)}
                        </p>
                      </td>
                      <td className={`px-4 ${rowPad}`}>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {sale.customerLabel}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {CHANNEL_LABEL[sale.channel]} · by {sale.recordedBy}
                        </p>
                      </td>
                      <td className={`px-4 ${rowPad} max-w-[240px] text-slate-700 dark:text-slate-300`}>
                        {sale.itemsSummary}
                      </td>
                      <td className={`px-4 ${rowPad} whitespace-nowrap text-slate-600 dark:text-slate-300`}>
                        {sale.paymentMethod}
                      </td>
                      <td
                        className={`px-4 ${rowPad} font-bold whitespace-nowrap tabular-nums ${
                          sale.status === 'voided'
                            ? 'text-slate-400 line-through'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {formatPeso(sale.amount)}
                      </td>
                      <td className={`px-4 ${rowPad} whitespace-nowrap`}>
                        {sale.status === 'paid' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Paid
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                            <Ban className="h-3 w-3" /> Voided
                          </span>
                        )}
                      </td>
                      {canVoid && (
                        <td className={`px-4 ${rowPad} text-right whitespace-nowrap`}>
                          <button
                            type="button"
                            disabled={busySaleId === sale.id}
                            onClick={() => void handleToggleVoid(sale)}
                            className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-md border border-slate-200 px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            {sale.status === 'paid' ? (
                              <>
                                <Ban className="h-3 w-3" /> Void
                              </>
                            ) : (
                              <>
                                <RotateCcw className="h-3 w-3" /> Restore
                              </>
                            )}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
