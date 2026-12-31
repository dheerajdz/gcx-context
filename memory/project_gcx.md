---
name: project-gcx
description: "GoCloudX (GCX) — cloud infra platform at C:\\Users\\dhira\\GCX. VM/DB/K8s with Web3 payments, monorepo, agent swarm workflow."
metadata: 
  node_type: memory
  type: project
  originSessionId: 1b1255f5-3bc7-445c-a98b-7ad94e35c868
---

GoCloudX (GCX) is a cloud infrastructure platform (VMs, managed DBs, Kubernetes) with Web3 payments (XDC, ETH, etc.) and fiat (Stripe, PayPal, Razorpay). Repo at `C:\Users\dhira\GCX`.

**Tech:** Next.js 14, Fastify, Prisma/PostgreSQL, Redis/BullMQ, ClickHouse, CloudStack, TypeScript monorepo (pnpm + Turbo).

**Structure:** `apps/web` (port 3000), `apps/api` (port 3001), `apps/provisioner` (port 3003), `packages/database|shared|ui|queue|emails`.

**Agent workflow:** SWARM.md defines 3 lanes — `lane:swarm` (127 issues, Sonnet, unattended), `lane:judgement` (64, Opus/Fable or human), `lane:frozen` (25, blocked). Max 10 open agent PRs at once.

**CI is broken:** `build.yml` changes job fails → typecheck/build skipped. Verify locally only.

**Verification baseline (must not regress):**
- `pnpm --filter api test`: 2181 pass, 2 pre-existing fails (rate-limit mock bug)
- `pnpm --filter web test`: 774 passing
- `tsc -p apps/web`: 0 errors (hard gate, #1512)
- `tsc -p apps/api`: 16 pre-existing errors
- `bash scripts/ui-gates.sh`: PASS
- `pnpm --filter api lint` / `pnpm --filter web lint`: PASS
- OpenAPI gates (if touching api routes): `pnpm openapi:export && pnpm openapi:check && pnpm openapi:lint`

**Past incidents:**
- Agent killed shared nginx (host runs other products on :80/:443) — absolute rule: never stop/restart processes you didn't start
- Worktree `git stash` is shared across all worktrees — commit instead
- Duplicate work: 3 agents fixed same bug independently; check open branches before starting
- 1 branch silently would have reverted an already-merged fix — rebase before assuming branch is current

**Active issues from NOTES.md (2026-12-15):**
- PR #7902 port forwarding: `border-error` → `border-danger`, elastic IP leak on failure
- Boot log tab not fixed — needs `CONSOLE_LOG_PROXY_URL` + serial log proxy
- SSH/elastic IPs: all VMs get private IPs; Anil needs to add public IP pool in CloudStack
- Storage tiers table empty → root disk pricing not showing in deploy summary

**Why:** Needed to map Claude Academy course chapters to GCX-specific automation and issue-fixing workflows.
**How to apply:** Use this for issue triage, hook design, verification skill authoring, and PR review scope decisions.
