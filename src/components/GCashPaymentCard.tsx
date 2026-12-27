import {useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent} from 'react';
import {createPortal} from 'react-dom';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {formatPeso, type GCashPaymentConfig} from '../data/orders';
import {compressRasterImageToDataUrl, isSafeRasterDataUrl} from '../utils/imageUpload';

const GCASH_ANDROID_INTENT_URI =
  'intent://#Intent;scheme=gcash;package=com.globe.gcash.android;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dcom.globe.gcash.android;end';
const GCASH_IOS_SCHEME_URI = 'gcash://';
const GCASH_PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.globe.gcash.android';
const GCASH_APP_STORE_URL = 'https://apps.apple.com/ph/app/gcash/id520020791';

function detectMobileOs(): 'android' | 'ios' | 'desktop' {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) {
    return 'ios';
  }
  return 'desktop';
}

interface GCashPaymentCardProps {
  gcash: GCashPaymentConfig;
  amount: number;
  orderCode?: string;
  referenceValue?: string;
  senderNameValue?: string;
  receiptDataUrl?: string;
  onSyncProof?: (proof: {
    gcashReference?: string;
    gcashSenderName?: string;
    gcashReceiptDataUrl?: string;
  }) => void;
}

function GCashLogoMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
      <path
        d="M12.5 5.2a6.8 6.8 0 1 0 6.5 8.8h-5.3v-2.4h8.1a9.2 9.2 0 1 1-2.5-6.9l-1.8 1.8a6.7 6.7 0 0 0-5-1.3Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function GCashPaymentCard({
  gcash,
  amount,
  orderCode,
  referenceValue = '',
  senderNameValue = '',
  receiptDataUrl = '',
  onSyncProof,
}: GCashPaymentCardProps) {
  const [copiedField, setCopiedField] = useState<'mobile' | 'amount' | 'launch' | null>(null);
  const [isExpressModalOpen, setIsExpressModalOpen] = useState(false);

  const [modalRef, setModalRef] = useState(referenceValue);
  const [modalSender, setModalSender] = useState(senderNameValue);
  const [modalReceipt, setModalReceipt] = useState(receiptDataUrl);
  const [modalError, setModalError] = useState('');
  const [isProcessingModalReceipt, setIsProcessingModalReceipt] = useState(false);
  const modalReceiptInputRef = useRef<HTMLInputElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isExpressModalOpen) {
      setModalRef(referenceValue);
      setModalSender(senderNameValue);
      setModalReceipt(receiptDataUrl);
      setModalError('');
    }
  }, [isExpressModalOpen, referenceValue, senderNameValue, receiptDataUrl]);

  useEffect(() => {
    if (!isExpressModalOpen) return;
    const handleKeyCapture = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        setIsExpressModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyCapture, true);
    return () => {
      window.removeEventListener('keydown', handleKeyCapture, true);
    };
  }, [isExpressModalOpen]);

  const copyValue = async (field: 'mobile' | 'amount' | 'launch', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedField((cur) => (cur === field ? null : cur));
      }, 2800);
    } catch {
      if (field === 'launch') {
        setCopiedField('launch');
      }
    }
  };

  const numericAmountText = (Math.round(amount * 100) / 100).toFixed(2);
  const mobileDigits = gcash.mobileNumber.replace(/\D/g, '');
  const mobileOs = useMemo(() => detectMobileOs(), []);

  const directGcashUri =
    mobileOs === 'android' ? GCASH_ANDROID_INTENT_URI : GCASH_IOS_SCHEME_URI;

  const handleOpenGcashAppClick = () => {
    void copyValue('launch', mobileDigits || gcash.mobileNumber);
    if (mobileOs === 'desktop') {
      setIsExpressModalOpen(true);
    }
  };

  const handleModalReceiptChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsProcessingModalReceipt(true);
    setModalError('');
    try {
      const compressed = await compressRasterImageToDataUrl(file, {
        maxDim: 760,
        preferPng: false,
        label: 'GCash receipt',
      });
      setModalReceipt(compressed);
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : 'Unable to process your GCash receipt screenshot.',
      );
    } finally {
      setIsProcessingModalReceipt(false);
    }
  };

  const handleApplyExpressProof = (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const cleanedRef = modalRef.trim().replace(/\s+/g, '').toUpperCase();
    const hasReceipt = isSafeRasterDataUrl(modalReceipt);

    if (cleanedRef && !/^[A-Z0-9-]{6,24}$/.test(cleanedRef)) {
      setModalError('Please enter a valid GCash Reference No. (6 to 24 letters/numbers).');
      return;
    }
    if (!cleanedRef && !hasReceipt) {
      setModalError(
        'Please enter your GCash Reference No. or upload your GCash receipt screenshot.',
      );
      return;
    }

    onSyncProof?.({
      gcashReference: cleanedRef,
      gcashSenderName: modalSender.trim(),
      gcashReceiptDataUrl: hasReceipt ? modalReceipt : '',
    });
    setIsExpressModalOpen(false);
  };

  const modalPortal =
    isExpressModalOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-end justify-center bg-black/80 p-0 sm:items-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="GCash Express Pay Window"
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsExpressModalOpen(false);
            }}
          >
            <div className="flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border border-[#007DFE]/35 bg-white text-slate-900 shadow-2xl sm:rounded-2xl dark:border-[#3b9bff]/35 dark:bg-[#0b1526] dark:text-slate-100">
              <header className="flex items-center justify-between gap-3 bg-[#007DFE] px-4 py-3.5 text-white">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#007DFE] shadow-xs"
                    aria-hidden="true"
                  >
                    <GCashLogoMark />
                  </span>
                  <div>
                    <p className="text-sm font-bold leading-tight">GCash Express Pay</p>
                    <p className="text-[11px] text-white/90 tabular-nums">
                      {orderCode ? `Order ${orderCode} · ` : ''}
                      Pay {formatPeso(amount)} (incl. 12% VAT)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsExpressModalOpen(false)}
                  aria-label="Close GCash Express Pay"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg bg-white/15 text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </header>

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-950/35 dark:text-emerald-200">
                  {mobileOs === 'desktop' ? (
                    <span>
                      GCash mobile number (<strong className="font-mono">{gcash.mobileNumber}</strong>)
                      copied! Open <strong>GCash</strong> on your phone and paste the number in{' '}
                      <strong>Express Send</strong>.
                    </span>
                  ) : (
                    <span>
                      Number <strong className="font-mono">{gcash.mobileNumber}</strong> copied! If
                      GCash didn&apos;t switch automatically, tap one of the device buttons below.
                    </span>
                  )}
                </div>

                {/* Clean Recipient Details */}
                <div className="divide-y divide-slate-200/80 rounded-xl border border-[#007DFE]/20 bg-[#f6faff] dark:divide-white/10 dark:border-[#3b9bff]/25 dark:bg-slate-900/65">
                  <div className="flex items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Account Name
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                        {gcash.accountName}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        GCash Mobile Number
                      </p>
                      <p className="mt-0.5 font-mono text-base font-bold tracking-wide text-[#0058b8] tabular-nums dark:text-[#7dbbff]">
                        {gcash.mobileNumber}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyValue('mobile', mobileDigits || gcash.mobileNumber)}
                      className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#007DFE]/30 bg-white px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-[#0058b8] transition-colors hover:bg-[#007DFE] hover:text-white dark:border-[#3b9bff]/40 dark:bg-slate-800 dark:text-[#8cc3ff]"
                    >
                      {copiedField === 'mobile' ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{copiedField === 'mobile' ? 'Copied' : 'Copy No.'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-3 min-[390px]:px-4">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Exact Amount to Send
                      </p>
                      <p className="mt-0.5 font-serif-editorial text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                        {formatPeso(amount)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyValue('amount', numericAmountText)}
                      className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#007DFE]/30 bg-white px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-[#0058b8] transition-colors hover:bg-[#007DFE] hover:text-white dark:border-[#3b9bff]/40 dark:bg-slate-800 dark:text-[#8cc3ff]"
                    >
                      {copiedField === 'amount' ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{copiedField === 'amount' ? 'Copied' : `Copy ₱${numericAmountText}`}</span>
                    </button>
                  </div>
                </div>

                {/* Direct Native Mobile Launchers */}
                <div className="space-y-2.5 border-t border-slate-200/80 pt-3 dark:border-white/10">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Launch GCash on Your Phone
                  </p>
                  <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:gap-2.5">
                    <a
                      href={GCASH_ANDROID_INTENT_URI}
                      onClick={() => void copyValue('mobile', mobileDigits || gcash.mobileNumber)}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#007DFE] px-3 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#006ae0]"
                    >
                      <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Open Android</span>
                    </a>
                    <a
                      href={GCASH_IOS_SCHEME_URI}
                      onClick={() => void copyValue('mobile', mobileDigits || gcash.mobileNumber)}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#007DFE]/40 bg-white px-3 py-2 text-xs font-semibold whitespace-nowrap text-[#0058b8] transition-colors hover:bg-[#007DFE]/10 dark:border-[#3b9bff]/40 dark:bg-slate-800 dark:text-[#8cc3ff]"
                    >
                      <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Open iPhone</span>
                    </a>
                  </div>
                  <div className="flex items-center justify-between pt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>Don&apos;t have GCash installed yet?</span>
                    <span className="flex items-center gap-2 font-semibold text-[#0058b8] dark:text-[#8cc3ff]">
                      <a
                        href={GCASH_PLAY_STORE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:underline"
                      >
                        Play Store
                      </a>
                      <span aria-hidden="true">·</span>
                      <a
                        href={GCASH_APP_STORE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:underline"
                      >
                        App Store
                      </a>
                    </span>
                  </div>
                </div>

                {/* Quick Confirm Proof Directly in Express Pay */}
                {onSyncProof && (
                  <form
                    onSubmit={handleApplyExpressProof}
                    className="space-y-3 border-t border-slate-200/80 pt-3.5 dark:border-white/10"
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      Done sending via GCash? Attach proof here
                    </p>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="express-gcash-ref"
                          className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300"
                        >
                          GCash Reference No.
                        </label>
                        <input
                          id="express-gcash-ref"
                          type="text"
                          maxLength={24}
                          value={modalRef}
                          onChange={(e) => {
                            setModalRef(e.target.value.toUpperCase());
                            if (modalError) setModalError('');
                          }}
                          placeholder="e.g. 1023456789012"
                          className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-900 tabular-nums outline-none focus:border-[#007DFE] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="express-gcash-sender"
                          className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300"
                        >
                          Sender Name (Optional)
                        </label>
                        <input
                          id="express-gcash-sender"
                          type="text"
                          maxLength={60}
                          value={modalSender}
                          onChange={(e) => setModalSender(e.target.value)}
                          placeholder="GCash name"
                          className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-[#007DFE] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[#007DFE]/35 bg-[#f5f9ff] p-2.5 dark:border-[#3b9bff]/35 dark:bg-slate-950">
                      <input
                        ref={modalReceiptInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => void handleModalReceiptChange(e)}
                        className="sr-only"
                        aria-label="Upload GCash receipt screenshot"
                      />
                      <div className="flex items-center gap-2">
                        {isSafeRasterDataUrl(modalReceipt) ? (
                          <img
                            src={modalReceipt}
                            alt="Uploaded GCash receipt preview"
                            referrerPolicy="no-referrer"
                            className="h-10 w-10 rounded-md border border-[#007DFE]/30 bg-white object-cover"
                          />
                        ) : (
                          <ImageIcon className="h-4 w-4 text-[#007DFE]" aria-hidden="true" />
                        )}
                        <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200">
                          {isSafeRasterDataUrl(modalReceipt)
                            ? 'Receipt screenshot attached'
                            : 'Attach GCash receipt photo'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isProcessingModalReceipt}
                          onClick={() => modalReceiptInputRef.current?.click()}
                          className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-md border border-[#007DFE]/35 bg-white px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-[#0058b8] hover:bg-[#007DFE] hover:text-white disabled:opacity-60 dark:border-[#3b9bff]/40 dark:bg-slate-900 dark:text-[#8cc3ff]"
                        >
                          <Upload className="h-3 w-3" aria-hidden="true" />
                          <span>
                            {isProcessingModalReceipt
                              ? 'Processing…'
                              : isSafeRasterDataUrl(modalReceipt)
                                ? 'Change'
                                : 'Upload'}
                          </span>
                        </button>
                        {isSafeRasterDataUrl(modalReceipt) && (
                          <button
                            type="button"
                            onClick={() => setModalReceipt('')}
                            aria-label="Remove uploaded GCash receipt"
                            className="inline-flex min-h-[32px] cursor-pointer items-center rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-rose-700 hover:bg-rose-100 dark:border-rose-900/40 dark:bg-rose-950/35 dark:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    {modalError && (
                      <p role="alert" className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                        {modalError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#007DFE] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#006ae0]"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Use This GCash Payment Proof</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="overflow-hidden rounded-2xl border border-[#007DFE]/25 bg-white shadow-sm dark:border-[#3b9bff]/30 dark:bg-[#0b1526]">
      {/* Branded GCash Express Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-[#007DFE] px-3.5 py-3.5 text-white min-[390px]:px-4">
        <div className="flex items-center gap-3">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#007DFE] shadow-xs"
            aria-hidden="true"
          >
            <GCashLogoMark />
          </span>
          <div>
            <p className="text-sm font-bold leading-tight tracking-tight">
              GCash Express Transfer
            </p>
            <p className="mt-0.5 text-[11px] text-white/85">
              Official Backyard Grill Recipient
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-[11px] font-medium text-white/85">Amount to Send</p>
          <p className="font-serif-editorial text-2xl leading-none font-bold text-white tabular-nums">
            {formatPeso(amount)}
          </p>
        </div>
      </div>

      {/* Recipient Ledger & Transfer Controls */}
      <div className="divide-y divide-slate-200/80 dark:divide-white/10">
        {/* Recipient Info + Quick Copy */}
        <div className="grid grid-cols-1 gap-3 px-4 py-3.5 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-medium text-slate-500 dark:text-slate-400">Account:</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {gcash.accountName}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-lg font-bold tracking-wide text-[#0058b8] tabular-nums dark:text-[#7dbbff]">
                {gcash.mobileNumber}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <button
              type="button"
              onClick={() => void copyValue('mobile', mobileDigits || gcash.mobileNumber)}
              className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#007DFE]/30 bg-[#f4f8ff] px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-[#0058b8] transition-colors hover:bg-[#007DFE] hover:text-white focus-visible:outline-2 focus-visible:outline-[#007DFE] dark:border-[#3b9bff]/35 dark:bg-[#007DFE]/15 dark:text-[#8cc3ff] dark:hover:bg-[#007DFE] dark:hover:text-white"
            >
              {copiedField === 'mobile' ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copied No.</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy No.</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void copyValue('amount', numericAmountText)}
              className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-slate-700 transition-colors hover:border-[#007DFE]/40 hover:text-[#0058b8] focus-visible:outline-2 focus-visible:outline-[#007DFE] dark:border-white/15 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:border-[#3b9bff]/50 dark:hover:text-[#8cc3ff]"
            >
              {copiedField === 'amount' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>₱{numericAmountText} copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy ₱{numericAmountText}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Primary Action Bar */}
        <div className="space-y-2.5 bg-slate-50/70 px-4 py-3.5 dark:bg-white/[0.02]">
          {mobileOs === 'desktop' ? (
            <button
              type="button"
              onClick={handleOpenGcashAppClick}
              className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#007DFE] px-4 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-xs transition-colors hover:bg-[#006ae0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007DFE]"
            >
              <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Open GCash Express Pay</span>
            </button>
          ) : (
            <a
              href={directGcashUri}
              onClick={handleOpenGcashAppClick}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#007DFE] px-4 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-xs transition-colors hover:bg-[#006ae0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007DFE]"
            >
              <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Open GCash App</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-85" aria-hidden="true" />
            </a>
          )}

          {copiedField === 'launch' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-950/35 dark:text-emerald-200">
              <span>
                Opening GCash &mdash; number ({gcash.mobileNumber}) copied for{' '}
                <strong className="tabular-nums">{formatPeso(amount)}</strong>.
              </span>
              <button
                type="button"
                onClick={() => setIsExpressModalOpen(true)}
                className="cursor-pointer font-semibold text-[#0058b8] underline-offset-2 hover:underline dark:text-[#8cc3ff]"
              >
                Need help?
              </button>
            </div>
          )}
        </div>

        {/* Concise 3-Step Payment Guide */}
        <ol className="space-y-1.5 px-4 py-3 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
          <li>
            <strong className="text-slate-900 dark:text-white">1.</strong> Tap{' '}
            <strong className="text-slate-900 dark:text-white">Open GCash App</strong> or copy{' '}
            <strong className="font-mono text-slate-900 dark:text-white">{gcash.mobileNumber}</strong>{' '}
            into GCash <strong className="text-slate-900 dark:text-white">Express Send</strong>.
          </li>
          <li>
            <strong className="text-slate-900 dark:text-white">2.</strong> Send exactly{' '}
            <strong className="text-[#0058b8] tabular-nums dark:text-[#7dbbff]">
              {formatPeso(amount)}
            </strong>{' '}
            (includes 12% VAT).
          </li>
          <li>
            <strong className="text-slate-900 dark:text-white">3.</strong> Enter your{' '}
            <strong className="text-slate-900 dark:text-white">GCash Reference No.</strong> or attach
            your <strong className="text-slate-900 dark:text-white">receipt screenshot</strong> below.
          </li>
        </ol>
      </div>

      {modalPortal}
    </div>
  );
}
