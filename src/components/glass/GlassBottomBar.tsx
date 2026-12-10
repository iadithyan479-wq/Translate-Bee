import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, Coins, History, Languages } from 'lucide-react';
import { AppTab } from '../../types';
import { GlassSurface } from './GlassSurface';

interface GlassBottomBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  compact: boolean;
  reduceMotion: boolean;
  historyCount?: number;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'interpret', label: 'Interpret', icon: Languages },
  { id: 'phrasebook', label: 'Phrases', icon: BookOpen },
  { id: 'currency', label: 'Currency', icon: Coins },
  { id: 'history', label: 'History', icon: History },
];

/**
 * Floating Liquid Glass bottom navigation capsule.
 * Smoothly shrinks into a compact icon bar on scroll down and expands on scroll up.
 * Active indicator uses solid high-contrast fill (never stacked glass-on-glass).
 */
export const GlassBottomBar: React.FC<GlassBottomBarProps> = ({
  activeTab,
  onSelectTab,
  compact,
  reduceMotion,
}) => {
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 px-3 w-full max-w-[440px] pointer-events-none flex justify-center">
      <motion.div
        animate={
          reduceMotion
            ? { scale: 1, y: 0 }
            : {
                scale: compact ? 0.9 : 1,
                y: compact ? 6 : 0,
              }
        }
        transition={
          reduceMotion
            ? { duration: 0.01 }
            : { type: 'spring', stiffness: 420, damping: 32 }
        }
        className="pointer-events-auto"
      >
        <GlassSurface
          shape="capsule"
          elevated
          className={compact ? 'p-1.5' : 'p-2'}
          role="navigation"
          aria-label="Primary navigation"
        >
          <div className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={item.label}
                  whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                  transition={
                    reduceMotion
                      ? { duration: 0.01 }
                      : { type: 'spring', stiffness: 520, damping: 28 }
                  }
                  className={[
                    'relative flex flex-col sm:flex-row items-center justify-center rounded-full select-none cursor-pointer',
                    'min-h-[48px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]',
                    compact ? 'min-w-[52px] px-3.5 gap-0' : 'min-w-[74px] sm:min-w-[92px] px-3.5 sm:px-4 gap-1 sm:gap-2',
                    isActive
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]/70',
                  ].join(' ')}
                >
                  <Icon className="w-[19px] h-[19px] shrink-0" />
                  {!compact && (
                    <span className="text-[11px] sm:text-xs font-semibold leading-none whitespace-nowrap">
                      {item.label}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
        </GlassSurface>
      </motion.div>
    </div>
  );
};
