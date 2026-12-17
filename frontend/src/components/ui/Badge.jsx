const TONES = {
  orange: 'bg-brand-orange/15 text-brand-orange-dark border-brand-orange/25',
  black: 'bg-brand-black text-brand-cream border-brand-black',
  success: 'bg-brand-success/10 text-brand-success border-brand-success/25',
  error: 'bg-brand-error/10 text-brand-error border-brand-error/25',
  neutral: 'bg-brand-black/5 text-brand-text border-brand-black/10',
};

export function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
        TONES[tone] || TONES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function DietaryMark({ isVegetarian }) {
  return (
    <span
      title={isVegetarian ? 'Vegetarian' : 'Contains Meat'}
      aria-label={isVegetarian ? 'Vegetarian' : 'Non-Vegetarian'}
      className={`inline-flex items-center justify-center w-4 h-4 rounded-sm border-2 ${
        isVegetarian ? 'border-brand-success' : 'border-brand-error'
      }`}
    >
      <span
        className={`w-2 h-2 rounded-full ${
          isVegetarian ? 'bg-brand-success' : 'bg-brand-error'
        }`}
      />
    </span>
  );
}
