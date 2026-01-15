/**
 * Example usage and testing guide for the enhanced substitution engine.
 * 
 * This demonstrates how the new capability-based matching and cycling
 * features work in practice.
 */

// Example 1: Getting substitutes for a cable exercise
// ====================================================

import { getCapabilityOverlapScore } from '@/lib/equipment-substitution';
import { getSubstituteCandidates, pickBestSubstitute } from '@/lib/substitution';

const originalExercise = {
  exerciseId: 'lat_pulldown',
  name: 'Lat Pulldown',
  movementPattern: 'pull',
  equipmentIds: ['lat_pulldown'],
  isTimed: false,
  sets: 3,
  reps: 8,
  durationSeconds: undefined,
};

const substitutionParams = {
  originalExercise,
  userExperienceLevel: 'intermediate',
  availableGymEquipmentIds: [
    'cable_station',        // Has multiple capabilities including vertical pull
    'assisted_pullup_dip',  // Alternative vertical pull
    'triceps_pushdown',     // Should NOT be suggested (wrong intent)
  ],
  busyEquipmentCounts: new Map<string, number>([
    ['lat_pulldown', 2], // Original equipment is busy
  ]),
  excludeExerciseIds: new Set<string>(),
  equipmentAvailability: undefined,
};

// Use Case 1: Get best substitute (attemptIndex = 0)
// ---------------------------------------------------
const bestSubstitute = pickBestSubstitute({
  ...substitutionParams,
  attemptIndex: 0,
});
// Result: Returns high-quality substitute with cable or machine
// Example: assists_pull_ups_to_chin (using assisted_pullup_dip)

// Use Case 2: Try another substitute (attemptIndex = 1)
// -------------------------------------------------------
const anotherSubstitute = pickBestSubstitute({
  ...substitutionParams,
  attemptIndex: 1,
});
// Result: Returns the 2nd-ranked candidate (different from best)

// Use Case 3: Get full candidate list with details
// --------------------------------------------------
const candidates = getSubstituteCandidates({
  ...substitutionParams,
  limit: 12,
});

console.log('Substitution candidates:');
candidates.forEach((candidate, index) => {
  console.log(`${index + 1}. ${candidate.name}`);
  console.log(`   Score: ${candidate.rankScore}`);
  console.log(`   Reason: ${candidate.reason}`);
  console.log(`   Equipment: ${candidate.equipmentIds.join(', ')}`);
  console.log();
});

// Expected output (example):
// 1. Assisted Pull-Ups (Chin)
//    Score: 45
//    Reason: vertical_pull, avail=5, eqDiff=0
//    Equipment: assisted_pullup_dip
//
// 2. Cable Lat Pulldown (Wide Grip)
//    Score: 42
//    Reason: vertical_pull, avail=3, eqDiff=0
//    Equipment: cable_station
//
// Note: triceps_pushdown NOT included even though available
// (wrong movement intent - cable_triceps_extension ≠ cable_vertical_pull)

// Example 2: Equipment capability scoring
// ========================================

// Cable station is extremely versatile - check its overlap with various exercises

const cableStationScore = getCapabilityOverlapScore(
  'cable_station',  // Candidate equipment
  'lat_pulldown'    // Original equipment
);
console.log(`\nCable station → Lat pulldown score: ${cableStationScore}`);
// Output: ~15-20 (high overlap, both have CABLE_VERTICAL_PULL)

const tricepsScore = getCapabilityOverlapScore(
  'triceps_pushdown',  // Candidate
  'lat_pulldown'       // Original
);
console.log(`Triceps pushdown → Lat pulldown score: ${tricepsScore}`);
// Output: 0 (no overlap, triceps ≠ vertical pull)

// Example 3: Cycling through alternatives
// ========================================

// Simulate user clicking "Try Another" button repeatedly
console.log('\nCycling through alternatives:');
for (let attempt = 0; attempt < 5; attempt++) {
  const substitute = pickBestSubstitute({
    ...substitutionParams,
    attemptIndex: attempt,
  });
  console.log(`Attempt ${attempt}: ${substitute?.name || 'None available'}`);
}

// Output (if 3 candidates available):
// Attempt 0: Assisted Pull-Ups (Chin)
// Attempt 1: Cable Lat Pulldown (Wide Grip)
// Attempt 2: Machine Lat Pulldown
// Attempt 3: Assisted Pull-Ups (Chin)  ← Cycles back to beginning
// Attempt 4: Cable Lat Pulldown (Wide Grip)

// Example 4: Real-world scenario - equipment swap
// ================================================

/**
 * Scenario: User is doing a lat pulldown, but the equipment breaks.
 * They need an immediate substitute that maintains the same workout quality.
 * 
 * Expected behavior:
 * 1. System finds alternatives with CABLE_VERTICAL_PULL capability
 * 2. Scores them by equipment availability and movement match
 * 3. Returns cable_station first (same primary movement, uses available equipment)
 * 4. User can cycle to assisted_pullup_dip if cable is busy
 * 5. System will NOT suggest triceps pushdown (wrong movement)
 */

const gymScenario = {
  originalExercise: {
    exerciseId: 'lat_pulldown',
    name: 'Lat Pulldown',
    movementPattern: 'pull',
    equipmentIds: ['lat_pulldown'],
    isTimed: false,
    sets: 3,
    reps: 8,
    durationSeconds: undefined,
  },
  userExperienceLevel: 'intermediate',
  availableGymEquipmentIds: [
    'cable_station',
    'assisted_pullup_dip',
    'triceps_pushdown',  // Available but won't be suggested for this exercise
  ],
  busyEquipmentCounts: new Map<string, number>([
    ['lat_pulldown', 5], // Equipment is broken/all busy
  ]),
  excludeExerciseIds: new Set<string>(['lat_pulldown']),
};

const emergencySubstitute = pickBestSubstitute(gymScenario);
console.log(`\nEmergency substitute for broken lat pulldown:`);
console.log(`Exercise: ${emergencySubstitute?.name}`);
console.log(`Uses equipment: ${emergencySubstitute?.equipmentIds.join(', ')}`);
console.log(`Preserves movement: ${emergencySubstitute?.movementPattern}`);
// Expected output:
// Exercise: Assisted Pull-Ups (Chin)
// Uses equipment: assisted_pullup_dip
// Preserves movement: pull

// Notes for app/workout.tsx integration
// ======================================

/**
 * To integrate this with the UI:
 * 
 * 1. When substitution modal is shown:
 *    - Display the best candidate (pickBestSubstitute with attemptIndex=0)
 *    - Show a "Try Another" button
 * 
 * 2. When user clicks "Try Another":
 *    - Increment attemptIndex
 *    - Call pickBestSubstitute with new attemptIndex
 *    - Update modal with new candidate
 *    - Loop tracking state (attemptIndex)
 * 
 * 3. Store attemptIndex in component state:
 *    const [substitutionAttempt, setSubstitutionAttempt] = useState(0);
 * 
 * 4. Call on "Try Another" click:
 *    setSubstitutionAttempt(prev => prev + 1);
 *    const nextSub = pickBestSubstitute({
 *      ...params,
 *      attemptIndex: substitutionAttempt + 1
 *    });
 */
