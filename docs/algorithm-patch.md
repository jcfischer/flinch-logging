# Flinch Logging — Algorithm Patch

**Purpose:** Documents additions to add to your AI algorithm/system prompt for flinch logging.
These patches add flinch detection at two points in the AI's execution cycle.

---

## Patch 1: OBSERVE Phase — Add FLINCH CHECK

Add this after the AI's initial request analysis/reverse-engineering step:

```markdown
- FLINCH CHECK (after reverse engineering):
  - Scan user request for counter-signals: recurring workaround language ("again", "same fix"), band-aid patterns, scope/SLA mismatch
  - If counter-signal detected AND timing is wrong to raise it, log flinch silently via logFlinch() from flinch-logging/src/log.ts
  - If counter-signal detected AND escalation threshold met (3+ recurrences of same recurrence_key), raise with user before proceeding — this overrides timing judgment
  - Do NOT interrupt OBSERVE flow for non-escalation flinches
```

## Patch 2: LEARN Phase — Add FLINCH REFLECTION

Add this after the AI's end-of-session reflection step:

```markdown
- FLINCH REFLECTION (after reflection questions):
  - Review the session: did I suppress any counter-signals? Did I apply a workaround when a root cause fix was possible? Did I proceed with oversized scope without flagging it?
  - For each suppressed counter-signal identified, log it as a flinch via the same logFlinch() mechanism
  - This is the safety net — even if real-time detection missed something, the LEARN phase reflection catches it
```

---

## How to Apply

1. Find where your AI processes/analyzes user requests (OBSERVE-like phase)
2. Add Patch 1 after the analysis step
3. Find where your AI does end-of-session reflection (LEARN-like phase)
4. Add Patch 2 after the reflection step
5. Adapt paths to match your installation location
