// Equipment data for GymGym app
// Each equipment item has an id, name, category, image, and list of exercises

export type MuscleGroup = 'push' | 'pull' | 'legs' | 'core' | 'cardio';

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  isCardio: boolean;
  defaultSets?: number;
  defaultReps?: number;
  defaultWeight?: number;
  defaultDuration?: number; // in minutes, for cardio
}

export interface Equipment {
  id: string;
  name: string;
  category: 'free-weights' | 'machines' | 'benches' | 'cardio' | 'bodyweight' | 'accessories';
  image: any; // require() image or null for placeholder
  exercises: Exercise[];
}

// Placeholder image for equipment without images yet
const PLACEHOLDER = null;

export const EQUIPMENT_LIST: Equipment[] = [
  // Free Weights
  {
    id: 'dumbbells',
    name: 'Dumbbells',
    category: 'free-weights',
    image: PLACEHOLDER,
    exercises: [
      { id: 'db-bicep-curl', name: 'Bicep Curl', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 15 },
      { id: 'db-shoulder-press', name: 'Shoulder Press', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 10, defaultWeight: 20 },
      { id: 'db-lateral-raise', name: 'Lateral Raise', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 10 },
      { id: 'db-tricep-extension', name: 'Tricep Extension', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 15 },
      { id: 'db-chest-fly', name: 'Chest Fly', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 20 },
      { id: 'db-row', name: 'Single Arm Row', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 10, defaultWeight: 25 },
      { id: 'db-lunges', name: 'Lunges', muscleGroup: 'legs', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 20 },
      { id: 'db-goblet-squat', name: 'Goblet Squat', muscleGroup: 'legs', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 30 },
    ],
  },
  {
    id: 'barbell',
    name: 'Barbell',
    category: 'free-weights',
    image: PLACEHOLDER,
    exercises: [
      { id: 'bb-bench-press', name: 'Bench Press', muscleGroup: 'push', isCardio: false, defaultSets: 4, defaultReps: 8, defaultWeight: 135 },
      { id: 'bb-squat', name: 'Back Squat', muscleGroup: 'legs', isCardio: false, defaultSets: 4, defaultReps: 8, defaultWeight: 185 },
      { id: 'bb-deadlift', name: 'Deadlift', muscleGroup: 'pull', isCardio: false, defaultSets: 4, defaultReps: 6, defaultWeight: 225 },
      { id: 'bb-overhead-press', name: 'Overhead Press', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 8, defaultWeight: 95 },
      { id: 'bb-row', name: 'Bent Over Row', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 10, defaultWeight: 135 },
      { id: 'bb-curl', name: 'Barbell Curl', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 65 },
    ],
  },
  {
    id: 'weight-plates',
    name: 'Weight Plates',
    category: 'free-weights',
    image: PLACEHOLDER,
    exercises: [
      { id: 'plate-front-raise', name: 'Front Raise', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 25 },
      { id: 'plate-twist', name: 'Russian Twist', muscleGroup: 'core', isCardio: false, defaultSets: 3, defaultReps: 20, defaultWeight: 25 },
      { id: 'plate-squeeze-press', name: 'Squeeze Press', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 25 },
    ],
  },
  {
    id: 'kettlebell',
    name: 'Kettlebell',
    category: 'free-weights',
    image: PLACEHOLDER,
    exercises: [
      { id: 'kb-swing', name: 'Kettlebell Swing', muscleGroup: 'legs', isCardio: false, defaultSets: 3, defaultReps: 15, defaultWeight: 35 },
      { id: 'kb-goblet-squat', name: 'Goblet Squat', muscleGroup: 'legs', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 35 },
      { id: 'kb-clean-press', name: 'Clean & Press', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 10, defaultWeight: 35 },
      { id: 'kb-turkish-getup', name: 'Turkish Get-up', muscleGroup: 'core', isCardio: false, defaultSets: 3, defaultReps: 5, defaultWeight: 25 },
    ],
  },
  {
    id: 'ez-curl-bar',
    name: 'EZ Curl Bar',
    category: 'free-weights',
    image: PLACEHOLDER,
    exercises: [
      { id: 'ez-bicep-curl', name: 'Bicep Curl', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 50 },
      { id: 'ez-skull-crusher', name: 'Skull Crusher', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 40 },
      { id: 'ez-preacher-curl', name: 'Preacher Curl', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 10, defaultWeight: 40 },
    ],
  },

  // Benches
  {
    id: 'flat-bench',
    name: 'Flat Bench',
    category: 'benches',
    image: PLACEHOLDER,
    exercises: [
      { id: 'bench-press', name: 'Bench Press', muscleGroup: 'push', isCardio: false, defaultSets: 4, defaultReps: 8, defaultWeight: 135 },
      { id: 'bench-fly', name: 'Dumbbell Fly', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 25 },
      { id: 'bench-pullover', name: 'Pullover', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 30 },
    ],
  },
  {
    id: 'incline-bench',
    name: 'Incline Bench',
    category: 'benches',
    image: PLACEHOLDER,
    exercises: [
      { id: 'incline-press', name: 'Incline Press', muscleGroup: 'push', isCardio: false, defaultSets: 4, defaultReps: 10, defaultWeight: 115 },
      { id: 'incline-fly', name: 'Incline Fly', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 20 },
      { id: 'incline-curl', name: 'Incline Curl', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 20 },
    ],
  },
  {
    id: 'adjustable-bench',
    name: 'Adjustable Bench',
    category: 'benches',
    image: PLACEHOLDER,
    exercises: [
      { id: 'adj-incline-press', name: 'Incline Press', muscleGroup: 'push', isCardio: false, defaultSets: 4, defaultReps: 10, defaultWeight: 60 },
      { id: 'adj-decline-press', name: 'Decline Press', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 10, defaultWeight: 60 },
      { id: 'adj-seated-curl', name: 'Seated Curl', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 20 },
    ],
  },

  // Machines
  {
    id: 'cable-machine',
    name: 'Cable Machine',
    category: 'machines',
    image: PLACEHOLDER,
    exercises: [
      { id: 'cable-tricep-pushdown', name: 'Tricep Pushdown', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 40 },
      { id: 'cable-bicep-curl', name: 'Cable Curl', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 30 },
      { id: 'cable-fly', name: 'Cable Fly', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 20 },
      { id: 'cable-face-pull', name: 'Face Pull', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 15, defaultWeight: 30 },
      { id: 'cable-lat-pulldown', name: 'Lat Pulldown', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 70 },
      { id: 'cable-row', name: 'Seated Row', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 70 },
      { id: 'cable-woodchop', name: 'Wood Chop', muscleGroup: 'core', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 30 },
    ],
  },
  {
    id: 'lat-pulldown',
    name: 'Lat Pulldown Machine',
    category: 'machines',
    image: PLACEHOLDER,
    exercises: [
      { id: 'lat-pulldown-wide', name: 'Wide Grip Pulldown', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 80 },
      { id: 'lat-pulldown-close', name: 'Close Grip Pulldown', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 70 },
      { id: 'lat-pulldown-reverse', name: 'Reverse Grip Pulldown', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 60 },
    ],
  },
  {
    id: 'leg-press',
    name: 'Leg Press Machine',
    category: 'machines',
    image: PLACEHOLDER,
    exercises: [
      { id: 'leg-press-standard', name: 'Leg Press', muscleGroup: 'legs', isCardio: false, defaultSets: 4, defaultReps: 12, defaultWeight: 180 },
      { id: 'leg-press-wide', name: 'Wide Stance Press', muscleGroup: 'legs', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 180 },
      { id: 'leg-press-calf', name: 'Calf Press', muscleGroup: 'legs', isCardio: false, defaultSets: 3, defaultReps: 15, defaultWeight: 180 },
    ],
  },
  {
    id: 'leg-curl',
    name: 'Leg Curl Machine',
    category: 'machines',
    image: PLACEHOLDER,
    exercises: [
      { id: 'leg-curl-lying', name: 'Lying Leg Curl', muscleGroup: 'legs', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 60 },
      { id: 'leg-curl-seated', name: 'Seated Leg Curl', muscleGroup: 'legs', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 50 },
    ],
  },
  {
    id: 'leg-extension',
    name: 'Leg Extension Machine',
    category: 'machines',
    image: PLACEHOLDER,
    exercises: [
      { id: 'leg-extension', name: 'Leg Extension', muscleGroup: 'legs', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 70 },
      { id: 'leg-extension-single', name: 'Single Leg Extension', muscleGroup: 'legs', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 35 },
    ],
  },
  {
    id: 'chest-press',
    name: 'Chest Press Machine',
    category: 'machines',
    image: PLACEHOLDER,
    exercises: [
      { id: 'chest-press-machine', name: 'Chest Press', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 90 },
      { id: 'chest-press-single', name: 'Single Arm Press', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 10, defaultWeight: 45 },
    ],
  },
  {
    id: 'shoulder-press',
    name: 'Shoulder Press Machine',
    category: 'machines',
    image: PLACEHOLDER,
    exercises: [
      { id: 'shoulder-press-machine', name: 'Shoulder Press', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 12, defaultWeight: 70 },
    ],
  },
  {
    id: 'smith-machine',
    name: 'Smith Machine',
    category: 'machines',
    image: PLACEHOLDER,
    exercises: [
      { id: 'smith-squat', name: 'Smith Squat', muscleGroup: 'legs', isCardio: false, defaultSets: 4, defaultReps: 10, defaultWeight: 135 },
      { id: 'smith-bench', name: 'Smith Bench Press', muscleGroup: 'push', isCardio: false, defaultSets: 4, defaultReps: 10, defaultWeight: 135 },
      { id: 'smith-shoulder', name: 'Smith Shoulder Press', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 10, defaultWeight: 95 },
      { id: 'smith-lunge', name: 'Smith Lunges', muscleGroup: 'legs', isCardio: false, defaultSets: 3, defaultReps: 10, defaultWeight: 95 },
    ],
  },

  // Bodyweight
  {
    id: 'pull-up-bar',
    name: 'Pull-Up Bar',
    category: 'bodyweight',
    image: PLACEHOLDER,
    exercises: [
      { id: 'pull-up', name: 'Pull-Up', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 8 },
      { id: 'chin-up', name: 'Chin-Up', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 8 },
      { id: 'hanging-leg-raise', name: 'Hanging Leg Raise', muscleGroup: 'core', isCardio: false, defaultSets: 3, defaultReps: 12 },
      { id: 'dead-hang', name: 'Dead Hang', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 1, defaultDuration: 1 },
    ],
  },
  {
    id: 'dip-station',
    name: 'Dip Station',
    category: 'bodyweight',
    image: PLACEHOLDER,
    exercises: [
      { id: 'tricep-dip', name: 'Tricep Dips', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 12 },
      { id: 'chest-dip', name: 'Chest Dips', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 10 },
      { id: 'knee-raise', name: 'Knee Raise', muscleGroup: 'core', isCardio: false, defaultSets: 3, defaultReps: 15 },
    ],
  },

  // Accessories
  {
    id: 'resistance-bands',
    name: 'Resistance Bands',
    category: 'accessories',
    image: PLACEHOLDER,
    exercises: [
      { id: 'band-pull-apart', name: 'Band Pull Apart', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 15 },
      { id: 'band-bicep-curl', name: 'Bicep Curl', muscleGroup: 'pull', isCardio: false, defaultSets: 3, defaultReps: 15 },
      { id: 'band-tricep-extension', name: 'Tricep Extension', muscleGroup: 'push', isCardio: false, defaultSets: 3, defaultReps: 15 },
      { id: 'band-lateral-walk', name: 'Lateral Walk', muscleGroup: 'legs', isCardio: false, defaultSets: 3, defaultReps: 12 },
      { id: 'band-glute-bridge', name: 'Glute Bridge', muscleGroup: 'legs', isCardio: false, defaultSets: 3, defaultReps: 15 },
    ],
  },

  // Cardio
  {
    id: 'treadmill',
    name: 'Treadmill',
    category: 'cardio',
    image: PLACEHOLDER,
    exercises: [
      { id: 'treadmill-walk', name: 'Walking', muscleGroup: 'cardio', isCardio: true, defaultDuration: 20 },
      { id: 'treadmill-run', name: 'Running', muscleGroup: 'cardio', isCardio: true, defaultDuration: 20 },
      { id: 'treadmill-incline', name: 'Incline Walk', muscleGroup: 'cardio', isCardio: true, defaultDuration: 15 },
      { id: 'treadmill-hiit', name: 'HIIT Intervals', muscleGroup: 'cardio', isCardio: true, defaultDuration: 15 },
    ],
  },
  {
    id: 'elliptical',
    name: 'Elliptical',
    category: 'cardio',
    image: PLACEHOLDER,
    exercises: [
      { id: 'elliptical-steady', name: 'Steady State', muscleGroup: 'cardio', isCardio: true, defaultDuration: 20 },
      { id: 'elliptical-intervals', name: 'Intervals', muscleGroup: 'cardio', isCardio: true, defaultDuration: 15 },
      { id: 'elliptical-reverse', name: 'Reverse Stride', muscleGroup: 'cardio', isCardio: true, defaultDuration: 10 },
    ],
  },
  {
    id: 'rowing-machine',
    name: 'Rowing Machine',
    category: 'cardio',
    image: PLACEHOLDER,
    exercises: [
      { id: 'rowing-steady', name: 'Steady Row', muscleGroup: 'cardio', isCardio: true, defaultDuration: 15 },
      { id: 'rowing-intervals', name: 'Power Intervals', muscleGroup: 'cardio', isCardio: true, defaultDuration: 10 },
      { id: 'rowing-500m', name: '500m Sprint', muscleGroup: 'cardio', isCardio: true, defaultDuration: 2 },
    ],
  },
  {
    id: 'stationary-bike',
    name: 'Stationary Bike',
    category: 'cardio',
    image: PLACEHOLDER,
    exercises: [
      { id: 'bike-steady', name: 'Steady Cycling', muscleGroup: 'cardio', isCardio: true, defaultDuration: 20 },
      { id: 'bike-hiit', name: 'HIIT Cycling', muscleGroup: 'cardio', isCardio: true, defaultDuration: 15 },
      { id: 'bike-climb', name: 'Hill Climb', muscleGroup: 'cardio', isCardio: true, defaultDuration: 15 },
    ],
  },
  {
    id: 'stair-climber',
    name: 'Stair Climber',
    category: 'cardio',
    image: PLACEHOLDER,
    exercises: [
      { id: 'stair-steady', name: 'Steady Climb', muscleGroup: 'cardio', isCardio: true, defaultDuration: 15 },
      { id: 'stair-intervals', name: 'Speed Intervals', muscleGroup: 'cardio', isCardio: true, defaultDuration: 10 },
    ],
  },
  {
    id: 'battle-ropes',
    name: 'Battle Ropes',
    category: 'cardio',
    image: PLACEHOLDER,
    exercises: [
      { id: 'rope-waves', name: 'Alternating Waves', muscleGroup: 'cardio', isCardio: true, defaultDuration: 1 },
      { id: 'rope-slams', name: 'Power Slams', muscleGroup: 'cardio', isCardio: true, defaultDuration: 1 },
      { id: 'rope-circles', name: 'Circles', muscleGroup: 'cardio', isCardio: true, defaultDuration: 1 },
    ],
  },
];

// Helper to get equipment by category
export const getEquipmentByCategory = (category: Equipment['category']) =>
  EQUIPMENT_LIST.filter((e) => e.category === category);

// Helper to get equipment by IDs
export const getEquipmentByIds = (ids: string[]) =>
  EQUIPMENT_LIST.filter((e) => ids.includes(e.id));

// Category labels for display
export const CATEGORY_LABELS: Record<Equipment['category'], string> = {
  'free-weights': 'Free Weights',
  machines: 'Machines',
  benches: 'Benches',
  cardio: 'Cardio',
  bodyweight: 'Bodyweight',
  accessories: 'Accessories',
};
