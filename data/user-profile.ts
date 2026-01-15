// User profile types for goals and experience levels
export type UserGoal = 
  | 'build_muscle'
  | 'lose_fat'
  | 'get_stronger'
  | 'gain_weight'
  | 'improve_fitness'
  | 'athletic_performance'
  | 'general_health';

export type ExperienceLevel = 
  | 'new'
  | 'beginner'
  | 'intermediate'
  | 'advanced'
  | 'returning';

export interface UserProfile {
  id: string;
  user_id: string;
  goal: UserGoal;
  experience_level: ExperienceLevel;
  last_active_at: string;
  created_at: string;
  updated_at: string;
}

// Goal metadata for UI display
export const GOALS: Record<UserGoal, { label: string; description: string; emoji: string }> = {
  build_muscle: {
    label: 'Build Muscle',
    description: 'Increase muscle size and definition',
    emoji: '💪',
  },
  lose_fat: {
    label: 'Lose Fat',
    description: 'Burn fat and get leaner',
    emoji: '🔥',
  },
  get_stronger: {
    label: 'Get Stronger',
    description: 'Increase your max lifts and power',
    emoji: '🏋️',
  },
  gain_weight: {
    label: 'Gain Weight',
    description: 'Add healthy mass with lean bulking',
    emoji: '📈',
  },
  improve_fitness: {
    label: 'Improve Fitness',
    description: 'Better cardio and overall conditioning',
    emoji: '❤️',
  },
  athletic_performance: {
    label: 'Athletic Performance',
    description: 'Speed, power, and sport-specific training',
    emoji: '⚡',
  },
  general_health: {
    label: 'General Health',
    description: 'Stay healthy and maintain your fitness',
    emoji: '🌟',
  },
};

// Experience level metadata for UI display
export const EXPERIENCE_LEVELS: Record<ExperienceLevel, { label: string; description: string; emoji: string }> = {
  new: {
    label: 'New to the Gym',
    description: 'Never used gym equipment before',
    emoji: '🌱',
  },
  beginner: {
    label: 'Beginner',
    description: 'Some experience with basic exercises',
    emoji: '🚶',
  },
  intermediate: {
    label: 'Intermediate',
    description: 'Comfortable with most exercises',
    emoji: '🏃',
  },
  advanced: {
    label: 'Advanced',
    description: 'Experienced lifter, ready for intense training',
    emoji: '🦾',
  },
  returning: {
    label: 'Returning After a Break',
    description: 'Getting back into fitness after time off',
    emoji: '🔄',
  },
};

// Exercise count caps by experience level
export const EXERCISE_CAPS: Record<ExperienceLevel, number> = {
  new: 4,
  beginner: 5,
  intermediate: 6,
  advanced: 7,
  returning: 4, // Week 1, then ramps up
};

// Experience level ordering for comparisons
export const EXPERIENCE_ORDER: Record<ExperienceLevel, number> = {
  new: 0,
  beginner: 1,
  intermediate: 2,
  advanced: 3,
  returning: 1, // Treated as beginner for exercise selection
};

// Check if user meets minimum experience level for an exercise
export function meetsExperienceLevel(
  userLevel: ExperienceLevel,
  requiredLevel: 'new' | 'beginner' | 'intermediate' | 'advanced'
): boolean {
  const userOrder = EXPERIENCE_ORDER[userLevel];
  const requiredOrder = EXPERIENCE_ORDER[requiredLevel];
  return userOrder >= requiredOrder;
}
