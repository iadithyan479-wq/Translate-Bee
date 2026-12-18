import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  ArrowLeftRight,
  BookmarkCheck,
  Check,
  Copy,
  Download,
  Mic,
  MicOff,
  Send,
  Trash2,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getLanguageByCode, LANGUAGES, OFFLINE_LANGUAGES } from '../../data/languages';
import { EMERGENCY_PHRASES, translateOffline } from '../../data/offlinePacks';
import { ConversationTurn, SpeakerRole } from '../../types';
import {
  float32ToPcm16Base64,
  Pcm24Player,
  speakTranslatedText,
  stopActiveSpeech,
} from '../../utils/audioEngine';
import { apiUrl, hasConfiguredOnlineApi } from '../../utils/api';
import { GlassButton } from '../glass/GlassButton';
import { GlassSurface } from '../glass/GlassSurface';

interface LiveInterpreterScreenProps {
  turns: ConversationTurn[];
  setTurns: React.Dispatch<React.SetStateAction<ConversationTurn[]>>;
  onOpenExport: () => void;
}

type LiveStatus = 'idle' | 'connecting' | 'listening' | 'offline-listening';

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const LiveInterpreterScreen: React.FC<LiveInterpreterScreenProps> = ({
  turns,
  setTurns,
  onOpenExport,
}) => {
  const {
    preferences,
    updatePreferences,
    effectiveOffline,
    saveConversation,
    showToast,
  } = useApp();

  const sourceLang = preferences.defaultSourceLang;
  const targetLang = preferences.defaultTargetLang;
  const srcMeta = getLanguageByCode(sourceLang);
  const tgtMeta = getLanguageByCode(targetLang);

  const [liveStatus, setLiveStatus] = useState<LiveStatus>('idle');
  const [activeSpeaker, setActiveSpeaker] = useState<SpeakerRole>('A');
  const [liveInputDraft, setLiveInputDraft] = useState('');
  const [liveOutputDraft, setLiveOutputDraft] = useState('');
  const [liveError, setLiveError] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState(0);

  const [typedText, setTypedText] = useState('');
  const [typingSpeaker, setTypingSpeaker] = useState<SpeakerRole>('A');
  const [isTranslatingText, setIsTranslatingText] = useState(false);
  const [speakingTurnId, setSpeakingTurnId] = useState<string | null>(null);
  const [copiedTurnId, setCopiedTurnId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [microphonePermission, setMicrophonePermission] = useState<PermissionState>('prompt');

  // Refs for real-time audio callbacks (prevents stale closures)
  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const playerRef = useRef<Pcm24Player | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const activeSpeakerRef = useRef<SpeakerRole>('A');
  const srcLangRef = useRef(sourceLang);
  const tgtLangRef = useRef(targetLang);
  const inputDraftRef = useRef('');
  const outputDraftRef = useRef('');
  const streamEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let permissionStatus: PermissionStatus | null = null;
    let cancelled = false;

    const loadMicrophonePermission = async () => {
      try {
        if (!navigator.permissions?.query) return;
        permissionStatus = await navigator.permissions.query({
          name: 'microphone' as PermissionName,
        });
        if (!cancelled) setMicrophonePermission(permissionStatus.state);
        permissionStatus.onchange = () => {
          if (!cancelled && permissionStatus) setMicrophonePermission(permissionStatus.state);
        };
      } catch {
        // Some Android WebViews do not expose microphone permission state.
      }
    };

    void loadMicrophonePermission();
    return () => {
      cancelled = true;
      if (permissionStatus) permissionStatus.onchange = null;
    };
  }, []);

  const requestMicrophonePermission = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setLiveError('This device does not provide microphone access. You can still use typed or offline translation.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setMicrophonePermission('granted');
      showToast('Microphone enabled. Speaker output is ready on this device.');
    } catch {
      setMicrophonePermission('denied');
      setLiveError('Microphone permission is required for live voice translation. Allow it in app settings or use Offline Mode.');
    }
  }, [showToast]);

  useEffect(() => {
    srcLangRef.current = sourceLang;
    tgtLangRef.current = targetLang;
  }, [sourceLang, targetLang]);

  useEffect(() => {
    if (turns.length > 0) {
      streamEndRef.current?.scrollIntoView({
        behavior: preferences.reduceMotion ? 'auto' : 'smooth',
        block: 'end',
      });
    }
  }, [turns.length, liveOutputDraft, preferences.reduceMotion]);

  const commitLiveTurn = useCallback(
    (rawIn: string, rawOut: string) => {
      const cleanIn = rawIn.trim();
      const cleanOut = rawOut.trim();
      if (!cleanIn && !cleanOut) return;

      const spk = activeSpeakerRef.current;
      const fromLang = spk === 'A' ? srcLangRef.current : tgtLangRef.current;
      const toLang = spk === 'A' ? tgtLangRef.current : srcLangRef.current;

      setTurns((prev) => [
        ...prev,
        {
          id: `turn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          speaker: spk,
          sourceLang: fromLang,
          targetLang: toLang,
          sourceText: cleanIn || '(Spoken audio)',
          translatedText: cleanOut || cleanIn,
          mode: 'live',
          timestamp: Date.now(),
          orderIndex: prev.length,
        },
      ]);

      inputDraftRef.current = '';
      outputDraftRef.current = '';
      setLiveInputDraft('');
      setLiveOutputDraft('');
    },
    [setTurns]
  );

  const stopLiveSession = useCallback(() => {
    if (inputDraftRef.current.trim() || outputDraftRef.current.trim()) {
      commitLiveTurn(inputDraftRef.current, outputDraftRef.current);
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close();
      inputCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'stop' }));
        }
        wsRef.current.close();
      } catch {
        // Ignore close error
      }
      wsRef.current = null;
    }
    if (playerRef.current) {
      playerRef.current.close();
      playerRef.current = null;
    }
    setMicLevel(0);
    setLiveStatus('idle');
  }, [commitLiveTurn]);

  useEffect(() => {
    return () => {
      stopLiveSession();
      stopActiveSpeech();
    };
  }, [stopLiveSession]);

  const translateAndAppendText = useCallback(
    async (text: string, speaker: SpeakerRole, autoSpeak = false) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      const fromCode = speaker === 'A' ? sourceLang : targetLang;
      const toCode = speaker === 'A' ? targetLang : sourceLang;
      const fromMeta = getLanguageByCode(fromCode);
      const toMeta = getLanguageByCode(toCode);

      setIsTranslatingText(true);
      setLiveError(null);

      try {
        if (effectiveOffline) {
          const result = translateOffline(cleaned, fromCode, toCode);
          const newTurn: ConversationTurn = {
            id: `turn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            speaker,
            sourceLang: fromCode,
            targetLang: toCode,
            sourceText: cleaned,
            translatedText: result.translatedText,
            phonetic: result.phonetic,
            mode: 'offline',
            timestamp: Date.now(),
            orderIndex: turns.length,
          };
          setTurns((prev) => [...prev, { ...newTurn, orderIndex: prev.length }]);
          if (autoSpeak && result.matched !== 'unavailable') {
            void speakTranslatedText({
              text: result.translatedText,
              langCode: toCode,
              voicePreference: preferences.voicePreference,
              offlineMode: true,
            });
          }
          return;
        }

        if (!hasConfiguredOnlineApi() && Capacitor.isNativePlatform()) {
          throw new Error('Online translation is not configured for this Android build. Use Offline Mode or rebuild with VITE_API_BASE_URL.');
        }

        const res = await fetch(apiUrl('/api/translate'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cleaned,
            sourceLang: fromCode,
            targetLang: toCode,
            sourceName: fromMeta.name,
            targetName: toMeta.name,
          }),
        });
        if (!res.ok) {
          const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errPayload.error || 'Translation request failed');
        }
        const data = (await res.json()) as { translatedText: string; phonetic?: string };
        setTurns((prev) => [
          ...prev,
          {
            id: `turn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            speaker,
            sourceLang: fromCode,
            targetLang: toCode,
            sourceText: cleaned,
            translatedText: data.translatedText,
            phonetic: data.phonetic || undefined,
            mode: 'text',
            timestamp: Date.now(),
            orderIndex: prev.length,
          },
        ]);
        if (autoSpeak) {
          void speakTranslatedText({
            text: data.translatedText,
            langCode: toCode,
            voicePreference: preferences.voicePreference,
            offlineMode: false,
          });
        }
      } catch (err) {
        if (!effectiveOffline) {
          const offlineResult = translateOffline(cleaned, fromCode, toCode);
          if (offlineResult.matched !== 'unavailable') {
            const fallbackTurn: ConversationTurn = {
              id: `turn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              speaker,
              sourceLang: fromCode,
              targetLang: toCode,
              sourceText: cleaned,
              translatedText: offlineResult.translatedText,
              phonetic: offlineResult.phonetic,
              mode: 'offline',
              timestamp: Date.now(),
              orderIndex: turns.length,
            };
            setTurns((prev) => [...prev, { ...fallbackTurn, orderIndex: prev.length }]);
            showToast('Online service unavailable — used Offline Mode');
            return;
          }
        }
        const msg = err instanceof Error ? err.message : 'Translation failed.';
        setLiveError(msg);
      } finally {
        setIsTranslatingText(false);
      }
    },
    [effectiveOffline, preferences.voicePreference, setTurns, sourceLang, targetLang, turns.length]
  );

  // Start offline browser SpeechRecognition dictation fallback
  const startOfflineSpeech = useCallback(
    (speaker: SpeakerRole) => {
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      };
      const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (!Ctor) {
        setLiveError(
          'On-device speech recognition is unavailable in this browser. Type below or tap any quick travel phrase to translate offline.'
        );
        return;
      }

      const fromCode = speaker === 'A' ? sourceLang : targetLang;
      const fromMeta = getLanguageByCode(fromCode);
      const recognition = new Ctor();
      recognition.lang = fromMeta.bcp47;
      recognition.interimResults = true;
      recognition.continuous = false;

      setActiveSpeaker(speaker);
      activeSpeakerRef.current = speaker;
      setLiveError(null);
      setLiveStatus('offline-listening');

      let finalTranscript = '';

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i];
          const text = item[0]?.transcript || '';
          if (item.isFinal) {
            finalTranscript += text + ' ';
          } else {
            interim += text;
          }
        }
        setLiveInputDraft((finalTranscript + interim).trim());
      };

      recognition.onerror = () => {
        setLiveError('Could not capture offline voice input. Please try typing or picking a phrase.');
        setLiveStatus('idle');
      };

      recognition.onend = () => {
        const captured = (finalTranscript || liveInputDraft).trim();
        setLiveInputDraft('');
        setLiveStatus('idle');
        recognitionRef.current = null;
        if (captured) {
          void translateAndAppendText(captured, speaker, true);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    },
    [liveInputDraft, sourceLang, targetLang, translateAndAppendText]
  );

  // Start real-time Gemini Live Speech-to-Speech Translation (gemini-4-live-translate)
  const startLiveSession = useCallback(
    async (speaker: SpeakerRole) => {
      if (liveStatus !== 'idle') {
        const wasSame = activeSpeakerRef.current === speaker;
        stopLiveSession();
        if (wasSame) return;
      }

      stopActiveSpeech();
      setLiveError(null);

      if (effectiveOffline) {
        startOfflineSpeech(speaker);
        return;
      }

      setActiveSpeaker(speaker);
      activeSpeakerRef.current = speaker;
      setLiveStatus('connecting');
      inputDraftRef.current = '';
      outputDraftRef.current = '';
      setLiveInputDraft('');
      setLiveOutputDraft('');

      const player = new Pcm24Player();
      playerRef.current = player;
      await player.resume();

      const targetCode = speaker === 'A' ? targetLang : sourceLang;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        streamRef.current = stream;

        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        if (!hasConfiguredOnlineApi() && Capacitor.isNativePlatform()) {
          throw new Error('Online live translation is not configured for this Android build. Use Offline Mode or rebuild with VITE_API_BASE_URL.');
        }
        const apiBase = new URL(apiUrl('/'), window.location.href);
        const wsProtocol = apiBase.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${wsProtocol}//${apiBase.host}${apiBase.pathname.replace(/\/$/, '')}/ws/live-translate?targetLang=${encodeURIComponent(
          targetCode
        )}&voice=${encodeURIComponent(preferences.voicePreference)}`;

        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          const inputCtx = new AudioCtx({ sampleRate: 16000 });
          inputCtxRef.current = inputCtx;

          const sourceNode = inputCtx.createMediaStreamSource(stream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          processorRef.current = processor;

          sourceNode.connect(processor);
          processor.connect(inputCtx.destination);

          processor.onaudioprocess = (event) => {
            if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
            const channel = event.inputBuffer.getChannelData(0);

            // Calculate lightweight RMS amplitude for level visual
            let sum = 0;
            for (let i = 0; i < channel.length; i += 8) {
              sum += channel[i] * channel[i];
            }
            const rms = Math.sqrt(sum / (channel.length / 8));
            setMicLevel(Math.min(1, rms * 5.5));

            const base64 = float32ToPcm16Base64(channel, inputCtx.sampleRate);
            wsRef.current.send(JSON.stringify({ type: 'audio', audio: base64 }));
          };
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data as string) as {
              type?: string;
              text?: string;
              data?: string;
              message?: string;
            };
            if (msg.type === 'ready') {
              setLiveStatus('listening');
            } else if (msg.type === 'inputTranscript' && msg.text) {
              inputDraftRef.current += msg.text;
              setLiveInputDraft(inputDraftRef.current);
            } else if (msg.type === 'outputTranscript' && msg.text) {
              outputDraftRef.current += msg.text;
              setLiveOutputDraft(outputDraftRef.current);
            } else if (msg.type === 'audio' && msg.data) {
              if (!Capacitor.isNativePlatform()) {
                playerRef.current?.enqueue(msg.data);
              }
            } else if (msg.type === 'interrupted') {
              playerRef.current?.interrupt();
            } else if (msg.type === 'turnComplete') {
              const spokenOutput = outputDraftRef.current.trim();
              if (Capacitor.isNativePlatform() && spokenOutput) {
                void speakTranslatedText({
                  text: spokenOutput,
                  langCode: activeSpeakerRef.current === 'A' ? tgtLangRef.current : srcLangRef.current,
                  voicePreference: preferences.voicePreference,
                  offlineMode: true,
                });
              }
              commitLiveTurn(inputDraftRef.current, outputDraftRef.current);
            } else if (msg.type === 'error') {
              setLiveError(msg.message || 'Live interpreter encountered a connection issue.');
              stopLiveSession();
            }
          } catch {
            // Ignore malformed socket frame
          }
        };

        ws.onerror = () => {
          setLiveError(
            'Could not reach live speech interpreter. Check connection or switch to Offline Mode.'
          );
          stopLiveSession();
        };

        ws.onclose = () => {
          if (wsRef.current === ws) {
            stopLiveSession();
          }
        };
      } catch (err) {
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Microphone access was denied. Enable microphone permissions or use typed translation below.'
            : 'Unable to access microphone. Check audio device permissions.';
        setLiveError(msg);
        stopLiveSession();
      }
    },
    [
      commitLiveTurn,
      effectiveOffline,
      liveStatus,
      preferences.voicePreference,
      sourceLang,
      startOfflineSpeech,
      stopLiveSession,
      targetLang,
    ]
  );

  const handleSwapLanguages = () => {
    if (liveStatus !== 'idle') stopLiveSession();
    updatePreferences({
      defaultSourceLang: targetLang,
      defaultTargetLang: sourceLang,
    });
  };

  const handleLanguageChange = (slot: 'source' | 'target', code: string) => {
    if (liveStatus !== 'idle') stopLiveSession();
    if (slot === 'source') {
      updatePreferences({ defaultSourceLang: code });
    } else {
      updatePreferences({ defaultTargetLang: code });
    }
  };

  const handleReplayTurn = async (turn: ConversationTurn) => {
    setSpeakingTurnId(turn.id);
    try {
      await speakTranslatedText({
        text: turn.translatedText,
        langCode: turn.targetLang,
        voicePreference: preferences.voicePreference,
        offlineMode: effectiveOffline,
      });
    } finally {
      window.setTimeout(() => setSpeakingTurnId(null), 900);
    }
  };

  const handleCopyTurn = async (turn: ConversationTurn) => {
    try {
      await navigator.clipboard.writeText(`${turn.sourceText}\n${turn.translatedText}`);
      setCopiedTurnId(turn.id);
      window.setTimeout(() => setCopiedTurnId(null), 1600);
    } catch {
      showToast('Copy unavailable in this browser');
    }
  };

  const handleSaveSession = async () => {
    if (turns.length === 0) return;
    setIsSaving(true);
    try {
      const firstSnippet = turns[0].sourceText.slice(0, 42);
      const title = `${srcMeta.name} ↔ ${tgtMeta.name} · ${firstSnippet}`;
      await saveConversation(
        title,
        sourceLang,
        targetLang,
        effectiveOffline ? 'offline' : 'live',
        turns
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleTypedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedText.trim() || isTranslatingText) return;
    const toSend = typedText;
    setTypedText('');
    void translateAndAppendText(toSend, typingSpeaker, false);
  };

  const availableLanguages = effectiveOffline ? OFFLINE_LANGUAGES : LANGUAGES;
  const quickStarters = EMERGENCY_PHRASES.slice(0, 5);

  const isListening = liveStatus !== 'idle';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
      {/* Main Column: Language Pair Selector + Unified Solid Caption Stream + Input */}
      <div className="space-y-5">
        {/* Language Pair Control Surface (Solid card — keeps floating glass strictly to top/bottom bars) */}
        <section className="solid-card rounded-[28px] p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="flex-1 min-w-0">
              <label
                htmlFor="speaker-a-lang"
                className="block text-xs font-medium text-[var(--text-muted)] mb-1.5"
              >
                Speaker A
              </label>
              <select
                id="speaker-a-lang"
                value={
                  availableLanguages.some((l) => l.code === sourceLang)
                    ? sourceLang
                    : availableLanguages[0].code
                }
                onChange={(e) => handleLanguageChange('source', e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-2xl solid-muted text-[var(--text-primary)] font-semibold text-sm border border-[var(--border-hairline)] focus:outline-2 focus:outline-[var(--accent-primary)] cursor-pointer"
              >
                {availableLanguages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.name} — {lang.nativeName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-center sm:pt-5">
              <GlassButton
                variant="solid-muted"
                size="icon"
                reduceMotion={preferences.reduceMotion}
                onClick={handleSwapLanguages}
                aria-label="Swap languages"
                title="Swap languages"
              >
                <ArrowLeftRight className="w-5 h-5" />
              </GlassButton>
            </div>

            <div className="flex-1 min-w-0">
              <label
                htmlFor="speaker-b-lang"
                className="block text-xs font-medium text-[var(--text-muted)] mb-1.5"
              >
                Speaker B
              </label>
              <select
                id="speaker-b-lang"
                value={
                  availableLanguages.some((l) => l.code === targetLang)
                    ? targetLang
                    : availableLanguages[1].code
                }
                onChange={(e) => handleLanguageChange('target', e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-2xl solid-muted text-[var(--text-primary)] font-semibold text-sm border border-[var(--border-hairline)] focus:outline-2 focus:outline-[var(--accent-primary)] cursor-pointer"
              >
                {availableLanguages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.name} — {lang.nativeName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Inline Mode & Session Controls */}
          <div className="mt-4 pt-3.5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <span>
                {effectiveOffline
                  ? 'Offline Mode · 8 Bundled Travel Packs'
                  : 'Live Speech-to-Speech · Gemini Neural Interpreter'}
              </span>
              {!effectiveOffline && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Voice:{' '}
                    {preferences.voicePreference === 'mirror'
                      ? 'Mirror Speaker'
                      : preferences.voicePreference}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              {turns.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleSaveSession}
                    disabled={isSaving}
                    className="min-h-[44px] px-3.5 rounded-full solid-muted hover:bg-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <BookmarkCheck className="w-4 h-4" />
                    <span>{isSaving ? 'Saving...' : 'Save'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenExport}
                    className="min-h-[44px] px-3.5 rounded-full solid-muted hover:bg-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTurns([])}
                    aria-label="Clear active transcript"
                    className="min-h-[44px] min-w-[44px] rounded-full solid-muted hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400 text-[var(--text-secondary)] inline-flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Error Recovery Notice */}
        {liveError && (
          <div
            role="alert"
            className="solid-card rounded-[24px] p-4 border-amber-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <p className="text-sm text-[var(--text-primary)]">{liveError}</p>
            <div className="flex items-center gap-2 shrink-0">
              {!effectiveOffline && (
                <button
                  type="button"
                  onClick={() => {
                    updatePreferences({ offlineMode: true });
                    setLiveError(null);
                  }}
                  className="min-h-[44px] px-4 rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold cursor-pointer"
                >
                  Use Offline Mode
                </button>
              )}
              <button
                type="button"
                onClick={() => setLiveError(null)}
                className="min-h-[44px] px-4 rounded-full solid-muted text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Unified Live Caption Stream (Solid, High-Contrast Surface) */}
        <section
          aria-label="Live conversation transcript"
          className="solid-card rounded-[28px] p-5 sm:p-6 min-h-[340px] flex flex-col justify-between gap-5"
        >
          {turns.length === 0 && !liveInputDraft && !liveOutputDraft ? (
            <div className="my-auto py-8 text-center max-w-md mx-auto space-y-3">
              <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
                Ready to interpret {srcMeta.name} and {tgtMeta.name}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Tap either speaker microphone below for real-time speech-to-speech translation with
                live captions, or type a message directly.
              </p>
              {effectiveOffline && (
                <p className="text-xs font-medium text-[var(--accent-soft-text)] bg-[var(--accent-soft)] rounded-2xl px-4 py-2.5 inline-flex items-center gap-2">
                  <WifiOff className="w-4 h-4 shrink-0" />
                  <span>Offline Mode active — using bundled 8-language travel packs and device speech.</span>
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {turns.map((turn) => {
                const fromLang = getLanguageByCode(turn.sourceLang);
                const toLang = getLanguageByCode(turn.targetLang);
                const isSpeakerB = turn.speaker === 'B';
                return (
                  <article
                    key={turn.id}
                    className={`rounded-[22px] p-4 sm:p-5 border transition-colors ${
                      isSpeakerB
                        ? 'bg-[var(--accent-secondary-soft)]/55 border-[var(--border-hairline)]'
                        : 'bg-[var(--bg-surface-muted)]/60 border-[var(--border-hairline)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                        <span className="font-semibold text-[var(--text-primary)]">
                          Speaker {turn.speaker}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {fromLang.name} → {toLang.name}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {turn.mode === 'offline'
                            ? 'Offline'
                            : turn.mode === 'live'
                              ? 'Live Voice'
                              : 'Text'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleReplayTurn(turn)}
                          aria-label={`Play ${toLang.name} translation`}
                          className={`min-h-[44px] min-w-[44px] rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                            speakingTurnId === turn.id
                              ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                              : 'hover:bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <Volume2 className="w-[18px] h-[18px]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyTurn(turn)}
                          aria-label="Copy translation"
                          className="min-h-[44px] min-w-[44px] rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                        >
                          {copiedTurnId === turn.id ? (
                            <Check className="w-[18px] h-[18px] text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Copy className="w-[18px] h-[18px]" />
                          )}
                        </button>
                      </div>
                    </div>

                    <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed">
                      {turn.sourceText}
                    </p>
                    <p className="mt-2 text-lg sm:text-[20px] font-semibold text-[var(--text-primary)] leading-snug">
                      {turn.translatedText}
                    </p>
                    {turn.phonetic && (
                      <p className="mt-1.5 text-xs text-[var(--text-muted)] italic">
                        {turn.phonetic}
                      </p>
                    )}
                  </article>
                );
              })}

              {/* Live In-Progress Streaming Caption Block */}
              {(liveStatus !== 'idle' || liveInputDraft || liveOutputDraft) && (
                <div
                  aria-live="polite"
                  className="rounded-[22px] p-5 bg-[var(--accent-soft)]/55 border border-[var(--accent-primary)]/40 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--accent-soft-text)]">
                    <span>
                      {liveStatus === 'connecting'
                        ? 'Connecting live speech interpreter...'
                        : liveStatus === 'offline-listening'
                          ? `Listening offline (${activeSpeaker === 'A' ? srcMeta.name : tgtMeta.name})...`
                          : `Live translating · Speaker ${activeSpeaker} (${
                              activeSpeaker === 'A'
                                ? `${srcMeta.name} → ${tgtMeta.name}`
                                : `${tgtMeta.name} → ${srcMeta.name}`
                            })`}
                    </span>
                    {!preferences.reduceMotion && liveStatus === 'listening' && (
                      <div className="flex items-end gap-1 h-4" aria-hidden="true">
                        {[0.55, 1, 0.75, 0.9, 0.45].map((mult, idx) => (
                          <span
                            key={idx}
                            className="w-1 rounded-full bg-[var(--accent-primary)] transition-transform duration-75"
                            style={{
                              height: `${Math.max(4, Math.round((0.25 + micLevel * 0.75) * mult * 16))}px`,
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-[var(--text-secondary)]">
                    {liveInputDraft || 'Speak naturally — captions appear here as you talk.'}
                  </p>
                  {liveOutputDraft && (
                    <p className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                      {liveOutputDraft}
                    </p>
                  )}
                </div>
              )}
              <div ref={streamEndRef} />
            </div>
          )}

          {/* Dual Floating Liquid Glass Microphone Dock */}
          <div className="pt-2">
            {microphonePermission !== 'granted' && (
              <div className="mb-3 rounded-2xl bg-[var(--accent-soft)]/70 border border-[var(--accent-primary)]/35 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[var(--text-secondary)]">
                  <p className="font-semibold text-[var(--text-primary)]">Microphone access</p>
                  <p className="mt-0.5">
                    Allow microphone access for live voice translation. Speaker playback uses your device audio and needs no separate Android permission.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void requestMicrophonePermission()}
                  className="min-h-[42px] px-4 rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold cursor-pointer shrink-0"
                >
                  {microphonePermission === 'denied' ? 'Try Microphone Again' : 'Enable Microphone'}
                </button>
              </div>
            )}
            <GlassSurface shape="card" className="p-3 sm:p-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <GlassButton
                  variant={
                    isListening && activeSpeaker === 'A' ? 'solid-danger' : 'solid-primary'
                  }
                  size="lg"
                  reduceMotion={preferences.reduceMotion}
                  onClick={() => startLiveSession('A')}
                  className="w-full justify-center"
                >
                  {isListening && activeSpeaker === 'A' ? (
                    <>
                      <MicOff className="w-5 h-5" />
                      <span>Stop {srcMeta.name}</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-5 h-5" />
                      <span>Speak {srcMeta.name}</span>
                    </>
                  )}
                </GlassButton>

                <GlassButton
                  variant={
                    isListening && activeSpeaker === 'B' ? 'solid-danger' : 'solid-secondary'
                  }
                  size="lg"
                  reduceMotion={preferences.reduceMotion}
                  onClick={() => startLiveSession('B')}
                  className="w-full justify-center"
                >
                  {isListening && activeSpeaker === 'B' ? (
                    <>
                      <MicOff className="w-5 h-5" />
                      <span>Stop {tgtMeta.name}</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-5 h-5" />
                      <span>Speak {tgtMeta.name}</span>
                    </>
                  )}
                </GlassButton>
              </div>
            </GlassSurface>
          </div>
        </section>

        {/* Voice-to-Text / Typed Translation Composer (Solid Surface) */}
        <form onSubmit={handleTypedSubmit} className="solid-card rounded-[28px] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="typed-translation-input"
              className="text-xs font-semibold text-[var(--text-secondary)]"
            >
              Type to translate
            </label>
            <div className="inline-flex items-center p-1 rounded-full solid-muted">
              <button
                type="button"
                onClick={() => setTypingSpeaker('A')}
                className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  typingSpeaker === 'A'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {srcMeta.name} → {tgtMeta.name}
              </button>
              <button
                type="button"
                onClick={() => setTypingSpeaker('B')}
                className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  typingSpeaker === 'B'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {tgtMeta.name} → {srcMeta.name}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <input
              id="typed-translation-input"
              type="text"
              value={typedText}
              onChange={(e) => setTypedText(e.target.value)}
              maxLength={2000}
              placeholder={`Enter ${typingSpeaker === 'A' ? srcMeta.name : tgtMeta.name} message...`}
              className="flex-1 min-h-[48px] px-4 rounded-full solid-muted text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-hairline)] focus:outline-2 focus:outline-[var(--accent-primary)]"
            />
            <GlassButton
              type="submit"
              variant="solid-primary"
              size="icon"
              disabled={!typedText.trim() || isTranslatingText}
              reduceMotion={preferences.reduceMotion}
              aria-label="Send translation"
            >
              <Send className="w-[18px] h-[18px]" />
            </GlassButton>
          </div>
        </form>
      </div>

      {/* Desktop Companion Rail (Solid Cards — Quick Starters & Offline Pack Info) */}
      <aside className="space-y-5">
        <div className="solid-card rounded-[28px] p-5 space-y-3.5">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              One-Tap Travel Starters
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Tap to insert and speak in {tgtMeta.name}
            </p>
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            {quickStarters.map((phrase) => {
              const fromEntry = phrase.translations[sourceLang] || phrase.translations.en;
              const toEntry = phrase.translations[targetLang];
              return (
                <button
                  key={phrase.id}
                  type="button"
                  onClick={() => {
                    if (toEntry) {
                      setTurns((prev) => [
                        ...prev,
                        {
                          id: `turn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                          speaker: 'A',
                          sourceLang,
                          targetLang,
                          sourceText: fromEntry.text,
                          translatedText: toEntry.text,
                          phonetic: toEntry.phonetic,
                          mode: effectiveOffline ? 'offline' : 'text',
                          timestamp: Date.now(),
                          orderIndex: prev.length,
                        },
                      ]);
                      void speakTranslatedText({
                        text: toEntry.text,
                        langCode: targetLang,
                        voicePreference: preferences.voicePreference,
                        offlineMode: effectiveOffline,
                      });
                    } else {
                      void translateAndAppendText(fromEntry.text, 'A', true);
                    }
                  }}
                  className="w-full text-left py-3 min-h-[48px] flex items-center justify-between gap-3 hover:opacity-80 transition-opacity cursor-pointer"
                >
                  <span className="text-sm font-medium text-[var(--text-primary)] leading-snug">
                    {fromEntry.text}
                  </span>
                  <Volume2 className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="solid-card rounded-[28px] p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">Remote Area Mode</h3>
            <button
              type="button"
              role="switch"
              aria-checked={preferences.offlineMode}
              onClick={() => {
                if (liveStatus !== 'idle') stopLiveSession();
                updatePreferences({ offlineMode: !preferences.offlineMode });
              }}
              className={`min-h-[32px] w-14 rounded-full p-1 transition-colors cursor-pointer flex items-center ${
                preferences.offlineMode
                  ? 'bg-[var(--accent-primary)] justify-end'
                  : 'bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] justify-start'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-white shadow-xs block" />
            </button>
          </div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            8 travel packs (EN, ES, JA, FR, DE, ZH, IT, PT) are stored on this device for zero-signal
            phrasebooks, offline lookup, currency math, and device voice synthesis.
          </p>
        </div>
      </aside>
    </div>
  );
};
