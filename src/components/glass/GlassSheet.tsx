import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { GlassSurface } from './GlassSurface';

interface GlassSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  reduceMotion: boolean;
  children: React.ReactNode;
  maxWidthClass?: string;
}

/**
 * Floating Liquid Glass bottom sheet (mobile) / modal dialog (desktop).
 * Interior controls must use solid surfaces (no glass-on-glass).
 */
export const GlassSheet: React.FC<GlassSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  reduceMotion,
  children,
  maxWidthClass = 'max-w-lg',
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          {/* Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/45"
          />

          {/* Morphing Sheet Surface */}
          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 40, scale: 0.96 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.97 }}
            transition={
              reduceMotion
                ? { duration: 0.01 }
                : { type: 'spring', stiffness: 420, damping: 34, mass: 0.85 }
            }
            className={`relative z-10 w-full ${maxWidthClass} max-h-[88dvh] flex flex-col`}
          >
            <GlassSurface shape="sheet" elevated className="flex flex-col max-h-[88dvh] overflow-hidden">
              {/* Mobile grab handle */}
              <div className="flex justify-center pt-3 pb-1 sm:hidden">
                <div className="w-10 h-1.5 rounded-full bg-[var(--border-hairline)]" />
              </div>

              {/* Header */}
              <div className="flex items-start justify-between gap-4 px-6 pt-4 pb-3 border-b border-[var(--border-hairline)]">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)] truncate">
                    {title}
                  </h2>
                  {subtitle && (
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close panel"
                  className="min-h-[48px] min-w-[48px] -mr-2 -mt-1.5 flex items-center justify-center rounded-full bg-[var(--bg-surface-muted)] hover:bg-[var(--border-hairline)] text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable content body */}
              <div className="overflow-y-auto px-6 py-5 pb-safe space-y-5">
                {children}
              </div>
            </GlassSurface>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
