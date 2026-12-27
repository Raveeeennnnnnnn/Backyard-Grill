import {useEffect, useMemo, useState} from 'react';
import {
  BarChart3,
  Download,
  Lock,
  Receipt,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import {
  AdminAuthError,
  fetchDailySalesReport,
  type DailySalesReport,
  type StaffRole,
} from '../../data/admin';
import {formatPeso} from '../../data/orders';
import {formatReservationDate} from '../../data/reservations';
import {exportDailySalesReportCsv} from '../../utils/csvExport';

interface StaffReportsTabProps {
  token: string;
  role: StaffRole;
  initialReport: DailySalesReport | null;
  onSessionExpired: (msg: string) => void;
  onExported?: (count: number) => void;
}

export function StaffReportsTab({
  token,
  role,
  initialReport,
  onSessionExpired,
  onExported,
}: StaffReportsTabProps) {
  const canViewReports = role === 'admin' || role === 'manager';

  const [report, setReport] = useState<DailySalesReport | null>(initialReport);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialReport && !startDate && !endDate) {
      setReport(initialReport);
    }
  }, [initialReport, startDate, endDate]);

  const loadRangeReport = async (nextStart = startDate, nextEnd = endDate) => {
    if (!canViewReports || isLoading) return;
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchDailySalesReport(token, {
        startDate: nextStart || undefined,
        endDate: nextEnd || undefined,
      });
      setReport(data);
    } catch (err) {
      if (err instanceof AdminAuthError) {
        onSessionExpired(err.message);
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to load daily sales report.');
    } finally {
      setIsLoading(false);
    }
  };

  const maxDailyRevenue = useMemo(() => {
    if (!report || report.daily.length === 0) return 1;
    return Math.max(1, ...report.daily.map((d) => d.totalRevenue));
  }, [report]);

  if (!canViewReports) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs dark:border-rose-500/30 dark:bg-slate-900">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400">
          <Lock className="h-6 w-6" aria-hidden="true" />
        </span>
        <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
          403 · Manager or Admin Access Required
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          Daily financial reports, revenue breakdowns, and top-selling margins are restricted to
          Manager and Admin roles.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-end lg:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div className="grid w-full grid-cols-1 gap-2.5 min-[375px]:grid-cols-2 sm:flex sm:w-auto sm:flex-wrap sm:items-end">
          <div className="min-w-0">
            <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 outline-none sm:w-auto dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
            />
          </div>
          <div className="min-w-0">
            <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 outline-none sm:w-auto dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
            />
          </div>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => void loadRangeReport(startDate, endDate)}
            className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 sm:w-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Apply Filter</span>
          </button>
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
                void loadRangeReport('', '');
              }}
              className="min-h-[38px] w-full cursor-pointer rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 sm:w-auto dark:border-slate-700 dark:text-slate-300"
            >
              Reset
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={!report || report.daily.length === 0}
          onClick={() => {
            if (!report) return;
            exportDailySalesReportCsv(report.daily, startDate || 'all');
            onExported?.(report.daily.length);
          }}
          className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 lg:w-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <Download className="h-3.5 w-3.5" /> Export Report CSV
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </div>
      )}

      {report && (
        <>
          <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Total Revenue</span>
                <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                {formatPeso(report.summary.totalRevenue)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {report.summary.totalTransactions} non-voided transactions
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Average Ticket</span>
                <Receipt className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                {formatPeso(report.summary.averageTicket)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Per paid order / receipt
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Online Orders Revenue</span>
                <ShoppingBag className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                {formatPeso(report.summary.onlineRevenue)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Website pickup &amp; dine-in
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Counter / Dine-in POS</span>
                <BarChart3 className="h-4 w-4 text-sky-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                {formatPeso(report.summary.posRevenue)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Manual POS tickets
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Daily Revenue Chart
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Combined Online + POS daily earnings
              </p>

              {report.daily.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                  No revenue recorded in this date range yet.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {report.daily.slice(0, 14).map((row) => (
                    <div key={row.date} className="space-y-1 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                        <span className="font-medium text-slate-700 tabular-nums dark:text-slate-300">
                          {formatReservationDate(row.date)}
                        </span>
                        <span className="font-bold text-slate-900 tabular-nums dark:text-white">
                          {formatPeso(row.totalRevenue)}{' '}
                          <span className="font-normal text-slate-400">
                            ({row.totalTransactions} tx)
                          </span>
                        </span>
                      </div>
                      <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="bg-indigo-600 dark:bg-indigo-400"
                          style={{width: `${(row.onlineRevenue / maxDailyRevenue) * 100}%`}}
                          title={`Online: ${formatPeso(row.onlineRevenue)}`}
                        />
                        <div
                          className="bg-emerald-500"
                          style={{width: `${(row.posRevenue / maxDailyRevenue) * 100}%`}}
                          title={`POS: ${formatPeso(row.posRevenue)}`}
                        />
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center gap-4 pt-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600 dark:bg-indigo-400" />
                      Online Orders
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                      Counter / Dine-in POS
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  By Payment Method
                </h3>
                {report.byPaymentMethod.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">No payment data yet.</p>
                ) : (
                  <div className="mt-3 space-y-2 text-xs">
                    {report.byPaymentMethod.map((pm) => (
                      <div key={pm.method} className="flex items-center justify-between">
                        <span className="text-slate-600 dark:text-slate-300">{pm.method}</span>
                        <span className="font-semibold text-slate-900 tabular-nums dark:text-white">
                          {formatPeso(pm.revenue)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Top Ordered Dishes
                </h3>
                {report.topItems.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">No dish sales recorded yet.</p>
                ) : (
                  <div className="mt-3 space-y-2 text-xs">
                    {report.topItems.slice(0, 6).map((item) => (
                      <div key={item.dishId} className="flex items-center justify-between gap-2">
                        <span className="truncate text-slate-700 dark:text-slate-200">
                          {item.dishName}{' '}
                          <span className="text-slate-400">({item.units}x)</span>
                        </span>
                        <span className="shrink-0 font-semibold text-slate-900 tabular-nums dark:text-white">
                          {formatPeso(item.revenue)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {report.daily.length > 0 && (
            <>
              <div className="space-y-2.5 md:hidden">
                {report.daily.map((row) => (
                  <article
                    key={row.date}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                      <span className="text-xs font-semibold text-slate-900 tabular-nums dark:text-white">
                        {formatReservationDate(row.date)}
                      </span>
                      <span className="text-sm font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
                        {formatPeso(row.totalRevenue)}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg bg-slate-50 px-2.5 py-2 dark:bg-slate-950/60">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Online ({row.onlineOrdersCount})
                        </p>
                        <p className="mt-0.5 font-semibold text-slate-900 tabular-nums dark:text-white">
                          {formatPeso(row.onlineRevenue)}
                        </p>
                      </div>
                      <div className="rounded-lg bg-slate-50 px-2.5 py-2 dark:bg-slate-950/60">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          POS ({row.posSalesCount})
                        </p>
                        <p className="mt-0.5 font-semibold text-slate-900 tabular-nums dark:text-white">
                          {formatPeso(row.posRevenue)}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs md:block dark:border-slate-800 dark:bg-slate-900">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                        <th className="px-4 py-3 font-medium">Date</th>
                        <th className="px-4 py-3 font-medium">Online Orders</th>
                        <th className="px-4 py-3 font-medium">Online Revenue</th>
                        <th className="px-4 py-3 font-medium">POS Receipts</th>
                        <th className="px-4 py-3 font-medium">POS Revenue</th>
                        <th className="px-4 py-3 text-right font-medium">Total Daily</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {report.daily.map((row) => (
                        <tr key={row.date} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                            {formatReservationDate(row.date)}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-slate-600 dark:text-slate-300">
                            {row.onlineOrdersCount}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-slate-700 dark:text-slate-200">
                            {formatPeso(row.onlineRevenue)}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-slate-600 dark:text-slate-300">
                            {row.posSalesCount}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-slate-700 dark:text-slate-200">
                            {formatPeso(row.posRevenue)}
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
                            {formatPeso(row.totalRevenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
