---
name: worklog-session-tracking
description: "Before every session ends, write a pending worklog JSON so the Stop hook can append a row to worklog.xlsx"
metadata: 
  node_type: memory
  type: feedback
  originSessionId: 1baba6a3-3917-4e01-8294-c111f48666d3
---

At the **end of every session** (or when wrapping up), write `C:\Users\dhira\.claude\pending-worklog.json` with this structure:

```json
{
  "date": "30 Dec 2026",
  "day": "Tue",
  "start_time": "10:00",
  "end_time": "23:11",
  "hours": 7.5,
  "tasks": "One-line summary of everything done this session",
  "issues_prs": "#8084, #8085, #8087",
  "notes": "Any blockers, decisions, or next steps"
}
```

The Stop hook runs `python C:\Users\dhira\worklog_append.py` automatically, reads this file, and appends a formatted row to `C:\Users\dhira\worklog.xlsx`.

**Rules:**
- Always write this file before the session ends — the hook reads it immediately after Claude stops
- `start_time` / `end_time` = wall-clock times of this session (24h format HH:MM)
- `hours` = decimal hours worked (e.g. 7.5)
- `tasks` = plain English, what was actually done (not what was asked)
- `issues_prs` = comma-separated GitHub references if any
- Never write private keys, passwords, or credentials to this file
- If the session was short / no real work done, still write the file with an honest summary

**Why:** User explicitly requested automatic daily work tracking with timestamps in Excel. [[notes-md-session-log]]
