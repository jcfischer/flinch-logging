---
name: flinch
description: Review and manage suppressed counter-signals (flinches) — workarounds, band-aid fixes, and recurring issues that need root cause resolution
user-invocable: true
argument-hint: "[list|patterns|escalations|stats]"
allowed-tools:
  - Bash
  - Read
---

# Flinch Review

Run the flinch CLI to review suppressed counter-signals:

```bash
bun run <FLINCH_REPO_PATH>/tools/flinch-cli.ts ${ARGUMENTS:-list}
```

If escalations exist (3+ recurrences of the same pattern), propose investigating the root cause.

To resolve a flinch after fixing the root cause:
```bash
bun run <FLINCH_REPO_PATH>/tools/flinch-cli.ts resolve <flinch_id> --reason "description of fix"
```
