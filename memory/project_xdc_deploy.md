---
name: project-xdc-deploy
description: "XDC node marketplace deploy flow — khatiya's deployment, bugs found and fixed, workarounds needed each session"
metadata: 
  node_type: memory
  type: project
  originSessionId: 04ca45a9-9287-43aa-8124-b68cada08dea
---

## XDC Node Deploy Flow — Ongoing Work (2026-12-20)

### User
khatiya — `khatiyabhagyashree@gmail.com`, userId `9dfc7b79-a765-43f0-adca-fcbf79a9f32b`  
Cookie jar at `/tmp/khatiya-cookies.txt` (refresh token valid ~30 days)

### DB patches needed every session (not in migrations)
Run these after every docker restart before any deploy works:
```sql
UPDATE zones SET endpoint_id = 'a8b27638-d2e3-4839-a0fe-7bc8e5a3944f' WHERE cs_zone_id = '0682d694-d50e-4e6c-82f9-6b9db0d4f45e';
UPDATE service_offerings SET endpoint_id = 'a8b27638-d2e3-4839-a0fe-7bc8e5a3944f' WHERE endpoint_id IS NULL AND is_active = true AND is_system = false;
UPDATE templates SET endpoint_id = 'a8b27638-d2e3-4839-a0fe-7bc8e5a3944f' WHERE endpoint_id IS NULL AND is_active = true;
```
Postgres: `docker exec gcx-postgres psql -U gcx -d gcx` (port 5435 on host)

### Deploy params (always use these)
- `serviceOfferingId`: `db61861e-db40-4e7c-bb48-af3da2018192` (gcx-4c8g, CS UUID)
- `zoneId`: `0682d694-d50e-4e6c-82f9-6b9db0d4f45e` (CS zone UUID for XDC05)
- Template: Alpine 3.21 `efceb1f6-dd8d-4997-ab68-0376b7de35ba`
- Endpoint: `a8b27638-d2e3-4839-a0fe-7bc8e5a3944f` (cs-gocloudx-dev)
- Public IP: `185.180.220.183`

### User patches needed once per account
```sql
UPDATE users SET kyc_verified = true WHERE id = '9dfc7b79-a765-43f0-adca-fcbf79a9f32b';
UPDATE users SET first_paid_at = NOW() - INTERVAL '30 days' WHERE id = '9dfc7b79-a765-43f0-adca-fcbf79a9f32b';
```

### Bugs fixed in code (in `app-marketplace.service.ts`)
1. `hydrateDeployment` — `accessUrl` now prefers `endpointIp:endpointPort` over private VM IP (#7956 partial)
2. `renderUserData` — gcxterm user now gets `shell: /bin/sh` (was `/bin/bash`, not in Alpine's /etc/shells)
3. `renderUserData` — added runcmd fallback that creates gcxterm user via `adduser` if the cloud-init `users:` module was skipped (Alpine doesn't enable it by default) → **#7959**

### Still needs fixing (not in code yet)
- `exposeDeploymentEndpoint` stale 30s cache: zone→endpoint=null cached at API start, causes APP port to silently not get assigned. Workaround: run `expose-xdc-port.ts` script manually after deploy.
- Zone/offering/template `endpoint_id` not in migrations → resets on docker restart. Needs Prisma migration.
- Admin session CSRF: `f0aa51162df5162193690068fa35edbfc3f91354029351a510bfc331c8fe79c7` (may expire)

### Manual expose-port script
`C:\Users\dhira\GCX\apps\api\src\scripts\expose-xdc-port.ts`
Run with: `DATABASE_URL="postgresql://gcx:gcx_password@localhost:5435/gcx" ENCRYPTION_KEY="gcx-dev-encryption-key-32-chars!" npx tsx src/scripts/expose-xdc-port.ts`
Update the constants (DEPLOYMENT_ID, CS_VM_ID, VM_PRIVATE_IP) for each new deploy.

### Open issues filed
- #7949 — assignPublicSshPort null endpoint guard
- #7952 — cloud-init runcmd failures appear as RUNNING
- #7956 — XDC05 public endpoint not auto-assigned  
- #7959 — Alpine cloud-init users module skipped → gcxterm never created

**Why:** Needed to track the exact state of khatiya's XDC node deploy flow across sessions.  
**How to apply:** Run the DB patches first, check khatiya's cookie expiry, then deploy. Expect exposeDeploymentEndpoint to fail and need manual fix.
