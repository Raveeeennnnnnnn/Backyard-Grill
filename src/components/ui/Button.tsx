import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {Check, Loader2} from 'lucide-react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'dangerOutline'
  | 'success';

export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

interface RippleItem {
  id: number;
  x: number;
  y: number;
  size: number;
}

function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ');
}

function hasCustomPosition(className?: string) {
  return /\b(absolute|fixed|sticky|static)\b/.test(className ?? '');
}

const BASE_INTERACTIVE =
  'btn-interactive group inline-flex shrink-0 cursor-pointer select-none items-center justify-center font-semibold tracking-[0.01em] whitespace-nowrap transition-[transform,color,background-color,border-color,box-shadow,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a6b16] dark:focus-visible:outline-[#cfa24a] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none active:scale-[0.98]';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'border border-[#7c530e]/20 bg-gradient-to-b from-[#aa761b] via-[#986814] to-[#82570e] text-white shadow-[0_1px_2px_rgba(26,18,9,0.14),0_6px_16px_-6px_rgba(130,88,14,0.38),inset_0_1px_0_rgba(255,255,255,0.2)] hover:-translate-y-0.5 hover:from-[#b58022] hover:via-[#a17017] hover:to-[#8b5e11] hover:shadow-[0_4px_10px_rgba(26,18,9,0.16),0_10px_22px_-6px_rgba(130,88,14,0.45),inset_0_1px_0_rgba(255,255,255,0.26)] dark:border-[#ebd088]/30 dark:bg-gradient-to-b dark:from-[#e6c16c] dark:via-[#d3a447] dark:to-[#b7852d] dark:text-[#171109] dark:shadow-[0_1px_2px_rgba(0,0,0,0.42),0_6px_16px_-6px_rgba(207,162,74,0.22),inset_0_1px_0_rgba(255,255,255,0.3)] dark:hover:from-[#edd082] dark:hover:via-[#deb153] dark:hover:to-[#c18e33] dark:hover:shadow-[0_4px_12px_rgba(0,0,0,0.48),0_10px_22px_-6px_rgba(207,162,74,0.28),inset_0_1px_0_rgba(255,255,255,0.38)]',
  secondary:
    'border border-stone-300/90 bg-gradient-to-b from-white to-stone-50/90 text-stone-800 shadow-[0_1px_2px_rgba(28,25,23,0.06),inset_0_1px_0_rgba(255,255,255,0.9)] hover:-translate-y-0.5 hover:border-[#9a6b16]/60 hover:bg-stone-50 hover:text-[#7c530e] hover:shadow-[0_4px_12px_-2px_rgba(28,25,23,0.1)] dark:border-white/15 dark:bg-gradient-to-b dark:from-[#211b15] dark:to-[#16110d] dark:text-[#efe7d8] dark:shadow-[0_1px_2px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)] dark:hover:border-[#cfa24a]/60 dark:hover:from-[#282019] dark:hover:to-[#1b1510] dark:hover:text-[#f8edd2] dark:hover:shadow-[0_6px_16px_-4px_rgba(0,0,0,0.6)]',
  outline:
    'border border-[#9a6b16]/45 bg-transparent text-[#7c530e] hover:-translate-y-0.5 hover:border-[#9a6b16] hover:bg-[#9a6b16]/10 hover:shadow-[0_4px_12px_-4px_rgba(154,107,22,0.22)] dark:border-[#cfa24a]/50 dark:bg-transparent dark:text-[#e2bd72] dark:hover:border-[#cfa24a] dark:hover:bg-[#cfa24a]/14 dark:hover:text-[#f8edd2] dark:hover:shadow-[0_4px_14px_-4px_rgba(207,162,74,0.24)]',
  ghost:
    'border border-transparent bg-transparent text-stone-600 hover:bg-stone-900/[0.06] hover:text-[#7c530e] dark:text-[#b5aa9c] dark:hover:bg-white/[0.07] dark:hover:text-[#f8edd2]',
  danger:
    'border border-red-800/25 bg-gradient-to-b from-red-600 to-red-700 text-white shadow-[0_1px_2px_rgba(127,29,29,0.22),0_6px_16px_-6px_rgba(185,28,28,0.42),inset_0_1px_0_rgba(255,255,255,0.18)] hover:-translate-y-0.5 hover:from-red-700 hover:to-red-800 hover:shadow-[0_8px_20px_-6px_rgba(185,28,28,0.52)] dark:border-red-400/25 dark:from-red-600 dark:to-red-700 dark:text-white dark:hover:from-red-500 dark:hover:to-red-600',
  dangerOutline:
    'border border-stone-200 bg-white text-stone-700 shadow-[0_1px_2px_rgba(28,25,23,0.04)] hover:-translate-y-0.5 hover:border-red-400 hover:bg-red-50/90 hover:text-red-700 dark:border-white/15 dark:bg-white/[0.02] dark:text-[#d2c4aa] dark:hover:border-red-400/50 dark:hover:bg-red-950/40 dark:hover:text-red-200',
  success:
    'border border-emerald-700/25 bg-gradient-to-b from-emerald-500 to-emerald-600 text-white shadow-[0_1px_2px_rgba(6,78,59,0.2),0_6px_16px_-6px_rgba(5,150,105,0.45),inset_0_1px_0_rgba(255,255,255,0.22)] hover:-translate-y-0.5 hover:from-emerald-600 hover:to-emerald-700 dark:border-emerald-400/35 dark:from-emerald-500/95 dark:to-emerald-600/95 dark:text-white',
};

const SUCCESS_FEEDBACK_OVERRIDE =
  '!border-emerald-600/45 !bg-emerald-50 !bg-none !text-emerald-800 !shadow-[0_2px_10px_-2px_rgba(5,150,105,0.22)] dark:!border-emerald-400/45 dark:!bg-emerald-950/50 dark:!text-emerald-200';

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'min-h-[36px] sm:min-h-[34px] rounded-lg px-2.5 sm:px-3 py-1.5 text-xs gap-1.5',
  sm: 'min-h-[40px] sm:min-h-[38px] rounded-lg px-3 sm:px-3.5 py-2 text-xs gap-1.5',
  md: 'min-h-[44px] rounded-xl px-4 sm:px-5 py-2.5 text-sm gap-2',
  lg: 'min-h-[48px] rounded-xl px-5 sm:px-6 py-3 text-sm gap-2.5',
};

function useRipple(enabled: boolean) {
  const [ripples, setRipples] = useState<RippleItem[]>([]);
  const nextId = useRef(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const triggerRipple = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      if (!enabled) return;
      if (
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }
      const target = event.currentTarget;
      const rect = target.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const size = Math.max(rect.width, rect.height);
      const x = event.clientX ? event.clientX - rect.left : rect.width / 2;
      const y = event.clientY ? event.clientY - rect.top : rect.height / 2;
      const id = ++nextId.current;
      setRipples((prev) => [...prev.slice(-2), {id, x, y, size}]);
      const timer = window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, 540);
      timersRef.current.push(timer);
    },
    [enabled],
  );

  return {ripples, triggerRipple};
}

function RippleLayer({
  ripples,
  lightTint,
}: {
  ripples: RippleItem[];
  lightTint?: boolean;
}) {
  if (ripples.length === 0) return null;
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          className={cn(
            'btn-ripple-circle absolute rounded-full',
            lightTint ? 'bg-white/40 dark:bg-[#1a1209]/25' : 'bg-current opacity-20',
          )}
          style={{
            left: ripple.x,
            top: ripple.y,
            width: ripple.size,
            height: ripple.size,
          }}
        />
      ))}
    </span>
  );
}

function PrimarySheen() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-[340%] motion-reduce:hidden"
    />
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  align?: 'center' | 'between' | 'start';
  isLoading?: boolean;
  loadingText?: string;
  isSuccess?: boolean;
  successText?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  enableRipple?: boolean;
  wrap?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    align = 'center',
    isLoading = false,
    loadingText,
    isSuccess = false,
    successText,
    leftIcon,
    rightIcon,
    enableRipple = true,
    wrap,
    disabled,
    type = 'button',
    className,
    children,
    onClick,
    ...props
  },
  ref,
) {
  const isDisabled = Boolean(disabled || isLoading);
  const {ripples, triggerRipple} = useRipple(enableRipple && !isDisabled);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (isDisabled) return;
    triggerRipple(event);
    onClick?.(event);
  };

  const spinnerSize = size === 'xs' || size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  const customPos = hasCustomPosition(className);
  const alignClass =
    align === 'between'
      ? 'justify-between'
      : align === 'start'
        ? 'justify-start'
        : 'justify-center';
  const allowWrap = wrap ?? fullWidth;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      onClick={handleClick}
      className={cn(
        !customPos && 'relative disabled:translate-y-0',
        'overflow-hidden',
        BASE_INTERACTIVE,
        allowWrap && 'max-sm:whitespace-normal max-sm:text-center max-sm:leading-snug',
        wrap && 'whitespace-normal text-center leading-snug',
        VARIANT_CLASSES[variant],
        isSuccess && SUCCESS_FEEDBACK_OVERRIDE,
        SIZE_CLASSES[size],
        fullWidth && 'w-full',
        alignClass,
        isLoading && 'cursor-wait',
        className,
      )}
      {...props}
    >
      {variant === 'primary' && !isSuccess && <PrimarySheen />}
      <RippleLayer ripples={ripples} lightTint={variant === 'primary' || variant === 'danger' || variant === 'success'} />

      <span
        className={cn(
          'relative z-10 inline-flex min-w-0 max-w-full items-center gap-[inherit]',
          align === 'center' ? 'justify-center' : cn('w-full', alignClass),
        )}
      >
        {isLoading ? (
          <Loader2 className={cn(spinnerSize, 'shrink-0 animate-spin')} aria-hidden="true" />
        ) : isSuccess ? (
          <Check className={cn(spinnerSize, 'shrink-0 text-emerald-600 dark:text-emerald-300')} aria-hidden="true" />
        ) : (
          leftIcon && (
            <span className="inline-flex shrink-0 items-center transition-transform duration-200 group-hover:scale-105">
              {leftIcon}
            </span>
          )
        )}

        <span
          className={cn(
            'min-w-0',
            align !== 'center' && cn('flex flex-1 items-center gap-[inherit]', alignClass),
          )}
        >
          {isLoading && loadingText ? loadingText : isSuccess && successText ? successText : children}
        </span>

        {!isLoading && !isSuccess && rightIcon && (
          <span className="inline-flex shrink-0 items-center transition-transform duration-200 group-hover:translate-x-0.5">
            {rightIcon}
          </span>
        )}
      </span>
    </button>
  );
});

export interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  enableRipple?: boolean;
  wrap?: boolean;
}

export const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(function ButtonLink(
  {
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    leftIcon,
    rightIcon,
    enableRipple = true,
    wrap,
    className,
    children,
    onClick,
    ...props
  },
  ref,
) {
  const {ripples, triggerRipple} = useRipple(enableRipple);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    triggerRipple(event);
    onClick?.(event);
  };

  const customPos = hasCustomPosition(className);
  const allowWrap = wrap ?? fullWidth;

  return (
    <a
      ref={ref}
      onClick={handleClick}
      className={cn(
        !customPos && 'relative',
        'overflow-hidden',
        BASE_INTERACTIVE,
        allowWrap && 'max-sm:whitespace-normal max-sm:text-center max-sm:leading-snug',
        wrap && 'whitespace-normal text-center leading-snug',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {variant === 'primary' && <PrimarySheen />}
      <RippleLayer ripples={ripples} lightTint={variant === 'primary' || variant === 'danger' || variant === 'success'} />

      <span className="relative z-10 inline-flex min-w-0 max-w-full items-center justify-center gap-[inherit]">
        {leftIcon && (
          <span className="inline-flex shrink-0 items-center transition-transform duration-200 group-hover:scale-105">
            {leftIcon}
          </span>
        )}
        <span className="min-w-0">{children}</span>
        {rightIcon && (
          <span className="inline-flex shrink-0 items-center transition-transform duration-200 group-hover:translate-x-0.5">
            {rightIcon}
          </span>
        )}
      </span>
    </a>
  );
});

export type IconButtonVariant = 'secondary' | 'outline' | 'ghost' | 'danger' | 'dangerOutline';
export type IconButtonSize = 'sm' | 'md' | 'lg';

const ICON_SIZE_CLASSES: Record<IconButtonSize, string> = {
  sm: 'h-9 w-9 sm:h-8 sm:w-8 rounded-lg',
  md: 'h-10 w-10 rounded-lg',
  lg: 'h-11 w-11 rounded-xl',
};

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  'aria-label': string;
  tooltip?: string;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  roundedFull?: boolean;
  isLoading?: boolean;
  badgeCount?: number;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    tooltip,
    variant = 'secondary',
    size = 'md',
    roundedFull = false,
    isLoading = false,
    badgeCount,
    disabled,
    type = 'button',
    className,
    children,
    onClick,
    ...props
  },
  ref,
) {
  const isDisabled = Boolean(disabled || isLoading);
  const {ripples, triggerRipple} = useRipple(!isDisabled);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (isDisabled) return;
    triggerRipple(event);
    onClick?.(event);
  };

  const customPos = hasCustomPosition(className);

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      title={tooltip ?? props['aria-label']}
      aria-busy={isLoading || undefined}
      onClick={handleClick}
      className={cn(
        !customPos && 'relative disabled:translate-y-0',
        'overflow-visible',
        BASE_INTERACTIVE,
        VARIANT_CLASSES[variant],
        ICON_SIZE_CLASSES[size],
        roundedFull && '!rounded-full',
        'p-0',
        className,
      )}
      {...props}
    >
      <RippleLayer ripples={ripples} lightTint={variant === 'danger'} />
      <span className="relative z-10 inline-flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : children}
      </span>
      {badgeCount !== undefined && badgeCount > 0 && (
        <span className="pointer-events-none absolute -top-1.5 -right-1.5 z-20 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#9a6b16] px-1 text-[10px] leading-none font-bold text-white tabular-nums shadow-sm ring-2 ring-white dark:bg-[#cfa24a] dark:text-[#1a1209] dark:ring-[#0f0c09]">
          {badgeCount > 99 ? '99+' : badgeCount}
        </span>
      )}
    </button>
  );
});

export interface FloatingActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  'aria-label': string;
  tooltip?: string;
  visible?: boolean;
}

export const FloatingActionButton = forwardRef<HTMLButtonElement, FloatingActionButtonProps>(
  function FloatingActionButton(
    {tooltip, visible = true, type = 'button', className, children, onClick, ...props},
    ref,
  ) {
    const {ripples, triggerRipple} = useRipple(visible);

    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
      triggerRipple(event);
      onClick?.(event);
    };

    return (
      <button
        ref={ref}
        type={type}
        title={tooltip ?? props['aria-label']}
        onClick={handleClick}
        aria-hidden={!visible || undefined}
        tabIndex={visible ? 0 : -1}
        className={cn(
          'overflow-hidden',
          BASE_INTERACTIVE,
          VARIANT_CLASSES.primary,
          'fixed right-5 bottom-5 z-25 h-12 w-12 !rounded-full p-0 shadow-[0_12px_30px_-6px_rgba(26,18,9,0.42)] hover:-translate-y-1 dark:shadow-[0_14px_34px_-6px_rgba(0,0,0,0.75)]',
          visible
            ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none translate-y-4 scale-90 opacity-0',
          className,
        )}
        {...props}
      >
        <PrimarySheen />
        <RippleLayer ripples={ripples} lightTint />
        <span className="relative z-10 inline-flex items-center justify-center transition-transform duration-200 group-hover:-translate-y-0.5">
          {children}
        </span>
      </button>
    );
  },
);

export function getSelectionButtonClass({
  active,
  disabled = false,
  size = 'md',
}: {
  active: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md';
}) {
  return cn(
    'btn-interactive relative inline-flex cursor-pointer select-none items-center justify-center rounded-xl border font-medium transition-[transform,color,background-color,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a6b16] dark:focus-visible:outline-[#cfa24a]',
    size === 'sm' ? 'min-h-[40px] sm:min-h-[38px] px-2.5 sm:px-3.5 py-1.5 text-xs' : 'min-h-[44px] px-3 sm:px-3.5 py-2 text-xs',
    disabled
      ? 'cursor-not-allowed border-stone-200 bg-stone-100/80 text-stone-400 line-through opacity-75 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-[#6d6458]'
      : active
        ? 'border-[#9a6b16] bg-[#9a6b16]/12 font-semibold text-[#7c530e] shadow-[0_2px_10px_-2px_rgba(154,107,22,0.22),inset_0_1px_0_rgba(255,255,255,0.4)] active:scale-[0.98] dark:border-[#cfa24a] dark:bg-[#cfa24a]/18 dark:text-[#f8edd2] dark:shadow-[0_2px_12px_-2px_rgba(207,162,74,0.24),inset_0_1px_0_rgba(255,255,255,0.08)]'
        : 'border-stone-200/90 bg-white text-stone-700 shadow-[0_1px_2px_rgba(28,25,23,0.04)] hover:-translate-y-0.5 hover:border-[#9a6b16]/55 hover:bg-[#faf7f2] hover:text-stone-900 active:translate-y-0 active:scale-[0.98] dark:border-white/12 dark:bg-[#15110e] dark:text-[#d2c4aa] dark:hover:border-[#cfa24a]/55 dark:hover:bg-[#1c1612] dark:hover:text-[#f8edd2]',
  );
}

export function getSegmentedTabClass(active: boolean) {
  return cn(
    'btn-interactive inline-flex min-h-[36px] sm:min-h-[32px] cursor-pointer select-none items-center justify-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1 text-xs font-medium whitespace-nowrap transition-[transform,color,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a6b16] dark:focus-visible:outline-[#cfa24a] active:scale-[0.97]',
    active
      ? 'bg-gradient-to-b from-[#a8751a] to-[#875c10] font-semibold text-white shadow-[0_2px_8px_-2px_rgba(130,88,14,0.5)] dark:from-[#f3d88d] dark:to-[#c99535] dark:text-[#1a1209] dark:shadow-[0_2px_10px_-2px_rgba(207,162,74,0.4)]'
      : 'text-stone-600 hover:bg-stone-200/60 hover:text-stone-900 dark:text-[#a1968a] dark:hover:bg-white/[0.06] dark:hover:text-[#f8edd2]',
  );
}
