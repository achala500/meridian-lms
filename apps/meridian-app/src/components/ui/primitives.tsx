import React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'dark' | 'outline' | 'ghost' | 'mint' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  const variants: Record<string, string> = {
    primary: 'bg-[#2563EB] text-white hover:bg-[#1D4ED8] dark:bg-[#53F2C4] dark:text-[#071916] dark:hover:bg-[#65FFDA]',
    dark: 'bg-black text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200',
    mint: 'bg-[#76FB91] text-black hover:bg-[#5ef17e]',
    outline: 'border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-muted)]',
    ghost: 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)]',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  };
  const sizes: Record<string, string> = {
    sm: 'h-8 px-3 text-xs rounded-full gap-1.5',
    md: 'h-10 px-4 text-sm rounded-full gap-2',
    lg: 'h-12 px-6 text-sm rounded-full gap-2 font-semibold',
    icon: 'h-9 w-9 rounded-full p-0 justify-center',
  };
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#53F2C4]',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-card transition-colors',
        className
      )}
      {...props}
    />
  );
}

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'mint' | 'blue' | 'amber' | 'red' | 'emerald';
  className?: string;
}) {
  const tones = {
    neutral: 'bg-[var(--surface-muted)] text-[var(--ink-muted)] border-[var(--border)]',
    mint: 'bg-[#76FB91]/25 text-[#085c1b] border-[#76FB91]/60 dark:bg-[#53F2C4]/15 dark:text-[#65FFDA] dark:border-[#53F2C4]/30',
    blue: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
    amber: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    red: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  };
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap', tones[tone], className)}>
      {children}
    </span>
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none transition focus:border-[#2563EB] dark:focus:border-[#53F2C4] focus:bg-[var(--surface)]',
        className
      )}
      {...props}
    />
  );
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-sm text-[var(--ink)] outline-none transition focus:border-[#2563EB] dark:focus:border-[#53F2C4] focus:bg-[var(--surface)]',
        className
      )}
      {...props}
    />
  );
}

/**
 * Synetica-inspired hybrid tick-segmented progress bar (#76FB91 + ink + hatch ticks).
 */
export function TickProgressBar({ percent, totalTicks = 36 }: { percent: number; totalTicks?: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const filled = Math.round((clamped / 100) * totalTicks);
  return (
    <div className="flex items-center gap-[3px] w-full" role="progressbar" aria-valuenow={Math.round(clamped)} aria-valuemin={0} aria-valuemax={100}>
      {Array.from({ length: totalTicks }).map((_, i) => {
        const isPrimary = i < Math.round(filled * 0.72);
        const isDark = i >= Math.round(filled * 0.72) && i < filled;
        return (
          <span
            key={i}
            className={cn(
              'h-3 flex-1 rounded-[2px] transition-colors duration-300',
              isPrimary && 'bg-[#76FB91] dark:bg-[#53F2C4]',
              isDark && 'bg-neutral-900 dark:bg-white',
              !isPrimary && !isDark && 'bg-neutral-200 dark:bg-[#282F45]'
            )}
          />
        );
      })}
    </div>
  );
}

/**
 * Synetica-inspired semi-circular arc gauge with glowing mint endpoint dot.
 */
export function ArcGauge({ percent, label }: { percent: number; label?: string }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 48;
  const cx = 64;
  const cy = 62;
  const startAngle = Math.PI;
  const endAngle = Math.PI - (clamped / 100) * Math.PI;
  const arcLen = Math.PI * r;
  const offset = arcLen - (clamped / 100) * arcLen;
  const dotX = cx + r * Math.cos(endAngle);
  const dotY = cy - r * Math.sin(endAngle);

  return (
    <svg viewBox="0 0 128 74" className="w-32 h-20 overflow-visible" aria-label={label || `${clamped}%`}>
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        fill="none"
        className="stroke-neutral-200 dark:stroke-[#282F45]"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        fill="none"
        className="stroke-neutral-900 dark:stroke-white transition-all duration-700"
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={arcLen}
        strokeDashoffset={offset}
      />
      <circle cx={dotX} cy={dotY} r="5.5" fill="#76FB91" className="drop-shadow-[0_0_6px_rgba(118,251,145,0.9)]" />
      <text x={cx} y={cy - 4} textAnchor="middle" className="fill-[var(--ink)] font-mono text-[15px] font-bold">
        {Math.round(clamped)}%
      </text>
      {startAngle > 0 && label && (
        <text x={cx} y={cy + 10} textAnchor="middle" className="fill-[var(--ink-muted)] text-[8px]">
          {label}
        </text>
      )}
    </svg>
  );
}
