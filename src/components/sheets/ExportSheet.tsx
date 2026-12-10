import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FileText, FileType } from 'lucide-react';
import { ConversationRecord, ConversationTurn, ExportFormat } from '../../types';
import { buildExportContent, triggerFileDownload } from '../../utils/exportUtils';
import { GlassButton } from '../glass/GlassButton';
import { GlassSheet } from '../glass/GlassSheet';

interface ExportSheetProps {
  open: boolean;
  onClose: () => void;
  record: Pick<ConversationRecord, 'title' | 'sourceLang' | 'targetLang' | 'mode' | 'createdAt'> | null;
  turns: ConversationTurn[];
  reduceMotion: boolean;
  onExported?: (msg: string) => void;
}

const FORMATS: { id: ExportFormat; label: string; ext: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'txt', label: 'Plain Text', ext: '.txt', icon: FileType },
  { id: 'md', label: 'Markdown', ext: '.md', icon: FileText },
  { id: 'json', label: 'JSON Data', ext: '.json', icon: FileCode2 },
];

export const ExportSheet: React.FC<ExportSheetProps> = ({
  open,
  onClose,
  record,
  turns,
  reduceMotion,
  onExported,
}) => {
  const [format, setFormat] = useState<ExportFormat>('md');
  const [copied, setCopied] = useState(false);

  const output = useMemo(() => {
    if (!record) return null;
    return buildExportContent(record, turns, format);
  }, [record, turns, format]);

  const handleDownload = () => {
    if (!output || !record) return;
    const safeSlug =
      record.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48) || 'translate-bee-transcript';
    triggerFileDownload(`${safeSlug}.${output.extension}`, output.content, output.mimeType);
    onExported?.(`Exported ${output.extension.toUpperCase()} transcript`);
    onClose();
  };

  const handleCopy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output.content);
      setCopied(true);
      onExported?.(`Copied ${output.extension.toUpperCase()} to clipboard`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onExported?.('Clipboard copy unavailable');
    }
  };

  return (
    <GlassSheet
      open={open}
      onClose={onClose}
      title="Export Conversation"
      subtitle={record ? `${turns.length} translated turn${turns.length === 1 ? '' : 's'}` : undefined}
      reduceMotion={reduceMotion}
    >
      {/* Format Selector (Solid buttons inside GlassSheet — no glass-on-glass) */}
      <div className="grid grid-cols-3 gap-2">
        {FORMATS.map((item) => {
          const Icon = item.icon;
          const active = format === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFormat(item.id)}
              className={`min-h-[56px] p-3 rounded-2xl flex flex-col items-center justify-center gap-1 text-xs font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-transparent'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-hairline)] hover:bg-[var(--bg-surface-muted)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Live Preview */}
      {output && (
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 max-h-56 overflow-y-auto">
          <pre className="font-mono-num text-xs text-[var(--text-secondary)] whitespace-pre-wrap break-words leading-relaxed">
            {output.content}
          </pre>
        </div>
      )}

      {/* Actions */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        <GlassButton
          variant="solid-muted"
          reduceMotion={reduceMotion}
          onClick={handleCopy}
          className="w-full"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'Copied' : 'Copy Text'}</span>
        </GlassButton>
        <GlassButton
          variant="solid-primary"
          reduceMotion={reduceMotion}
          onClick={handleDownload}
          className="w-full"
        >
          <Download className="w-4 h-4" />
          <span>Download {output?.extension.toUpperCase()}</span>
        </GlassButton>
      </div>
    </GlassSheet>
  );
};
