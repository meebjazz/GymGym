/**
 * Body region classification for exercises.
 * Used to ensure substitutions maintain body-region consistency (e.g., lower exercises only suggest lower alternatives).
 */

export type BodyRegion = 'upper' | 'lower' | 'core' | 'full' | 'cardio';

const MOVEMENT_PATTERN_TO_REGION: Record<string, BodyRegion> = {
  // LOWER BODY
  'squat': 'lower',
  'unilateral': 'lower',
  'quad_accessory': 'lower',
  'hinge': 'lower',
  'hamstring_accessory': 'lower',
  'glute_accessory': 'lower',
  'calves': 'lower',

  // UPPER BODY - PRESS
  'horizontal_press': 'upper',
  'vertical_press': 'upper',
  'chest_accessory': 'upper',
  'triceps': 'upper',

  // UPPER BODY - PULL
  'horizontal_pull': 'upper',
  'vertical_pull': 'upper',
  'rear_delt': 'upper',
  'biceps': 'upper',
  'lateral_delt': 'upper',

  // CORE
  'core_anti_extension': 'core',
  'core_anti_rotation': 'core',
  'core_flexion': 'core',

  // CONDITIONING
  'carry': 'full',
  'conditioning_strength': 'full',
  'cardio': 'cardio',
};

/**
 * Get the body region for a given movement pattern.
 * @param movementPattern The movement pattern (e.g., 'squat', 'horizontal_press')
 * @returns The body region ('upper', 'lower', 'core', 'full', 'cardio')
 */
export function getBodyRegion(movementPattern: string | undefined): BodyRegion {
  if (!movementPattern) return 'full';
  return MOVEMENT_PATTERN_TO_REGION[movementPattern] ?? 'full';
}

/**
 * Check if a candidate body region is compatible with a base body region.
 * Used to ensure substitutions are appropriate (e.g., lower for lower, upper for upper).
 *
 * @param baseRegion The original exercise's body region
 * @param candidateRegion The substitute candidate's body region
 * @param allowCoreForBase Whether to allow core exercises as substitutes for any region (default: true)
 * @returns true if the candidate region is valid for the base region
 *
 * Rules:
 * - Lower base: accepts lower, core (optional), or full
 * - Upper base: accepts upper, core (optional), or full
 * - Core base: accepts core or full
 * - Full base: accepts any region (these are conditioning exercises)
 * - Cardio base: accepts cardio, conditioning_strength, or full
 */
export function isCompatibleBodyRegion(
  baseRegion: BodyRegion,
  candidateRegion: BodyRegion,
  allowCoreForBase: boolean = true
): boolean {
  // Same region is always compatible
  if (baseRegion === candidateRegion) return true;

  // Full/conditioning region compatible with anything
  if (baseRegion === 'full' || candidateRegion === 'full') return true;

  // Core exercises can substitute for any region (optional, controlled by flag)
  if (allowCoreForBase && candidateRegion === 'core') return true;
  if (allowCoreForBase && baseRegion === 'core' && candidateRegion !== 'cardio') return true;

  // Cardio only mixes with cardio or conditioning
  if (baseRegion === 'cardio' && candidateRegion === 'cardio') return true;

  // No cross-region mixing (upper/lower)
  return false;
}

/**
 * Get compatible regions for a given base region.
 * Useful for filtering and messaging.
 *
 * @param baseRegion The base exercise's body region
 * @param allowCore Whether core exercises are allowed
 * @returns Array of compatible regions
 */
export function getCompatibleRegions(baseRegion: BodyRegion, allowCore: boolean = true): BodyRegion[] {
  const compatible: BodyRegion[] = [baseRegion];

  if (baseRegion === 'lower' || baseRegion === 'upper') {
    if (allowCore) compatible.push('core');
    compatible.push('full');
  } else if (baseRegion === 'core') {
    if (allowCore) compatible.push('full');
  } else if (baseRegion === 'cardio') {
    // Cardio can mix with conditioning_strength (which becomes 'full')
    compatible.push('full');
  } else if (baseRegion === 'full') {
    // Full body can pair with anything
    return ['upper', 'lower', 'core', 'full', 'cardio'];
  }

  return compatible;
}
