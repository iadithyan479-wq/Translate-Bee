import React from 'react';
import {
  Cloud,
  CloudOff,
  Eye,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  Sparkles,
  Sun,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { OFFLINE_LANGUAGES, VOICE_PRESETS } from '../../data/languages';
import { ColorMode, ThemePalette } from '../../types';
import { GlassButton } from '../glass/GlassButton';
import { GlassSheet } from '../glass/GlassSheet';

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
}

const PALETTES: { id: ThemePalette; label: string; swatch: string; darkSwatch: string }[] = [
  { id: 'honey', label: 'Honey Amber', swatch: '#b45309', darkSwatch: '#f59e0b' },
  { id: 'cobalt', label: 'Ocean Cobalt', swatch: '#1d4ed8', darkSwatch: '#60a5fa' },
  { id: 'sage', label: 'Botanical Sage', swatch: '#166534', darkSwatch: '#4ade80' },
  { id: 'graphite', label: 'Graphite Mono', swatch: '#18181b', darkSwatch: '#e4e4e7' },
];

const COLOR_MODES: { id: ColorMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

export const SettingsSheet: React.FC<SettingsSheetProps> = ({ open, onClose }) => {
  const {
    user,
    preferences,
    updatePreferences,
    signInWithGoogle,
    signOutUser,
    authError,
    clearAuthError,
  } = useApp();

  return (
    <GlassSheet
      open={open}
      onClose={onClose}
      title="Settings & Themes"
      subtitle="Appearance, offline packs, voice, accessibility, and cloud sync"
      reduceMotion={preferences.reduceMotion}
      maxWidthClass="max-w-xl"
    >
      {/* Cloud Sync Account */}
      <section className="rounded-[22px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[var(--accent-soft)] text-[var(--accent-soft-text)] flex items-center justify-center shrink-0">
              {user ? <Cloud className="w-5 h-5" /> : <CloudOff className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">
                {user ? user.displayName || 'Synced Traveler' : 'Cloud Synchronization'}
              </h3>
              <p className="text-xs text-[var(--text-muted)] truncate">
                {user
                  ? `${user.email} · Synced across your devices`
                  : 'Sign in with Google to sync history, bookmarks, and themes'}
              </p>
            </div>
          </div>

          {user ? (
            <GlassButton
              variant="solid-muted"
              reduceMotion={preferences.reduceMotion}
              onClick={() => void signOutUser()}
              className="px-4"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </GlassButton>
          ) : (
            <GlassButton
              variant="solid-primary"
              reduceMotion={preferences.reduceMotion}
              onClick={() => void signInWithGoogle()}
              className="px-4"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </GlassButton>
          )}
        </div>
        {authError && (
          <div className="text-xs text-red-600 dark:text-red-400 flex items-center justify-between gap-2 pt-1">
            <span>{authError}</span>
            <button
              type="button"
              onClick={clearAuthError}
              className="underline font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
      </section>

      {/* Appearance: Light / Dark / System */}
      <section className="space-y-2.5">
        <h3 className="text-xs font-bold text-[var(--text-secondary)]">Display Mode</h3>
        <div className="grid grid-cols-3 gap-2">
          {COLOR_MODES.map((m) => {
            const Icon = m.icon;
            const active = preferences.colorMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => updatePreferences({ colorMode: m.id })}
                className={`min-h-[48px] px-3 rounded-2xl flex items-center justify-center gap-2 text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-transparent'
                    : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-hairline)] hover:bg-[var(--bg-surface-muted)]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Customizable Color Themes */}
      <section className="space-y-2.5">
        <h3 className="text-xs font-bold text-[var(--text-secondary)]">Color Theme</h3>
        <div className="grid grid-cols-2 gap-2.5">
          {PALETTES.map((p) => {
            const active = preferences.themePalette === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => updatePreferences({ themePalette: p.id })}
                className={`min-h-[52px] px-3.5 rounded-2xl flex items-center gap-3 text-left border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-surface)] border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/30'
                    : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:bg-[var(--bg-surface-muted)]'
                }`}
              >
                <span
                  className="w-6 h-6 rounded-full shrink-0 border border-black/15"
                  style={{
                    background: `linear-gradient(135deg, ${p.swatch} 50%, ${p.darkSwatch} 50%)`,
                  }}
                />
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {p.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Accessibility: Reduce Transparency & Reduce Motion */}
      <section className="rounded-[22px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
        <div className="p-4 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Eye className="w-5 h-5 text-[var(--text-secondary)] mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Reduce transparency
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Replaces Liquid Glass blur with solid high-contrast surfaces
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.reduceTransparency}
            aria-label="Reduce transparency"
            onClick={() =>
              updatePreferences({ reduceTransparency: !preferences.reduceTransparency })
            }
            className={`min-h-[32px] w-14 rounded-full p-1 transition-colors cursor-pointer flex items-center shrink-0 ${
              preferences.reduceTransparency
                ? 'bg-[var(--accent-primary)] justify-end'
                : 'bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] justify-start'
            }`}
          >
            <span className="w-6 h-6 rounded-full bg-white shadow-xs block" />
          </button>
        </div>

        <div className="p-4 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-[var(--text-secondary)] mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">Reduce motion</p>
              <p className="text-xs text-[var(--text-muted)]">
                Disables spring physics, scroll bar shrink, and waveforms
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.reduceMotion}
            aria-label="Reduce motion"
            onClick={() => updatePreferences({ reduceMotion: !preferences.reduceMotion })}
            className={`min-h-[32px] w-14 rounded-full p-1 transition-colors cursor-pointer flex items-center shrink-0 ${
              preferences.reduceMotion
                ? 'bg-[var(--accent-primary)] justify-end'
                : 'bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] justify-start'
            }`}
          >
            <span className="w-6 h-6 rounded-full bg-white shadow-xs block" />
          </button>
        </div>
      </section>

      {/* Interpreter Voice */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-[var(--text-secondary)]" />
          <h3 className="text-xs font-bold text-[var(--text-secondary)]">Interpreter Voice</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {VOICE_PRESETS.map((voice) => {
            const active = preferences.voicePreference === voice.id;
            return (
              <button
                key={voice.id}
                type="button"
                onClick={() => updatePreferences({ voicePreference: voice.id })}
                className={`min-h-[52px] px-3.5 py-2.5 rounded-2xl text-left border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-soft-text)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                }`}
              >
                <div className="text-xs font-bold">{voice.label}</div>
                <div className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-snug">
                  {voice.detail}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Offline Mode & Bundled 8 Language Packs */}
      <section className="rounded-[22px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <WifiOff className="w-5 h-5 text-[var(--text-secondary)] mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Offline Travel Mode
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Force local packs & on-device voice synthesis in remote areas
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.offlineMode}
            aria-label="Offline Travel Mode"
            onClick={() => updatePreferences({ offlineMode: !preferences.offlineMode })}
            className={`min-h-[32px] w-14 rounded-full p-1 transition-colors cursor-pointer flex items-center shrink-0 ${
              preferences.offlineMode
                ? 'bg-[var(--accent-primary)] justify-end'
                : 'bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] justify-start'
            }`}
          >
            <span className="w-6 h-6 rounded-full bg-white shadow-xs block" />
          </button>
        </div>

        <div className="pt-2 border-t border-[var(--border-hairline)]">
          <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
            Bundled Offline Packs ({OFFLINE_LANGUAGES.length} Ready)
          </p>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            {OFFLINE_LANGUAGES.map((l) => `${l.name} (${l.nativeName})`).join(' · ')}
          </p>
        </div>
      </section>
    </GlassSheet>
  );
};
