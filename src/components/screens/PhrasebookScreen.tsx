import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Maximize2,
  Search,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getLanguageByCode, OFFLINE_LANGUAGES } from '../../data/languages';
import { EMERGENCY_PHRASES, PHRASE_CATEGORIES } from '../../data/offlinePacks';
import { EmergencyPhrase, PhraseCategory } from '../../types';
import { speakTranslatedText } from '../../utils/audioEngine';
import { GlassButton } from '../glass/GlassButton';
import { GlassSheet } from '../glass/GlassSheet';

type FilterTab = 'all' | 'saved' | PhraseCategory;

export const PhrasebookScreen: React.FC = () => {
  const { preferences, toggleBookmark, effectiveOffline } = useApp();

  const defaultTarget = OFFLINE_LANGUAGES.some(
    (l) => l.code === preferences.defaultTargetLang
  )
    ? preferences.defaultTargetLang
    : 'ja';
  const defaultSource = OFFLINE_LANGUAGES.some(
    (l) => l.code === preferences.defaultSourceLang
  )
    ? preferences.defaultSourceLang
    : 'en';

  const [sourceLang, setSourceLang] = useState(defaultSource);
  const [targetLang, setTargetLang] = useState(defaultTarget);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [query, setQuery] = useState('');
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [fullscreenPhrase, setFullscreenPhrase] = useState<EmergencyPhrase | null>(null);

  const srcMeta = getLanguageByCode(sourceLang);
  const tgtMeta = getLanguageByCode(targetLang);

  const filteredPhrases = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EMERGENCY_PHRASES.filter((p) => {
      if (filter === 'saved' && !preferences.bookmarkedPhraseIds.includes(p.id)) {
        return false;
      }
      if (filter !== 'all' && filter !== 'saved' && p.category !== filter) {
        return false;
      }
      if (!q) return true;
      const src = p.translations[sourceLang]?.text.toLowerCase() || '';
      const tgt = p.translations[targetLang]?.text.toLowerCase() || '';
      const phonetic = p.translations[targetLang]?.phonetic?.toLowerCase() || '';
      return src.includes(q) || tgt.includes(q) || phonetic.includes(q);
    });
  }, [filter, query, sourceLang, targetLang, preferences.bookmarkedPhraseIds]);

  const handleSpeak = async (phrase: EmergencyPhrase) => {
    const tgt = phrase.translations[targetLang] || phrase.translations.en;
    setSpeakingId(phrase.id);
    try {
      await speakTranslatedText({
        text: tgt.text,
        langCode: targetLang,
        voicePreference: preferences.voicePreference,
        offlineMode: effectiveOffline,
      });
    } finally {
      window.setTimeout(() => setSpeakingId(null), 900);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Language Controls (Solid Surface) */}
      <section className="solid-card rounded-[28px] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Emergency Phrasebook
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Works 100% offline across 8 bundled travel languages with instant audio and large display cards.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:w-auto">
            <div>
              <label htmlFor="pb-src" className="block text-xs text-[var(--text-muted)] mb-1">
                Your Language
              </label>
              <select
                id="pb-src"
                value={sourceLang}
                onChange={(e) => setSourceLang(e.target.value)}
                className="w-full min-h-[48px] px-3.5 rounded-2xl solid-muted text-sm font-semibold text-[var(--text-primary)] border border-[var(--border-hairline)] cursor-pointer"
              >
                {OFFLINE_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pb-tgt" className="block text-xs text-[var(--text-muted)] mb-1">
                Show / Speak In
              </label>
              <select
                id="pb-tgt"
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="w-full min-h-[48px] px-3.5 rounded-2xl solid-muted text-sm font-semibold text-[var(--text-primary)] border border-[var(--border-hairline)] cursor-pointer"
              >
                {OFFLINE_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Search & Interactive Category Tabs */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search medical, transit, allergies, or ${tgtMeta.name} phrases...`}
              className="w-full min-h-[48px] pl-11 pr-4 rounded-full solid-muted text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-hairline)] focus:outline-2 focus:outline-[var(--accent-primary)]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {[
              { id: 'all' as FilterTab, label: 'All Phrases' },
              { id: 'saved' as FilterTab, label: `Pinned (${preferences.bookmarkedPhraseIds.length})` },
              ...PHRASE_CATEGORIES.map((c) => ({ id: c.id as FilterTab, label: c.label })),
            ].map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[44px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                      : 'solid-muted text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Phrase Cards Grid (Solid, High-Contrast Surfaces) */}
      {filteredPhrases.length === 0 ? (
        <div className="solid-card rounded-[28px] p-10 text-center space-y-2">
          <p className="text-base font-semibold text-[var(--text-primary)]">
            No matching phrases found
          </p>
          <p className="text-sm text-[var(--text-muted)]">
            Try clearing your search or switching categories.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPhrases.map((phrase) => {
            const src = phrase.translations[sourceLang] || phrase.translations.en;
            const tgt = phrase.translations[targetLang] || phrase.translations.en;
            const isBookmarked = preferences.bookmarkedPhraseIds.includes(phrase.id);
            const categoryLabel =
              PHRASE_CATEGORIES.find((c) => c.id === phrase.category)?.label || phrase.category;

            return (
              <article
                key={phrase.id}
                className="solid-card rounded-[26px] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[var(--text-secondary)]">
                        {categoryLabel}
                      </span>
                      {phrase.urgent && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-red-700 dark:text-red-400">
                            Urgent
                          </span>
                        </>
                      )}
                    </div>
                    <span>
                      {srcMeta.code.toUpperCase()} → {tgtMeta.code.toUpperCase()}
                    </span>
                  </div>

                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {src.text}
                  </p>
                  <p className="text-xl font-bold text-[var(--text-primary)] leading-snug">
                    {tgt.text}
                  </p>
                  {tgt.phonetic && (
                    <p className="text-xs text-[var(--text-muted)] italic">{tgt.phonetic}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                  <GlassButton
                    variant={speakingId === phrase.id ? 'solid-primary' : 'solid-muted'}
                    reduceMotion={preferences.reduceMotion}
                    onClick={() => void handleSpeak(phrase)}
                    className="px-4"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>{speakingId === phrase.id ? 'Speaking...' : 'Speak'}</span>
                  </GlassButton>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleBookmark(phrase.id)}
                      aria-label={isBookmarked ? 'Remove pin' : 'Pin phrase'}
                      className={`min-h-[48px] min-w-[48px] rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                        isBookmarked
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-text)]'
                          : 'solid-muted text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Bookmark
                        className="w-[18px] h-[18px]"
                        fill={isBookmarked ? 'currentColor' : 'none'}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => setFullscreenPhrase(phrase)}
                      aria-label="Show large card to local"
                      className="min-h-[48px] min-w-[48px] rounded-full solid-muted text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Maximize2 className="w-[18px] h-[18px]" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Large "Show to Local" Display Card Sheet */}
      <GlassSheet
        open={Boolean(fullscreenPhrase)}
        onClose={() => setFullscreenPhrase(null)}
        title={`Show to Local · ${tgtMeta.name}`}
        subtitle={
          fullscreenPhrase
            ? (fullscreenPhrase.translations[sourceLang] || fullscreenPhrase.translations.en).text
            : undefined
        }
        reduceMotion={preferences.reduceMotion}
        maxWidthClass="max-w-2xl"
      >
        {fullscreenPhrase && (
          <div className="space-y-6">
            <div className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-7 sm:p-10 text-center space-y-4">
              <p className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[var(--text-primary)] leading-tight">
                {(fullscreenPhrase.translations[targetLang] || fullscreenPhrase.translations.en).text}
              </p>
              {fullscreenPhrase.translations[targetLang]?.phonetic && (
                <p className="text-base text-[var(--text-secondary)] italic">
                  {fullscreenPhrase.translations[targetLang].phonetic}
                </p>
              )}
            </div>

            <div className="flex justify-center">
              <GlassButton
                variant="solid-primary"
                size="lg"
                reduceMotion={preferences.reduceMotion}
                onClick={() => void handleSpeak(fullscreenPhrase)}
                className="w-full sm:w-auto min-w-[220px]"
              >
                <Volume2 className="w-5 h-5" />
                <span>Speak Aloud in {tgtMeta.name}</span>
              </GlassButton>
            </div>
          </div>
        )}
      </GlassSheet>
    </div>
  );
};
