---
name: notes-md-session-log
description: "Maintain NOTES.md in repo root — read at session start, append dated entry at wrap-up"
metadata: 
  node_type: memory
  type: feedback
  originSessionId: dd5df22a-32ca-41c6-b906-b0ef2d34edaf
---

At the **start of every session**, read `NOTES.md` in the repo root (C:\Users\dhira\GCX\NOTES.md) for context.

At the **end of every session** (or when the user says "wrap up"), append a new dated entry to `NOTES.md` with:
- What we did
- Decisions and why
- What's unfinished
- The exact next step

**Why:** User explicitly requested this as a session continuity mechanism.
**How to apply:** Never overwrite old entries — always append. Create the file if it doesn't exist.
