# Translate Bee

Translate Bee is a calm, travel-first interpreter for real conversations. It combines live speech-to-speech translation, typed translation, offline travel phrase packs, currency conversion, phrasebook bookmarks, and optional cloud-synced conversation history.

## Product highlights

- **Live interpreter:** two-speaker microphone controls with streaming captions and neural audio.
- **Offline fallback:** bundled travel phrases and browser speech recognition for low-connectivity moments.
- **Typed translation:** a fast composer for when speaking is not practical.
- **Travel utilities:** emergency phrases, bookmarks, currency conversion, and exportable history.
- **Privacy-minded by default:** local preferences and history work without an account; cloud sync is opt-in through Google sign-in.
- **Accessible controls:** keyboard-visible focus states, reduced motion/transparency options, large touch targets, and high-contrast theme palettes.

## Stack

- React 19 + TypeScript
- Vite 8 + Tailwind CSS 4
- Express + WebSocket bridge for server-side Gemini APIs
- Firebase Authentication and Firestore for optional sync
- Motion and Lucide for restrained interaction polish

## Local development

```bash
npm install
cp .env.example .env
npm run dev
```

The development server runs at `http://localhost:3000` by default. Add `GEMINI_API_KEY` to `.env` to enable live translation, speech synthesis, and the live interpreter bridge. Firebase values are read from the existing project configuration files.

## Production validation

```bash
npm run lint
npm run build
NODE_ENV=production npm start
```

The server exposes `GET /api/health` for deployment health checks. The production server serves the built SPA and keeps the Gemini API key on the server.

## Project layout

```text
src/
  components/   Reusable UI, screens, and sheets
  context/      Preferences, auth, local history, and cloud sync
  data/         Supported languages, currencies, and offline phrase packs
  utils/        Audio, export, and browser helpers
server.ts       Express API, Gemini translation/TTS, rates, and WebSocket bridge
```

## Notes

Translate Bee is designed for travel assistance, not certified interpretation. Always verify critical medical, legal, or safety-sensitive translations with a qualified human.
