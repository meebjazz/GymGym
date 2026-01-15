// Workout generator engine
// Generates personalized daily workouts based on goal, experience, and available equipment

import { EquipmentAvailability } from '../contexts/LocationContext';
import { ExerciseItem } from '../data/equipment-catalog';
import { EXERCISE_CATALOG } from '../data/exercise-catalog';
import {
    EXERCISE_CAPS,
    ExperienceLevel,
    meetsExperienceLevel,
    UserGoal
} from '../data/user-profile';

// Workout day types
export type WorkoutDay = 'lower_a' | 'upper_a' | 'lower_b' | 'upper_b' | 'goal_day';

export const WORKOUT_DAY_LABELS: Record<WorkoutDay, string> = {
  lower_a: 'Lower A (Squat Focus)',
  upper_a: 'Upper A (Horizontal Push/Pull)',
  lower_b: 'Lower B (Hinge Focus)',
  upper_b: 'Upper B (Vertical Push/Pull)',
  goal_day: 'Goal Day',
};

// Map day of week (1-5) to workout day
export function getWorkoutDayType(dayIndex: number, goal: UserGoal): WorkoutDay {
  const days: WorkoutDay[] = ['lower_a', 'upper_a', 'lower_b', 'upper_b', 'goal_day'];
  return days[dayIndex % 5];
}

// Slot definition for workout structure
interface WorkoutSlot {
  pattern: string;
  isOptional: boolean;
  dropPriority: number; // Higher = drop first when over cap
}

// Day templates with slots
const LOWER_A_SLOTS: WorkoutSlot[] = [
  { pattern: 'squat', isOptional: false, dropPriority: 1 },
  { pattern: 'hinge', isOptional: false, dropPriority: 2 },
  { pattern: 'quad_accessory', isOptional: false, dropPriority: 3 },
  { pattern: 'calves', isOptional: true, dropPriority: 6 },
  { pattern: 'core_anti_extension', isOptional: false, dropPriority: 4 },
];

const UPPER_A_SLOTS: WorkoutSlot[] = [
  { pattern: 'horizontal_press', isOptional: false, dropPriority: 1 },
  { pattern: 'horizontal_pull', isOptional: false, dropPriority: 2 },
  { pattern: 'chest_accessory', isOptional: false, dropPriority: 3 },
  { pattern: 'rear_delt', isOptional: false, dropPriority: 4 },
  { pattern: 'biceps', isOptional: true, dropPriority: 6 },
];

const LOWER_B_SLOTS: WorkoutSlot[] = [
  { pattern: 'hinge', isOptional: false, dropPriority: 1 },
  { pattern: 'squat', isOptional: false, dropPriority: 2 },
  { pattern: 'unilateral', isOptional: false, dropPriority: 3 },
  { pattern: 'hamstring_accessory', isOptional: false, dropPriority: 4 },
  { pattern: 'core_anti_rotation', isOptional: true, dropPriority: 6 },
];

const UPPER_B_SLOTS: WorkoutSlot[] = [
  { pattern: 'vertical_press', isOptional: false, dropPriority: 1 },
  { pattern: 'vertical_pull', isOptional: false, dropPriority: 2 },
  { pattern: 'lateral_delt', isOptional: false, dropPriority: 3 },
  { pattern: 'rear_delt', isOptional: false, dropPriority: 4 },
  { pattern: 'triceps', isOptional: true, dropPriority: 6 },
];

// Goal-specific Day 5 templates
const GOAL_DAY_SLOTS: Record<UserGoal, WorkoutSlot[]> = {
  build_muscle: [
    { pattern: 'chest_accessory', isOptional: false, dropPriority: 1 },
    { pattern: 'lateral_delt', isOptional: false, dropPriority: 2 },
    { pattern: 'biceps', isOptional: false, dropPriority: 3 },
    { pattern: 'triceps', isOptional: false, dropPriority: 4 },
    { pattern: 'calves', isOptional: true, dropPriority: 6 },
  ],
  lose_fat: [
    { pattern: 'squat', isOptional: false, dropPriority: 1 },
    { pattern: 'horizontal_press', isOptional: false, dropPriority: 2 },
    { pattern: 'horizontal_pull', isOptional: false, dropPriority: 3 },
    { pattern: 'hinge', isOptional: false, dropPriority: 4 },
    { pattern: 'cardio', isOptional: false, dropPriority: 5 },
  ],
  get_stronger: [
    { pattern: 'squat', isOptional: false, dropPriority: 1 },
    { pattern: 'horizontal_pull', isOptional: false, dropPriority: 2 },
    { pattern: 'hamstring_accessory', isOptional: false, dropPriority: 3 },
    { pattern: 'rear_delt', isOptional: false, dropPriority: 4 },
    { pattern: 'core_anti_extension', isOptional: true, dropPriority: 6 },
  ],
  gain_weight: [
    { pattern: 'horizontal_press', isOptional: false, dropPriority: 1 },
    { pattern: 'vertical_pull', isOptional: false, dropPriority: 2 },
    { pattern: 'quad_accessory', isOptional: false, dropPriority: 3 },
    { pattern: 'biceps', isOptional: false, dropPriority: 4 },
    { pattern: 'triceps', isOptional: true, dropPriority: 6 },
  ],
  improve_fitness: [
    { pattern: 'squat', isOptional: false, dropPriority: 1 },
    { pattern: 'horizontal_press', isOptional: false, dropPriority: 2 },
    { pattern: 'horizontal_pull', isOptional: false, dropPriority: 3 },
    { pattern: 'cardio', isOptional: false, dropPriority: 4 },
    { pattern: 'core_flexion', isOptional: true, dropPriority: 6 },
  ],
  athletic_performance: [
    { pattern: 'hinge', isOptional: false, dropPriority: 1 },
    { pattern: 'unilateral', isOptional: false, dropPriority: 2 },
    { pattern: 'carry', isOptional: false, dropPriority: 3 },
    { pattern: 'core_anti_rotation', isOptional: false, dropPriority: 4 },
    { pattern: 'cardio', isOptional: true, dropPriority: 6 },
  ],
  general_health: [
    { pattern: 'squat', isOptional: false, dropPriority: 1 },
    { pattern: 'horizontal_press', isOptional: false, dropPriority: 2 },
    { pattern: 'horizontal_pull', isOptional: false, dropPriority: 3 },
    { pattern: 'core_anti_extension', isOptional: false, dropPriority: 4 },
    { pattern: 'cardio', isOptional: true, dropPriority: 6 },
  ],
};

// Get slots for a workout day
function getSlotsForDay(day: WorkoutDay, goal: UserGoal): WorkoutSlot[] {
  switch (day) {
    case 'lower_a': return LOWER_A_SLOTS;
    case 'upper_a': return UPPER_A_SLOTS;
    case 'lower_b': return LOWER_B_SLOTS;
    case 'upper_b': return UPPER_B_SLOTS;
    case 'goal_day': return GOAL_DAY_SLOTS[goal];
    default: return LOWER_A_SLOTS;
  }
}

// Generated exercise for workout
export interface GeneratedExercise {
  exerciseId: string;
  name: string;
  equipmentIds: string[];
  sets: number;
  reps: number;
  isTimed: boolean;
  durationSeconds?: number;
  suggestedWeight?: number;
  movementPattern: string;
}

// Score an exercise for selection (higher = better)
function scoreExercise(
  exercise: ExerciseItem,
  userLevel: ExperienceLevel,
  availableEquipment: Set<string>,
  unavailableEquipment: Set<string>,
): number {
  let score = 100;

  // Check experience level gate
  if (!meetsExperienceLevel(userLevel, exercise.minExperienceLevel)) {
    return -1; // Cannot use this exercise
  }

  // Bodyweight exercises always work
  if (exercise.equipmentIds.length === 0) {
    return score - 10; // Slightly lower priority than equipment-based
  }

  // Check equipment availability
  const hasAllEquipment = exercise.equipmentIds.every(eId => availableEquipment.has(eId));
  const hasAnyUnavailable = exercise.equipmentIds.some(eId => unavailableEquipment.has(eId));

  if (hasAnyUnavailable) {
    return -1; // Don't use unavailable equipment
  }

  if (!hasAllEquipment) {
    return -1; // Missing required equipment
  }

  // Prefer simpler exercises for new users
  if (userLevel === 'new' || userLevel === 'returning') {
    if (exercise.minExperienceLevel === 'new') {
      score += 20;
    }
  }

  // Prefer machines for beginners
  if (userLevel === 'new' || userLevel === 'beginner') {
    const hasMachine = exercise.equipmentIds.some(eId => 
      eId.includes('machine') || eId === 'leg_press' || eId === 'pec_deck' || 
      eId === 'lat_pulldown' || eId === 'seated_cable_row'
    );
    if (hasMachine) {
      score += 15;
    }
  }

  return score;
}

// Select best exercise for a pattern
function selectExerciseForPattern(
  pattern: string,
  userLevel: ExperienceLevel,
  availableEquipment: Set<string>,
  unavailableEquipment: Set<string>,
  usedExercises: Set<string>,
): ExerciseItem | null {
  const candidates = EXERCISE_CATALOG.filter(e => e.movementPattern === pattern);

  let bestExercise: ExerciseItem | null = null;
  let bestScore = -1;

  for (const exercise of candidates) {
    // Skip already used exercises
    if (usedExercises.has(exercise.id)) continue;

    const score = scoreExercise(exercise, userLevel, availableEquipment, unavailableEquipment);
    if (score > bestScore) {
      bestScore = score;
      bestExercise = exercise;
    }
  }

  return bestExercise;
}

// Adjust sets/reps based on experience level and goal
function adjustPrescription(
  exercise: ExerciseItem,
  userLevel: ExperienceLevel,
  goal: UserGoal,
): { sets: number; reps: number } {
  let sets = exercise.defaultSets;
  let reps = exercise.defaultReps;

  // Fixed reps for beginners
  if (userLevel === 'new' || userLevel === 'returning') {
    // Primary compounds: 3x8
    if (['squat', 'hinge', 'horizontal_press', 'vertical_press'].includes(exercise.movementPattern)) {
      sets = 3;
      reps = 8;
    }
    // Secondary: 3x10
    else if (['horizontal_pull', 'vertical_pull', 'unilateral'].includes(exercise.movementPattern)) {
      sets = 3;
      reps = 10;
    }
    // Accessories: 2x12
    else {
      sets = 2;
      reps = 12;
    }
  } else if (userLevel === 'beginner') {
    // Similar but with slight progression
    if (['squat', 'hinge', 'horizontal_press', 'vertical_press'].includes(exercise.movementPattern)) {
      sets = 3;
      reps = 8;
    } else if (['horizontal_pull', 'vertical_pull', 'unilateral'].includes(exercise.movementPattern)) {
      sets = 3;
      reps = 10;
    } else {
      sets = 2;
      reps = 12;
    }
  }

  // Goal-specific adjustments for intermediate+
  if (userLevel === 'intermediate' || userLevel === 'advanced') {
    if (goal === 'get_stronger') {
      // Lower reps, higher intensity
      if (['squat', 'hinge', 'horizontal_press', 'vertical_press'].includes(exercise.movementPattern)) {
        sets = userLevel === 'advanced' ? 4 : 3;
        reps = 5;
      }
    } else if (goal === 'build_muscle' || goal === 'gain_weight') {
      // Moderate reps, more volume
      sets = userLevel === 'advanced' ? 4 : 3;
    }
  }

  // Returning after break: reduce volume
  if (userLevel === 'returning') {
    sets = Math.max(2, sets - 1);
  }

  return { sets, reps };
}

// Main workout generator function
export function generateWorkout(
  dayIndex: number, // 0-4 for 5-day week
  goal: UserGoal,
  experienceLevel: ExperienceLevel,
  userEquipmentIds: string[],
  gymAvailability: EquipmentAvailability[] = [],
): GeneratedExercise[] {
  const workoutDay = getWorkoutDayType(dayIndex, goal);
  const slots = getSlotsForDay(workoutDay, goal);
  const exerciseCap = EXERCISE_CAPS[experienceLevel];

  // Build equipment sets
  const availableEquipment = new Set(userEquipmentIds);
  const unavailableEquipment = new Set<string>();

  // Mark equipment as unavailable based on gym availability reports
  for (const avail of gymAvailability) {
    if (avail.unavailable_count > avail.available_count) {
      unavailableEquipment.add(avail.equipment_id);
    }
  }

  const generatedExercises: GeneratedExercise[] = [];
  const usedExercises = new Set<string>();

  // Sort slots by drop priority (lower = keep, higher = drop first)
  const sortedSlots = [...slots].sort((a, b) => a.dropPriority - b.dropPriority);

  for (const slot of sortedSlots) {
    // Stop if we've hit the exercise cap
    if (generatedExercises.length >= exerciseCap) break;

    const exercise = selectExerciseForPattern(
      slot.pattern,
      experienceLevel,
      availableEquipment,
      unavailableEquipment,
      usedExercises,
    );

    if (exercise) {
      usedExercises.add(exercise.id);
      const { sets, reps } = adjustPrescription(exercise, experienceLevel, goal);

      generatedExercises.push({
        exerciseId: exercise.id,
        name: exercise.name,
        equipmentIds: exercise.equipmentIds,
        sets,
        reps,
        isTimed: exercise.isTimed,
        durationSeconds: exercise.defaultDurationSeconds,
        movementPattern: exercise.movementPattern,
      });
    }
  }

  return generatedExercises;
}

// Get workout day name for display
export function getWorkoutDayLabel(dayIndex: number, goal: UserGoal): string {
  const day = getWorkoutDayType(dayIndex, goal);
  if (day === 'goal_day') {
    // Custom labels for goal day
    const goalLabels: Record<UserGoal, string> = {
      build_muscle: 'Pump Day (Arms & Delts)',
      lose_fat: 'Metabolic Full Body',
      get_stronger: 'Technique & Accessories',
      gain_weight: 'Extra Volume Day',
      improve_fitness: 'Conditioning & Endurance',
      athletic_performance: 'Power & Carries',
      general_health: 'Light Full Body',
    };
    return goalLabels[goal];
  }
  return WORKOUT_DAY_LABELS[day];
}

// Check if today is a rest day (days 6-7)
export function isRestDay(dayOfWeek: number): boolean {
  // 0 = Sunday, 6 = Saturday
  // For a 5-day split, we treat any 2 days as rest
  // This is simplified - in practice, users can choose their rest days
  return false; // For now, let users decide
}
