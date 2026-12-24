import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { cn, clampPercent } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'subtle';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-emerald-400 to-lime-300 text-emerald-950 font-semibold shadow-[0_0_28px_-10px_rgba(163,230,53,0.65)] hover:from-emerald-300 hover:to-lime-200 active:scale-[0.98]',
  secondary: 'border border-white/10 bg-white/[0.04] text-slate-100 hover:border-white/20 hover:bg-white/[0.08]',
  ghost: 'text-slate-300 hover:bg-white/[0.06] hover:text-white',
  outline: 'border border-emerald-400/30 bg-emerald-400/[0.06] text-emerald-200 hover:border-emerald-400/50 hover:bg-emerald-400/[0.12]',
  danger: 'border border-rose-400/25 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20',
  subtle: 'bg-white/[0.06] text-slate-200 hover:bg-white/[0.11]'
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 rounded-lg px-3 text-xs',
  md: 'h-10 gap-2 rounded-xl px-4 text-sm',
  lg: 'h-12 gap-2 rounded-xl px-5 text-sm',
  icon: 'h-9 w-9 rounded-lg'
};

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string): string {
  return cn(
    'inline-flex shrink-0 items-center justify-center whitespace-nowrap font-medium transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-950 disabled:pointer-events-none disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    className
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({ variant = 'primary', size = 'md', className, children, loading = false, disabled, type = 'button', ...props }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} disabled={disabled || loading} {...props}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('glass-card', className)} {...props}>
      {children}
    </div>
  );
}

type BadgeTone = 'emerald' | 'lime' | 'amber' | 'rose' | 'slate' | 'cyan' | 'violet' | 'blue';

const BADGE_TONES: Record<BadgeTone, string> = {
  emerald: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300',
  lime: 'border-lime-400/25 bg-lime-400/10 text-lime-300',
  amber: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
  rose: 'border-rose-400/25 bg-rose-400/10 text-rose-300',
  slate: 'border-white/10 bg-white/[0.05] text-slate-300',
  cyan: 'border-cyan-400/25 bg-cyan-400/10 text-cyan-300',
  violet: 'border-violet-400/25 bg-violet-400/10 text-violet-300',
  blue: 'border-blue-400/25 bg-blue-400/10 text-blue-300'
};

export function Badge({ tone = 'slate', className, children }: { tone?: BadgeTone; className?: string; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-5', BADGE_TONES[tone], className)}>
      {children}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('h-5 w-5 animate-spin text-emerald-400', className)} aria-hidden="true" />;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow ? <p className="eyebrow mb-2">{eyebrow}</p> : null}
        <h1 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h1>
        {description ? <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-400">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function ProgressBar({
  value,
  className,
  barClassName
}: {
  value: number;
  className?: string;
  barClassName?: string;
}) {
  const percent = clampPercent(value);
  return (
    <div
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]', className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <div
        className={cn('h-full rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-lime-300 transition-[width] duration-700 ease-out', barClassName)}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
  onDismiss,
  className
}: {
  message: string;
  onRetry?: () => void;
  onDismiss?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn('flex items-start gap-3 rounded-xl border border-rose-400/25 bg-rose-500/[0.08] px-4 py-3 text-sm text-rose-100', className)}
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
      <p className="min-w-0 flex-1 leading-relaxed">{message}</p>
      <div className="flex shrink-0 items-center gap-2">
        {onRetry ? (
          <button type="button" onClick={onRetry} className="rounded-md px-2 py-1 text-xs font-semibold text-rose-100 underline underline-offset-2 hover:text-white">
            Retry
          </button>
        ) : null}
        {onDismiss ? (
          <button type="button" onClick={onDismiss} aria-label="Dismiss error" className="rounded-md px-1.5 py-0.5 text-xs text-rose-200/80 hover:text-white">
            ✕
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function InfoBanner({ children, tone = 'emerald', className }: { children: ReactNode; tone?: 'emerald' | 'amber' | 'slate'; className?: string }) {
  const tones = {
    emerald: 'border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-100/90',
    amber: 'border-amber-400/20 bg-amber-400/[0.06] text-amber-100/90',
    slate: 'border-white/[0.08] bg-white/[0.03] text-slate-300'
  };
  return <div className={cn('rounded-xl border px-4 py-3 text-sm leading-relaxed', tones[tone], className)}>{children}</div>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-white/[0.05]', className)} aria-hidden="true" />;
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-8 text-center">
      <p className="text-sm font-semibold text-slate-200">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-400">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
