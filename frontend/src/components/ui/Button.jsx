import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-brand-orange text-white hover:bg-brand-orange-dark shadow-soft border border-transparent',
  secondary:
    'bg-brand-black text-white hover:bg-brand-text shadow-soft border border-transparent',
  outline:
    'bg-transparent text-brand-black border border-brand-black/20 hover:border-brand-orange hover:text-brand-orange',
  ghost:
    'bg-transparent text-brand-text hover:bg-brand-black/5 border border-transparent',
  danger:
    'bg-brand-error text-white hover:bg-red-700 border border-transparent',
};

const SIZES = {
  sm: 'px-3.5 py-2 text-xs rounded-xl',
  md: 'px-5 py-2.5 text-sm rounded-xl',
  lg: 'px-6 py-3.5 text-base rounded-2xl',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}
