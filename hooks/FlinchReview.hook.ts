#!/usr/bin/env bun
/**
 * FlinchReview.hook.ts - Surface Unresolved Flinch Entries at Session Start
 *
 * PURPOSE:
 * Reviews the flinch log for unresolved entries and surfaces them as a
 * system message at session start. Patterns with 3+ occurrences are
 * escalated as requiring immediate resolution before proceeding.
 *
 * TRIGGER: SessionStart
 *
 * OUTPUT:
 * - stdout: JSON with systemMessage key containing formatted flinch review
 * - exit(0): Normal completion (including no unresolved flinches)
 *
 * PERFORMANCE:
 * - Non-blocking: Yes (informational review)
 * - Typical execution: <20ms (JSONL file read + parse)
 * - Skipped for subagents: Yes
 */

import { partitionUnresolved } from '../src/query';

// Skip for subagents
const claudeProjectDir = process.env.CLAUDE_PROJECT_DIR || '';
const isSubagent = claudeProjectDir.includes('/.claude/Agents/') ||
                  process.env.CLAUDE_AGENT_TYPE !== undefined ||
                  process.env.SPECFLOW_CODING_AGENT === '1';

if (isSubagent) {
  process.exit(0);
}

const { escalations, reminders } = partitionUnresolved();

if (escalations.length === 0 && reminders.length === 0) {
  process.exit(0);
}

// Build the review message
const lines: string[] = [];
lines.push('\u{26A0}\u{FE0F}  FLINCH REVIEW');
lines.push('\u{2501}'.repeat(41));

let itemNum = 0;

if (reminders.length > 0) {
  lines.push(`\u{1F4CB} Unresolved Patterns (${reminders.length}):`);
  lines.push('');
  for (const group of reminders) {
    itemNum++;
    const lastDate = group.last_seen.split('T')[0];
    lines.push(`${itemNum}. [${group.count}x] ${group.description}`);
    lines.push(`   Last: ${lastDate} | Pattern: ${group.recurrence_key}`);
    lines.push('');
  }
}

if (escalations.length > 0) {
  lines.push(`\u{1F6A8} ESCALATION REQUIRED (${escalations.length}):`);
  lines.push('');
  for (const group of escalations) {
    itemNum++;
    const firstDate = group.first_seen.split('T')[0];
    const lastDate = group.last_seen.split('T')[0];
    lines.push(`${itemNum}. [${group.count}x] ${group.description}`);
    lines.push(`   First: ${firstDate} | Last: ${lastDate}`);
    lines.push(`   This is the ${ordinal(group.count)} time this signal has fired. We need to resolve it now before proceeding.`);
    lines.push('');
  }
}

const message = lines.join('\n');
console.log(JSON.stringify({ systemMessage: message }));
process.exit(0);

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
