---
name: feedback-git-push-rules
description: Never push directly to main; never push without explicit user instruction
metadata: 
  node_type: memory
  type: feedback
  originSessionId: f9871809-2fa4-444c-9d5c-886239d4560d
---

Never push directly to `main`. Always create a branch and open a PR.

Never push anything (to any branch) unless the user explicitly says "push it" or "create a PR".

**Why:** User stated this directly on 2026-12-24 after I pushed commits to main without being asked.

**How to apply:** After committing, stop. Do not run `git push`. Wait for the user to say "push" or "create PR" before pushing.
