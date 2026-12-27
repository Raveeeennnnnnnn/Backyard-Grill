import {useEffect, useMemo, useState} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  Eye,
  Flame,
  Loader2,
  PackageCheck,
  Search,
  ShoppingBag,
  Smartphone,
  X,
  XCircle,
} from 'lucide-react';
import {
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  formatPeso,
  type FulfillmentType,
  type PaymentVerificationStatus,
  type PickupOrderRecord,
  type PickupOrderStatus,
} from '../../data/orders';
import {formatReservationDate} from '../../data/reservations';
import {exportOrdersCsv} from '../../utils/csvExport';
import {isSafeRasterDataUrl} from '../../utils/imageUpload';

type OrderStatusFilter = 'active' | 'all' | PickupOrderStatus;
type FulfillmentFilter = 'all' | FulfillmentType;
type PaymentFilter = 'all' | PaymentVerificationStatus;

interface StaffOrdersTabProps {
  orders: PickupOrderRecord[];
  compactTables: boolean;
  busyOrderCode: string | null;
  busyPaymentOrderCode: string | null;
  onUpdateStatus: (orderCode: string, nextStatus: PickupOrderStatus) => Promise<boolean>;
  onUpdatePaymentStatus: (
    orderCode: string,
    nextStatus: PaymentVerificationStatus,
  ) => Promise<boolean>;
  onExported?: (count: number) => void;
}

const BTN_BASE =
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50';
const BTN_XS = 'min-h-[32px] px-2.5 py-1 text-xs';
const BTN_SM = 'min-h-[38px] px-3.5 py-2 text-xs';
const BTN_PRIMARY = `${BTN_BASE} bg-indigo-600 text-white shadow-xs hover:bg-indigo-700`;
const BTN_SECONDARY = `${BTN_BASE} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700`;
const BTN_OUTLINE_INDIGO = `${BTN_BASE} border border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25`;
const BTN_VERIFY = `${BTN_BASE} border border-emerald-200 bg-emerald-50/80 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25`;
const BTN_DANGER = `${BTN_BASE} bg-rose-600 text-white shadow-xs hover:bg-rose-700`;
const BTN_DANGER_OUTLINE = `${BTN_BASE} border border-slate-200 bg-white text-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-300`;

export function StaffOrdersTab({
  orders,
  compactTables,
  busyOrderCode,
  busyPaymentOrderCode,
  onUpdateStatus,
  onUpdatePaymentStatus,
  onExported,
}: StaffOrdersTabProps) {
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>('active');
  const [fulfillmentFilter, setFulfillmentFilter] = useState<FulfillmentFilter>('all');
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>('all');
  const [search, setSearch] = useState('');
  const [confirmCancelCode, setConfirmCancelCode] = useState<string | null>(null);
  const [receiptPreviewOrder, setReceiptPreviewOrder] = useState<PickupOrderRecord | null>(null);

  useEffect(() => {
    if (!receiptPreviewOrder) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setReceiptPreviewOrder(null);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [receiptPreviewOrder]);

  const pendingGcashCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status !== 'cancelled' &&
          (o.paymentChannel === 'gcash' || o.paymentMethod === 'GCash') &&
          (o.paymentStatus ?? 'pending_verification') === 'pending_verification',
      ).length,
    [orders],
  );

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return orders.filter((item) => {
      const isActive =
        item.status === 'pending' || item.status === 'preparing' || item.status === 'ready';
      if (statusFilter === 'active' && !isActive) return false;
      if (statusFilter !== 'all' && statusFilter !== 'active' && item.status !== statusFilter) {
        return false;
      }
      if (fulfillmentFilter !== 'all' && item.fulfillmentType !== fulfillmentFilter) return false;
      const itemPayStatus: PaymentVerificationStatus =
        item.paymentStatus ??
        (item.paymentChannel === 'gcash' || item.paymentMethod === 'GCash'
          ? 'pending_verification'
          : 'pay_at_counter');
      if (paymentFilter !== 'all' && itemPayStatus !== paymentFilter) return false;
      if (!needle) return true;
      const itemsText = item.items.map((i) => i.dishName).join(' ');
      return `${item.orderCode} ${item.customerName} ${item.customerPhone} ${item.pickupDate} ${item.pickupTime} ${itemsText} ${item.notes} ${item.paymentMethod} ${item.gcashReference ?? ''} ${item.gcashSenderName ?? ''}`
        .toLowerCase()
        .includes(needle);
    });
  }, [orders, statusFilter, fulfillmentFilter, paymentFilter, search]);

  const rowPad = compactTables ? 'py-2.5' : 'py-3.5';

  const selectClass =
    'min-h-[38px] w-full appearance-none rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-8 pl-3 text-xs font-medium text-slate-700 outline-none transition-colors focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200 dark:focus:border-indigo-400';

  const resolvePaymentMeta = (order: PickupOrderRecord) => {
    const isGcash = order.paymentChannel === 'gcash' || order.paymentMethod === 'GCash';
    const paymentStatus: PaymentVerificationStatus =
      order.paymentStatus ?? (isGcash ? 'pending_verification' : 'pay_at_counter');
    return {
      isGcash,
      paymentStatus,
      meta: PAYMENT_STATUS_META[paymentStatus],
    };
  };

  const renderActions = (order: PickupOrderRecord) => {
    const isBusy = busyOrderCode === order.orderCode;
    const isPaymentBusy = busyPaymentOrderCode === order.orderCode;
    const isAnyBusyForRow = Boolean(
      (busyOrderCode && busyOrderCode !== order.orderCode) ||
        (busyPaymentOrderCode && busyPaymentOrderCode !== order.orderCode),
    );
    const isConfirmingCancel = confirmCancelCode === order.orderCode;
    const {isGcash, paymentStatus} = resolvePaymentMeta(order);

    if (isConfirmingCancel) {
      return (
        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            disabled={isBusy || Boolean(busyOrderCode && !isBusy)}
            onClick={async () => {
              const ok = await onUpdateStatus(order.orderCode, 'cancelled');
              if (ok) setConfirmCancelCode(null);
            }}
            className={`${BTN_DANGER} ${BTN_XS}`}
          >
            {isBusy && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
            <span>{isBusy ? 'Cancelling…' : 'Confirm cancel'}</span>
          </button>
          <button
            type="button"
            disabled={Boolean(busyOrderCode)}
            onClick={() => setConfirmCancelCode(null)}
            className={`${BTN_SECONDARY} ${BTN_XS}`}
          >
            Keep
          </button>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-end gap-1.5">
        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
          {order.status === 'pending' && (
            <button
              type="button"
              disabled={isBusy || isAnyBusyForRow || isPaymentBusy}
              onClick={() => void onUpdateStatus(order.orderCode, 'preparing')}
              className={`${BTN_PRIMARY} ${BTN_XS}`}
            >
              {isBusy ? (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              ) : (
                <Flame className="h-3 w-3" aria-hidden="true" />
              )}
              <span>Prepare</span>
            </button>
          )}
          {order.status === 'preparing' && (
            <button
              type="button"
              disabled={isBusy || isAnyBusyForRow || isPaymentBusy}
              onClick={() => void onUpdateStatus(order.orderCode, 'ready')}
              className={`${BTN_PRIMARY} ${BTN_XS}`}
            >
              {isBusy ? (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              ) : (
                <PackageCheck className="h-3 w-3" aria-hidden="true" />
              )}
              <span>Mark Ready</span>
            </button>
          )}
          {order.status === 'ready' && (
            <button
              type="button"
              disabled={isBusy || isAnyBusyForRow || isPaymentBusy}
              onClick={() => void onUpdateStatus(order.orderCode, 'completed')}
              className={`${BTN_OUTLINE_INDIGO} ${BTN_XS}`}
            >
              {isBusy ? (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              )}
              <span>Complete</span>
            </button>
          )}
          {(order.status === 'pending' || order.status === 'preparing' || order.status === 'ready') && (
            <button
              type="button"
              disabled={Boolean(busyOrderCode) || isPaymentBusy}
              onClick={() => setConfirmCancelCode(order.orderCode)}
              className={`${BTN_DANGER_OUTLINE} ${BTN_XS}`}
            >
              Cancel
            </button>
          )}
          {(order.status === 'cancelled' || order.status === 'completed') && (
            <button
              type="button"
              disabled={isBusy || isAnyBusyForRow || isPaymentBusy}
              onClick={() => void onUpdateStatus(order.orderCode, 'pending')}
              className={`${BTN_SECONDARY} ${BTN_XS}`}
            >
              {isBusy && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
              <span>Reopen</span>
            </button>
          )}
        </div>

        {isGcash && order.status !== 'cancelled' && (
          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
            {paymentStatus !== 'verified' && (
              <button
                type="button"
                disabled={isPaymentBusy || isBusy || isAnyBusyForRow}
                onClick={() => void onUpdatePaymentStatus(order.orderCode, 'verified')}
                className={`${BTN_VERIFY} ${BTN_XS}`}
              >
                {isPaymentBusy ? (
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{isPaymentBusy ? 'Saving…' : 'Verify GCash'}</span>
              </button>
            )}
            {paymentStatus !== 'unverified' && (
              <button
                type="button"
                disabled={isPaymentBusy || isBusy || isAnyBusyForRow}
                onClick={() => void onUpdatePaymentStatus(order.orderCode, 'unverified')}
                className={`${BTN_SECONDARY} ${BTN_XS}`}
              >
                {isPaymentBusy ? (
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-3 w-3 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                )}
                <span>{paymentStatus === 'verified' ? 'Unverify' : 'Flag Payment'}</span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search orders"
              aria-label="Search pickup orders"
              className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-9 pl-10 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear order search"
                className="absolute top-1/2 right-1.5 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 min-[360px]:grid-cols-3 lg:inline-flex lg:shrink-0 dark:border-slate-800 dark:bg-slate-950/60">
            {(
              [
                ['active', 'Active Queue'],
                ['completed', 'Completed'],
                ['all', 'All Orders'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`inline-flex min-h-[34px] min-w-0 cursor-pointer items-center justify-center rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors min-[390px]:px-2.5 min-[390px]:text-xs ${
                  statusFilter === key
                    ? 'bg-indigo-600 font-semibold text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:grid-cols-3 lg:flex lg:items-center">
          <div className="relative lg:w-44">
            <select
              aria-label="Filter by order status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as OrderStatusFilter)}
              className={selectClass}
            >
              <option value="active">Active (Pending/Prep/Ready)</option>
              <option value="all">All statuses</option>
              <option value="pending">Pending only</option>
              <option value="preparing">Preparing only</option>
              <option value="ready">Ready only</option>
              <option value="completed">Completed only</option>
              <option value="cancelled">Cancelled only</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>

          <div className="relative lg:w-44">
            <select
              aria-label="Filter by fulfillment type"
              value={fulfillmentFilter}
              onChange={(e) => setFulfillmentFilter(e.target.value as FulfillmentFilter)}
              className={selectClass}
            >
              <option value="all">All order types</option>
              <option value="pickup">In-store Pickup</option>
              <option value="dine-in">Dine-in Pre-order</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>

          <div className="relative lg:w-44">
            <select
              aria-label="Filter by payment status"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value as PaymentFilter)}
              className={selectClass}
            >
              <option value="all">All payment types</option>
              <option value="pending_verification">Pending GCash Verify</option>
              <option value="verified">GCash Verified</option>
              <option value="unverified">GCash Flagged</option>
              <option value="pay_at_counter">Pay at Counter</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>

          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => {
              exportOrdersCsv(filtered, statusFilter);
              onExported?.(filtered.length);
            }}
            className={`${BTN_SECONDARY} ${BTN_SM} col-span-1 w-full px-3 min-[360px]:col-span-2 sm:col-span-1 lg:ml-auto lg:w-auto`}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV ({filtered.length})</span>
          </button>
        </div>

        {pendingGcashCount > 0 && paymentFilter !== 'pending_verification' && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#007DFE]/30 bg-[#007DFE]/8 px-3.5 py-2 text-xs dark:border-[#3b9bff]/30 dark:bg-[#007DFE]/15">
            <div className="flex items-center gap-2 font-medium text-[#0050b3] dark:text-[#9eccff]">
              <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                {pendingGcashCount} GCash {pendingGcashCount === 1 ? 'payment' : 'payments'} awaiting
                staff verification
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setPaymentFilter('pending_verification');
              }}
              className="cursor-pointer rounded-lg bg-[#007DFE] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#0069d6]"
            >
              Review Pending
            </button>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <ShoppingBag className="mx-auto mb-2.5 h-6 w-6 text-slate-400 dark:text-slate-500" aria-hidden="true" />
          <p>
            {orders.length === 0
              ? 'No pickup or dine-in pre-orders placed yet.'
              : 'No orders match the selected filters.'}
          </p>
          {orders.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setFulfillmentFilter('all');
                setPaymentFilter('all');
                setSearch('');
              }}
              className={`${BTN_OUTLINE_INDIGO} ${BTN_XS} mt-3`}
            >
              Show all orders
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {filtered.map((order) => {
              const meta = ORDER_STATUS_META[order.status];
              const pay = resolvePaymentMeta(order);
              return (
                <article
                  key={order.orderCode}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700 tabular-nums dark:bg-indigo-500/15 dark:text-indigo-300">
                      {order.orderCode}
                    </span>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${pay.meta.badgeClass}`}>
                        {pay.isGcash && <Smartphone className="h-2.5 w-2.5" aria-hidden="true" />}
                        <span>{pay.meta.shortLabel}</span>
                      </span>
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}>
                        {order.status === 'cancelled' ? (
                          <XCircle className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Clock className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{meta.shortLabel}</span>
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {order.customerName}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {order.customerPhone} · {order.fulfillmentType === 'dine-in' ? 'Dine-in' : 'Pickup'}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        {formatReservationDate(order.pickupDate)} · {order.pickupTime}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                        {formatPeso(order.totalAmount)}
                      </span>
                      {(order.vatAmount ?? 0) > 0 && (
                        <p className="text-[10px] text-slate-500 tabular-nums dark:text-slate-400">
                          Sub {formatPeso(order.subtotal)} + VAT {formatPeso(order.vatAmount ?? 0)}
                        </p>
                      )}
                    </div>
                  </div>

                  {pay.isGcash && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#007DFE]/25 bg-[#007DFE]/6 px-3 py-2 text-[11px] dark:border-[#007DFE]/30 dark:bg-[#007DFE]/10">
                      <div className="min-w-0">
                        <span className="font-semibold text-[#0058b8] dark:text-[#7dbbff]">
                          GCash Ref:{' '}
                        </span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-white">
                          {order.gcashReference || (isSafeRasterDataUrl(order.gcashReceiptDataUrl) ? 'See receipt' : 'Pending')}
                        </span>
                        {order.gcashSenderName && (
                          <span className="ml-1.5 text-slate-600 dark:text-slate-300">
                            ({order.gcashSenderName})
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {isSafeRasterDataUrl(order.gcashReceiptDataUrl) && (
                          <button
                            type="button"
                            onClick={() => setReceiptPreviewOrder(order)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#007DFE]/35 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#0058b8] hover:bg-[#007DFE] hover:text-white dark:border-[#3b9bff]/40 dark:bg-slate-900 dark:text-[#8cc3ff]"
                          >
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            <span>View Receipt</span>
                          </button>
                        )}
                        {order.paymentStatus === 'verified' && order.paymentVerifiedBy && (
                          <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                            Verified by {order.paymentVerifiedBy}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  <ul className="mt-2.5 space-y-1 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/50">
                    {order.items.map((item) => (
                      <li key={`${item.dishId}-${item.optionLabel}`} className="flex justify-between gap-2">
                        <span className="text-slate-800 dark:text-slate-200">
                          <strong className="text-slate-900 dark:text-white">{item.quantity}×</strong>{' '}
                          {item.dishName}{' '}
                          <span className="text-slate-500 dark:text-slate-400">({item.optionLabel})</span>
                        </span>
                        <span className="shrink-0 text-slate-600 tabular-nums dark:text-slate-300">
                          {formatPeso(item.lineTotal)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {order.notes && (
                    <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs break-words text-slate-600 italic dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300">
                      “{order.notes}”
                    </p>
                  )}

                  <div className="mt-3 flex justify-end border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    {renderActions(order)}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs md:block dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Items</th>
                    <th className="px-4 py-3 font-medium">Total &amp; Payment</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.map((order) => {
                    const meta = ORDER_STATUS_META[order.status];
                    const pay = resolvePaymentMeta(order);
                    return (
                      <tr key={order.orderCode} className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className={`px-4 ${rowPad} align-top whitespace-nowrap`}>
                          <p className="font-mono font-bold text-indigo-700 tabular-nums dark:text-indigo-300">
                            {order.orderCode}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {order.fulfillmentType === 'dine-in' ? 'Dine-in Pre-order' : 'In-store Pickup'}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                            {formatReservationDate(order.pickupDate)} · {order.pickupTime}
                          </p>
                        </td>
                        <td className={`px-4 ${rowPad} align-top`}>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {order.customerName}
                          </p>
                          <p className="mt-0.5 text-slate-500 tabular-nums dark:text-slate-400">
                            {order.customerPhone}
                          </p>
                          {order.notes && (
                            <p className="mt-1 max-w-[200px] break-words text-slate-600 italic dark:text-slate-300">
                              “{order.notes}”
                            </p>
                          )}
                        </td>
                        <td className={`px-4 ${rowPad} align-top`}>
                          <ul className="space-y-0.5">
                            {order.items.map((item) => (
                              <li key={`${item.dishId}-${item.optionLabel}`} className="text-slate-700 dark:text-slate-300">
                                <strong className="text-slate-900 dark:text-white">
                                  {item.quantity}×
                                </strong>{' '}
                                {item.dishName}{' '}
                                <span className="text-slate-500 dark:text-slate-400">
                                  ({item.optionLabel})
                                </span>
                              </li>
                            ))}
                          </ul>
                        </td>
                        <td className={`px-4 ${rowPad} align-top whitespace-nowrap tabular-nums`}>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {formatPeso(order.totalAmount)}
                          </p>
                          {(order.vatAmount ?? 0) > 0 && (
                            <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                              Sub {formatPeso(order.subtotal)} + VAT {formatPeso(order.vatAmount ?? 0)}
                            </p>
                          )}
                          <div className="mt-1.5">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${pay.meta.badgeClass}`}>
                              {pay.isGcash && <Smartphone className="h-2.5 w-2.5" aria-hidden="true" />}
                              <span>{pay.meta.shortLabel}</span>
                            </span>
                          </div>
                          {pay.isGcash && (
                            <div className="mt-1 space-y-1 text-[10px] text-slate-600 dark:text-slate-300">
                              <p className="font-mono font-semibold text-slate-900 dark:text-white">
                                Ref: {order.gcashReference || (isSafeRasterDataUrl(order.gcashReceiptDataUrl) ? 'See receipt' : 'Pending')}
                              </p>
                              {order.gcashSenderName && (
                                <p className="max-w-[160px] truncate">{order.gcashSenderName}</p>
                              )}
                              {isSafeRasterDataUrl(order.gcashReceiptDataUrl) && (
                                <button
                                  type="button"
                                  onClick={() => setReceiptPreviewOrder(order)}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#007DFE]/35 bg-[#f0f7ff] px-2 py-0.5 text-[10px] font-semibold text-[#0058b8] transition-colors hover:bg-[#007DFE] hover:text-white dark:border-[#3b9bff]/40 dark:bg-[#007DFE]/15 dark:text-[#8cc3ff]"
                                >
                                  <Eye className="h-3 w-3" aria-hidden="true" />
                                  <span>View Receipt</span>
                                </button>
                              )}
                              {order.paymentStatus === 'verified' && order.paymentVerifiedBy && (
                                <p className="text-emerald-700 dark:text-emerald-300">
                                  By {order.paymentVerifiedBy}
                                </p>
                              )}
                            </div>
                          )}
                        </td>
                        <td className={`px-4 ${rowPad} align-top whitespace-nowrap`}>
                          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}>
                            {meta.shortLabel}
                          </span>
                        </td>
                        <td className={`px-4 ${rowPad} text-right align-top whitespace-nowrap`}>
                          {renderActions(order)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {receiptPreviewOrder && isSafeRasterDataUrl(receiptPreviewOrder.gcashReceiptDataUrl) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`GCash receipt for ${receiptPreviewOrder.orderCode}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setReceiptPreviewOrder(null);
          }}
        >
          <div className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-[#007DFE]/35 bg-white shadow-2xl dark:border-[#3b9bff]/35 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#0062e6] to-[#007DFE] px-4 py-3 text-white">
              <div>
                <p className="font-mono text-xs font-bold tabular-nums">
                  {receiptPreviewOrder.orderCode} · GCash Receipt
                </p>
                <p className="text-[11px] text-white/85">
                  {receiptPreviewOrder.customerName} · Expected{' '}
                  <strong className="tabular-nums">{formatPeso(receiptPreviewOrder.totalAmount)}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptPreviewOrder(null)}
                aria-label="Close receipt preview"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/25 bg-white/15 text-white transition-colors hover:bg-white/25"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3 p-4">
              <div className="flex max-h-[55vh] items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-950">
                <img
                  src={receiptPreviewOrder.gcashReceiptDataUrl}
                  alt={`GCash receipt submitted for ${receiptPreviewOrder.orderCode}`}
                  referrerPolicy="no-referrer"
                  className="max-h-[50vh] w-auto rounded-lg object-contain"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/60">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Reference No.: </span>
                  <strong className="font-mono text-slate-900 tabular-nums dark:text-white">
                    {receiptPreviewOrder.gcashReference || 'Not entered'}
                  </strong>
                </div>
                {receiptPreviewOrder.gcashSenderName && (
                  <span className="text-slate-600 dark:text-slate-300">
                    Sender: {receiptPreviewOrder.gcashSenderName}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReceiptPreviewOrder(null)}
                  className={`${BTN_SECONDARY} ${BTN_SM}`}
                >
                  Close
                </button>
                {receiptPreviewOrder.status !== 'cancelled' &&
                  receiptPreviewOrder.paymentStatus !== 'unverified' && (
                    <button
                      type="button"
                      disabled={busyPaymentOrderCode === receiptPreviewOrder.orderCode}
                      onClick={async () => {
                        const ok = await onUpdatePaymentStatus(
                          receiptPreviewOrder.orderCode,
                          'unverified',
                        );
                        if (ok) setReceiptPreviewOrder(null);
                      }}
                      className={`${BTN_DANGER_OUTLINE} ${BTN_SM}`}
                    >
                      {busyPaymentOrderCode === receiptPreviewOrder.orderCode && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      )}
                      <span>Flag Payment</span>
                    </button>
                  )}
                {receiptPreviewOrder.status !== 'cancelled' &&
                  receiptPreviewOrder.paymentStatus !== 'verified' && (
                    <button
                      type="button"
                      disabled={busyPaymentOrderCode === receiptPreviewOrder.orderCode}
                      onClick={async () => {
                        const ok = await onUpdatePaymentStatus(
                          receiptPreviewOrder.orderCode,
                          'verified',
                        );
                        if (ok) setReceiptPreviewOrder(null);
                      }}
                      className={`${BTN_PRIMARY} ${BTN_SM}`}
                    >
                      {busyPaymentOrderCode === receiptPreviewOrder.orderCode ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Verify GCash</span>
                    </button>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
