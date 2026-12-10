import { ConversationRecord, ConversationTurn, ExportFormat } from '../types';
import { getLanguageByCode } from '../data/languages';

function formatTimestamp(ms: number): string {
  return new Date(ms).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function buildExportContent(
  record: Pick<ConversationRecord, 'title' | 'sourceLang' | 'targetLang' | 'mode' | 'createdAt'>,
  turns: ConversationTurn[],
  format: ExportFormat
): { content: string; mimeType: string; extension: string } {
  const srcLang = getLanguageByCode(record.sourceLang);
  const tgtLang = getLanguageByCode(record.targetLang);

  if (format === 'json') {
    const payload = {
      app: 'Translate Bee',
      title: record.title,
      languages: {
        speakerA: { code: srcLang.code, name: srcLang.name },
        speakerB: { code: tgtLang.code, name: tgtLang.name },
      },
      mode: record.mode,
      exportedAt: new Date().toISOString(),
      createdAt: new Date(record.createdAt).toISOString(),
      turns: turns.map((t) => ({
        speaker: t.speaker,
        sourceLang: t.sourceLang,
        targetLang: t.targetLang,
        original: t.sourceText,
        translated: t.translatedText,
        phonetic: t.phonetic || undefined,
        mode: t.mode,
        timestamp: new Date(t.timestamp).toISOString(),
      })),
    };
    return {
      content: JSON.stringify(payload, null, 2),
      mimeType: 'application/json;charset=utf-8',
      extension: 'json',
    };
  }

  if (format === 'md') {
    const lines = [
      `# ${record.title}`,
      '',
      `- **Languages**: ${srcLang.name} ↔ ${tgtLang.name}`,
      `- **Date**: ${formatTimestamp(record.createdAt)}`,
      `- **Mode**: ${record.mode === 'offline' ? 'Offline Travel Pack' : 'Live Neural Interpreter'}`,
      '',
      '---',
      '',
    ];
    for (const t of turns) {
      const from = getLanguageByCode(t.sourceLang).name;
      const to = getLanguageByCode(t.targetLang).name;
      lines.push(`### Speaker ${t.speaker} (${from} → ${to})`);
      lines.push(`> ${t.sourceText}`);
      lines.push('');
      lines.push(`**${to}:** ${t.translatedText}`);
      if (t.phonetic) {
        lines.push(`*Pronunciation:* ${t.phonetic}`);
      }
      lines.push('');
    }
    return {
      content: lines.join('\n'),
      mimeType: 'text/markdown;charset=utf-8',
      extension: 'md',
    };
  }

  // Plain TXT
  const lines = [
    `TRANSLATE BEE CONVERSATION`,
    `Title: ${record.title}`,
    `Languages: ${srcLang.name} <-> ${tgtLang.name}`,
    `Date: ${formatTimestamp(record.createdAt)}`,
    `========================================`,
    '',
  ];
  for (const t of turns) {
    const from = getLanguageByCode(t.sourceLang).name;
    const to = getLanguageByCode(t.targetLang).name;
    lines.push(`[Speaker ${t.speaker} | ${from} -> ${to}]`);
    lines.push(`Original:   ${t.sourceText}`);
    lines.push(`Translated: ${t.translatedText}`);
    if (t.phonetic) {
      lines.push(`Phonetic:   ${t.phonetic}`);
    }
    lines.push('');
  }
  return {
    content: lines.join('\n'),
    mimeType: 'text/plain;charset=utf-8',
    extension: 'txt',
  };
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
