#!/usr/bin/env bun
/**
 * Flinch CLI — Review and manage suppressed counter-signals
 *
 * Usage: bun run flinch-cli.ts <subcommand>
 *
 * Subcommands:
 *   list         Show all unresolved flinches
 *   patterns     Group by recurrence key
 *   escalations  Show only 3+ occurrence groups
 *   resolve <id> --reason "text"  Mark a flinch as resolved
 *   stats        Show summary
 */

import { loadAll, loadUnresolved, groupByRecurrence, getEscalations, getStats } from '../src/query';
import type { FlinchGroup } from '../src/types';
import { updateFlinchStatus } from '../src/log';

const subcommand = process.argv[2];

function formatDate(iso: string): string {
  return iso.substring(0, 10);
}

function listUnresolved(): void {
  const entries = loadUnresolved();
  if (entries.length === 0) {
    console.log('No unresolved flinches.');
    return;
  }

  console.log(`\u{1F4CB} Unresolved Flinches (${entries.length}):\n`);
  entries.forEach((e, i) => {
    console.log(`${i + 1}. [${e.signal_type}] ${e.description} (${e.severity})`);
    console.log(`   ${formatDate(e.timestamp)} | ${e.action_taken}`);
    console.log(`   Key: ${e.recurrence_key}\n`);
  });
}

function printGroups(groups: FlinchGroup[], header: string, emptyMsg: string): void {
  if (groups.length === 0) {
    console.log(emptyMsg);
    return;
  }

  console.log(`${header} (${groups.length}):\n`);
  for (const g of groups) {
    const dateRange = g.first_seen === g.last_seen
      ? `First: ${formatDate(g.first_seen)}`
      : `First: ${formatDate(g.first_seen)} | Last: ${formatDate(g.last_seen)}`;

    console.log(`[${g.count}x] ${g.recurrence_key}`);
    console.log(`  ${dateRange}`);
    console.log(`  Most recent: ${g.description}\n`);
  }
}

function showPatterns(): void {
  printGroups(groupByRecurrence(loadAll()), '\u{1F504} Recurring Patterns', 'No flinch patterns found.');
}

function showEscalations(): void {
  printGroups(getEscalations(), '\u{1F6A8} Escalation Patterns', 'No escalation patterns (3+ occurrences). All clear.');
}

function resolveCommand(): void {
  const flinchId = process.argv[3];
  if (!flinchId) {
    console.error('Usage: flinch resolve <flinch_id> --reason "text"');
    process.exit(1);
  }

  const reasonIdx = process.argv.indexOf('--reason');
  if (reasonIdx === -1 || !process.argv[reasonIdx + 1]) {
    console.error('Missing --reason flag. Usage: flinch resolve <id> --reason "text"');
    process.exit(1);
  }

  const reason = process.argv.slice(reasonIdx + 1).join(' ');
  const success = updateFlinchStatus(flinchId, 'resolved', undefined, reason);

  if (success) {
    console.log(`Resolved flinch ${flinchId}`);
    console.log(`Reason: ${reason}`);
  } else {
    console.error(`Flinch not found: ${flinchId}`);
    process.exit(1);
  }
}

function showStats(): void {
  const stats = getStats();
  console.log('\u{1F4CA} Flinch Stats:');
  console.log(`  Total: ${stats.total}`);
  console.log(`  Unresolved: ${stats.unresolved}`);
  console.log(`  Resolved: ${stats.resolved}`);
  console.log(`  Escalation patterns: ${stats.escalations}`);
}

switch (subcommand) {
  case 'list':
    listUnresolved();
    break;
  case 'patterns':
    showPatterns();
    break;
  case 'escalations':
    showEscalations();
    break;
  case 'resolve':
    resolveCommand();
    break;
  case 'stats':
    showStats();
    break;
  default:
    console.log('Usage: bun run flinch-cli.ts <list|patterns|escalations|resolve|stats>');
    if (subcommand) {
      console.error(`Unknown subcommand: ${subcommand}`);
      process.exit(1);
    }
    break;
}
