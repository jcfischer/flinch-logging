/**
 * Flinch Logging — Query Operations
 *
 * Load, filter, and group flinch entries for review and escalation.
 */

import { readFileSync, existsSync } from 'fs';
import { getFlinchFile } from './config';
import type { FlinchEntry, FlinchGroup, FlinchStatus } from './types';

export const ESCALATION_THRESHOLD = 3;

/** Load all flinch entries from JSONL, skipping malformed lines */
export function loadAll(): FlinchEntry[] {
  const flinchFile = getFlinchFile();
  if (!existsSync(flinchFile)) return [];

  return readFileSync(flinchFile, 'utf-8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map(line => {
      try {
        return JSON.parse(line) as FlinchEntry;
      } catch {
        return null;
      }
    })
    .filter((e): e is FlinchEntry => e !== null);
}

/** Load flinches filtered by status */
export function loadByStatus(status: FlinchStatus): FlinchEntry[] {
  return loadAll().filter(e => e.status === status);
}

/** Load all unresolved flinches */
export function loadUnresolved(): FlinchEntry[] {
  return loadByStatus('unresolved');
}

/** Group flinches by recurrence_key with counts and metadata */
export function groupByRecurrence(entries: FlinchEntry[]): FlinchGroup[] {
  const groups = new Map<string, FlinchEntry[]>();

  for (const entry of entries) {
    const existing = groups.get(entry.recurrence_key) || [];
    existing.push(entry);
    groups.set(entry.recurrence_key, existing);
  }

  return Array.from(groups.entries())
    .map(([key, items]) => {
      items.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
      return {
        recurrence_key: key,
        count: items.length,
        entries: items,
        first_seen: items[0].timestamp,
        last_seen: items[items.length - 1].timestamp,
        description: items[items.length - 1].description,
      };
    })
    .sort((a, b) => b.count - a.count);
}

/** Split unresolved flinches into escalations (3+) and reminders (1-2) */
export function partitionUnresolved(): { escalations: FlinchGroup[]; reminders: FlinchGroup[] } {
  const groups = groupByRecurrence(loadUnresolved());
  return {
    escalations: groups.filter(g => g.count >= ESCALATION_THRESHOLD),
    reminders: groups.filter(g => g.count < ESCALATION_THRESHOLD),
  };
}

/** Get escalation candidates: groups with 3+ unresolved occurrences */
export function getEscalations(): FlinchGroup[] {
  return partitionUnresolved().escalations;
}

/** Get non-escalation reminders: groups with 1-2 unresolved occurrences */
export function getReminders(): FlinchGroup[] {
  return partitionUnresolved().reminders;
}

/** Check if a similar flinch was recently logged (within last 24h) */
export function recentlyLoggedSimilar(recurrenceKey: string): boolean {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const all = loadAll();
  return all.some(
    e => e.recurrence_key === recurrenceKey && e.timestamp > cutoff
  );
}

/** Get summary stats (single file read) */
export function getStats(): {
  total: number;
  unresolved: number;
  resolved: number;
  escalations: number;
} {
  const all = loadAll();
  const unresolvedEntries = all.filter(e => e.status === 'unresolved');
  const resolved = all.filter(e => e.status === 'resolved').length;
  const groups = groupByRecurrence(unresolvedEntries);
  const escalations = groups.filter(g => g.count >= ESCALATION_THRESHOLD).length;

  return { total: all.length, unresolved: unresolvedEntries.length, resolved, escalations };
}
