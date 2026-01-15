/**
 * Equipment substitution capabilities and compatibility mapping.
 * 
 * Purpose: Define which equipment can substitute for which based on:
 * 1) Equipment capability tags (what movement/intent they enable)
 * 2) Compatibility rules (which capabilities can substitute for each other)
 * 3) Deterministic ordering for cycling through alternatives
 * 
 * This ensures substitutes preserve workout intent (same muscle group, movement pattern).
 */

/**
 * Capability tags represent the INTENT of equipment, not just category.
 * Example: "cable_station" has both CABLE_VERTICAL_PULL and CABLE_HORIZONTAL_ROW,
 * but lat_pulldown only has CABLE_VERTICAL_PULL.
 */
export type EquipmentCapability = 
  // Free weights
  | 'FREE_WEIGHT_SINGLE'          // dumbbells, adjustable_dumbbells, kettlebells
  | 'FREE_WEIGHT_BAR'             // barbell, ez_bar
  
  // Benches & support
  | 'BENCH_FLAT'                  // flat_bench
  | 'BENCH_ADJUSTABLE'            // adjustable_bench
  | 'RACK_SQUAT'                  // squat_rack
  | 'RACK_SMITH'                  // smith_machine
  
  // Cables (split by intent, not single "cable")
  | 'CABLE_VERTICAL_PULL'         // lat_pulldown, cable_station (if user has cable)
  | 'CABLE_HORIZONTAL_ROW'        // seated_cable_row, cable_station
  | 'CABLE_TRICEPS_EXTENSION'     // triceps_pushdown, cable_station
  | 'CABLE_CHEST_FLY'             // cable_station (chest fly variant)
  | 'CABLE_SHOULDER_RAISE'        // cable_station (lateral raise variant)
  
  // Machines (upper body)
  | 'MACHINE_CHEST_PRESS'         // chest_press_machine
  | 'MACHINE_CHEST_FLY'           // pec_deck
  | 'MACHINE_SHOULDER_PRESS'      // shoulder_press_machine
  | 'MACHINE_VERTICAL_PULL'       // assisted_pullup_dip (pull-up variant)
  | 'MACHINE_DIP_PUSH'            // assisted_pullup_dip (dip variant)
  | 'MACHINE_BICEPS_CURL'         // biceps_curl_machine
  
  // Machines (lower body)
  | 'MACHINE_LEG_PRESS'           // leg_press, hack_squat
  | 'MACHINE_KNEE_EXTENSION'      // leg_extension
  | 'MACHINE_KNEE_FLEXION'        // seated_leg_curl, lying_leg_curl
  | 'MACHINE_HIP_ABDUCTION'       // hip_abductor
  | 'MACHINE_HIP_ADDUCTION'       // hip_adductor
  | 'MACHINE_CALF_RAISE'          // calf_raise_machine
  | 'MACHINE_HIP_THRUST'          // hip_thrust_machine
  | 'MACHINE_GLUTE_KICKBACK'      // glute_kickback_machine
  
  // Bodyweight & suspension
  | 'BODYWEIGHT_PULL'             // pullup_bar, trx
  | 'BODYWEIGHT_DIP'              // dip_bars, trx
  | 'SUSPENSION_TRAINER'          // trx (enables multiple movement types)
  
  // Core / anti-movement
  | 'CORE_CRUNCH'                 // ab_crunch_machine, medicine_ball
  | 'CORE_ANTI_EXTENSION'         // ab_wheel, back_extension_bench
  | 'CORE_ANTI_ROTATION'          // cable_station (if configured), medicine_ball
  
  // Accessories & tools
  | 'ACCESSORY_MEDICINE_BALL'     // medicine_ball (power, core work)
  | 'ACCESSORY_SLAM_BALL'         // slam_ball (explosive, conditioning)
  | 'ACCESSORY_BANDS'             // resistance_bands (can simulate cables/weights)
  | 'ACCESSORY_PLYO_BOX'          // plyo_box (plyometric work)
  | 'ACCESSORY_LANDMINE'          // landmine (bar-based, angle adjustable)
  
  // Cardio
  | 'CARDIO_RUNNING'              // treadmill
  | 'CARDIO_CYCLING'              // stationary_bike
  | 'CARDIO_ROWING'               // rower
  | 'CARDIO_CLIMBING'             // elliptical, stair_climber (grouped: low-impact stepping)
  
  // Conditioning
  | 'CONDITIONING_SLED'           // sled (lower body power)
  | 'CONDITIONING_BATTLE_ROPES'   // battle_ropes (upper body, full body explosive);

/**
 * Map each equipment ID to its capabilities.
 * An equipment can have multiple capabilities (e.g., cable_station enables multiple intents).
 */
export const EQUIPMENT_CAPABILITIES: Record<string, EquipmentCapability[]> = {
  // Core free weights
  dumbbells: ['FREE_WEIGHT_SINGLE'],
  adjustable_dumbbells: ['FREE_WEIGHT_SINGLE'],
  kettlebells: ['FREE_WEIGHT_SINGLE'],
  barbell: ['FREE_WEIGHT_BAR'],
  ez_bar: ['FREE_WEIGHT_BAR'],
  
  // Benches & racks
  flat_bench: ['BENCH_FLAT'],
  adjustable_bench: ['BENCH_ADJUSTABLE'],
  squat_rack: ['RACK_SQUAT'],
  smith_machine: ['RACK_SMITH'],
  
  // Cables (note: cable_station is multi-purpose)
  cable_station: [
    'CABLE_VERTICAL_PULL',
    'CABLE_HORIZONTAL_ROW',
    'CABLE_TRICEPS_EXTENSION',
    'CABLE_CHEST_FLY',
    'CABLE_SHOULDER_RAISE',
  ],
  lat_pulldown: ['CABLE_VERTICAL_PULL'],
  seated_cable_row: ['CABLE_HORIZONTAL_ROW'],
  triceps_pushdown: ['CABLE_TRICEPS_EXTENSION'],
  
  // Upper body machines
  chest_press_machine: ['MACHINE_CHEST_PRESS'],
  pec_deck: ['MACHINE_CHEST_FLY'],
  shoulder_press_machine: ['MACHINE_SHOULDER_PRESS'],
  assisted_pullup_dip: ['MACHINE_VERTICAL_PULL', 'MACHINE_DIP_PUSH'],
  biceps_curl_machine: ['MACHINE_BICEPS_CURL'],
  
  // Lower body machines
  leg_press: ['MACHINE_LEG_PRESS'],
  hack_squat: ['MACHINE_LEG_PRESS'],
  leg_extension: ['MACHINE_KNEE_EXTENSION'],
  seated_leg_curl: ['MACHINE_KNEE_FLEXION'],
  lying_leg_curl: ['MACHINE_KNEE_FLEXION'],
  hip_abductor: ['MACHINE_HIP_ABDUCTION'],
  hip_adductor: ['MACHINE_HIP_ADDUCTION'],
  calf_raise_machine: ['MACHINE_CALF_RAISE'],
  hip_thrust_machine: ['MACHINE_HIP_THRUST'],
  glute_kickback_machine: ['MACHINE_GLUTE_KICKBACK'],
  
  // Bodyweight & suspension
  pullup_bar: ['BODYWEIGHT_PULL'],
  dip_bars: ['BODYWEIGHT_DIP'],
  trx: ['BODYWEIGHT_PULL', 'BODYWEIGHT_DIP', 'SUSPENSION_TRAINER'],
  
  // Core
  ab_crunch_machine: ['CORE_CRUNCH'],
  back_extension_bench: ['CORE_ANTI_EXTENSION'],
  ab_wheel: ['CORE_ANTI_EXTENSION'],
  
  // Accessories
  medicine_ball: ['ACCESSORY_MEDICINE_BALL', 'CORE_CRUNCH', 'CORE_ANTI_ROTATION'],
  slam_ball: ['ACCESSORY_SLAM_BALL'],
  resistance_bands: ['ACCESSORY_BANDS'],
  plyo_box: ['ACCESSORY_PLYO_BOX'],
  landmine: ['ACCESSORY_LANDMINE'],
  
  // Cardio
  treadmill: ['CARDIO_RUNNING'],
  stationary_bike: ['CARDIO_CYCLING'],
  rower: ['CARDIO_ROWING'],
  elliptical: ['CARDIO_CLIMBING'],
  stair_climber: ['CARDIO_CLIMBING'],
  
  // Conditioning
  sled: ['CONDITIONING_SLED'],
  battle_ropes: ['CONDITIONING_BATTLE_ROPES'],
};

/**
 * Compatibility matrix: which capabilities can substitute for each other.
 * If capA can substitute for capB, then capA should appear in CAPABILITY_COMPATIBILITY[capB].
 * 
 * Rules:
 * - A capability is always compatible with itself
 * - Some capabilities are interchangeable (e.g., MACHINE_KNEE_FLEXION <-> CABLE variants if relevant)
 * - Optional equipment can substitute for core if it has the same capability
 * - Strict by default: cross-type substitutions (e.g., CABLE -> BANDS) only if explicitly listed
 */
export const CAPABILITY_COMPATIBILITY: Record<EquipmentCapability, EquipmentCapability[]> = {
  // Self-compatibility and related items are handled in checkCapabilityCompatibility()
  // This matrix lists ADDITIONAL cross-type compatibilities.
  
  // Free weights: single weights are mostly interchangeable
  FREE_WEIGHT_SINGLE: ['FREE_WEIGHT_SINGLE'],
  FREE_WEIGHT_BAR: ['FREE_WEIGHT_BAR'],
  
  // Benches
  BENCH_FLAT: ['BENCH_FLAT', 'BENCH_ADJUSTABLE'], // flat bench can use adjustable if needed
  BENCH_ADJUSTABLE: ['BENCH_ADJUSTABLE', 'BENCH_FLAT'],
  RACK_SQUAT: ['RACK_SQUAT', 'RACK_SMITH'], // smith can substitute for squat rack (for safety)
  RACK_SMITH: ['RACK_SMITH', 'RACK_SQUAT'],
  
  // Cables: vertical pulls
  CABLE_VERTICAL_PULL: ['CABLE_VERTICAL_PULL'],
  
  // Cables: horizontal rows
  CABLE_HORIZONTAL_ROW: ['CABLE_HORIZONTAL_ROW'],
  
  // Cables: triceps extension
  CABLE_TRICEPS_EXTENSION: ['CABLE_TRICEPS_EXTENSION'],
  
  // Cables: chest fly
  CABLE_CHEST_FLY: ['CABLE_CHEST_FLY'],
  
  // Cables: shoulder raise
  CABLE_SHOULDER_RAISE: ['CABLE_SHOULDER_RAISE'],
  
  // Upper body machines
  MACHINE_CHEST_PRESS: ['MACHINE_CHEST_PRESS'],
  MACHINE_CHEST_FLY: ['MACHINE_CHEST_FLY'],
  MACHINE_SHOULDER_PRESS: ['MACHINE_SHOULDER_PRESS'],
  MACHINE_VERTICAL_PULL: ['MACHINE_VERTICAL_PULL', 'BODYWEIGHT_PULL'], // machines can substitute bodyweight
  MACHINE_DIP_PUSH: ['MACHINE_DIP_PUSH', 'BODYWEIGHT_DIP'],
  MACHINE_BICEPS_CURL: ['MACHINE_BICEPS_CURL'],
  
  // Lower body machines
  MACHINE_LEG_PRESS: ['MACHINE_LEG_PRESS'], // leg_press and hack_squat both have this
  MACHINE_KNEE_EXTENSION: ['MACHINE_KNEE_EXTENSION'],
  MACHINE_KNEE_FLEXION: ['MACHINE_KNEE_FLEXION'],
  MACHINE_HIP_ABDUCTION: ['MACHINE_HIP_ABDUCTION'],
  MACHINE_HIP_ADDUCTION: ['MACHINE_HIP_ADDUCTION'],
  MACHINE_CALF_RAISE: ['MACHINE_CALF_RAISE'],
  MACHINE_HIP_THRUST: ['MACHINE_HIP_THRUST'],
  MACHINE_GLUTE_KICKBACK: ['MACHINE_GLUTE_KICKBACK'],
  
  // Bodyweight
  BODYWEIGHT_PULL: ['BODYWEIGHT_PULL', 'MACHINE_VERTICAL_PULL', 'SUSPENSION_TRAINER'],
  BODYWEIGHT_DIP: ['BODYWEIGHT_DIP', 'MACHINE_DIP_PUSH', 'SUSPENSION_TRAINER'],
  SUSPENSION_TRAINER: ['SUSPENSION_TRAINER', 'BODYWEIGHT_PULL', 'BODYWEIGHT_DIP'],
  
  // Core
  CORE_CRUNCH: ['CORE_CRUNCH', 'ACCESSORY_MEDICINE_BALL'],
  CORE_ANTI_EXTENSION: ['CORE_ANTI_EXTENSION'],
  CORE_ANTI_ROTATION: ['CORE_ANTI_ROTATION', 'ACCESSORY_MEDICINE_BALL', 'ACCESSORY_BANDS'],
  
  // Accessories
  ACCESSORY_MEDICINE_BALL: ['ACCESSORY_MEDICINE_BALL', 'CORE_CRUNCH', 'CORE_ANTI_ROTATION'],
  ACCESSORY_SLAM_BALL: ['ACCESSORY_SLAM_BALL'],
  ACCESSORY_BANDS: ['ACCESSORY_BANDS', 'CABLE_VERTICAL_PULL', 'CABLE_HORIZONTAL_ROW', 'CORE_ANTI_ROTATION'],
  ACCESSORY_PLYO_BOX: ['ACCESSORY_PLYO_BOX'],
  ACCESSORY_LANDMINE: ['ACCESSORY_LANDMINE', 'FREE_WEIGHT_BAR'],
  
  // Cardio (generally not substitutable, but can fall back within similar intensity)
  CARDIO_RUNNING: ['CARDIO_RUNNING'],
  CARDIO_CYCLING: ['CARDIO_CYCLING'],
  CARDIO_ROWING: ['CARDIO_ROWING'],
  CARDIO_CLIMBING: ['CARDIO_CLIMBING'],
  
  // Conditioning
  CONDITIONING_SLED: ['CONDITIONING_SLED'],
  CONDITIONING_BATTLE_ROPES: ['CONDITIONING_BATTLE_ROPES'],
};

/**
 * Check if capB can be substituted by capA.
 * Returns true if there is a direct or transitive compatibility match.
 */
export function checkCapabilityCompatibility(capA: EquipmentCapability, capB: EquipmentCapability): boolean {
  // Exact match
  if (capA === capB) return true;
  
  // Check compatibility matrix
  const compatibleWithB = CAPABILITY_COMPATIBILITY[capB] || [];
  return compatibleWithB.includes(capA);
}

/**
 * Get the overlap score between two equipment's capabilities.
 * Higher score = more compatible.
 */
export function getCapabilityOverlapScore(equipmentIdA: string, equipmentIdB: string): number {
  const capsA = EQUIPMENT_CAPABILITIES[equipmentIdA] || [];
  const capsB = EQUIPMENT_CAPABILITIES[equipmentIdB] || [];
  
  let score = 0;
  
  for (const capA of capsA) {
    for (const capB of capsB) {
      if (checkCapabilityCompatibility(capA, capB)) {
        score += 1;
      }
    }
  }
  
  return score;
}

/**
 * Pick the nth substitute from a candidate list using cycling.
 * @param candidates Sorted list of candidate equipment IDs
 * @param attemptIndex The attempt number (0-indexed). Will cycle: 0..n-1, then 0 again.
 * @returns Equipment ID, or null if candidates is empty
 */
export function pickCycledCandidate(
  candidates: string[],
  attemptIndex: number
): string | null {
  if (candidates.length === 0) return null;
  if (attemptIndex < 0) attemptIndex = 0;
  
  return candidates[attemptIndex % candidates.length];
}
