export interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: number;
  weight?: number;
}

export interface WorkoutExercise {
  name: string;
  sets?: number;
  reps?: number;
  duration_min?: number;
}

export interface WorkoutDay {
  day: string;
  exercises: WorkoutExercise[];
}

export const exercisesByLocation: Record<string, Exercise[]> = {
  '12th Floor Home': [
    { id: '1', name: 'Push-ups', sets: 3, reps: 10 },
    { id: '2', name: 'Squats', sets: 3, reps: 15 },
    { id: '3', name: 'Planks', sets: 3, reps: 30 }, // reps as seconds
  ],
  'Planet Fitness Home': [
    { id: '4', name: 'Bench Press', sets: 3, reps: 8 },
    { id: '5', name: 'Deadlifts', sets: 3, reps: 6 },
    { id: '6', name: 'Bicep Curls', sets: 3, reps: 12 },
  ],
  'Planet Fitness Dundas': [
    { id: '7', name: 'Pull-ups', sets: 3, reps: 5 },
    { id: '8', name: 'Lunges', sets: 3, reps: 10 },
    { id: '9', name: 'Shoulder Press', sets: 3, reps: 10 },
  ],
};

export const workoutsByLocation: Record<string, WorkoutDay[]> = {
  "12th Floor Home": [
    {
      day: "Day 1 – Push",
      exercises: [
        { name: "Push-ups", sets: 3, reps: 10 },
        { name: "Squats", sets: 3, reps: 15 }
      ]
    },
    {
      day: "Day 2 – Core",
      exercises: [
        { name: "Planks", duration_min: 1 }
      ]
    }
  ],
  "Planet Dundas": [
    {
      day: "Day 1 – Pull",
      exercises: [
        { name: "Pull-ups", sets: 3, reps: 5 },
        { name: "Lunges", sets: 3, reps: 10 },
        { name: "Shoulder Press", sets: 3, reps: 10 }
      ]
    }
  ],
  "Planet Home": [
    {
      day: "Day 1 – Upper",
      exercises: [
        { name: "Bench Press", sets: 3, reps: 8 },
        { name: "Deadlifts", sets: 3, reps: 6 },
        { name: "Bicep Curls", sets: 3, reps: 12 }
      ]
    }
  ]
};