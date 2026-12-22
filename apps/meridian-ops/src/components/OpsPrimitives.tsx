import React, { useRef, useState } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { ShieldAlert } from 'lucide-react';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatLkr(n: number) {
  return `LKR ${Math.round(n || 0).toLocaleString('en-US')}`;
}

export function OpsCard({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-[18px] border border-[var(--border)] bg-[var(--surface)] shadow-synetica dark:shadow-fend transition-colors',
        className
      )}
      {...props}
    />
  );
}

export function OpsBadge({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'mint' | 'amber' | 'red' | 'blue';
  className?: string;
}) {
  const tones = {
    neutral: 'bg-[var(--surface-muted)] text-[var(--ink-muted)] border-[var(--border)]',
    mint: 'bg-[#76FB91]/25 text-[#085c1b] border-[#76FB91]/60 dark:bg-[#143338] dark:text-[#65FFDA] dark:border-[#1E454C]',
    amber: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-500/15 dark:text-[#D98A3C] dark:border-amber-500/30',
    red: 'bg-red-100 text-red-800 border-red-300 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30',
    blue: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
  };
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wide whitespace-nowrap', tones[tone], className)}>
      {children}
    </span>
  );
}

export function OpsButton({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'icon';
}) {
  const variants = {
    primary: 'bg-[var(--cta-bg)] text-[var(--cta-ink)] hover:opacity-90 font-semibold',
    outline: 'border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-muted)]',
    ghost: 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)]',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  };
  const sizes = {
    sm: 'h-8 px-3 text-xs rounded-full gap-1.5',
    md: 'h-9 px-4 text-xs rounded-full gap-2',
    icon: 'h-9 w-9 rounded-full p-0 justify-center',
  };
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D98A3C]',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

/**
 * Signature Louver/Fend Press-and-Hold Confirmation Button for high-stakes operations
 * (releasing island-wide marks, settling marker payroll, wiping sandbox).
 */
export function HoldToConfirmButton({
  label,
  onConfirm,
  disabled,
  durationMs = 1100,
  className,
}: {
  label: string;
  onConfirm: () => void | Promise<void>;
  disabled?: boolean;
  durationMs?: number;
  className?: string;
}) {
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  const stop = () => {
    if (timerRef.current) cancelAnimationFrame(timerRef.current);
    timerRef.current = null;
    setProgress(0);
  };

  const start = () => {
    if (disabled) return;
    startRef.current = performance.now();
    const tick = (now: number) => {
      const pct = Math.min(100, ((now - startRef.current) / durationMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        stop();
        onConfirm();
        return;
      }
      timerRef.current = requestAnimationFrame(tick);
    };
    timerRef.current = requestAnimationFrame(tick);
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      className={cn(
        'relative overflow-hidden inline-flex items-center gap-2 rounded-xl bg-[#53F2C4] px-4 h-10 text-xs font-bold text-[#071916] select-none transition active:scale-[0.98] disabled:opacity-40 cursor-pointer',
        className
      )}
    >
      <ShieldAlert className="h-3.5 w-3.5" />
      <span className="relative z-10">{progress > 0 ? `Keep holding... ${Math.round(progress)}%` : label}</span>
      <span
        className="absolute bottom-0 left-0 h-1 bg-[#071916] transition-none"
        style={{ width: `${progress}%` }}
      />
    </button>
  );
}

export function SyneticaTickBar({ percent, ticks = 34 }: { percent: number; ticks?: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const filled = Math.round((clamped / 100) * ticks);
  return (
    <div className="flex items-center gap-[2.5px] w-full">
      {Array.from({ length: ticks }).map((_, i) => (
        <span
          key={i}
          className={cn(
            'h-3 flex-1 rounded-[2px]',
            i < Math.round(filled * 0.72)
              ? 'bg-[#76FB91] dark:bg-[#53F2C4]'
              : i < filled
              ? 'bg-neutral-900 dark:bg-white'
              : 'bg-neutral-200 dark:bg-[#282F45]'
          )}
        />
      ))}
    </div>
  );
}

export function SyneticaArcGauge({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 46;
  const cx = 64;
  const cy = 58;
  const arcLen = Math.PI * r;
  const offset = arcLen - (clamped / 100) * arcLen;
  const angle = Math.PI - (clamped / 100) * Math.PI;
  const dx = cx + r * Math.cos(angle);
  const dy = cy - r * Math.sin(angle);
  return (
    <svg viewBox="0 0 128 70" className="w-28 h-16 overflow-visible">
      <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" className="stroke-neutral-200 dark:stroke-[#282F45]" strokeWidth="7" strokeLinecap="round" />
      <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" className="stroke-neutral-900 dark:stroke-white" strokeWidth="7" strokeLinecap="round" strokeDasharray={arcLen} strokeDashoffset={offset} />
      <circle cx={dx} cy={dy} r="5" fill="#76FB91" />
      <text x={cx} y={cy - 2} textAnchor="middle" className="fill-[var(--ink)] font-mono text-[15px] font-bold">{Math.round(clamped)}%</text>
    </svg>
  );
}

/**
 * Synetica needle-histogram chart with mint highlight bands.
 */
export function NeedleHistogram({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  return (
    <div className="relative h-36 w-full flex items-end gap-[5px] px-2 pt-4">
      <div className="pointer-events-none absolute inset-y-2 left-[14%] w-[18%] bg-[#76FB91]/18 dark:bg-[#53F2C4]/10 rounded" />
      <div className="pointer-events-none absolute inset-y-2 left-[52%] w-[16%] bg-[#76FB91]/18 dark:bg-[#53F2C4]/10 rounded" />
      {values.map((v, i) => (
        <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
          <div
            className="w-[3px] rounded-t-full bg-neutral-800 dark:bg-slate-200 transition-all duration-500"
            style={{ height: `${Math.max(8, (v / max) * 100)}%` }}
          />
        </div>
      ))}
    </div>
  );
}
