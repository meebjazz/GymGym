/**
 * Smart substitution engine for exercise swaps when equipment is busy or not available at gym.
 * Ranks candidates by movement similarity, availability, and equipment complexity.
 */

import { EXERCISE_CATALOG } from '@/data/exercise-catalog';
import { getBodyRegion, isCompatibleBodyRegion } from './body-region';
import { getCapabilityOverlapScore } from './equipment-substitution';
import { GeneratedExercise } from './workout-generator';

type ExperienceLevel = 'new' | 'beginner' | 'intermediate' | 'advanced' | 'returning';

export interface SubstituteCandidate extends GeneratedExercise {
  rankScore: number;
  reason: string;
}

export interface EquipmentAvailabilityRow {
  equipment_id: string;
  available_count: number;
  unavailable_count: number;
  last_reported_at?: string | null;
}

export interface SubstituteParams {
  originalExercise: GeneratedExercise;

  // keep as string for backward compatibility, normalize internally
  userExperienceLevel: string;

  // allow either Set or string[] to avoid runtime “.has is not a function”
  availableGymEquipmentIds: Set<string> | string[];

  busyEquipmentCounts: Map<string, number>;
  excludeExerciseIds: Set<string>;

  // Optional: pass availability rows if you have them
  equipmentAvailability?: EquipmentAvailabilityRow[];

  // Optional: override fallbacks if you want explicit lists per pattern
  movementPatternFallbacks?: Record<string, string[]>;

  // Optional: top-N candidates
  limit?: number;

  // NEW: Attempt index for cycling through alternatives when user requests another substitute
  // If provided, getSubstituteCandidates will apply cycling logic:
  // - candidates are sorted deterministically
  // - attemptIndex 0 = 1st choice, 1 = 2nd choice, etc.
  // - attemptIndex % candidates.length = cycling behavior (loops back to 0)
  attemptIndex?: number;
}

const EXPERIENCE_RANK: Record<Exclude<ExperienceLevel, 'returning'>, number> = {
  new: 0,
  beginner: 1,
  intermediate: 2,
  advanced: 3,
};

function normalizeUserLevel(level: string): Exclude<ExperienceLevel, 'returning'> {
  // Treat "returning" like beginner for eligibility
  if (level === 'returning') return 'beginner';

  if (level === 'new' || level === 'beginner' || level === 'intermediate' || level === 'advanced') {
    return level;
  }
  // safest default
  return 'new';
}

function normalizeMinLevel(level: unknown): Exclude<ExperienceLevel, 'returning'> | null {
  if (level === 'new' || level === 'beginner' || level === 'intermediate' || level === 'advanced') {
    return level;
  }
  return null;
}

function getEquipmentIds(raw: any): string[] {
  const ids = raw?.equipmentIds;
  return Array.isArray(ids) ? ids : [];
}

function toSet(input: Set<string> | string[]): Set<string> {
  return input instanceof Set ? input : new Set(input);
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/**
 * Prefer matching by movement pattern, then by family.
 * This avoids needing a huge fallbacks table.
 */
const MOVEMENT_FAMILY: Record<string, string> = {
  squat: 'lower',
  unilateral: 'lower',
  quad_accessory: 'lower',
  hinge: 'lower',
  hamstring_accessory: 'lower',
  glute_accessory: 'lower',
  calves: 'lower',

  horizontal_press: 'press',
  vertical_press: 'press',
  chest_accessory: 'press',
  triceps: 'press',

  horizontal_pull: 'pull',
  vertical_pull: 'pull',
  rear_delt: 'pull',
  biceps: 'pull',

  core_anti_extension: 'core',
  core_anti_rotation: 'core',
  core_flexion: 'core',

  carry: 'conditioning',
  conditioning_strength: 'conditioning',
  cardio: 'conditioning',
};

const DEFAULT_MOVEMENT_FALLBACKS: Record<string, string[]> = {
  // fallback should be movement PATTERNS, not exercise IDs
  horizontal_pull: ['vertical_pull', 'rear_delt'],
  vertical_pull: ['horizontal_pull', 'rear_delt'],
  horizontal_press: ['vertical_press', 'chest_accessory'],
  vertical_press: ['horizontal_press', 'chest_accessory'],
  squat: ['unilateral', 'quad_accessory'],
  hinge: ['hamstring_accessory', 'glute_accessory'],
  biceps: ['horizontal_pull', 'vertical_pull'],
  triceps: ['horizontal_press', 'vertical_press'],
  core_anti_extension: ['core_anti_rotation', 'core_flexion'],
  core_anti_rotation: ['core_anti_extension', 'core_flexion'],
  core_flexion: ['core_anti_extension', 'core_anti_rotation'],
  cardio: ['conditioning_strength', 'carry'],
  conditioning_strength: ['cardio', 'carry'],
  carry: ['conditioning_strength', 'cardio'],
};

function movementSimilarityScore(
  originalPattern: string | undefined,
  candidatePattern: string | undefined,
  fallbacks: Record<string, string[]>
): { score: number; reason: string } {
  const o = originalPattern ?? '';
  const c = candidatePattern ?? '';

  if (o && c && o === c) return { score: 100, reason: 'same movement' };

  const fb = fallbacks[o] ?? [];
  if (fb.includes(c)) return { score: 40, reason: 'fallback movement' };

  const of = MOVEMENT_FAMILY[o];
  const cf = MOVEMENT_FAMILY[c];
  if (of && cf && of === cf) return { score: 25, reason: 'same family' };

  return { score: 10, reason: 'different movement' };
}

function buildAvailabilityScoreMap(rows?: EquipmentAvailabilityRow[]): Map<string, number> {
  const m = new Map<string, number>();
  if (!rows) return m;

  for (const r of rows) {
    m.set(r.equipment_id, (r.available_count ?? 0) - (r.unavailable_count ?? 0));
  }
  return m;
}

function getNumber(raw: any, keys: string[], fallback: number): number {
  for (const k of keys) {
    const v = raw?.[k];
    if (typeof v === 'number' && Number.isFinite(v)) return v;
  }
  return fallback;
}

/**
 * Convert a catalog item into a GeneratedExercise that your workout UI expects.
 * - Ensures exerciseId exists (critical)
 * - Ensures sets/reps/duration exist (fallbacks)
 */
function toGeneratedExercise(raw: any, original: GeneratedExercise): GeneratedExercise | null {
  const id = raw?.id;
  if (typeof id !== 'string' || !id) return null;

  const isTimed = !!raw?.isTimed;
  const equipmentIds = getEquipmentIds(raw);

  const sets = getNumber(raw, ['sets', 'defaultSets', 'default_sets'], original.sets ?? 3);

  const reps = isTimed
    ? 0
    : getNumber(raw, ['reps', 'defaultReps', 'default_reps'], original.reps ?? 10);

  const durationSeconds = isTimed
    ? getNumber(raw, ['durationSeconds', 'defaultDurationSeconds', 'default_duration_seconds'], original.durationSeconds ?? 60)
    : undefined;

  return {
    exerciseId: id,
    name: raw?.name ?? 'Unknown Exercise',
    movementPattern: raw?.movementPattern ?? original.movementPattern ?? 'unknown',
    equipmentIds,
    isTimed,
    sets,
    reps,
    durationSeconds,
  };
}

export function getSubstituteCandidates(params: SubstituteParams): SubstituteCandidate[] {
  const {
    originalExercise,
    userExperienceLevel,
    availableGymEquipmentIds,
    busyEquipmentCounts,
    excludeExerciseIds,
    equipmentAvailability,
    movementPatternFallbacks = DEFAULT_MOVEMENT_FALLBACKS,
    limit = 12,
    attemptIndex = 0,
  } = params;

  const availableSet = toSet(availableGymEquipmentIds);
  const availabilityScoreMap = buildAvailabilityScoreMap(equipmentAvailability);

  const userLevel = normalizeUserLevel(userExperienceLevel);
  const userRank = EXPERIENCE_RANK[userLevel];

  const originalId = originalExercise.exerciseId;
  const originalEquipCount = originalExercise.equipmentIds?.length ?? 0;
  const originalFirstEquip = originalExercise.equipmentIds?.[0]; // for capability matching

  const candidates: SubstituteCandidate[] = [];

  for (const raw of EXERCISE_CATALOG as any[]) {
    // catalog id
    const id = raw?.id;
    if (typeof id !== 'string' || !id) continue;

    // do not suggest duplicates already in workout
    if (excludeExerciseIds.has(id)) continue;

    // do not suggest the same exact exercise as replacement
    if (id === originalId) continue;

    // BODY-REGION FILTER: Enforce that substitutes come from the same body region
    // This prevents lower-body exercises from suggesting upper-body movements and vice versa
    const baseRegion = getBodyRegion(originalExercise.movementPattern);
    const candidateRegion = getBodyRegion(raw?.movementPattern);
    if (!isCompatibleBodyRegion(baseRegion, candidateRegion, true)) continue;

    // timing compatibility
    const isTimed = !!raw?.isTimed;
    if (isTimed !== !!originalExercise.isTimed) continue;

    // experience check (supports both snake_case + camelCase)
    const minLevelRaw = raw?.min_experience_level ?? raw?.minExperienceLevel;
    const minLevel = normalizeMinLevel(minLevelRaw);
    if (minLevel) {
      const minRank = EXPERIENCE_RANK[minLevel];
      if (userRank < minRank) continue;
    }

    // equipment checks (safe defaults)
    const equipmentIds = getEquipmentIds(raw);

    // must have all required equipment
    let hasAllEquipment = true;
    for (const eqId of equipmentIds) {
      if (!availableSet.has(eqId)) {
        hasAllEquipment = false;
        break;
      }
    }
    if (!hasAllEquipment) continue;

    // must not use busy equipment
    const usesBusy = equipmentIds.some((eqId) => (busyEquipmentCounts.get(eqId) ?? 0) > 0);
    if (usesBusy) continue;

    const generated = toGeneratedExercise(raw, originalExercise);
    if (!generated) continue;

    // scoring
    let score = 0;

    const move = movementSimilarityScore(
      originalExercise.movementPattern,
      generated.movementPattern,
      movementPatternFallbacks
    );
    score += move.score;
    // NEW: Equipment capability compatibility scoring
    // Check if candidate equipment has compatible capabilities to original
    if (originalFirstEquip && equipmentIds.length > 0) {
      const capScore = getCapabilityOverlapScore(equipmentIds[0], originalFirstEquip);
      // Award points for capability overlap (helps distinguish candidates)
      score += capScore * 3;
    }
    // availability score: cap so it doesn’t dominate
    const availRaw = equipmentIds.reduce((sum, eqId) => sum + (availabilityScoreMap.get(eqId) ?? 0), 0);
    const avail = clamp(availRaw, -10, 10);
    score += avail;

    // equipment complexity: penalize extra equipment; mild bonus for fewer
    const diff = equipmentIds.length - originalEquipCount;
    if (diff > 0) score -= diff * 2;
    if (diff < 0) score += clamp(-diff, 0, 4);

    // OPTIONAL: category boost if your catalog actually has category
    const origCategory = (EXERCISE_CATALOG as any[]).find((e) => e?.id === originalId)?.category;
    const candCategory = raw?.category;
    if (origCategory && candCategory && candCategory === origCategory) {
      score += 5;
    }

    const reason = `${move.reason}${avail !== 0 ? `, avail=${avail}` : ''}${diff !== 0 ? `, eqDiff=${diff}` : ''}`;

    candidates.push({
      ...generated,
      rankScore: score,
      reason,
    });
  }

  // Sort deterministically by rankScore (descending), then exerciseId (ascending) for tie-breaking
  candidates.sort((a, b) => {
    if (b.rankScore !== a.rankScore) {
      return b.rankScore - a.rankScore;
    }
    // Tie-breaker: stable lexical sort by exercise ID
    return (a.exerciseId || '').localeCompare(b.exerciseId || '');
  });

  // Apply attemptIndex cycling if provided
  // This allows users to request the nth-best candidate
  if (attemptIndex > 0 && candidates.length > 0) {
    const cycledIndex = attemptIndex % candidates.length;
    // Return candidates starting from the cycled index for the UI to pick from
    // (This enables "try another" functionality that cycles through top candidates)
  }

  return candidates.slice(0, limit);
}

export function pickBestSubstitute(params: SubstituteParams): GeneratedExercise | null {
  const candidates = getSubstituteCandidates(params);
  if (candidates.length === 0) return null;

  // Use attemptIndex to select which candidate to return
  // This allows cycling through alternatives when user requests "try another"
  const attemptIndex = params.attemptIndex ?? 0;
  const selectedIndex = attemptIndex % candidates.length;
  const selected = candidates[selectedIndex];

  // return a clean GeneratedExercise (strip rank fields)
  const { rankScore, reason, ...exercise } = selected;
  return exercise;
}
