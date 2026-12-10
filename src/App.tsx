import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Moon, SlidersHorizontal, Sun, WifiOff } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GlassBottomBar } from './components/glass/GlassBottomBar';
import { GlassSurface } from './components/glass/GlassSurface';
import { CurrencyScreen } from './components/screens/CurrencyScreen';
import { HistoryScreen } from './components/screens/HistoryScreen';
import { LiveInterpreterScreen } from './components/screens/LiveInterpreterScreen';
import { PhrasebookScreen } from './components/screens/PhrasebookScreen';
import { ExportSheet } from './components/sheets/ExportSheet';
import { SettingsSheet } from './components/sheets/SettingsSheet';
import { AppProvider, useApp } from './context/AppContext';
import { getLanguageByCode } from './data/languages';
import { AppTab, ConversationRecord, ConversationTurn } from './types';

function TranslateBeeShell() {
  const { preferences, updatePreferences, effectiveOffline, toastMessage, showToast } = useApp();

  const [activeTab, setActiveTab] = useState<AppTab>('interpret');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [compactBottomBar, setCompactBottomBar] = useState(false);
  const [activeTurns, setActiveTurns] = useState<ConversationTurn[]>([]);

  // Export sheet state (can export either active session or a history conversation)
  const [exportTarget, setExportTarget] = useState<{
    record: Pick<ConversationRecord, 'title' | 'sourceLang' | 'targetLang' | 'mode' | 'createdAt'>;
    turns: ConversationTurn[];
  } | null>(null);

  const lastScrollYRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  // Scroll-direction listener for GlassBottomBar shrink-on-scroll-down / expand-on-scroll-up
  useEffect(() => {
    if (preferences.reduceMotion) {
      setCompactBottomBar(false);
      return;
    }

    const onScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - lastScrollYRef.current;
        if (y < 36) {
          setCompactBottomBar(false);
        } else if (delta > 12) {
          setCompactBottomBar(true);
        } else if (delta < -10) {
          setCompactBottomBar(false);
        }
        lastScrollYRef.current = y;
        rafRef.current = null;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [preferences.reduceMotion]);

  const isDarkActive =
    preferences.colorMode === 'dark' ||
    (preferences.colorMode === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleQuickDarkMode = () => {
    updatePreferences({ colorMode: isDarkActive ? 'light' : 'dark' });
  };

  const handleOpenActiveExport = () => {
    const src = getLanguageByCode(preferences.defaultSourceLang);
    const tgt = getLanguageByCode(preferences.defaultTargetLang);
    setExportTarget({
      record: {
        title: `${src.name} ↔ ${tgt.name} Live Session`,
        sourceLang: src.code,
        targetLang: tgt.code,
        mode: effectiveOffline ? 'offline' : 'live',
        createdAt: activeTurns[0]?.timestamp || Date.now(),
      },
      turns: activeTurns,
    });
  };

  const handleResumeFromHistory = (
    record: ConversationRecord,
    turns: ConversationTurn[]
  ) => {
    updatePreferences({
      defaultSourceLang: record.sourceLang,
      defaultTargetLang: record.targetLang,
    });
    setActiveTurns(turns);
    setActiveTab('interpret');
    showToast('Loaded conversation into Live Interpreter');
  };

  const handleExportFromHistory = (
    record: ConversationRecord,
    turns: ConversationTurn[]
  ) => {
    setExportTarget({ record, turns });
  };

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Floating Liquid Glass Top Control Bar (3-zone layout, compact height) */}
      <header className="sticky top-3 z-30 px-4 sm:px-6 pt-3 pointer-events-none">
        <div className="max-w-6xl mx-auto pointer-events-auto">
          <GlassSurface
            shape="capsule"
            className="px-4 sm:px-5 py-1.5 flex items-center justify-between gap-6"
          >
            {/* Zone 1: Brand wordmark */}
            <button
              type="button"
              onClick={() => setActiveTab('interpret')}
              className="flex items-center gap-2.5 min-h-[48px] text-left cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] rounded-full pr-2"
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  d="M14 2L24.5 8V20L14 26L3.5 20V8L14 2Z"
                  fill="var(--accent-primary)"
                />
                <path
                  d="M9.5 11.5H18.5M9.5 16.5H15.5"
                  stroke="var(--accent-on-primary)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
              <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)]">
                Translate Bee
              </span>
            </button>

            {/* Zone 2: Clean single-line desktop navigation links */}
            <nav
              aria-label="Desktop navigation"
              className="hidden md:flex items-center gap-7 text-sm font-semibold"
            >
              {(
                [
                  { id: 'interpret', label: 'Interpret' },
                  { id: 'phrasebook', label: 'Phrasebook' },
                  { id: 'currency', label: 'Currency' },
                  { id: 'history', label: 'History' },
                ] as { id: AppTab; label: string }[]
              ).map((item) => {
                const isCurrent = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`min-h-[44px] whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                      isCurrent
                        ? 'text-[var(--text-primary)] border-[var(--accent-primary)]'
                        : 'text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: Quick Theme & Settings Controls (Solid buttons inside Glass top bar — no glass-on-glass) */}
            <div className="flex items-center gap-1.5 shrink-0">
              {effectiveOffline && (
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  aria-label="Offline Mode active"
                  title="Offline Mode active"
                  className="min-h-[48px] px-3 rounded-full bg-[var(--accent-soft)] text-[var(--accent-soft-text)] inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                >
                  <WifiOff className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline whitespace-nowrap">Offline</span>
                </button>
              )}

              <button
                type="button"
                onClick={toggleQuickDarkMode}
                aria-label={isDarkActive ? 'Switch to light mode' : 'Switch to dark mode'}
                className="min-h-[48px] min-w-[48px] rounded-full bg-[var(--bg-surface-muted)]/85 hover:bg-[var(--border-hairline)] text-[var(--text-primary)] inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                {isDarkActive ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Open settings and themes"
                className="min-h-[48px] px-4 rounded-full bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-on-primary)] inline-flex items-center gap-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Settings</span>
              </button>
            </div>
          </GlassSurface>
        </div>
      </header>

      {/* Main Solid Content Viewport */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-28">
        {activeTab === 'interpret' && (
          <LiveInterpreterScreen
            turns={activeTurns}
            setTurns={setActiveTurns}
            onOpenExport={handleOpenActiveExport}
          />
        )}
        {activeTab === 'phrasebook' && <PhrasebookScreen />}
        {activeTab === 'currency' && <CurrencyScreen />}
        {activeTab === 'history' && (
          <HistoryScreen
            onResumeConversation={handleResumeFromHistory}
            onExportConversation={handleExportFromHistory}
          />
        )}
      </main>

      {/* Floating Scroll-Adaptive Liquid Glass Bottom Bar */}
      <GlassBottomBar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: preferences.reduceMotion ? 'auto' : 'smooth' });
        }}
        compact={compactBottomBar}
        reduceMotion={preferences.reduceMotion}
      />

      {/* Morphing Liquid Glass Sheets */}
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      <ExportSheet
        open={Boolean(exportTarget)}
        onClose={() => setExportTarget(null)}
        record={exportTarget?.record || null}
        turns={exportTarget?.turns || []}
        reduceMotion={preferences.reduceMotion}
        onExported={(msg) => showToast(msg)}
      />

      {/* Transient Feedback Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={preferences.reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={preferences.reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={preferences.reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: preferences.reduceMotion ? 0.01 : 0.18 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full bg-[var(--text-primary)] text-[var(--bg-surface)] text-xs font-semibold shadow-lg whitespace-nowrap"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <TranslateBeeShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
