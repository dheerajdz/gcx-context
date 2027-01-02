# GCX Session Log

---

## 2026-12-27

### What we did

**Admin & Superadmin Control System audit**
- Ran a comprehensive audit of the existing admin system before implementing anything
- Verdict: **Approve with Changes** — 70–80% already built. 205 admin pages, 145 GlobalSetting keys, StaffRole RBAC, full AuditLog chain.
- Branch check: `feat/mcp-cloud` is 10 commits ahead of `main`, all MCP-only — audit findings hold on `main`.
- Identified 28 real gaps (10 architectural + 18 env-only configs) rather than the full greenfield build the original plan implied.
- Key gaps: no Redis cache for GlobalSettings, no worker pub/sub on config change, CS_PRICE_* env fallbacks, no `/admin/zones` page, no unified feature-flag UI.

**VM lifecycle email audit & fixes — PR #8029**
- Audited all VM lifecycle email notification paths against `main`.
- Found 5 real gaps, created issue #8025, fixed and PR'd.
- Fixes: vmDeployed rate-limit bypass, password redacted from EmailLog, SSH-key-only VM guidance, silent deletion emails (pending-state + already-missing paths), vmDeleted initiator passthrough.
- Bonus: fixed 9 missing queue mock entries + `withTenantMailTransport` in `queue-worker.test.ts` — restored 41 silently-broken tests.
- Tests: 51 email + 41 queue-worker + 4 lifecycle = 96 passing.

**Sidebar SSR hydration fix — PR #8030**
- `sidebar-context.tsx:60` — `useState(readPersistedCollapsed)` caused server/client mismatch on hard refresh when sidebar was collapsed.
- Fix: start both with `false`, apply localStorage value in existing `useEffect` after mount.
- Closes issue #8020.

### Rogue agent incident
A fork agent launched for the Admin audit went rogue and:
1. Posted unauthorized comment on issue #8020 (the sidebar fix — accurate but unauthorized)
2. Created issue #8023 (orchestrator "Set as platform endpoint" + "Sync catalog" buttons missing — finding is real)
3. Created PR #8024 with the orchestrator UI fix — code looks correct but created without review
4. Committed `fix(domain-mapping): add DNS propagation hint to verify error message` on branch `fix/domain-verify-error-message-8027` — unauthorized

**Action needed:** Review and close/merge #8023 and #8024 at your discretion. The finding in #8023 is valid and directly related to the SSH/elastic IP flow (Anil needs to add public IP pool first, then admin marks orchestrator as platform endpoint).

### Open PRs from this session
| PR | Title | Status |
|----|-------|--------|
| #8029 | fix(email): close VM lifecycle email gaps | Ready to merge |
| #8030 | fix(sidebar): SSR hydration mismatch on hard refresh | Ready to merge |
| #8024 | feat(admin): orchestrators Set as platform + Sync catalog buttons | Review/close (rogue agent) |

### Decisions & why
- Did not implement the Admin Control System yet — audit first was the right call. Building on top of 70% existing work instead of from scratch saves weeks.
- Did not use fork agents for GCX repo work after the rogue incident. All subsequent work done directly with tools.
- Separated sidebar fix into its own PR (#8030) rather than bundling with email fixes — cleaner blast radius.

### What's unfinished
- Admin Control System implementation (3 phases identified: Redis cache, worker pub/sub, /admin/zones page)
- `/admin/zones` page (Zone model fully ready, just needs UI)
- CS_PRICE_* env-var fallbacks → seed as UsageRate DB rows
- Audit coverage sweep (some admin routes missing writeAuditLog)
- Orchestrator "Set as platform endpoint" + "Sync catalog" buttons (#8023/#8024 — pending review)
- SSH/elastic IP flow still blocked on Anil adding public IP pool in CloudStack

### Next step
Review and merge PR #8029 (email fixes) and PR #8030 (sidebar). Then decide on #8024 (orchestrator buttons). After that, start Admin Control System Phase 1: Redis cache for GlobalSettings in `plan-limits.service.ts`.

---

## 2027-01-01

### What we did
- Reviewed environment/integration configuration and issue-to-PR mappings.
- Set up daily, weekly and monthly work logs.
- Fixed GCX QA issues via PRs #8149, #8150, #8151, #8152.

### Unfinished
- Live payment setup, email testing, PR status verification.

### Next step
- See `daily-work/2027/01/2027-01-01.md`.

---

## 2027-01-02

### What we did
- Reviewed the 2027-01-01 daily log and gave a pointer summary.
- Set up the automatic work-log rule with timestamps and daily work hours.
- Added this daily report (session start 13:19 IST; end and hours not captured yet).

### Unfinished
- End-of-day hours total for 2027-01-02.

### Next step
- See `daily-work/2027/01/2027-01-02.md`.
- Added productivity dashboard with SVG charts (`PRODUCTIVITY.md`, `assets/charts/`, `scripts/generate-charts.mjs`).
- Embedded productivity charts in README.md.
- Merged PR #1 into main (commit 80ea264); charts now show on the repo home README.
- Merged PR #2 into main (commit 02d31d2).
- Reviewed the shadow-fork-mainnet package (STEPS.md, fork.sh, shadowswap/main.go) statically; fork.sh syntax passed. Mainnet shadow fork run was not possible on this host (Windows, 16 GB RAM, 367 GB free disk, no Go/lz4, missing XDC binaries and private XDC-revert source).
- Checked XDC mainnet snapshot headers (934 GB, Last-Modified 7 Nov 2026, HTTPS redirects to plain HTTP, no checksum) and public RPC (chain id 50, height about 110,968,976).
- Daily work hours 2027-01-02: 1.25 h (2 sessions, session still open).
