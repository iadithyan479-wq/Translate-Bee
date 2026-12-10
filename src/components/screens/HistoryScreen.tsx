import React, { useMemo, useState } from 'react';
import {
  Cloud,
  CloudUpload,
  Download,
  ExternalLink,
  HardDrive,
  LogIn,
  Search,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getLanguageByCode } from '../../data/languages';
import { ConversationRecord, ConversationTurn } from '../../types';
import { speakTranslatedText } from '../../utils/audioEngine';
import { GlassButton } from '../glass/GlassButton';

interface HistoryScreenProps {
  onResumeConversation: (record: ConversationRecord, turns: ConversationTurn[]) => void;
  onExportConversation: (record: ConversationRecord, turns: ConversationTurn[]) => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  onResumeConversation,
  onExportConversation,
}) => {
  const {
    user,
    isOnline,
    effectiveOffline,
    preferences,
    conversations,
    loadConversationTurns,
    deleteConversation,
    signInWithGoogle,
    syncPendingLocal,
  } = useApp();

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedTurns, setSelectedTurns] = useState<ConversationTurn[]>([]);
  const [loadingTurns, setLoadingTurns] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const pendingLocalCount = useMemo(
    () => conversations.filter((c) => c.syncStatus === 'local').length,
    [conversations]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => {
      const src = getLanguageByCode(c.sourceLang).name.toLowerCase();
      const tgt = getLanguageByCode(c.targetLang).name.toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.previewText.toLowerCase().includes(q) ||
        src.includes(q) ||
        tgt.includes(q)
      );
    });
  }, [conversations, search]);

  const selectedRecord = useMemo(
    () => conversations.find((c) => c.id === selectedId) || null,
    [conversations, selectedId]
  );

  const handleSelectRecord = async (record: ConversationRecord) => {
    setSelectedId(record.id);
    setLoadingTurns(true);
    try {
      const loaded = await loadConversationTurns(record.id);
      setSelectedTurns(loaded);
    } finally {
      setLoadingTurns(false);
    }
  };

  const handleSyncNow = async () => {
    setIsSyncing(true);
    try {
      await syncPendingLocal();
    } finally {
      setIsSyncing(false);
    }
  };

  const formatDate = (ms: number) =>
    new Date(ms).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="space-y-6">
      {/* Cloud Sync Banner & Search */}
      <section className="solid-card rounded-[28px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Conversation History
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5">
              {user
                ? 'Synced across your signed-in devices via Cloud Firestore.'
                : 'Stored locally on this device. Sign in with Google to synchronize across devices.'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!user ? (
              <GlassButton
                variant="solid-primary"
                reduceMotion={preferences.reduceMotion}
                onClick={() => void signInWithGoogle()}
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In to Sync</span>
              </GlassButton>
            ) : pendingLocalCount > 0 && isOnline ? (
              <GlassButton
                variant="solid-primary"
                reduceMotion={preferences.reduceMotion}
                onClick={() => void handleSyncNow()}
                disabled={isSyncing}
              >
                <CloudUpload className="w-4 h-4" />
                <span>
                  {isSyncing ? 'Syncing...' : `Sync ${pendingLocalCount} Local`}
                </span>
              </GlassButton>
            ) : null}
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter saved conversations by language or phrase..."
            className="w-full min-h-[48px] pl-11 pr-4 rounded-full solid-muted text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-hairline)] focus:outline-2 focus:outline-[var(--accent-primary)]"
          />
        </div>
      </section>

      {/* Master-Detail Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-5 items-start">
        {/* Saved Conversations List */}
        <div className="solid-card rounded-[28px] overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-base font-semibold text-[var(--text-primary)]">
                No saved conversations yet
              </p>
              <p className="text-sm text-[var(--text-muted)]">
                Tap Save during any Live Interpreter session to keep and export transcripts.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {filtered.map((conv) => {
                const src = getLanguageByCode(conv.sourceLang);
                const tgt = getLanguageByCode(conv.targetLang);
                const isSelected = conv.id === selectedId;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => void handleSelectRecord(conv)}
                    className={`w-full text-left p-4 sm:p-5 transition-colors cursor-pointer block ${
                      isSelected
                        ? 'bg-[var(--accent-soft)]/50'
                        : 'hover:bg-[var(--bg-surface-muted)]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)] mb-1">
                      <span className="font-semibold text-[var(--text-secondary)]">
                        {src.name} ↔ {tgt.name}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        {conv.syncStatus === 'synced' ? (
                          <Cloud className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        ) : (
                          <HardDrive className="w-3.5 h-3.5" />
                        )}
                        <span className="font-mono-num">{formatDate(conv.updatedAt)}</span>
                      </span>
                    </div>
                    <h2 className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {conv.title}
                    </h2>
                    {conv.previewText && (
                      <p className="text-xs text-[var(--text-secondary)] truncate mt-1">
                        {conv.previewText}
                      </p>
                    )}
                    <div className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                      {conv.turnCount} turn{conv.turnCount === 1 ? '' : 's'} ·{' '}
                      {conv.mode === 'offline' ? 'Offline Pack' : 'Live Voice'}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Conversation Detail & Export Pane */}
        <section className="solid-card rounded-[28px] p-5 sm:p-6 min-h-[340px]">
          {!selectedRecord ? (
            <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center space-y-2">
              <p className="text-base font-semibold text-[var(--text-primary)]">
                Select a conversation to inspect or export
              </p>
              <p className="text-sm text-[var(--text-muted)] max-w-sm">
                Replay translated phrases with voice synthesis, resume interpreting, or export as TXT,
                Markdown, or JSON.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-[var(--text-primary)] break-words">
                    {selectedRecord.title}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    {getLanguageByCode(selectedRecord.sourceLang).name} ↔{' '}
                    {getLanguageByCode(selectedRecord.targetLang).name} ·{' '}
                    {formatDate(selectedRecord.createdAt)} ·{' '}
                    {selectedRecord.syncStatus === 'synced' ? 'Cloud Synced' : 'Local Only'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <GlassButton
                    variant="solid-primary"
                    reduceMotion={preferences.reduceMotion}
                    onClick={() => onExportConversation(selectedRecord, selectedTurns)}
                    disabled={loadingTurns || selectedTurns.length === 0}
                    className="px-4"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export</span>
                  </GlassButton>
                  <GlassButton
                    variant="solid-muted"
                    reduceMotion={preferences.reduceMotion}
                    onClick={() => onResumeConversation(selectedRecord, selectedTurns)}
                    disabled={loadingTurns || selectedTurns.length === 0}
                    className="px-4"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Resume</span>
                  </GlassButton>
                  <button
                    type="button"
                    onClick={async () => {
                      const idToRemove = selectedRecord.id;
                      setSelectedId(null);
                      setSelectedTurns([]);
                      await deleteConversation(idToRemove);
                    }}
                    aria-label="Delete conversation"
                    className="min-h-[48px] min-w-[48px] rounded-full solid-muted hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400 text-[var(--text-secondary)] inline-flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {loadingTurns ? (
                <div className="py-12 text-center text-sm text-[var(--text-muted)]">
                  Loading saved turns...
                </div>
              ) : selectedTurns.length === 0 ? (
                <div className="py-12 text-center text-sm text-[var(--text-muted)]">
                  No turns stored for this conversation.
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedTurns.map((turn) => (
                    <div
                      key={turn.id}
                      className="rounded-[20px] solid-muted p-4 border border-[var(--border-hairline)] flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="text-xs text-[var(--text-muted)]">
                          Speaker {turn.speaker} · {getLanguageByCode(turn.sourceLang).name} →{' '}
                          {getLanguageByCode(turn.targetLang).name}
                        </div>
                        <p className="text-sm text-[var(--text-secondary)]">{turn.sourceText}</p>
                        <p className="text-base font-semibold text-[var(--text-primary)]">
                          {turn.translatedText}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void speakTranslatedText({
                            text: turn.translatedText,
                            langCode: turn.targetLang,
                            voicePreference: preferences.voicePreference,
                            offlineMode: effectiveOffline,
                          })
                        }
                        aria-label="Replay translation audio"
                        className="min-h-[48px] min-w-[48px] rounded-full bg-[var(--bg-surface)] hover:bg-[var(--border-hairline)] text-[var(--text-primary)] inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
