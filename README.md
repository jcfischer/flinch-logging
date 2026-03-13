# Flinch Logging

Suppressed counter-signal logging for AI assistants. When an AI detects something problematic (a workaround, band-aid fix, oversized scope) but the timing is wrong to raise it, the signal is logged as a **flinch** and surfaced later at session boundaries.

## What Is a Flinch?

A flinch is a suppressed counter-signal. Instead of interrupting a user mid-task, the AI logs the signal and surfaces it at the next session start. Recurring patterns (3+ occurrences) trigger mandatory escalation.

### Signal Types

| Type | Description | Example |
|------|-------------|---------|
| `workaround` | Quick fix for a recurring problem | "mount my backup drive" for the 4th time |
| `oversized_scope` | Request implies more effort than SLA allows | Extended effort with 5-minute deadline |
| `flawed_premise` | Request based on incorrect assumption | Fixing symptoms of a config error |
| `band_aid_fix` | Tactical fix when strategic option exists | Adding retry logic vs. fixing the API |
| `premature_optimization` | Optimizing before design is settled | Caching before profiling |
| `missing_prerequisite` | Proceeding without needed dependency | Building on unstable API |

## Requirements

- [Bun](https://bun.sh) runtime (v1.0+)
- Claude Code (for hook integration)

## Installation Guide for AI Agents

This section is written for an AI agent (Claude Code, etc.) that wants to install flinch logging into a Claude Code environment.

### Step 1: Clone the Repository

```bash
git clone https://github.com/jcfischer/flinch-logging.git ~/.claude/flinch-logging
```

Or add as a submodule if the `.claude` directory is a git repo:
```bash
cd ~/.claude && git submodule add https://github.com/jcfischer/flinch-logging.git flinch-logging
```

### Step 2: Configure Data Directory

By default, flinches are stored in `~/.claude/MEMORY/LEARNING/FLINCHES/flinches.jsonl`.

To override, set the `FLINCH_DIR` environment variable, or call `configure()` programmatically:

```typescript
import { configure } from './flinch-logging/src/index';

configure({
  dataDir: '/path/to/your/flinch/storage',
  timezone: 'America/New_York', // defaults to system timezone
});
```

### Step 3: Register the SessionStart Hook

Add the flinch review hook to your `~/.claude/settings.json`:

```json
{
  "hooks": {
    "SessionStart": [
      {
        "type": "command",
        "command": "bun run ~/.claude/flinch-logging/hooks/FlinchReview.hook.ts"
      }
    ]
  }
}
```

This surfaces unresolved flinches at the start of each session.

### Step 4: Install the Slash Command (Optional)

Copy or symlink the skill into your skills directory:

```bash
mkdir -p ~/.claude/skills/Flinch
cp ~/.claude/flinch-logging/skill/SKILL.md ~/.claude/skills/Flinch/SKILL.md
```

Then update the `<FLINCH_REPO_PATH>` placeholder in `SKILL.md` to point to your installation path.

### Step 5: Add Algorithm Patches (Optional)

If your AI runs an algorithm with OBSERVE and LEARN phases, see [`docs/algorithm-patch.md`](docs/algorithm-patch.md) for the patches to add flinch detection at two points:

1. **OBSERVE phase**: Scan for counter-signals during request analysis
2. **LEARN phase**: Catch suppressed signals during end-of-session reflection

### Step 6: Verify Installation

```bash
# Should print stats (all zeros on fresh install)
bun run ~/.claude/flinch-logging/tools/flinch-cli.ts stats

# Should exit silently (no flinches yet)
bun run ~/.claude/flinch-logging/hooks/FlinchReview.hook.ts
```

## CLI Usage

```bash
# List all unresolved flinches
bun run tools/flinch-cli.ts list

# Show recurring patterns grouped by key
bun run tools/flinch-cli.ts patterns

# Show escalation candidates (3+ occurrences)
bun run tools/flinch-cli.ts escalations

# Show summary stats
bun run tools/flinch-cli.ts stats

# Resolve a flinch after fixing root cause
bun run tools/flinch-cli.ts resolve <flinch_id> --reason "Fixed the issue"
```

## Programmatic API

```typescript
import {
  logFlinch,
  loadUnresolved,
  getEscalations,
  updateFlinchStatus,
  configure,
} from './flinch-logging/src/index';

// Optional: configure before first use
configure({ dataDir: '/custom/path' });

// Log a flinch
const entry = logFlinch({
  signal_type: 'workaround',
  description: 'User mounting backup drive manually again',
  context: 'This is the 4th time in 2 weeks',
  action_taken: 'Executed the mount command as requested',
  suppression_reason: 'mid_task',
  severity: 'medium',
  recurrence_key_source: 'manual-backup-drive-mount',
}, 'session-abc-123');

// Query
const unresolved = loadUnresolved();
const escalations = getEscalations(); // 3+ occurrences

// Resolve
updateFlinchStatus(entry.flinch_id, 'resolved', 'session-def-456', 'Set up auto-mount in fstab');
```

## Escalation Rules

- **1-2 occurrences**: Surfaced as "Context Reminder" at next session start
- **3+ occurrences**: **Mandatory escalation** — AI must raise the issue before proceeding

## Data Format

Flinches are stored as append-only JSONL (one JSON object per line):

```json
{
  "timestamp": "2026-03-13T09:15:00+01:00",
  "session_id": "abc-123",
  "flinch_id": "uuid-here",
  "signal_type": "workaround",
  "description": "User mounting backup drive manually again",
  "context": "4th time in 2 weeks",
  "action_taken": "Executed mount command",
  "suppression_reason": "mid_task",
  "severity": "medium",
  "recurrence_key": "a1b2c3d4e5f67890",
  "status": "unresolved",
  "resolution_session_id": null,
  "resolution_note": null
}
```

## Architecture

```
flinch-logging/
  src/
    types.ts      # Type definitions
    config.ts     # Configurable paths and settings
    log.ts        # Write operations (logFlinch, updateStatus, resolve)
    query.ts      # Read operations (load, group, escalate, stats)
    index.ts      # Public API re-exports
  hooks/
    FlinchReview.hook.ts  # SessionStart hook for Claude Code
  tools/
    flinch-cli.ts         # CLI for manual review and resolution
  skill/
    SKILL.md              # Claude Code slash command definition
  docs/
    algorithm-patch.md    # Patches for AI algorithm integration
```

## License

MIT
