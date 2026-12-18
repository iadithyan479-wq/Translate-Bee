import { getLanguageByCode } from '../data/languages';
import { apiUrl } from './api';
import { Capacitor } from '@capacitor/core';
import { QueueStrategy, TextToSpeech } from '@capacitor-community/text-to-speech';

/**
 * Downsamples Float32 audio buffer to 16kHz Int16 little-endian PCM and encodes to Base64.
 */
export function float32ToPcm16Base64(input: Float32Array, inputSampleRate: number): string {
  const targetRate = 16000;
  let samples: Float32Array;

  if (Math.abs(inputSampleRate - targetRate) < 100) {
    samples = input;
  } else {
    const ratio = inputSampleRate / targetRate;
    const newLength = Math.max(1, Math.round(input.length / ratio));
    samples = new Float32Array(newLength);
    for (let i = 0; i < newLength; i++) {
      const idx = Math.min(input.length - 1, Math.round(i * ratio));
      samples[i] = input[idx];
    }
  }

  const buffer = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Decodes raw 24kHz 16-bit little-endian PCM Base64 into a Float32Array.
 */
export function pcm24Base64ToFloat32(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const view = new DataView(bytes.buffer);
  const float32 = new Float32Array(new ArrayBuffer(sampleCount * 4));
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

/**
 * Gapless 24kHz PCM audio scheduler for Gemini Live Translate audio playback.
 */
export class Pcm24Player {
  private ctx: AudioContext | null = null;
  private nextStartTime = 0;
  private activeSources = new Set<AudioBufferSourceNode>();

  private ensureContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioContext({ sampleRate: 24000 });
      this.nextStartTime = 0;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  async resume(): Promise<void> {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') await ctx.resume();
  }

  enqueue(base64Pcm: string): void {
    const ctx = this.ensureContext();
    const samples = pcm24Base64ToFloat32(base64Pcm);
    if (samples.length === 0) return;

    const audioBuffer = ctx.createBuffer(1, samples.length, 24000);
    audioBuffer.copyToChannel(samples, 0);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    if (this.nextStartTime < now) {
      this.nextStartTime = now + 0.02;
    }

    source.start(this.nextStartTime);
    this.nextStartTime += audioBuffer.duration;
    this.activeSources.add(source);

    source.onended = () => {
      this.activeSources.delete(source);
    };
  }

  interrupt(): void {
    for (const src of this.activeSources) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped source
      }
    }
    this.activeSources.clear();
    if (this.ctx) {
      this.nextStartTime = this.ctx.currentTime;
    }
  }

  close(): void {
    this.interrupt();
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
    }
    this.ctx = null;
  }
}

let activeAudioElement: HTMLAudioElement | null = null;

function pcm16Base64ToWavDataUrl(base64: string, sampleRate = 24000): string {
  const binary = atob(base64);
  const pcm = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) pcm[i] = binary.charCodeAt(i);

  const wav = new ArrayBuffer(44 + pcm.length);
  const view = new DataView(wav);
  const writeAscii = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + pcm.length, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, pcm.length, true);
  new Uint8Array(wav, 44).set(pcm);

  let binaryWav = '';
  const bytes = new Uint8Array(wav);
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binaryWav += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return `data:audio/wav;base64,${btoa(binaryWav)}`;
}

export function stopActiveSpeech(): void {
  if (activeAudioElement) {
    activeAudioElement.pause();
    activeAudioElement = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  if (Capacitor.isNativePlatform()) {
    void TextToSpeech.stop().catch(() => undefined);
  }
}

/**
 * Speaks translated text using Gemini 3.8 Flash Lite TTS when online,
 * or browser Web Speech API when in Offline Mode / off-grid.
 */
export async function speakTranslatedText(options: {
  text: string;
  langCode: string;
  voicePreference: string;
  offlineMode: boolean;
}): Promise<'neural' | 'device'> {
  const { text, langCode, voicePreference, offlineMode } = options;
  if (!text.trim()) return 'device';

  stopActiveSpeech();
  const lang = getLanguageByCode(langCode);

  // Android's native TTS is more reliable than WebView speech/audio APIs and
  // sends audio through the normal device media output.
  if (Capacitor.isNativePlatform()) {
    try {
      await TextToSpeech.speak({
        text,
        lang: lang.bcp47,
        rate: 0.96,
        pitch: 1,
        volume: 1,
        queueStrategy: QueueStrategy.Flush,
      });
      return 'device';
    } catch {
      // Continue to the browser/WebView fallback below.
    }
  }

  const canUseOnline = !offlineMode && (typeof navigator === 'undefined' || navigator.onLine);
  if (canUseOnline) {
    try {
      const voiceName = voicePreference === 'mirror' ? 'Kore' : voicePreference;
      const res = await fetch(apiUrl('/api/tts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          voiceName,
          languageName: lang.name,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (data.audioBase64) {
          const mimeType = data.mimeType || 'audio/L16;rate=24000';
          const source = /^audio\/(?:l16|pcm)/i.test(mimeType)
            ? pcm16Base64ToWavDataUrl(data.audioBase64)
            : `data:${mimeType};base64,${data.audioBase64}`;
          const audio = new Audio(source);
          audio.preload = 'auto';
          activeAudioElement = audio;
          await audio.play();
          return 'neural';
        }
      }
    } catch {
      // Gracefully fall back to on-device Web Speech synthesis
    }
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang.bcp47;
    utterance.rate = 0.96;
    const voices = window.speechSynthesis.getVoices();
    const matched = voices.find((v) =>
      v.lang.toLowerCase().startsWith(lang.code.toLowerCase())
    );
    if (matched) utterance.voice = matched;
    window.speechSynthesis.speak(utterance);
  }
  return 'device';
}
