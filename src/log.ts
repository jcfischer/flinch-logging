/**
 * Flinch Logging — Write Operations
 *
 * Append flinch entries to JSONL. Resolve/acknowledge existing flinches.
 */

import { appendFileSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { dirname } from 'path';
import { createHash, randomUUID } from 'crypto';
import { getFlinchFile, getConfig } from './config';
import type { FlinchEntry, FlinchLogInput, FlinchStatus } from './types';

/** Hash a semantic key into a stable recurrence identifier */
export function hashRecurrenceKey(source: string): string {
  return createHash('sha256')
    .update(source.toLowerCase().trim())
    .digest('hex')
    .substring(0, 16); // 16 hex chars = 64 bits, plenty for grouping
}

/** Get ISO8601 timestamp with timezone offset */
function getISOTimestamp(): string {
  const { timezone } = getConfig();
  const date = new Date();
  const localDate = new Date(date.toLocaleString('en-US', { timeZone: timezone }));

  const year = localDate.getFullYear();
  const month = String(localDate.getMonth() + 1).padStart(2, '0');
  const day = String(localDate.getDate()).padStart(2, '0');
  const hours = String(localDate.getHours()).padStart(2, '0');
  const minutes = String(localDate.getMinutes()).padStart(2, '0');
  const seconds = String(localDate.getSeconds()).padStart(2, '0');

  const utcDate = new Date(date.toLocaleString('en-US', { timeZone: 'UTC' }));
  const diffMs = localDate.getTime() - utcDate.getTime();
  const diffHours = Math.floor(Math.abs(diffMs) / (1000 * 60 * 60));
  const diffMins = Math.floor((Math.abs(diffMs) % (1000 * 60 * 60)) / (1000 * 60));
  const sign = diffMs >= 0 ? '+' : '-';
  const offset = `${sign}${String(diffHours).padStart(2, '0')}:${String(diffMins).padStart(2, '0')}`;

  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}${offset}`;
}

/** Ensure the flinch file's directory exists */
function ensureDir(): void {
  const dir = dirname(getFlinchFile());
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}

/** Log a new flinch entry */
export function logFlinch(input: FlinchLogInput, sessionId: string): FlinchEntry {
  ensureDir();

  const entry: FlinchEntry = {
    timestamp: getISOTimestamp(),
    session_id: sessionId,
    flinch_id: randomUUID(),
    signal_type: input.signal_type,
    description: input.description,
    context: input.context,
    action_taken: input.action_taken,
    suppression_reason: input.suppression_reason,
    severity: input.severity,
    recurrence_key: hashRecurrenceKey(input.recurrence_key_source),
    status: 'unresolved',
    resolution_session_id: null,
    resolution_note: null,
  };

  appendFileSync(getFlinchFile(), JSON.stringify(entry) + '\n');
  return entry;
}

/** Read JSONL, mutate matching entries, write back. Returns count of mutations. */
function mutateEntries(
  predicate: (entry: FlinchEntry) => boolean,
  mutator: (entry: FlinchEntry) => void,
): number {
  const flinchFile = getFlinchFile();
  if (!existsSync(flinchFile)) return 0;

  const lines = readFileSync(flinchFile, 'utf-8').trim().split('\n').filter(Boolean);
  let count = 0;

  const updated = lines.map(line => {
    try {
      const entry: FlinchEntry = JSON.parse(line);
      if (predicate(entry)) {
        count++;
        mutator(entry);
        return JSON.stringify(entry);
      }
      return line;
    } catch {
      return line; // Preserve malformed lines
    }
  });

  if (count > 0) {
    writeFileSync(flinchFile, updated.join('\n') + '\n');
  }
  return count;
}

/** Update a flinch's status (resolve, acknowledge) */
export function updateFlinchStatus(
  flinchId: string,
  status: FlinchStatus,
  sessionId?: string,
  note?: string
): boolean {
  return mutateEntries(
    e => e.flinch_id === flinchId,
    e => {
      e.status = status;
      if (sessionId) e.resolution_session_id = sessionId;
      if (note) e.resolution_note = note;
    },
  ) > 0;
}

/** Resolve all flinches matching a recurrence key */
export function resolveByRecurrenceKey(
  recurrenceKey: string,
  sessionId: string,
  note: string
): number {
  return mutateEntries(
    e => e.recurrence_key === recurrenceKey && e.status === 'unresolved',
    e => {
      e.status = 'resolved';
      e.resolution_session_id = sessionId;
      e.resolution_note = note;
    },
  );
}
