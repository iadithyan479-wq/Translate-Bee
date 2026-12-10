import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  ConversationRecord,
  ConversationTurn,
  SCHEMA_LIMITS,
  UserPreferences,
} from '../types';

const LOCAL_PREFS_KEY = 'translate_bee_prefs_v1';
const LOCAL_HISTORY_KEY = 'translate_bee_history_v1';

const DEFAULT_PREFERENCES: UserPreferences = {
  colorMode: 'light',
  themePalette: 'honey',
  reduceTransparency: false,
  reduceMotion: false,
  voicePreference: 'mirror',
  offlineMode: false,
  defaultSourceLang: 'en',
  defaultTargetLang: 'ja',
  bookmarkedPhraseIds: ['med-doctor', 'safe-help', 'trn-station'],
};

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, SCHEMA_LIMITS.ID_MAX);
  return cleaned || `id_${Date.now()}`;
}

function sanitizeLang(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[^a-zA-Z-]/g, '').slice(0, SCHEMA_LIMITS.LANG_MAX);
  return SCHEMA_LIMITS.LANG_REGEX.test(cleaned) ? cleaned : fallback;
}

function sanitizePreferences(p: UserPreferences): UserPreferences {
  const validColor = ['light', 'dark', 'system'].includes(p.colorMode) ? p.colorMode : 'light';
  const validPalette = ['honey', 'cobalt', 'sage', 'graphite'].includes(p.themePalette)
    ? p.themePalette
    : 'honey';
  const validVoice = SCHEMA_LIMITS.VOICE_REGEX.test(p.voicePreference)
    ? p.voicePreference.slice(0, SCHEMA_LIMITS.VOICE_MAX)
    : 'mirror';
  const bookmarks = Array.isArray(p.bookmarkedPhraseIds)
    ? Array.from(
        new Set(
          p.bookmarkedPhraseIds
            .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
            .map((x) => x.trim().slice(0, 64))
        )
      ).slice(0, SCHEMA_LIMITS.MAX_BOOKMARKS)
    : [];

  return {
    colorMode: validColor,
    themePalette: validPalette,
    reduceTransparency: Boolean(p.reduceTransparency),
    reduceMotion: Boolean(p.reduceMotion),
    voicePreference: validVoice,
    offlineMode: Boolean(p.offlineMode),
    defaultSourceLang: sanitizeLang(p.defaultSourceLang, 'en'),
    defaultTargetLang: sanitizeLang(p.defaultTargetLang, 'ja'),
    bookmarkedPhraseIds: bookmarks,
  };
}

function loadLocalPrefs(): UserPreferences {
  try {
    const raw = localStorage.getItem(LOCAL_PREFS_KEY);
    if (!raw) {
      const osReduceMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      return { ...DEFAULT_PREFERENCES, reduceMotion: osReduceMotion };
    }
    return sanitizePreferences({ ...DEFAULT_PREFERENCES, ...JSON.parse(raw) });
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function loadLocalHistory(): ConversationRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  isOnline: boolean;
  effectiveOffline: boolean;
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  toggleBookmark: (phraseId: string) => void;
  conversations: ConversationRecord[];
  saveConversation: (
    title: string,
    sourceLang: string,
    targetLang: string,
    mode: 'live' | 'offline',
    turns: ConversationTurn[]
  ) => Promise<ConversationRecord>;
  loadConversationTurns: (conversationId: string) => Promise<ConversationTurn[]>;
  deleteConversation: (conversationId: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  syncPendingLocal: () => Promise<number>;
  authError: string | null;
  clearAuthError: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [preferences, setPreferences] = useState<UserPreferences>(loadLocalPrefs);
  const [localHistory, setLocalHistory] = useState<ConversationRecord[]>(loadLocalHistory);
  const [cloudHistory, setCloudHistory] = useState<ConversationRecord[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const prefsSyncTimerRef = useRef<number | null>(null);
  const hasEnsuredUserDocRef = useRef<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3200);
  }, []);

  // Track online/offline network transitions
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Apply color mode, theme palette, reduceTransparency, and reduceMotion to <html>
  useEffect(() => {
    const root = document.documentElement;
    const applyColorMode = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark =
        preferences.colorMode === 'dark' ||
        (preferences.colorMode === 'system' && prefersDark);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyColorMode();
    root.setAttribute('data-theme', preferences.themePalette);
    root.classList.toggle('reduce-transparency', preferences.reduceTransparency);
    root.classList.toggle('reduce-motion', preferences.reduceMotion);

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      if (preferences.colorMode === 'system') applyColorMode();
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [
    preferences.colorMode,
    preferences.themePalette,
    preferences.reduceTransparency,
    preferences.reduceMotion,
  ]);

  // Persist preferences locally immediately
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore storage quota errors
    }
  }, [preferences]);

  // Persist local history
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(localHistory));
    } catch {
      // Ignore storage quota errors
    }
  }, [localHistory]);

  // Firebase Auth subscription
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        hasEnsuredUserDocRef.current = null;
        setCloudHistory([]);
      }
    });
    return unsubscribe;
  }, []);

  const ensureUserDoc = useCallback(
    async (uid: string, prefs: UserPreferences) => {
      const path = `users/${uid}`;
      const ref = doc(db, 'users', uid);
      try {
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          const clean = sanitizePreferences(prefs);
          await setDoc(ref, {
            ownerId: uid,
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        hasEnsuredUserDocRef.current = uid;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    []
  );

  // Load user preferences & subscribe to cloud conversations when signed in
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;
    let cancelled = false;

    const loadOrInitPrefs = async () => {
      const path = `users/${uid}`;
      try {
        const ref = doc(db, 'users', uid);
        const snap = await getDoc(ref);
        if (cancelled) return;
        if (snap.exists()) {
          const data = snap.data() as Partial<UserPreferences>;
          setPreferences((prev) =>
            sanitizePreferences({
              ...prev,
              ...data,
            })
          );
          hasEnsuredUserDocRef.current = uid;
        } else {
          await ensureUserDoc(uid, preferences);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Could not load cloud preferences:', err);
        }
      }
    };

    void loadOrInitPrefs();

    const convPath = `users/${uid}/conversations`;
    const convQuery = query(
      collection(db, 'users', uid, 'conversations'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(30)
    );

    const unsubscribe = onSnapshot(
      convQuery,
      (snapshot) => {
        const items: ConversationRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          const createdMs =
            data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
          const updatedMs =
            data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : createdMs;
          return {
            id: d.id,
            title: String(data.title || 'Conversation'),
            sourceLang: String(data.sourceLang || 'en'),
            targetLang: String(data.targetLang || 'ja'),
            mode: data.mode === 'offline' ? 'offline' : 'live',
            turnCount: Number(data.turnCount || 0),
            previewText: String(data.previewText || ''),
            createdAt: createdMs,
            updatedAt: updatedMs,
            syncStatus: 'synced',
          };
        });
        setCloudHistory(items);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, convPath);
      }
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [authReady, user?.uid]);

  // Debounced cloud sync for preference updates
  const syncPrefsToCloud = useCallback(
    (nextPrefs: UserPreferences) => {
      if (!user || !isOnline || !user.emailVerified) return;
      if (prefsSyncTimerRef.current) window.clearTimeout(prefsSyncTimerRef.current);
      const uid = user.uid;
      prefsSyncTimerRef.current = window.setTimeout(async () => {
        const path = `users/${uid}`;
        const clean = sanitizePreferences(nextPrefs);
        try {
          if (hasEnsuredUserDocRef.current !== uid) {
            await ensureUserDoc(uid, clean);
          }
          await updateDoc(doc(db, 'users', uid), {
            ...clean,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.error('Preference cloud sync skipped:', err);
        }
      }, 1100);
    },
    [user, isOnline, ensureUserDoc]
  );

  const updatePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      setPreferences((prev) => {
        const next = sanitizePreferences({ ...prev, ...patch });
        syncPrefsToCloud(next);
        return next;
      });
    },
    [syncPrefsToCloud]
  );

  const toggleBookmark = useCallback(
    (phraseId: string) => {
      setPreferences((prev) => {
        const exists = prev.bookmarkedPhraseIds.includes(phraseId);
        const nextIds = exists
          ? prev.bookmarkedPhraseIds.filter((id) => id !== phraseId)
          : [phraseId, ...prev.bookmarkedPhraseIds].slice(0, SCHEMA_LIMITS.MAX_BOOKMARKS);
        const next = sanitizePreferences({ ...prev, bookmarkedPhraseIds: nextIds });
        syncPrefsToCloud(next);
        return next;
      });
    },
    [syncPrefsToCloud]
  );

  const uploadConversationToCloud = useCallback(
    async (uid: string, record: ConversationRecord, turns: ConversationTurn[]) => {
      const convId = sanitizeId(record.id);
      const path = `users/${uid}/conversations/${convId}`;
      try {
        const batch = writeBatch(db);
        const userRef = doc(db, 'users', uid);

        if (hasEnsuredUserDocRef.current !== uid) {
          const userSnap = await getDoc(userRef);
          if (!userSnap.exists()) {
            const cleanPrefs = sanitizePreferences(preferences);
            batch.set(userRef, {
              ownerId: uid,
              ...cleanPrefs,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          hasEnsuredUserDocRef.current = uid;
        }

        const boundedTurns = turns.slice(0, SCHEMA_LIMITS.MAX_TURNS);
        const convRef = doc(db, 'users', uid, 'conversations', convId);
        batch.set(convRef, {
          ownerId: uid,
          title: record.title.trim().slice(0, SCHEMA_LIMITS.TITLE_MAX) || 'Travel Conversation',
          sourceLang: sanitizeLang(record.sourceLang, 'en'),
          targetLang: sanitizeLang(record.targetLang, 'ja'),
          mode: record.mode === 'offline' ? 'offline' : 'live',
          turnCount: boundedTurns.length,
          previewText: record.previewText.slice(0, SCHEMA_LIMITS.PREVIEW_MAX),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        boundedTurns.forEach((turn, idx) => {
          const turnId = sanitizeId(turn.id || `turn_${idx}_${Date.now()}`);
          const turnRef = doc(db, 'users', uid, 'conversations', convId, 'turns', turnId);
          batch.set(turnRef, {
            ownerId: uid,
            conversationId: convId,
            speaker: turn.speaker === 'B' ? 'B' : 'A',
            sourceLang: sanitizeLang(turn.sourceLang, record.sourceLang),
            targetLang: sanitizeLang(turn.targetLang, record.targetLang),
            sourceText: turn.sourceText.trim().slice(0, SCHEMA_LIMITS.TURN_TEXT_MAX) || '—',
            translatedText:
              turn.translatedText.trim().slice(0, SCHEMA_LIMITS.TURN_TEXT_MAX) || '—',
            mode: turn.mode === 'offline' || turn.mode === 'text' ? turn.mode : 'live',
            orderIndex: idx,
            createdAt: serverTimestamp(),
          });
        });

        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [preferences]
  );

  const saveConversation = useCallback(
    async (
      title: string,
      sourceLang: string,
      targetLang: string,
      mode: 'live' | 'offline',
      turns: ConversationTurn[]
    ): Promise<ConversationRecord> => {
      const now = Date.now();
      const id = sanitizeId(`conv_${now}_${Math.random().toString(36).slice(2, 7)}`);
      const lastTurn = turns[turns.length - 1];
      const preview = lastTurn
        ? `${lastTurn.sourceText} → ${lastTurn.translatedText}`.slice(0, SCHEMA_LIMITS.PREVIEW_MAX)
        : '';

      const record: ConversationRecord = {
        id,
        title: title.trim().slice(0, SCHEMA_LIMITS.TITLE_MAX) || 'Travel Conversation',
        sourceLang,
        targetLang,
        mode,
        turnCount: turns.length,
        previewText: preview,
        createdAt: now,
        updatedAt: now,
        syncStatus: 'local',
        turns,
      };

      if (user && isOnline && !preferences.offlineMode && user.emailVerified) {
        try {
          await uploadConversationToCloud(user.uid, record, turns);
          const syncedRecord: ConversationRecord = { ...record, syncStatus: 'synced' };
          setLocalHistory((prev) => [syncedRecord, ...prev.filter((c) => c.id !== id)].slice(0, 40));
          showToast('Saved and synced to cloud');
          return syncedRecord;
        } catch {
          // Keep locally queued if cloud fails
        }
      }

      setLocalHistory((prev) => [record, ...prev].slice(0, 40));
      showToast(user ? 'Saved locally (will sync when online)' : 'Saved to device history');
      return record;
    },
    [user, isOnline, preferences.offlineMode, uploadConversationToCloud, showToast]
  );

  const loadConversationTurns = useCallback(
    async (conversationId: string): Promise<ConversationTurn[]> => {
      const localMatch = localHistory.find((c) => c.id === conversationId);
      if (localMatch?.turns && localMatch.turns.length > 0) {
        return localMatch.turns;
      }

      if (!user) return [];
      const uid = user.uid;
      const path = `users/${uid}/conversations/${conversationId}/turns`;
      try {
        const q = query(
          collection(db, 'users', uid, 'conversations', conversationId, 'turns'),
          where('ownerId', '==', uid),
          orderBy('orderIndex', 'asc'),
          limit(100)
        );
        const snap = await getDocs(q);
        return snap.docs.map((d, idx) => {
          const data = d.data();
          const ts =
            data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
          return {
            id: d.id,
            speaker: data.speaker === 'B' ? 'B' : 'A',
            sourceLang: String(data.sourceLang || 'en'),
            targetLang: String(data.targetLang || 'ja'),
            sourceText: String(data.sourceText || ''),
            translatedText: String(data.translatedText || ''),
            mode:
              data.mode === 'offline' || data.mode === 'text' ? data.mode : 'live',
            timestamp: ts,
            orderIndex: typeof data.orderIndex === 'number' ? data.orderIndex : idx,
          };
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    },
    [localHistory, user]
  );

  const deleteConversation = useCallback(
    async (conversationId: string) => {
      setLocalHistory((prev) => prev.filter((c) => c.id !== conversationId));

      if (user && isOnline && user.emailVerified) {
        const uid = user.uid;
        const path = `users/${uid}/conversations/${conversationId}`;
        try {
          // Delete child turns first
          const turnsQuery = query(
            collection(db, 'users', uid, 'conversations', conversationId, 'turns'),
            where('ownerId', '==', uid),
            limit(200)
          );
          const turnsSnap = await getDocs(turnsQuery);
          const batch = writeBatch(db);
          turnsSnap.docs.forEach((d) => batch.delete(d.ref));
          batch.delete(doc(db, 'users', uid, 'conversations', conversationId));
          await batch.commit();
        } catch (err) {
          // Fallback delete single doc if turns empty or already removed
          try {
            await deleteDoc(doc(db, 'users', uid, 'conversations', conversationId));
          } catch {
            handleFirestoreError(err, OperationType.DELETE, path);
          }
        }
      }
      showToast('Conversation removed');
    },
    [user, isOnline, showToast]
  );

  const syncPendingLocal = useCallback(async (): Promise<number> => {
    if (!user || !isOnline || !user.emailVerified) return 0;
    const pending = localHistory.filter((c) => c.syncStatus === 'local' && c.turns?.length);
    if (pending.length === 0) return 0;

    let syncedCount = 0;
    for (const item of pending) {
      try {
        await uploadConversationToCloud(user.uid, item, item.turns || []);
        syncedCount++;
      } catch {
        // Stop on first failure
        break;
      }
    }
    if (syncedCount > 0) {
      const syncedIds = new Set(pending.slice(0, syncedCount).map((c) => c.id));
      setLocalHistory((prev) =>
        prev.map((c) => (syncedIds.has(c.id) ? { ...c, syncStatus: 'synced' } : c))
      );
      showToast(`Synced ${syncedCount} offline conversation${syncedCount > 1 ? 's' : ''}`);
    }
    return syncedCount;
  }, [user, isOnline, localHistory, uploadConversationToCloud, showToast]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in — cloud sync enabled');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in could not be completed.';
      setAuthError(msg);
    }
  }, [showToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    showToast('Signed out — local mode active');
  }, [showToast]);

  // Merge cloud + local records cleanly without duplicates
  const conversations = useMemo(() => {
    const byId = new Map<string, ConversationRecord>();
    for (const c of cloudHistory) {
      byId.set(c.id, c);
    }
    for (const c of localHistory) {
      const existing = byId.get(c.id);
      if (!existing) {
        byId.set(c.id, c);
      } else if (c.turns && !existing.turns) {
        byId.set(c.id, { ...existing, turns: c.turns });
      }
    }
    return Array.from(byId.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  }, [cloudHistory, localHistory]);

  const effectiveOffline = preferences.offlineMode || !isOnline;

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      authReady,
      isOnline,
      effectiveOffline,
      preferences,
      updatePreferences,
      toggleBookmark,
      conversations,
      saveConversation,
      loadConversationTurns,
      deleteConversation,
      signInWithGoogle,
      signOutUser,
      syncPendingLocal,
      authError,
      clearAuthError: () => setAuthError(null),
      toastMessage,
      showToast,
    }),
    [
      user,
      authReady,
      isOnline,
      effectiveOffline,
      preferences,
      updatePreferences,
      toggleBookmark,
      conversations,
      saveConversation,
      loadConversationTurns,
      deleteConversation,
      signInWithGoogle,
      signOutUser,
      syncPendingLocal,
      authError,
      toastMessage,
      showToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
