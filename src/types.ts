/**
 * Flinch Logging — Type Definitions
 *
 * A "flinch" is a suppressed counter-signal: the AI detects something
 * problematic (workaround, band-aid fix, oversized scope) but timing
 * is wrong to raise it. Instead, it's logged and surfaced later.
 */

export type FlinchSignalType =
  | 'workaround'
  | 'oversized_scope'
  | 'flawed_premise'
  | 'premature_optimization'
  | 'band_aid_fix'
  | 'missing_prerequisite';

export type FlinchSeverity = 'low' | 'medium' | 'high';

export type FlinchStatus = 'unresolved' | 'acknowledged' | 'resolved';

export type SuppressionReason =
  | 'mid_task'
  | 'user_frustrated'
  | 'time_pressure'
  | 'insufficient_context'
  | 'user_explicitly_requested_workaround';

export interface FlinchEntry {
  timestamp: string;
  session_id: string;
  flinch_id: string;
  signal_type: FlinchSignalType;
  description: string;
  context: string;
  action_taken: string;
  suppression_reason: SuppressionReason;
  severity: FlinchSeverity;
  recurrence_key: string;
  status: FlinchStatus;
  resolution_session_id: string | null;
  resolution_note: string | null;
}

export interface FlinchLogInput {
  signal_type: FlinchSignalType;
  description: string;
  context: string;
  action_taken: string;
  suppression_reason: SuppressionReason;
  severity: FlinchSeverity;
  recurrence_key_source: string; // Raw string to hash into recurrence_key
}

export interface FlinchGroup {
  recurrence_key: string;
  count: number;
  entries: FlinchEntry[];
  first_seen: string;
  last_seen: string;
  description: string; // From most recent entry
}
