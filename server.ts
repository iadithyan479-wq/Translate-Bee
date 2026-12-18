import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  ThinkingLevel,
  Type,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Standard server-side Gemini client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Gemini Live API (BidiGenerateContent) & /voices
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS (speechConfig / speechMetadata)
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ALLOWED_VOICES = new Set(['Kore', 'Puck', 'Zephyr', 'Charon', 'Fenrir', 'Leda', 'Orus', 'Aoede']);

interface CachedRates {
  base: string;
  rates: Record<string, number>;
  updatedAt: string;
  fetchedMs: number;
}

let ratesCache: CachedRates | null = null;
const RATES_TTL_MS = 60 * 60 * 1000;

function sanitizeLangCode(input: unknown, fallback = 'en'): string {
  if (typeof input !== 'string') return fallback;
  const cleaned = input.trim().slice(0, 16);
  return /^[a-zA-Z-]+$/.test(cleaned) ? cleaned : fallback;
}

function getGeminiErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

async function startServer() {
  const app = express();

  // Keep the API and hosted SPA from leaking implementation details or being
  // embedded by an unexpected origin. This is intentionally dependency-free so
  // the project remains easy to deploy on a small Node runtime.
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=(self)');
    next();
  });
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'translate-bee',
      environment: IS_PROD ? 'production' : 'development',
      timestamp: new Date().toISOString(),
    });
  });

  // ---------------------------------------------------------------------------
  // POST /api/translate — Fast bilingual text translation (gemini-4-hydrogen)
  // ---------------------------------------------------------------------------
  app.post('/api/translate', async (req, res) => {
    try {
      const { text, sourceLang, targetLang, sourceName, targetName } = req.body ?? {};
      if (typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'Text to translate is required.' });
      }
      const trimmed = text.trim().slice(0, 2000);
      const src = sanitizeLangCode(sourceLang, 'en');
      const tgt = sanitizeLangCode(targetLang, 'es');
      const srcLabel = typeof sourceName === 'string' ? sourceName.slice(0, 40) : src;
      const tgtLabel = typeof targetName === 'string' ? targetName.slice(0, 40) : tgt;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Translate the following spoken or typed travel message from ${srcLabel} (${src}) to ${tgtLabel} (${tgt}). Return natural, polite conversational phrasing suitable for real-world travel.\n\nMessage:\n${trimmed}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translatedText: {
                type: Type.STRING,
                description: 'Natural translation in the target language.',
              },
              phonetic: {
                type: Type.STRING,
                description:
                  'Optional concise Latin-script pronunciation guide if target uses non-Latin script, otherwise empty string.',
              },
            },
            required: ['translatedText', 'phonetic'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw) as { translatedText?: string; phonetic?: string };
      return res.json({
        translatedText: parsed.translatedText || trimmed,
        phonetic: parsed.phonetic || '',
      });
    } catch (err) {
      const message = getGeminiErrorMessage(err);
      console.error('Translation API error:', message);
      return res.status(502).json({ error: `Translation service error: ${message}` });
    }
  });

  // ---------------------------------------------------------------------------
  // POST /api/tts — High-clarity neural voice synthesis (gemini-3.8-flash-lite-tts)
  // ---------------------------------------------------------------------------
  app.post('/api/tts', async (req, res) => {
    try {
      const { text, voiceName, languageName } = req.body ?? {};
      if (typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'Text for speech synthesis is required.' });
      }
      const trimmed = text.trim().slice(0, 1200);
      const selectedVoice =
        typeof voiceName === 'string' && ALLOWED_VOICES.has(voiceName)
          ? voiceName
          : 'Kore';
      const langHint =
        typeof languageName === 'string' && languageName.trim()
          ? `Speak clearly and naturally in ${languageName.trim().slice(0, 40)} for a traveler`
          : 'Speak clearly and naturally for a traveler';

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: trimmed,
                speechMetadata: {
                  style: langHint,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      });

      const inlineAudio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = inlineAudio?.data;
      if (!base64Audio) {
        return res.status(502).json({ error: 'Voice synthesis returned empty audio.' });
      }
      return res.json({
        audioBase64: base64Audio,
        mimeType: inlineAudio?.mimeType || 'audio/L16;rate=24000',
      });
    } catch (err) {
      const message = getGeminiErrorMessage(err);
      console.error('TTS API error:', message);
      return res.status(502).json({ error: `Voice synthesis error: ${message}` });
    }
  });

  // ---------------------------------------------------------------------------
  // GET /api/rates — Live currency exchange rates with 1h cache
  // ---------------------------------------------------------------------------
  app.get('/api/rates', async (_req, res) => {
    try {
      const now = Date.now();
      if (ratesCache && now - ratesCache.fetchedMs < RATES_TTL_MS) {
        return res.json({
          base: ratesCache.base,
          rates: ratesCache.rates,
          updatedAt: ratesCache.updatedAt,
          source: 'live',
        });
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const upstream = await fetch('https://open.er-api.com/v6/latest/USD', {
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!upstream.ok) {
        throw new Error(`Upstream rates status ${upstream.status}`);
      }
      const data = (await upstream.json()) as {
        result?: string;
        rates?: Record<string, number>;
        time_last_update_utc?: string;
      };
      if (data.result !== 'success' || !data.rates) {
        throw new Error('Invalid exchange rate response');
      }

      ratesCache = {
        base: 'USD',
        rates: data.rates,
        updatedAt: data.time_last_update_utc || new Date().toISOString(),
        fetchedMs: now,
      };
      return res.json({
        base: ratesCache.base,
        rates: ratesCache.rates,
        updatedAt: ratesCache.updatedAt,
        source: 'live',
      });
    } catch (err) {
      const message = getGeminiErrorMessage(err);
      return res.status(503).json({
        error: `Live exchange rates unavailable: ${message}`,
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Vite middleware (dev) or static dist (production)
  // ---------------------------------------------------------------------------
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);

  // ---------------------------------------------------------------------------
  // WebSocket Bridge: /ws/live-translate -> gemini-4-live-translate (v1beta)
  // ---------------------------------------------------------------------------
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (request, socket, head) => {
    const reqUrl = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    if (reqUrl.pathname === '/ws/live-translate') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', (clientWs: WebSocket, request) => {
    const reqUrl = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    const targetLanguageCode = sanitizeLangCode(reqUrl.searchParams.get('targetLang'), 'es');
    const rawVoice = reqUrl.searchParams.get('voice') || 'mirror';
    const voiceName = rawVoice !== 'mirror' && ALLOWED_VOICES.has(rawVoice) ? rawVoice : null;

    let closed = false;
    type LiveSession = Awaited<ReturnType<typeof liveAi.live.connect>>;
    let sessionRef: LiveSession | null = null;
    const pendingAudioQueue: string[] = [];

    const safeSend = (payload: Record<string, unknown>) => {
      if (!closed && clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const sessionPromise = liveAi.live
      .connect({
        model: 'gemini-4-live-translate',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          translationConfig: {
            targetLanguageCode,
            echoTargetLanguage: false,
          },
          ...(voiceName
            ? {
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName },
                  },
                },
              }
            : {}),
        },
        callbacks: {
          onopen: () => {
            safeSend({ type: 'ready', targetLanguageCode });
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (!content) return;

            if (content.inputTranscription?.text) {
              safeSend({
                type: 'inputTranscript',
                text: content.inputTranscription.text,
              });
            }
            if (content.outputTranscription?.text) {
              safeSend({
                type: 'outputTranscript',
                text: content.outputTranscription.text,
              });
            }
            for (const part of content.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                safeSend({
                  type: 'audio',
                  data: part.inlineData.data,
                });
              }
            }
            if (content.interrupted) {
              safeSend({ type: 'interrupted' });
            }
            if (content.turnComplete) {
              safeSend({ type: 'turnComplete' });
            }
          },
          onerror: (err: unknown) => {
            const msg = err instanceof Error ? err.message : 'Live translation stream error';
            console.error('Gemini Live Translate error:', msg);
            safeSend({ type: 'error', message: msg });
          },
          onclose: (event: unknown) => {
            const reason =
              typeof event === 'object' && event !== null && 'reason' in event
                ? String((event as { reason?: string }).reason || '')
                : '';
            safeSend({ type: 'closed', reason });
          },
        },
      })
      .then((session) => {
        if (closed) {
          session.close();
          return null;
        }
        sessionRef = session;
        while (pendingAudioQueue.length > 0) {
          const chunk = pendingAudioQueue.shift();
          if (chunk) {
            session.sendRealtimeInput({
              audio: { data: chunk, mimeType: 'audio/pcm;rate=16000' },
            });
          }
        }
        return session;
      })
      .catch((err) => {
        const msg = getGeminiErrorMessage(err);
        console.error('Failed to connect to gemini-4-live-translate:', msg);
        safeSend({ type: 'error', message: `Could not connect live translator: ${msg}` });
        return null;
      });

    clientWs.on('message', (rawData) => {
      if (closed) return;
      try {
        const msg = JSON.parse(rawData.toString()) as {
          type?: string;
          audio?: string;
        };
        if (msg.type === 'audio' && typeof msg.audio === 'string') {
          if (sessionRef) {
            sessionRef.sendRealtimeInput({
              audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
            });
          } else if (pendingAudioQueue.length < 30) {
            pendingAudioQueue.push(msg.audio);
          }
        } else if (msg.type === 'stop') {
          closed = true;
          sessionPromise.then((s) => s?.close()).catch(() => {});
        }
      } catch {
        // Ignore malformed frame
      }
    });

    clientWs.on('close', () => {
      closed = true;
      sessionPromise.then((s) => s?.close()).catch(() => {});
    });

    clientWs.on('error', () => {
      closed = true;
      sessionPromise.then((s) => s?.close()).catch(() => {});
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Translate Bee server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
