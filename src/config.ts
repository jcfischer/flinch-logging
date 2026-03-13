/**
 * Flinch Logging — Configuration
 *
 * Configurable paths and settings. Set FLINCH_DIR environment variable
 * to override the default storage location, or call configure() at startup.
 */

import { join } from 'path';
import { homedir } from 'os';

export interface FlinchConfig {
  /** Directory where flinches.jsonl is stored */
  dataDir: string;
  /** Timezone for timestamps (IANA format, e.g. "Europe/Zurich") */
  timezone: string;
}

let _config: FlinchConfig | null = null;

function defaultDataDir(): string {
  return process.env.FLINCH_DIR || join(homedir(), '.claude', 'MEMORY', 'LEARNING', 'FLINCHES');
}

/** Get current config, initializing with defaults if needed */
export function getConfig(): FlinchConfig {
  if (!_config) {
    _config = {
      dataDir: defaultDataDir(),
      timezone: process.env.FLINCH_TIMEZONE || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    };
  }
  return _config;
}

/** Override config (call early, before any log/query operations) */
export function configure(partial: Partial<FlinchConfig>): void {
  const current = getConfig();
  _config = { ...current, ...partial };
}

/** Get the flinches.jsonl file path */
export function getFlinchFile(): string {
  return join(getConfig().dataDir, 'flinches.jsonl');
}
