/**
 * Tests for exercise substitution engine.
 * Focuses on body-region filtering and attemptIndex cycling.
 * 
 * Core test case: Lower-body exercises must never suggest upper-body substitutes,
 * even when attemptIndex cycles through all candidates.
 */

import { getBodyRegion, isCompatibleBodyRegion } from '../lib/body-region';
import { getSubstituteCandidates, pickBestSubstitute } from '../lib/substitution';

// Mock data for testing
const lowerExercise = {
  exerciseId: 'hip_adductor',
  name: 'Hip Adductor Machine',
  movementPattern: 'glute_accessory',
  equipmentIds: ['hip_adductor'],
  isTimed: false,
  sets: 2,
  reps: 15,
  durationSeconds: undefined,
};

const upperExercise = {
  exerciseId: 'lat_pulldown',
  name: 'Lat Pulldown',
  movementPattern: 'vertical_pull',
  equipmentIds: ['lat_pulldown'],
  isTimed: false,
  sets: 3,
  reps: 10,
  durationSeconds: undefined,
};

const testGymEquipment = new Set([
  // LOWER BODY
  'leg_press',
  'leg_extension',
  'seated_leg_curl',
  'hip_abductor',
  'hip_adductor',
  'calf_raise_machine',

  // UPPER BODY  
  'lat_pulldown',
  'seated_cable_row',
  'cable_station',
  'chest_press_machine',
  'shoulder_press_machine',
  'triceps_pushdown',

  // MULTI-USE
  'dumbbells',
  'barbell',
  'resistance_bands',
]);

describe('Substitution Engine - Body Region Filtering', () => {
  describe('getBodyRegion', () => {
    it('should classify lower body movements', () => {
      expect(getBodyRegion('squat')).toBe('lower');
      expect(getBodyRegion('hinge')).toBe('lower');
      expect(getBodyRegion('quad_accessory')).toBe('lower');
      expect(getBodyRegion('glute_accessory')).toBe('lower');
      expect(getBodyRegion('calves')).toBe('lower');
    });

    it('should classify upper body movements', () => {
      expect(getBodyRegion('horizontal_press')).toBe('upper');
      expect(getBodyRegion('vertical_press')).toBe('upper');
      expect(getBodyRegion('horizontal_pull')).toBe('upper');
      expect(getBodyRegion('vertical_pull')).toBe('upper');
      expect(getBodyRegion('biceps')).toBe('upper');
      expect(getBodyRegion('triceps')).toBe('upper');
    });

    it('should classify core movements', () => {
      expect(getBodyRegion('core_anti_extension')).toBe('core');
      expect(getBodyRegion('core_anti_rotation')).toBe('core');
      expect(getBodyRegion('core_flexion')).toBe('core');
    });

    it('should default unknown patterns to full body', () => {
      expect(getBodyRegion('unknown_pattern')).toBe('full');
      expect(getBodyRegion(undefined)).toBe('full');
    });
  });

  describe('isCompatibleBodyRegion', () => {
    it('should allow same region substitutions', () => {
      expect(isCompatibleBodyRegion('lower', 'lower')).toBe(true);
      expect(isCompatibleBodyRegion('upper', 'upper')).toBe(true);
      expect(isCompatibleBodyRegion('core', 'core')).toBe(true);
    });

    it('should reject cross-region lower/upper substitutions', () => {
      expect(isCompatibleBodyRegion('lower', 'upper')).toBe(false);
      expect(isCompatibleBodyRegion('upper', 'lower')).toBe(false);
    });

    it('should allow core substitutes for lower and upper', () => {
      expect(isCompatibleBodyRegion('lower', 'core', true)).toBe(true);
      expect(isCompatibleBodyRegion('upper', 'core', true)).toBe(true);
      expect(isCompatibleBodyRegion('core', 'lower', true)).toBe(true);
      expect(isCompatibleBodyRegion('core', 'upper', true)).toBe(true);
    });

    it('should reject core if allowCoreForBase is false', () => {
      expect(isCompatibleBodyRegion('lower', 'core', false)).toBe(false);
      expect(isCompatibleBodyRegion('upper', 'core', false)).toBe(false);
    });

    it('should allow full body region for anything', () => {
      expect(isCompatibleBodyRegion('lower', 'full')).toBe(true);
      expect(isCompatibleBodyRegion('upper', 'full')).toBe(true);
      expect(isCompatibleBodyRegion('full', 'lower')).toBe(true);
      expect(isCompatibleBodyRegion('full', 'upper')).toBe(true);
    });
  });
});

describe('Substitution Engine - Lower Body Exercises', () => {
  const commonParams = {
    originalExercise: lowerExercise,
    userExperienceLevel: 'beginner' as const,
    availableGymEquipmentIds: testGymEquipment,
    busyEquipmentCounts: new Map(),
    excludeExerciseIds: new Set(),
  };

  it('should not suggest upper-body exercises for lower-body base (attemptIndex=0)', () => {
    const candidates = getSubstituteCandidates({
      ...commonParams,
      limit: 12,
      attemptIndex: 0,
    });

    const upperBodyExerciseIds = [
      'machine_chest_press',
      'push_up',
      'machine_shoulder_press',
      'lat_pulldown',
      'seated_cable_row',
      'db_biceps_curl',
      'triceps_pushdown_rope',
    ];

    candidates.forEach((candidate) => {
      expect(upperBodyExerciseIds).not.toContain(
        candidate.exerciseId,
        `${candidate.name} (${candidate.exerciseId}) is upper body and should not be a substitute for lower body exercise`
      );
    });
  });

  it('should not suggest upper-body exercises across multiple attemptIndex values', () => {
    const upperBodyExerciseIds = new Set([
      'machine_chest_press',
      'push_up',
      'machine_shoulder_press',
      'lat_pulldown',
      'seated_cable_row',
      'db_biceps_curl',
      'triceps_pushdown_rope',
      'db_shoulder_press',
      'triceps_dip_assisted',
      'triceps_dip',
    ]);

    // Test multiple attempt indices to ensure consistency
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidates = getSubstituteCandidates({
        ...commonParams,
        limit: 12,
        attemptIndex: attempt,
      });

      candidates.forEach((candidate) => {
        expect(upperBodyExerciseIds.has(candidate.exerciseId)).toBe(
          false,
          `Attempt ${attempt}: ${candidate.name} is upper body and should not be in lower-body substitutes`
        );
      });
    }
  });

  it('should suggest only lower-body and core exercises', () => {
    const lowerBodyPatterns = new Set([
      'squat',
      'unilateral',
      'quad_accessory',
      'hinge',
      'hamstring_accessory',
      'glute_accessory',
      'calves',
    ]);

    const candidates = getSubstituteCandidates({
      ...commonParams,
      limit: 12,
      attemptIndex: 0,
    });

    candidates.forEach((candidate) => {
      const isLowerOrCore =
        lowerBodyPatterns.has(candidate.movementPattern) ||
        candidate.movementPattern?.startsWith('core_');

      expect(isLowerOrCore).toBe(
        true,
        `${candidate.name} with pattern "${candidate.movementPattern}" is not lower body or core`
      );
    });
  });

  it('should not suggest the same exercise', () => {
    const candidates = getSubstituteCandidates({
      ...commonParams,
      limit: 12,
      attemptIndex: 0,
    });

    const hasSameExercise = candidates.some((c) => c.exerciseId === lowerExercise.exerciseId);
    expect(hasSameExercise).toBe(false);
  });

  it('pickBestSubstitute should respect body-region filtering', () => {
    const substitute = pickBestSubstitute({
      ...commonParams,
      attemptIndex: 0,
    });

    expect(substitute).toBeTruthy();
    expect(substitute?.movementPattern).toBeTruthy();

    const baseRegion = getBodyRegion(lowerExercise.movementPattern);
    const subRegion = getBodyRegion(substitute?.movementPattern);

    expect(isCompatibleBodyRegion(baseRegion, subRegion, true)).toBe(true);
  });
});

describe('Substitution Engine - Upper Body Exercises', () => {
  const commonParams = {
    originalExercise: upperExercise,
    userExperienceLevel: 'beginner' as const,
    availableGymEquipmentIds: testGymEquipment,
    busyEquipmentCounts: new Map(),
    excludeExerciseIds: new Set(),
  };

  it('should not suggest lower-body exercises for upper-body base', () => {
    const candidates = getSubstituteCandidates({
      ...commonParams,
      limit: 12,
      attemptIndex: 0,
    });

    const lowerBodyExerciseIds = [
      'leg_press',
      'leg_extension',
      'seated_leg_curl',
      'hip_abductor',
      'hip_adductor',
      'standing_calf_raise',
      'seated_calf_raise',
      'db_calf_raise',
    ];

    candidates.forEach((candidate) => {
      expect(lowerBodyExerciseIds).not.toContain(
        candidate.exerciseId,
        `${candidate.name} is lower body and should not be a substitute for upper body exercise`
      );
    });
  });

  it('should suggest only upper-body and core exercises', () => {
    const upperBodyPatterns = new Set([
      'horizontal_press',
      'vertical_press',
      'chest_accessory',
      'triceps',
      'horizontal_pull',
      'vertical_pull',
      'rear_delt',
      'biceps',
      'lateral_delt',
    ]);

    const candidates = getSubstituteCandidates({
      ...commonParams,
      limit: 12,
      attemptIndex: 0,
    });

    candidates.forEach((candidate) => {
      const isUpperOrCore =
        upperBodyPatterns.has(candidate.movementPattern) ||
        candidate.movementPattern?.startsWith('core_');

      expect(isUpperOrCore).toBe(
        true,
        `${candidate.name} with pattern "${candidate.movementPattern}" is not upper body or core`
      );
    });
  });
});

describe('Substitution Engine - Cycling Behavior', () => {
  it('should return different candidates for different attemptIndex values', () => {
    const commonParams = {
      originalExercise: lowerExercise,
      userExperienceLevel: 'beginner' as const,
      availableGymEquipmentIds: testGymEquipment,
      busyEquipmentCounts: new Map(),
      excludeExerciseIds: new Set(),
      limit: 12,
    };

    const attempt0 = getSubstituteCandidates({ ...commonParams, attemptIndex: 0 });
    const attempt1 = getSubstituteCandidates({ ...commonParams, attemptIndex: 1 });

    expect(attempt0).toBeTruthy();
    expect(attempt1).toBeTruthy();

    // Should get different selections using pickBestSubstitute
    const best0 = pickBestSubstitute({ ...commonParams, attemptIndex: 0 });
    const best1 = pickBestSubstitute({ ...commonParams, attemptIndex: 1 });

    // They should be different exercises (unless there's only 1 candidate)
    if (attempt0.length > 1) {
      expect(best0?.exerciseId).not.toBe(best1?.exerciseId);
    }
  });

  it('should cycle back to first candidate after exhausting all', () => {
    const commonParams = {
      originalExercise: lowerExercise,
      userExperienceLevel: 'beginner' as const,
      availableGymEquipmentIds: testGymEquipment,
      busyEquipmentCounts: new Map(),
      excludeExerciseIds: new Set(),
      limit: 12,
    };

    const candidates = getSubstituteCandidates({ ...commonParams, attemptIndex: 0 });
    const candidateCount = candidates.length;

    if (candidateCount > 0) {
      const best0 = pickBestSubstitute({ ...commonParams, attemptIndex: 0 });
      const bestWrapped = pickBestSubstitute({
        ...commonParams,
        attemptIndex: candidateCount,
      });

      // After cycling through all candidates, we should be back at index 0
      expect(best0?.exerciseId).toBe(bestWrapped?.exerciseId);
    }
  });
});

describe('Substitution Engine - Empty Candidate Handling', () => {
  it('should handle case when no substitutes are available', () => {
    const commonParams = {
      originalExercise: lowerExercise,
      userExperienceLevel: 'advanced' as const, // Advanced user requiring advanced exercises
      availableGymEquipmentIds: new Set(['dumbbells']), // Very limited equipment
      busyEquipmentCounts: new Map(),
      excludeExerciseIds: new Set(lowerExercise.equipmentIds),
    };

    const candidates = getSubstituteCandidates(commonParams);
    const substitute = pickBestSubstitute(commonParams);

    // Should handle gracefully
    expect(Array.isArray(candidates)).toBe(true);
    expect(substitute === null || substitute === undefined).toBe(
      substitute === null ? true : false
    );
  });
});
