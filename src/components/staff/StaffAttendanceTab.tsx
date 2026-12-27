import {useMemo, useState} from 'react';
import {CheckCircle2, Clock, LogIn, LogOut, ShieldCheck} from 'lucide-react';
import type {AttendanceRecord, StaffSessionUser} from '../../data/admin';
import {formatReservationDate} from '../../data/reservations';

interface StaffAttendanceTabProps {
  currentStaff: StaffSessionUser | null;
  attendance: AttendanceRecord[];
  onClock: (action: 'in' | 'out', shiftNote: string) => Promise<boolean>;
  onUpdateStatus: (
    recordId: string,
    status: 'clocked-in' | 'completed' | 'excused',
  ) => Promise<boolean>;
}

function formatTimeManila(iso: string | null): string {
  if (!iso) return 'Active';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
  }).format(dt);
}

function formatShiftDuration(startIso: string, endIso: string | null): string {
  const start = Date.parse(startIso);
  const end = endIso ? Date.parse(endIso) : Date.now();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return '—';
  const mins = Math.round((end - start) / 60000);
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return hrs > 0 ? `${hrs}h ${rem}m` : `${rem}m`;
}

export function StaffAttendanceTab({
  currentStaff,
  attendance,
  onClock,
  onUpdateStatus,
}: StaffAttendanceTabProps) {
  const isManagerOrAdmin =
    currentStaff?.role === 'admin' || currentStaff?.role === 'manager';

  const [shiftNote, setShiftNote] = useState('');
  const [isClocking, setIsClocking] = useState(false);
  const [busyRecordId, setBusyRecordId] = useState<string | null>(null);

  const openShift = useMemo(
    () =>
      attendance.find(
        (r) => r.staffId === currentStaff?.id && r.status === 'clocked-in',
      ) ?? null,
    [attendance, currentStaff],
  );

  const handleClock = async (action: 'in' | 'out') => {
    if (isClocking) return;
    setIsClocking(true);
    try {
      const ok = await onClock(action, shiftNote.trim());
      if (ok) setShiftNote('');
    } finally {
      setIsClocking(false);
    }
  };

  const handleStatusChange = async (
    recordId: string,
    status: 'clocked-in' | 'completed' | 'excused',
  ) => {
    if (!isManagerOrAdmin || busyRecordId) return;
    setBusyRecordId(recordId);
    try {
      await onUpdateStatus(recordId, status);
    } finally {
      setBusyRecordId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>My Shift Clock</span>
            </div>
            <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
              {openShift
                ? `Clocked in since ${formatTimeManila(openShift.clockInAt)} (${formatShiftDuration(openShift.clockInAt, null)})`
                : 'You are currently off the clock'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {openShift
                ? `Active shift logged for ${formatReservationDate(openShift.date)}`
                : 'Clock in when starting your kitchen, patio, or counter shift.'}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              maxLength={120}
              value={shiftNote}
              onChange={(e) => setShiftNote(e.target.value)}
              placeholder={openShift ? 'Closing shift note (optional)' : 'Station / shift note (optional)'}
              className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 sm:w-56 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
            />
            {openShift ? (
              <button
                type="button"
                disabled={isClocking}
                onClick={() => void handleClock('out')}
                className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{isClocking ? 'Saving…' : 'Clock Out'}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isClocking}
                onClick={() => void handleClock('in')}
                className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>{isClocking ? 'Clocking In…' : 'Clock In'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            {isManagerOrAdmin ? 'Team Attendance Log' : 'My Shift History'}
          </span>
          <span className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
            {attendance.length} {attendance.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {attendance.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No attendance logs recorded yet.
          </p>
        ) : (
          <>
            <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
              {attendance.map((rec) => (
                <article key={rec.id} className="space-y-2.5 p-3.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold break-words text-slate-900 dark:text-white">
                        {rec.staffName}
                      </p>
                      <p className="text-[11px] text-slate-500 capitalize dark:text-slate-400">
                        @{rec.staffUsername} · {rec.staffRole}
                      </p>
                    </div>
                    <div className="shrink-0">
                      {rec.status === 'clocked-in' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                          <Clock className="h-3 w-3" /> Active
                        </span>
                      ) : rec.status === 'completed' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Completed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                          <ShieldCheck className="h-3 w-3" /> Excused
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-2 tabular-nums dark:bg-slate-950/60">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {formatReservationDate(rec.date)} · {formatTimeManila(rec.clockInAt)} →{' '}
                      {formatTimeManila(rec.clockOutAt)}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {formatShiftDuration(rec.clockInAt, rec.clockOutAt)}
                    </span>
                  </div>

                  {rec.shiftNote && (
                    <p className="break-words text-slate-600 dark:text-slate-300">
                      Note: {rec.shiftNote}
                    </p>
                  )}

                  {isManagerOrAdmin && (
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Adjust status
                      </span>
                      <select
                        aria-label={`Change attendance status for ${rec.staffName}`}
                        disabled={busyRecordId === rec.id}
                        value={rec.status}
                        onChange={(e) =>
                          void handleStatusChange(
                            rec.id,
                            e.target.value as 'clocked-in' | 'completed' | 'excused',
                          )
                        }
                        className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <option value="clocked-in">Active</option>
                        <option value="completed">Completed</option>
                        <option value="excused">Excused</option>
                      </select>
                    </div>
                  )}
                </article>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[660px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                    <th className="px-4 py-3 font-medium">Staff Member</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Clock In / Out</th>
                    <th className="px-4 py-3 font-medium">Duration</th>
                    <th className="px-4 py-3 font-medium">Notes</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    {isManagerOrAdmin && <th className="px-4 py-3 text-right font-medium">Adjust</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {attendance.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {rec.staffName}
                        </p>
                        <p className="text-[11px] text-slate-500 capitalize dark:text-slate-400">
                          @{rec.staffUsername} · {rec.staffRole}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700 tabular-nums dark:text-slate-300">
                        {formatReservationDate(rec.date)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700 tabular-nums dark:text-slate-300">
                        {formatTimeManila(rec.clockInAt)} → {formatTimeManila(rec.clockOutAt)}
                      </td>
                      <td className="px-4 py-3 font-medium whitespace-nowrap text-slate-900 tabular-nums dark:text-white">
                        {formatShiftDuration(rec.clockInAt, rec.clockOutAt)}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {rec.shiftNote || '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {rec.status === 'clocked-in' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                            <Clock className="h-3 w-3" /> Active
                          </span>
                        ) : rec.status === 'completed' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Completed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                            <ShieldCheck className="h-3 w-3" /> Excused
                          </span>
                        )}
                      </td>
                      {isManagerOrAdmin && (
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <select
                            aria-label={`Change attendance status for ${rec.staffName}`}
                            disabled={busyRecordId === rec.id}
                            value={rec.status}
                            onChange={(e) =>
                              void handleStatusChange(
                                rec.id,
                                e.target.value as 'clocked-in' | 'completed' | 'excused',
                              )
                            }
                            className="h-7 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <option value="clocked-in">Active</option>
                            <option value="completed">Completed</option>
                            <option value="excused">Excused</option>
                          </select>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
