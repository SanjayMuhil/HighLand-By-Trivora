import React from 'react';

type ButtonVariant = 'primary' | 'secondary';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) {
  const sizeClass = size === 'sm' ? 'px-4 text-xs' : size === 'lg' ? 'px-6 text-base' : 'px-5 text-sm';
  const variantClass = variant === 'primary' ? 'btn-primary-yellow' : 'btn-secondary-outline';

  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full font-bold ${sizeClass} ${variantClass} ${className}`}
      {...props}
    >
      {loading ? 'Loading...' : children}
    </button>
  );
}
