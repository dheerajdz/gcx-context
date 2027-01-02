#!/usr/bin/env node
// Generate productivity SVG charts and PRODUCTIVITY.md from daily work logs.
// Uses only Node.js built-ins. Run from the repo root:
//   node scripts/generate-charts.mjs

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dailyRoot = join(root, "daily-work");
const chartDir = join(root, "assets", "charts");
mkdirSync(chartDir, { recursive: true });

const COLORS = {
  text: "#0f172a",
  muted: "#64748b",
  axis: "#94a3b8",
  grid: "#e2e8f0",
  bar: "#2563eb",
  barAlt: "#16a34a",
  warn: "#f59e0b",
  bg: "#ffffff",
};

function listDailyFiles() {
  const files = [];
  for (const year of readdirSync(dailyRoot, { withFileTypes: true })) {
    if (!year.isDirectory()) continue;
    const yDir = join(dailyRoot, year.name);
    for (const month of readdirSync(yDir, { withFileTypes: true })) {
      if (!month.isDirectory()) continue;
      const mDir = join(yDir, month.name);
      for (const f of readdirSync(mDir)) {
        if (/^\d{4}-\d{2}-\d{2}\.md$/.test(f)) files.push({ path: join(mDir, f), date: f.slice(0, 10) });
      }
    }
  }
  files.sort((a, b) => a.date.localeCompare(b.date));
  return files;
}

function parseDaily(file) {
  const text = readFileSync(file.path, "utf8");
  const day = { date: file.date, tasks: null, hours: null, prs: {}, mapped: 0, unmapped: 0 };

  const tasksMatch = text.match(/\|\s*Number of tasks completed\s*\|\s*([^|]+?)\s*\|/i);
  if (tasksMatch && /^\d+$/.test(tasksMatch[1])) day.tasks = Number(tasksMatch[1]);

  const hoursMatch = text.match(/\|\s*Total verified working hours\s*\|\s*([^|]+?)\s*\|/i);
  if (hoursMatch) {
    const v = hoursMatch[1].trim();
    const m = v.match(/^(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)?$/i);
    if (m) day.hours = Number(m[1]);
  }

  // Section E issue/PR table rows: | Issue | [#123](url) | [title](url) | PR | Status |
  const issueRe = /^\|\s*Issue\s*\|[^|]*\|\s*[^|]*\|\s*([^|]*?)\s*\|\s*[^|]*\s*\|\s*$/gm;
  let m;
  while ((m = issueRe.exec(text)) !== null) {
    const ref = m[1].trim();
    if (!ref || /^none\b/i.test(ref) || ref === "—" || ref === "-") {
      day.unmapped += 1;
    } else {
      day.mapped += 1;
      const pr = ref.match(/#(\d+)/);
      if (pr) day.prs[`#${pr[1]}`] = (day.prs[`#${pr[1]}`] || 0) + 1;
    }
  }
  return day;
}

function escapeXml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function barChartSvg({ title, data, color = COLORS.bar, valueSuffix = "", emptyMessage = "No data yet" }) {
  const W = 760, H = 340, left = 56, right = 24, top = 52, bottom = 64;
  const plotW = W - left - right, plotH = H - top - bottom;
  const max = Math.max(1, ...data.map((d) => d.value));
  const niceMax = Math.ceil(max);
  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeXml(title)}">`);
  parts.push(`<rect width="${W}" height="${H}" fill="${COLORS.bg}"/>`);
  parts.push(`<text x="${left}" y="30" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="600" fill="${COLORS.text}">${escapeXml(title)}</text>`);

  const hasData = data.some((d) => d.value > 0);
  if (!hasData) {
    parts.push(`<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="15" fill="${COLORS.muted}">${escapeXml(emptyMessage)}</text>`);
    parts.push(`</svg>`);
    return parts.join("\n");
  }

  // Y grid and labels
  const ticks = 4;
  for (let i = 0; i <= ticks; i++) {
    const val = (niceMax * i) / ticks;
    const y = top + plotH - (plotH * i) / ticks;
    parts.push(`<line x1="${left}" y1="${y}" x2="${W - right}" y2="${y}" stroke="${COLORS.grid}" stroke-width="1"/>`);
    const label = Number.isInteger(val) ? String(val) : val.toFixed(1);
    parts.push(`<text x="${left - 10}" y="${y + 4}" text-anchor="end" font-family="Segoe UI, Arial, sans-serif" font-size="11" fill="${COLORS.muted}">${label}</text>`);
  }

  // Bars
  const n = data.length;
  const slot = plotW / Math.max(n, 1);
  const barW = Math.max(18, Math.min(64, slot * 0.6));
  data.forEach((d, i) => {
    const h = (plotH * d.value) / niceMax;
    const x = left + slot * i + (slot - barW) / 2;
    const y = top + plotH - h;
    parts.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${color}"/>`);
    if (d.value > 0) {
      parts.push(`<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="600" fill="${COLORS.text}">${escapeXml(d.label)}${escapeXml(valueSuffix)}</text>`);
    }
    // X labels (short date)
    const angle = n > 8 ? -35 : 0;
    const lx = left + slot * i + slot / 2;
    const ly = top + plotH + 20;
    if (angle !== 0) {
      parts.push(`<text x="${lx.toFixed(1)}" y="${ly}" text-anchor="end" transform="rotate(${angle} ${lx.toFixed(1)} ${ly})" font-family="Segoe UI, Arial, sans-serif" font-size="11" fill="${COLORS.muted}">${escapeXml(d.date)}</text>`);
    } else {
      parts.push(`<text x="${lx.toFixed(1)}" y="${ly}" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="11" fill="${COLORS.muted}">${escapeXml(d.date)}</text>`);
    }
  });

  // Axes
  parts.push(`<line x1="${left}" y1="${top + plotH}" x2="${W - right}" y2="${top + plotH}" stroke="${COLORS.axis}" stroke-width="1.5"/>`);
  parts.push(`<line x1="${left}" y1="${top}" x2="${left}" y2="${top + plotH}" stroke="${COLORS.axis}" stroke-width="1.5"/>`);
  parts.push(`</svg>`);
  return parts.join("\n");
}

function horizontalBarSvg({ title, data, color = COLORS.barAlt, emptyMessage = "No data yet" }) {
  const W = 760, H = 80 + data.length * 44, left = 90, right = 70, top = 56;
  const plotW = W - left - right;
  const max = Math.max(1, ...data.map((d) => d.value));
  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeXml(title)}">`);
  parts.push(`<rect width="${W}" height="${H}" fill="${COLORS.bg}"/>`);
  parts.push(`<text x="24" y="32" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="600" fill="${COLORS.text}">${escapeXml(title)}</text>`);
  if (!data.length || !data.some((d) => d.value > 0)) {
    parts.push(`<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="15" fill="${COLORS.muted}">${escapeXml(emptyMessage)}</text>`);
  } else {
    data.forEach((d, i) => {
      const y = top + i * 44;
      const w = (plotW * d.value) / max;
      parts.push(`<text x="${left - 12}" y="${y + 19}" text-anchor="end" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="${COLORS.text}">${escapeXml(d.label)}</text>`);
      parts.push(`<rect x="${left}" y="${y}" width="${plotW}" height="26" rx="4" fill="${COLORS.grid}"/>`);
      parts.push(`<rect x="${left}" y="${y}" width="${Math.max(2, w).toFixed(1)}" height="26" rx="4" fill="${color}"/>`);
      parts.push(`<text x="${(left + w + 8).toFixed(1)}" y="${y + 19}" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="600" fill="${COLORS.text}">${d.value}</text>`);
    });
  }
  parts.push(`</svg>`);
  return parts.join("\n");
}

function writeChart(name, svg) {
  writeFileSync(join(chartDir, name), svg + "\n");
}

const days = listDailyFiles().map(parseDaily);

// Chart 1: tasks completed per day
writeChart(
  "daily-tasks.svg",
  barChartSvg({
    title: "Tasks completed per day",
    data: days.map((d) => ({ date: d.date, label: d.tasks === null ? "" : String(d.tasks), value: d.tasks ?? 0 })),
    emptyMessage: "No completed tasks recorded yet",
  })
);

// Chart 2: verified work hours per day
const hourDays = days.filter((d) => d.hours !== null && d.hours > 0);
writeChart(
  "daily-hours.svg",
  barChartSvg({
    title: "Verified work hours per day",
    data: hourDays.map((d) => ({ date: d.date, label: Number.isInteger(d.hours) ? String(d.hours) : d.hours.toFixed(1), value: d.hours })),
    color: COLORS.warn,
    valueSuffix: " h",
    emptyMessage: "No hours captured yet (logs use 'Not captured')",
  })
);

// Chart 3: issues mapped per PR (across all days)
const prTotals = {};
for (const d of days) for (const [pr, count] of Object.entries(d.prs)) prTotals[pr] = (prTotals[pr] || 0) + count;
const prData = Object.entries(prTotals)
  .map(([label, value]) => ({ label, value }))
  .sort((a, b) => b.value - a.value);
writeChart(
  "issues-by-pr.svg",
  horizontalBarSvg({ title: "Issues mapped to each PR", data: prData })
);

// Chart 4: mapped vs unmapped issues
const totalMapped = days.reduce((s, d) => s + d.mapped, 0);
const totalUnmapped = days.reduce((s, d) => s + d.unmapped, 0);
writeChart(
  "issue-mapping.svg",
  horizontalBarSvg({
    title: "Issue mapping status",
    data: [
      { label: "Mapped to PR", value: totalMapped },
      { label: "No PR yet", value: totalUnmapped },
    ],
    color: COLORS.bar,
  })
);

// Dashboard markdown
const totalTasks = days.reduce((s, d) => s + (d.tasks || 0), 0);
const capturedHours = days.reduce((s, d) => s + (d.hours || 0), 0);
const totalDays = days.length;

const rows = days
  .slice()
  .reverse()
  .map((d) => `| ${d.date} | ${d.tasks === null ? "Not captured" : d.tasks} | ${d.hours === null ? "Not captured" : d.hours.toFixed(2) + " h"} | ${d.mapped} | ${d.unmapped} |`)
  .join("\n");

const md = `# Productivity Dashboard

Auto-generated from \`daily-work/\` logs. Do not edit this file by hand. Regenerate it with:

\`\`\`bash
node scripts/generate-charts.mjs
\`\`\`

## Summary
| Metric | Value |
|---|---|
| Days recorded | ${totalDays} |
| Tasks completed (total) | ${totalTasks} |
| Verified work hours (total) | ${capturedHours > 0 ? capturedHours.toFixed(2) + " h" : "Not captured yet"} |
| Issues mapped to PRs | ${totalMapped} |
| Issues with no PR | ${totalUnmapped} |

> Hours show "Not captured" when a daily log has no recorded start and end times. Future logs record timestamps and hours.

## Tasks completed per day
![Tasks completed per day](assets/charts/daily-tasks.svg)

## Verified work hours per day
![Verified work hours per day](assets/charts/daily-hours.svg)

## Issues mapped to each PR
![Issues mapped to each PR](assets/charts/issues-by-pr.svg)

## Issue mapping status
![Issue mapping status](assets/charts/issue-mapping.svg)

## Daily data
| Date | Tasks completed | Hours | Issues mapped | Issues unmapped |
|---|---|---|---|---|
${rows}
`;

writeFileSync(join(root, "PRODUCTIVITY.md"), md);
console.log(`Generated 4 charts and PRODUCTIVITY.md from ${totalDays} daily log(s).`);
