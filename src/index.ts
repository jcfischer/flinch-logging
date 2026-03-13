/**
 * Flinch Logging — Public API
 */

export { configure, getConfig, getFlinchFile } from './config';
export type { FlinchConfig } from './config';

export { logFlinch, updateFlinchStatus, resolveByRecurrenceKey, hashRecurrenceKey } from './log';

export {
  loadAll, loadByStatus, loadUnresolved,
  groupByRecurrence, partitionUnresolved,
  getEscalations, getReminders, recentlyLoggedSimilar,
  getStats, ESCALATION_THRESHOLD,
} from './query';

export type {
  FlinchEntry, FlinchLogInput, FlinchGroup,
  FlinchSignalType, FlinchSeverity, FlinchStatus,
  SuppressionReason,
} from './types';
