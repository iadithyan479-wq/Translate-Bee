export type ColorMode = 'light' | 'dark' | 'system';
export type ThemePalette = 'honey' | 'cobalt' | 'sage' | 'graphite';
export type AppTab = 'interpret' | 'phrasebook' | 'currency' | 'history';
export type SpeakerRole = 'A' | 'B';
export type TurnMode = 'live' | 'offline' | 'text';
export type ExportFormat = 'txt' | 'md' | 'json';

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const SCHEMA_LIMITS = {
  ID_MAX: 128,
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  LANG_MAX: 16,
  LANG_REGEX: /^[a-zA-Z-]+$/,
  TITLE_MAX: 140,
  PREVIEW_MAX: 320,
  TURN_TEXT_MAX: 2000,
  VOICE_MAX: 64,
  VOICE_REGEX: /^[a-zA-Z0-9_-]+$/,
  MAX_BOOKMARKS: 50,
  MAX_TURNS: 500,
} as const;

export interface UserPreferences {
  colorMode: ColorMode;
  themePalette: ThemePalette;
  reduceTransparency: boolean;
  reduceMotion: boolean;
  voicePreference: string; // 'mirror' | preset voice name
  offlineMode: boolean;
  defaultSourceLang: string;
  defaultTargetLang: string;
  bookmarkedPhraseIds: string[];
}

export interface ConversationTurn {
  id: string;
  speaker: SpeakerRole;
  sourceLang: string;
  targetLang: string;
  sourceText: string;
  translatedText: string;
  phonetic?: string;
  mode: TurnMode;
  timestamp: number;
  orderIndex: number;
}

export interface ConversationRecord {
  id: string;
  title: string;
  sourceLang: string;
  targetLang: string;
  mode: 'live' | 'offline';
  turnCount: number;
  previewText: string;
  createdAt: number;
  updatedAt: number;
  syncStatus: 'synced' | 'local';
  turns?: ConversationTurn[];
}

export interface LanguageOption {
  code: string;
  bcp47: string;
  name: string;
  nativeName: string;
  region: string;
  offlinePack: boolean;
}

export type PhraseCategory =
  | 'medical'
  | 'safety'
  | 'transit'
  | 'dietary'
  | 'lodging'
  | 'basics';

export interface PhraseTranslation {
  text: string;
  phonetic?: string;
}

export interface EmergencyPhrase {
  id: string;
  category: PhraseCategory;
  urgent?: boolean;
  translations: Record<string, PhraseTranslation>;
}

export interface CurrencyMeta {
  code: string;
  symbol: string;
  name: string;
  region: string;
  usdRate: number;
}
