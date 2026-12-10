import { LanguageOption } from '../types';

export const LANGUAGES: LanguageOption[] = [
  // 8 Bundled Offline Travel Language Packs
  { code: 'en', bcp47: 'en-US', name: 'English', nativeName: 'English', region: 'Global', offlinePack: true },
  { code: 'es', bcp47: 'es-ES', name: 'Spanish', nativeName: 'Español', region: 'Spain & Americas', offlinePack: true },
  { code: 'ja', bcp47: 'ja-JP', name: 'Japanese', nativeName: '日本語', region: 'Japan', offlinePack: true },
  { code: 'fr', bcp47: 'fr-FR', name: 'French', nativeName: 'Français', region: 'France & Francophone', offlinePack: true },
  { code: 'de', bcp47: 'de-DE', name: 'German', nativeName: 'Deutsch', region: 'DACH', offlinePack: true },
  { code: 'zh', bcp47: 'zh-CN', name: 'Mandarin', nativeName: '中文 (普通话)', region: 'China & Taiwan', offlinePack: true },
  { code: 'it', bcp47: 'it-IT', name: 'Italian', nativeName: 'Italiano', region: 'Italy', offlinePack: true },
  { code: 'pt', bcp47: 'pt-BR', name: 'Portuguese', nativeName: 'Português', region: 'Brazil & Portugal', offlinePack: true },

  // Additional Online Live-Translate Languages
  { code: 'ko', bcp47: 'ko-KR', name: 'Korean', nativeName: '한국어', region: 'South Korea', offlinePack: false },
  { code: 'ar', bcp47: 'ar-SA', name: 'Arabic', nativeName: 'العربية', region: 'Middle East & North Africa', offlinePack: false },
  { code: 'hi', bcp47: 'hi-IN', name: 'Hindi', nativeName: 'हिन्दी', region: 'India', offlinePack: false },
  { code: 'th', bcp47: 'th-TH', name: 'Thai', nativeName: 'ไทย', region: 'Thailand', offlinePack: false },
  { code: 'vi', bcp47: 'vi-VN', name: 'Vietnamese', nativeName: 'Tiếng Việt', region: 'Vietnam', offlinePack: false },
  { code: 'tr', bcp47: 'tr-TR', name: 'Turkish', nativeName: 'Türkçe', region: 'Türkiye', offlinePack: false },
  { code: 'nl', bcp47: 'nl-NL', name: 'Dutch', nativeName: 'Nederlands', region: 'Netherlands & Belgium', offlinePack: false },
  { code: 'pl', bcp47: 'pl-PL', name: 'Polish', nativeName: 'Polski', region: 'Poland', offlinePack: false },
  { code: 'sv', bcp47: 'sv-SE', name: 'Swedish', nativeName: 'Svenska', region: 'Sweden', offlinePack: false },
  { code: 'el', bcp47: 'el-GR', name: 'Greek', nativeName: 'Ελληνικά', region: 'Greece', offlinePack: false },
  { code: 'id', bcp47: 'id-ID', name: 'Indonesian', nativeName: 'Bahasa Indonesia', region: 'Indonesia', offlinePack: false },
  { code: 'he', bcp47: 'he-IL', name: 'Hebrew', nativeName: 'עברית', region: 'Israel', offlinePack: false },
];

export const OFFLINE_LANGUAGES = LANGUAGES.filter((lang) => lang.offlinePack);

export function getLanguageByCode(code: string): LanguageOption {
  return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
}

export const VOICE_PRESETS = [
  { id: 'mirror', label: 'Mirror Speaker Voice', detail: 'Preserves natural speaker tone during live translation' },
  { id: 'Kore', label: 'Kore', detail: 'Warm, clear neutral interpreter voice' },
  { id: 'Zephyr', label: 'Zephyr', detail: 'Calm, crisp conversational tone' },
  { id: 'Puck', label: 'Puck', detail: 'Bright, energetic everyday voice' },
  { id: 'Charon', label: 'Charon', detail: 'Deep, steady formal tone' },
  { id: 'Fenrir', label: 'Fenrir', detail: 'Articulate, projected outdoor clarity' },
] as const;
