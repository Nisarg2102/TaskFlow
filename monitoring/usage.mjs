import { pathToFileURL } from 'node:url';
import { inWindow } from './worker.mjs';

// Use a workspace-wide Render dashboard reading. Probe counts cannot establish billed time.
export function estimate(used, days, season, extra = 0) {
  if (
    ![used, days, extra].every((n) => Number.isFinite(n) && n >= 0) ||
    !Number.isInteger(days) ||
    days > 31 ||
    !['normal', 'peak'].includes(season)
  )
    throw Error(
      'Expected used hours, remaining full days (0–31), normal or peak and optional additional hours',
    );
  const slots = Array.from({ length: 288 }, (_, i) => i * 300000).filter(
    (time) => inWindow(time, season),
  ).length;
  // Last request is five minutes before close. Allow 15 minutes idle after it.
  const projected = used + (days * 2 * (slots * 5 + 10)) / 60 + extra;
  return {
    used,
    remaining: Math.max(0, 750 - used),
    projectedHours: Number(projected.toFixed(2)),
    warning:
      used >= 750
        ? 'EXHAUSTED'
        : projected >= 750
          ? 'AT RISK'
          : used >= 600
            ? '80% USED'
            : 'WITHIN ESTIMATE',
  };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [used, days, season, extra = '0'] = process.argv.slice(2);
  console.log(estimate(Number(used), Number(days), season, Number(extra)));
}
