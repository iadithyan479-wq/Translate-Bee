import React from 'react';
import { motion, HTMLMotionProps } from 'motion/react';

export interface GlassButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: 'glass' | 'solid-primary' | 'solid-secondary' | 'solid-muted' | 'solid-danger';
  size?: 'md' | 'lg' | 'icon';
  reduceMotion?: boolean;
  children: React.ReactNode;
}

/**
 * Tactile spring-animated button enforcing >= 48px touch targets.
 * - Use variant="glass" ONLY when floating directly over solid content (never inside GlassSheet/GlassBottomBar).
 * - Use solid variants inside glass containers to obey the "never stack glass on glass" rule.
 */
export const GlassButton: React.FC<GlassButtonProps> = ({
  variant = 'glass',
  size = 'md',
  reduceMotion = false,
  className = '',
  disabled,
  children,
  ...rest
}) => {
  const sizeClass =
    size === 'icon'
      ? 'min-h-[48px] min-w-[48px] p-0 rounded-full'
      : size === 'lg'
        ? 'min-h-[52px] px-6 py-3 rounded-full text-sm font-semibold'
        : 'min-h-[48px] px-5 py-2.5 rounded-full text-sm font-semibold';

  let variantClass = '';
  if (variant === 'glass') {
    variantClass =
      'liquid-glass liquid-glass-interactive text-[var(--text-primary)]';
  } else if (variant === 'solid-primary') {
    variantClass =
      'bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-on-primary)] shadow-sm';
  } else if (variant === 'solid-secondary') {
    variantClass =
      'bg-[var(--accent-secondary)] hover:opacity-92 text-white shadow-sm';
  } else if (variant === 'solid-danger') {
    variantClass =
      'bg-red-600 hover:bg-red-700 text-white shadow-sm';
  } else {
    variantClass =
      'bg-[var(--bg-surface-muted)] hover:bg-[var(--border-hairline)] text-[var(--text-primary)]';
  }

  return (
    <motion.button
      type="button"
      disabled={disabled}
      whileTap={reduceMotion || disabled ? undefined : { scale: 0.95 }}
      whileHover={reduceMotion || disabled ? undefined : { scale: 1.015 }}
      transition={
        reduceMotion
          ? { duration: 0.01 }
          : { type: 'spring', stiffness: 520, damping: 28, mass: 0.8 }
      }
      className={[
        'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 select-none cursor-pointer',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]',
        'disabled:opacity-50 disabled:cursor-not-allowed transition-colors',
        sizeClass,
        variantClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </motion.button>
  );
};
