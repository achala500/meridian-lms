import type { SubmissionRecord } from './types.js';

export type RewardTierName =
  | 'Quark'
  | 'Electron'
  | 'Atom'
  | 'Photon'
  | 'Supernova'
  | 'Singularity';

export const REWARD_TIERS: { name: RewardTierName; minPoints: number; maxPoints: number | null }[] = [
  { name: 'Quark', minPoints: 0, maxPoints: 499 },
  { name: 'Electron', minPoints: 500, maxPoints: 1499 },
  { name: 'Atom', minPoints: 1500, maxPoints: 2999 },
  { name: 'Photon', minPoints: 3000, maxPoints: 5999 },
  { name: 'Supernova', minPoints: 6000, maxPoints: 9999 },
  { name: 'Singularity', minPoints: 10000, maxPoints: null },
];

export function getRewardTier(points: number): {
  tier: RewardTierName;
  nextTier: RewardTierName | null;
  progressPercent: number;
} {
  const safe = Math.max(0, Math.floor(points));
  let idx = 0;
  for (let i = 0; i < REWARD_TIERS.length; i++) {
    if (safe >= REWARD_TIERS[i].minPoints) idx = i;
  }
  const current = REWARD_TIERS[idx];
  const next = REWARD_TIERS[idx + 1] || null;
  if (!next) return { tier: current.name, nextTier: null, progressPercent: 100 };
  const span = next.minPoints - current.minPoints;
  const pct = Math.min(100, Math.max(0, ((safe - current.minPoints) / span) * 100));
  return { tier: current.name, nextTier: next.name, progressPercent: Math.round(pct) };
}

export function estimateAlGrade(percentage: number): 'A' | 'B' | 'C' | 'S' | 'F' {
  if (percentage >= 75) return 'A';
  if (percentage >= 65) return 'B';
  if (percentage >= 55) return 'C';
  if (percentage >= 35) return 'S';
  return 'F';
}

export function computeMeanAndStdDev(values: number[]): { mean: number; stdDev: number } {
  if (values.length === 0) return { mean: 0, stdDev: 1 };
  const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  const stdDev = Math.sqrt(variance);
  return { mean, stdDev: stdDev > 0.0001 ? stdDev : 1 };
}

export function calculateZScore(score: number, mean: number, stdDev: number): number {
  const s = stdDev > 0.0001 ? stdDev : 1;
  return Number(((score - mean) / s).toFixed(4));
}

export function calculateCompositeZScore(subjectZScores: number[]): number {
  if (subjectZScores.length === 0) return 0;
  const sum = subjectZScores.reduce((a, b) => a + b, 0);
  return Number((sum / subjectZScores.length).toFixed(4));
}

/**
 * Abramowitz & Stegun approximation for standard normal CDF percentile.
 */
export function zScoreToPercentile(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  let p =
    d *
    t *
    (0.3193815 +
      t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  if (z > 0) p = 1 - p;
  return Number((Math.min(99.99, Math.max(0.01, p * 100))).toFixed(2));
}

/**
 * Competition ranking (1, 2, 2, 4) for tie-fair island, district, center, and batch ranks.
 */
export function assignCompetitionRanks<T extends { id: string; score: number }>(
  items: T[]
): Map<string, number> {
  const sorted = [...items].sort((a, b) => b.score - a.score);
  const rankMap = new Map<string, number>();
  let prevScore: number | null = null;
  let currentRank = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (prevScore === null || sorted[i].score !== prevScore) {
      currentRank = i + 1;
      prevScore = sorted[i].score;
    }
    rankMap.set(sorted[i].id, currentRank);
  }
  return rankMap;
}

/**
 * Official Meridian Reward Points formula (max 115 pts per paper):
 * Island rank (up to 50) + Class rank (up to 20) + District rank (up to 15) + Improvement (up to 25) + Top school (5).
 */
export function calculatePaperRewardPoints(input: {
  islandRank: number;
  classRank: number;
  districtRank: number;
  totalStudents: number;
  improvementPct?: number;
  isTopSchool?: boolean;
}): number {
  const total = Math.max(1, input.totalStudents);
  const islandPct = 1 - (Math.max(1, input.islandRank) - 1) / total;
  const classPct = 1 - (Math.max(1, input.classRank) - 1) / total;
  const districtPts = input.districtRank <= 1 ? 15 : input.districtRank <= 3 ? 12 : input.districtRank <= 10 ? 8 : input.districtRank <= 25 ? 5 : 2;
  const islandPts = Math.round(Math.max(5, Math.min(50, islandPct * 50)));
  const classPts = Math.round(Math.max(2, Math.min(20, classPct * 20)));
  const improvePts = input.improvementPct && input.improvementPct > 0
    ? Math.round(Math.min(25, input.improvementPct * 1.5))
    : 0;
  const schoolPts = input.isTopSchool ? 5 : 0;
  return Math.min(115, islandPts + classPts + districtPts + improvePts + schoolPts);
}

/**
 * Compute full release standings for a batch of graded submissions on one paper.
 */
export function computePaperReleaseStandings(
  submissions: SubmissionRecord[],
  maxTotalMarks: number
): SubmissionRecord[] {
  const safeMax = Math.max(1, maxTotalMarks);
  const scored = submissions.map((sub) => {
    const total = Number(((sub.mcqScore || 0) + (sub.partTwoScore || 0)).toFixed(2));
    const percentage = Number(Math.min(100, (total / safeMax) * 100).toFixed(2));
    return { sub, total, percentage };
  });

  const { mean, stdDev } = computeMeanAndStdDev(scored.map((s) => s.percentage));
  const islandRanks = assignCompetitionRanks(scored.map((s) => ({ id: s.sub.id, score: s.total })));

  // Group by district, center, batchYear for scoped competition rankings
  const byDistrict = new Map<string, { id: string; score: number }[]>();
  const byCenter = new Map<string, { id: string; score: number }[]>();
  const byBatch = new Map<string, { id: string; score: number }[]>();

  for (const s of scored) {
    const d = byDistrict.get(s.sub.districtId) || [];
    d.push({ id: s.sub.id, score: s.total });
    byDistrict.set(s.sub.districtId, d);

    const c = byCenter.get(s.sub.centerId) || [];
    c.push({ id: s.sub.id, score: s.total });
    byCenter.set(s.sub.centerId, c);

    const b = byBatch.get(s.sub.batchYear) || [];
    b.push({ id: s.sub.id, score: s.total });
    byBatch.set(s.sub.batchYear, b);
  }

  const districtRankMaps = new Map([...byDistrict.entries()].map(([k, v]) => [k, assignCompetitionRanks(v)]));
  const centerRankMaps = new Map([...byCenter.entries()].map(([k, v]) => [k, assignCompetitionRanks(v)]));
  const batchRankMaps = new Map([...byBatch.entries()].map(([k, v]) => [k, assignCompetitionRanks(v)]));

  const releasedAt = new Date().toISOString();
  return scored.map(({ sub, total, percentage }) => {
    const islandRank = islandRanks.get(sub.id) || scored.length;
    const districtRank = districtRankMaps.get(sub.districtId)?.get(sub.id) || 1;
    const centerRank = centerRankMaps.get(sub.centerId)?.get(sub.id) || 1;
    const classRank = batchRankMaps.get(sub.batchYear)?.get(sub.id) || 1;
    const zScore = calculateZScore(percentage, mean, stdDev);
    const rewardEarned = calculatePaperRewardPoints({
      islandRank,
      classRank,
      districtRank,
      totalStudents: scored.length,
    });

    return {
      ...sub,
      totalScore: total,
      percentage,
      grade: estimateAlGrade(percentage),
      zScore,
      islandRank,
      districtRank,
      centerRank,
      classRank,
      rewardEarned,
      status: 'RELEASED',
      released: true,
      releasedAt,
    };
  });
}

export function calculateMarkerPayoutTotal(entries: { rateLkr: number; status: string }[]): {
  pendingQaLkr: number;
  approvedLkr: number;
  paidLkr: number;
  totalLkr: number;
} {
  let pendingQaLkr = 0;
  let approvedLkr = 0;
  let paidLkr = 0;
  for (const e of entries) {
    if (e.status === 'PAID') paidLkr += e.rateLkr;
    else if (e.status === 'APPROVED') approvedLkr += e.rateLkr;
    else pendingQaLkr += e.rateLkr;
  }
  return {
    pendingQaLkr,
    approvedLkr,
    paidLkr,
    totalLkr: pendingQaLkr + approvedLkr + paidLkr,
  };
}
