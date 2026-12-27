import {useState, type FormEvent} from 'react';
import {Megaphone, Pin, Plus, Trash2, X} from 'lucide-react';
import type {
  AnnouncementPriority,
  AnnouncementRecord,
  StaffRole,
} from '../../data/admin';

interface StaffAnnouncementsTabProps {
  role: StaffRole;
  announcements: AnnouncementRecord[];
  onCreate: (input: {
    title: string;
    body: string;
    priority: AnnouncementPriority;
    pinned: boolean;
  }) => Promise<boolean>;
  onTogglePin: (id: string, pinned: boolean) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
}

const PRIORITY_STYLES: Record<AnnouncementPriority, string> = {
  urgent: 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
  important: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
  normal: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

export function StaffAnnouncementsTab({
  role,
  announcements,
  onCreate,
  onTogglePin,
  onDelete,
}: StaffAnnouncementsTabProps) {
  const canManage = role === 'admin' || role === 'manager';
  const [showComposer, setShowComposer] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState<AnnouncementPriority>('normal');
  const [pinned, setPinned] = useState(false);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canManage || isSubmitting) return;
    if (title.trim().length < 3 || body.trim().length < 5) {
      setFormError('Please enter a title and message.');
      return;
    }
    setIsSubmitting(true);
    setFormError('');
    try {
      const ok = await onCreate({
        title: title.trim(),
        body: body.trim(),
        priority,
        pinned,
      });
      if (ok) {
        setTitle('');
        setBody('');
        setPriority('normal');
        setPinned(false);
        setShowComposer(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <Megaphone className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Internal Staff Announcements
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Shift handovers, kitchen prep updates, and management memos.
            </p>
          </div>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => {
              setShowComposer((prev) => !prev);
              setFormError('');
            }}
            className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-700 sm:w-auto"
          >
            {showComposer ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            <span>{showComposer ? 'Close Composer' : 'Post Announcement'}</span>
          </button>
        )}
      </div>

      {showComposer && canManage && (
        <form
          noValidate
          onSubmit={handleSubmit}
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              maxLength={90}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="Announcement Title"
              className="min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 sm:col-span-2 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
            />
            <select
              aria-label="Announcement priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as AnnouncementPriority)}
              className="min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200"
            >
              <option value="normal">Normal Priority</option>
              <option value="important">Important</option>
              <option value="urgent">Urgent Notice</option>
            </select>
          </div>

          <textarea
            rows={3}
            maxLength={600}
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              if (formError) setFormError('');
            }}
            placeholder="Add announcement message"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="h-4 w-4 rounded accent-indigo-600"
              />
              <span>Pin to top of dashboard</span>
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[36px] cursor-pointer rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {isSubmitting ? 'Publishing…' : 'Publish Notice'}
            </button>
          </div>
          {formError && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">{formError}</p>
          )}
        </form>
      )}

      {announcements.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No internal announcements posted yet.
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map((item) => {
            const isBusy = busyId === item.id;
            return (
              <article
                key={item.id}
                className={`rounded-xl border bg-white p-4 shadow-xs dark:bg-slate-900 ${
                  item.pinned
                    ? 'border-indigo-300 dark:border-indigo-500/40'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.pinned && (
                        <span className="inline-flex items-center gap-1 rounded bg-indigo-500/12 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                          <Pin className="h-2.5 w-2.5" /> Pinned
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${PRIORITY_STYLES[item.priority]}`}
                      >
                        {item.priority}
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {new Date(item.createdAt).toLocaleString('en-PH', {
                          timeZone: 'Asia/Manila',
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <h4 className="mt-2 break-words text-sm font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </h4>
                    <p className="mt-1 break-words text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.body}
                    </p>
                    <p className="mt-2 text-[11px] text-slate-400 capitalize">
                      Posted by {item.authorName} ({item.authorRole})
                    </p>
                  </div>

                  {canManage && (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setBusyId(item.id);
                          try {
                            await onTogglePin(item.id, !item.pinned);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        aria-label={item.pinned ? 'Unpin announcement' : 'Pin announcement'}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setBusyId(item.id);
                          try {
                            await onDelete(item.id);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        aria-label={`Delete ${item.title}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-rose-300 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
