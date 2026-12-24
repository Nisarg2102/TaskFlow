import type { TaskAgeBucketKey } from '@tasky/contracts';
import type { WorkloadItem } from '@tasky/contracts';

export const CHART_COLORS = {
  primaryMaroon: '#800020',
  darkMaroon: '#600019',
  mediumMaroon: '#A33B54',
  softMaroon: '#BD7185',
  lightMaroon: '#DFB6C1',
  paleMaroon: '#EEDCE1',
  normalSlate: '#94A3B8',
  gridStroke: '#E2E8F0',
  axisText: '#64748B',
  ink: '#1A1C1E',
  surface: '#FFFFFF',
  status: {
    ASSIGNED: '#64748B',
    IN_PROGRESS: '#800020',
    UNDER_REVIEW: '#D4A044',
    REOPENED: '#C96A57',
  },
  age: {
    '0-2': '#EEDCE1',
    '3-7': '#DFB6C1',
    '8-15': '#BD7185',
    '16-30': '#A33B54',
    '30+': '#600019',
  },
} as const;

export const MAROON_SHADE_SCALE = [
  CHART_COLORS.paleMaroon,
  CHART_COLORS.lightMaroon,
  CHART_COLORS.softMaroon,
  CHART_COLORS.mediumMaroon,
  CHART_COLORS.primaryMaroon,
  CHART_COLORS.darkMaroon,
] as const;

/** Safe percentage rounded to 1 decimal place without NaN or Infinity. */
export function safePercent(count: number, total: number): number {
  if (!Number.isFinite(count) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }
  return Math.round((count / total) * 1000) / 10;
}

export function formatPercent(count: number, total: number): string {
  const pct = safePercent(count, total);
  return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
}

/** Selects a maroon shade & contrasting foreground text color for a normalized [0..1] intensity. */
export function getMaroonShade(ratio: number): {
  readonly fill: string;
  readonly textColor: string;
} {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
  if (clamped >= 0.8) {
    return { fill: CHART_COLORS.darkMaroon, textColor: '#FFFFFF' };
  }
  if (clamped >= 0.6) {
    return { fill: CHART_COLORS.primaryMaroon, textColor: '#FFFFFF' };
  }
  if (clamped >= 0.4) {
    return { fill: CHART_COLORS.mediumMaroon, textColor: '#FFFFFF' };
  }
  if (clamped >= 0.22) {
    return { fill: CHART_COLORS.softMaroon, textColor: '#1A1C1E' };
  }
  if (clamped >= 0.1) {
    return { fill: CHART_COLORS.lightMaroon, textColor: '#1A1C1E' };
  }
  return { fill: CHART_COLORS.paleMaroon, textColor: '#1A1C1E' };
}

export interface NormalizedTrendPoint {
  readonly bucket: string;
  readonly label: string;
  readonly generatedCount: number;
  readonly completedCount?: number;
}

function addUtcDays(isoDate: string, days: number): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return undefined;
  const d = new Date(`${isoDate}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return undefined;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function addMonths(yearMonth: string, months: number): string | undefined {
  if (!/^\d{4}-\d{2}$/.test(yearMonth)) return undefined;
  const [yStr, mStr] = yearMonth.split('-');
  const y = Number(yStr);
  const m = Number(mStr) - 1 + months;
  const d = new Date(Date.UTC(y, m, 1));
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString().slice(0, 7);
}

export function formatTrendLabel(
  bucket: string,
  granularity: 'DAY' | 'WEEK' | 'MONTH',
): string {
  if (granularity === 'MONTH') {
    const [y, m] = bucket.split('-');
    return `${m}/${y}`;
  }
  const [y, m, d] = bucket.split('-');
  if (!y || !m || !d) return bucket;
  return granularity === 'WEEK' ? `Wk ${d}/${m}` : `${d}/${m}`;
}

/**
 * Fills zero-count intervals between earliest and latest trend buckets (capped safely)
 * so area charts represent continuous time accurately without distorting totals.
 */
export function normalizeTrendSeries(
  points: ReadonlyArray<{
    readonly bucket: string;
    readonly generatedCount: number;
    readonly completedCount?: number;
  }>,
  granularity: 'DAY' | 'WEEK' | 'MONTH',
  includeCompleted: boolean,
): {
  readonly series: NormalizedTrendPoint[];
  readonly totalGenerated: number;
  readonly peakGenerated: number;
} {
  if (points.length === 0) {
    return { series: [], totalGenerated: 0, peakGenerated: 0 };
  }

  let totalGenerated = 0;
  let peakGenerated = 0;
  const byBucket = new Map<
    string,
    { generatedCount: number; completedCount?: number }
  >();
  for (const pt of points) {
    totalGenerated += pt.generatedCount;
    if (pt.generatedCount > peakGenerated) {
      peakGenerated = pt.generatedCount;
    }
    byBucket.set(pt.bucket, {
      generatedCount: pt.generatedCount,
      ...(includeCompleted ? { completedCount: pt.completedCount ?? 0 } : {}),
    });
  }

  const sortedKeys = Array.from(byBucket.keys()).sort();
  const first = sortedKeys[0]!;
  const last = sortedKeys[sortedKeys.length - 1]!;
  const filled: NormalizedTrendPoint[] = [];

  if (sortedKeys.length === 1) {
    const entry = byBucket.get(first)!;
    return {
      series: [
        {
          bucket: first,
          label: formatTrendLabel(first, granularity),
          generatedCount: entry.generatedCount,
          ...(includeCompleted
            ? { completedCount: entry.completedCount ?? 0 }
            : {}),
        },
      ],
      totalGenerated,
      peakGenerated,
    };
  }

  let cursor: string | undefined = first;
  let guard = 0;
  const maxFilledSteps = 90;
  let abortedInvalid = false;
  while (cursor !== undefined && cursor <= last && guard < maxFilledSteps) {
    const existing = byBucket.get(cursor);
    filled.push({
      bucket: cursor,
      label: formatTrendLabel(cursor, granularity),
      generatedCount: existing?.generatedCount ?? 0,
      ...(includeCompleted
        ? { completedCount: existing?.completedCount ?? 0 }
        : {}),
    });
    if (cursor === last) break;
    const nextCursor: string | undefined =
      granularity === 'DAY'
        ? addUtcDays(cursor, 1)
        : granularity === 'WEEK'
          ? addUtcDays(cursor, 7)
          : addMonths(cursor, 1);
    if (!nextCursor) {
      abortedInvalid = true;
      break;
    }
    cursor = nextCursor;
    guard += 1;
  }

  // If sparse range exceeded cap or bucket format was non-ISO, fall back cleanly to raw sorted points.
  if (abortedInvalid || cursor === undefined || cursor < last) {
    return {
      series: sortedKeys.map((bucket) => {
        const entry = byBucket.get(bucket)!;
        return {
          bucket,
          label: formatTrendLabel(bucket, granularity),
          generatedCount: entry.generatedCount,
          ...(includeCompleted
            ? { completedCount: entry.completedCount ?? 0 }
            : {}),
        };
      }),
      totalGenerated,
      peakGenerated,
    };
  }

  return { series: filled, totalGenerated, peakGenerated };
}

/** Maps an age bucket to exact Asia/Kolkata generation date filter bounds for Task Log drill-down. */
export function computeAgeDateRange(
  bucket: TaskAgeBucketKey,
  todayKolkataIso: string,
): { readonly dateFrom?: string; readonly dateTo?: string } {
  if (bucket === '0-2') {
    return {
      dateFrom: addUtcDays(todayKolkataIso, -2),
      dateTo: todayKolkataIso,
    };
  }
  if (bucket === '3-7') {
    return {
      dateFrom: addUtcDays(todayKolkataIso, -7),
      dateTo: addUtcDays(todayKolkataIso, -3),
    };
  }
  if (bucket === '8-15') {
    return {
      dateFrom: addUtcDays(todayKolkataIso, -15),
      dateTo: addUtcDays(todayKolkataIso, -8),
    };
  }
  if (bucket === '16-30') {
    return {
      dateFrom: addUtcDays(todayKolkataIso, -30),
      dateTo: addUtcDays(todayKolkataIso, -16),
    };
  }
  return {
    dateTo: addUtcDays(todayKolkataIso, -31),
  };
}

export interface PackedBubbleNode {
  readonly item: WorkloadItem;
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly fill: string;
  readonly textColor: string;
}

/**
 * Deterministic non-overlapping circle-packing layout whose circle areas are proportional
 * to active unfinished task counts. Bounds are normalized inside [0..width] x [0..height].
 */
export function packWorkloadBubbles(
  items: readonly WorkloadItem[],
  width = 520,
  height = 300,
): PackedBubbleNode[] {
  const active = items
    .filter((item) => item.unfinishedTasks > 0)
    .slice()
    .sort((a, b) => {
      if (b.unfinishedTasks !== a.unfinishedTasks) {
        return b.unfinishedTasks - a.unfinishedTasks;
      }
      return a.fullName.localeCompare(b.fullName);
    });

  if (active.length === 0) {
    return [];
  }

  const maxCount = active[0]!.unfinishedTasks;
  const totalSqrt = active.reduce(
    (sum, item) => sum + Math.sqrt(item.unfinishedTasks),
    0,
  );

  // Target total area ~42% of container area for balanced whitespace + padding.
  const targetArea = width * height * 0.42;
  const areaPerUnit =
    totalSqrt > 0
      ? targetArea / active.reduce((s, i) => s + i.unfinishedTasks, 0)
      : 1;

  const rawRadii = active.map((item) => {
    const r = Math.sqrt((item.unfinishedTasks * areaPerUnit) / Math.PI);
    return Math.max(16, Math.min(Math.min(width, height) * 0.24, r));
  });

  // Scale uniformly down if largest single or packed sum would crowd the viewport.
  const maxAllowedRadius = Math.min(width, height) * 0.22;
  const maxRaw = Math.max(...rawRadii, 1);
  const scale = maxRaw > maxAllowedRadius ? maxAllowedRadius / maxRaw : 1;
  const radii = rawRadii.map((r) => Math.max(14, r * scale));

  const padding = 6;
  const placed: Array<{ x: number; y: number; r: number }> = [];

  for (let idx = 0; idx < active.length; idx += 1) {
    const r = radii[idx]!;
    if (idx === 0) {
      placed.push({ x: 0, y: 0, r });
      continue;
    }

    let bestPos: { x: number; y: number; dist: number } | null = null;
    const stepAngle = Math.PI / 18; // 10 deg increments, deterministic

    // Candidate rings: tangent to each existing circle, or fallback spiral
    for (let j = 0; j < placed.length; j += 1) {
      const anchor = placed[j]!;
      const targetDist = anchor.r + r + padding;
      for (let angle = 0; angle < Math.PI * 2; angle += stepAngle) {
        const cx = anchor.x + Math.cos(angle) * targetDist;
        const cy = anchor.y + Math.sin(angle) * targetDist;

        let overlaps = false;
        for (let k = 0; k < placed.length; k += 1) {
          const other = placed[k]!;
          const dx = cx - other.x;
          const dy = cy - other.y;
          const minDist = r + other.r + padding - 0.25;
          if (dx * dx + dy * dy < minDist * minDist) {
            overlaps = true;
            break;
          }
        }
        if (!overlaps) {
          // Slight horizontal ellipse preference matching card aspect ratio (width > height)
          const aspectDist =
            (cx / (width / height)) * (cx / (width / height)) + cy * cy;
          if (!bestPos || aspectDist < bestPos.dist) {
            bestPos = { x: cx, y: cy, dist: aspectDist };
          }
        }
      }
    }

    if (bestPos) {
      placed.push({ x: bestPos.x, y: bestPos.y, r });
    } else {
      const fallbackDist =
        Math.max(...placed.map((p) => Math.hypot(p.x, p.y) + p.r)) +
        r +
        padding;
      placed.push({ x: fallbackDist, y: 0, r });
    }
  }

  // Fit packed cluster cleanly inside [margin .. width-margin] x [margin .. height-margin]
  const margin = 10;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of placed) {
    if (p.x - p.r < minX) minX = p.x - p.r;
    if (p.x + p.r > maxX) maxX = p.x + p.r;
    if (p.y - p.r < minY) minY = p.y - p.r;
    if (p.y + p.r > maxY) maxY = p.y + p.r;
  }

  const clusterW = Math.max(1, maxX - minX);
  const clusterH = Math.max(1, maxY - minY);
  const availW = Math.max(40, width - margin * 2);
  const availH = Math.max(40, height - margin * 2);
  const fitScale = Math.min(1, availW / clusterW, availH / clusterH);

  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  return active.map((item, idx) => {
    const p = placed[idx]!;
    const ratio = maxCount > 0 ? item.unfinishedTasks / maxCount : 0;
    const { fill, textColor } = getMaroonShade(ratio);
    return {
      item,
      x: width / 2 + (p.x - centerX) * fitScale,
      y: height / 2 + (p.y - centerY) * fitScale,
      r: Math.max(10, p.r * fitScale),
      fill,
      textColor,
    };
  });
}
