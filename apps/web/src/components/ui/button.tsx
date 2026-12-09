import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant =
  'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly loading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#760009] text-white border border-[#760009] hover:bg-[#991b1b] hover:border-[#991b1b] disabled:bg-slate-300 disabled:border-slate-300 disabled:text-slate-600',
  secondary:
    'bg-[#1d4ed8] text-white border border-[#1d4ed8] hover:bg-blue-800 hover:border-blue-800 disabled:bg-slate-300 disabled:border-slate-300 disabled:text-slate-600',
  outline:
    'bg-white text-[#1a1c1e] border border-[#cbd5e1] hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400',
  danger:
    'bg-red-700 text-white border border-red-700 hover:bg-red-800 hover:border-red-800 disabled:bg-slate-300 disabled:border-slate-300 disabled:text-slate-600',
  ghost:
    'bg-transparent text-[#1a1c1e] border border-transparent hover:bg-slate-100 disabled:text-slate-400',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[32px] px-3 py-1.5 text-xs',
  md: 'min-h-[40px] px-4 py-2 text-sm',
  lg: 'min-h-[44px] px-5 py-2.5 text-base',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-[4px] font-medium transition-colors cursor-pointer disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`.trim()}
      {...rest}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : null}
      {children}
    </button>
  );
}
