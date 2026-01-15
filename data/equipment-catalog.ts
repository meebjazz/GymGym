// Equipment catalog types and static data
// This can be loaded from Supabase or used as a fallback

export interface EquipmentItem {
  id: string;
  name: string;
  category: string;
  isCore: boolean;
  sortOrder: number;
  imageKey?: string;
}

export interface ExerciseItem {
  id: string;
  name: string;
  movementPattern: string;
  equipmentIds: string[];
  minExperienceLevel: 'new' | 'beginner' | 'intermediate' | 'advanced';
  defaultSets: number;
  defaultReps: number;
  isTimed: boolean;
  defaultDurationSeconds?: number;
  imageKey?: string;
}

// Equipment categories for grouping
export const EQUIPMENT_CATEGORIES = [
  'Free Weights',
  'Benches & Racks',
  'Cables',
  'Machines (Upper)',
  'Machines (Lower)',
  'Core',
  'Cardio',
  'Bodyweight Stations',
  'Accessories',
  'Conditioning',
] as const;

export type EquipmentCategory = typeof EQUIPMENT_CATEGORIES[number];

// Movement patterns for workout generation
export const MOVEMENT_PATTERNS = [
  'squat',
  'hinge',
  'unilateral',
  'quad_accessory',
  'hamstring_accessory',
  'glute_accessory',
  'calves',
  'horizontal_press',
  'vertical_press',
  'horizontal_pull',
  'vertical_pull',
  'chest_accessory',
  'rear_delt',
  'lateral_delt',
  'biceps',
  'triceps',
  'core_anti_extension',
  'core_anti_rotation',
  'core_flexion',
  'carry',
  'conditioning_strength',
  'cardio',
] as const;

export type MovementPattern = typeof MOVEMENT_PATTERNS[number];

// Static equipment catalog (fallback if Supabase unavailable)
export const EQUIPMENT_CATALOG: EquipmentItem[] = [
  // Core equipment
  { id: 'dumbbells', name: 'Dumbbells', category: 'Free Weights', isCore: true, sortOrder: 10 },
  { id: 'barbell', name: 'Barbell', category: 'Free Weights', isCore: true, sortOrder: 20 },
  { id: 'ez_bar', name: 'EZ-Bar', category: 'Free Weights', isCore: true, sortOrder: 30 },
  { id: 'flat_bench', name: 'Flat Bench', category: 'Benches & Racks', isCore: true, sortOrder: 40 },
  { id: 'adjustable_bench', name: 'Adjustable Bench (Incline/Flat)', category: 'Benches & Racks', isCore: true, sortOrder: 50 },
  { id: 'squat_rack', name: 'Squat Rack / Power Rack', category: 'Benches & Racks', isCore: true, sortOrder: 60 },
  { id: 'smith_machine', name: 'Smith Machine', category: 'Benches & Racks', isCore: true, sortOrder: 70 },
  { id: 'cable_station', name: 'Cable Station (Functional Trainer)', category: 'Cables', isCore: true, sortOrder: 80 },
  { id: 'lat_pulldown', name: 'Lat Pulldown', category: 'Cables', isCore: true, sortOrder: 90 },
  { id: 'seated_cable_row', name: 'Seated Cable Row', category: 'Cables', isCore: true, sortOrder: 100 },
  { id: 'triceps_pushdown', name: 'Triceps Pushdown (Cable)', category: 'Cables', isCore: true, sortOrder: 110 },
  { id: 'chest_press_machine', name: 'Chest Press Machine', category: 'Machines (Upper)', isCore: true, sortOrder: 120 },
  { id: 'pec_deck', name: 'Pec Deck / Chest Fly', category: 'Machines (Upper)', isCore: true, sortOrder: 130 },
  { id: 'shoulder_press_machine', name: 'Shoulder Press Machine', category: 'Machines (Upper)', isCore: true, sortOrder: 140 },
  { id: 'assisted_pullup_dip', name: 'Assisted Pull-Up / Dip Machine', category: 'Machines (Upper)', isCore: true, sortOrder: 150 },
  { id: 'biceps_curl_machine', name: 'Biceps Curl Machine', category: 'Machines (Upper)', isCore: true, sortOrder: 160 },
  { id: 'leg_press', name: 'Leg Press', category: 'Machines (Lower)', isCore: true, sortOrder: 170 },
  { id: 'leg_extension', name: 'Leg Extension', category: 'Machines (Lower)', isCore: true, sortOrder: 180 },
  { id: 'seated_leg_curl', name: 'Seated Leg Curl', category: 'Machines (Lower)', isCore: true, sortOrder: 190 },
  { id: 'hip_abductor', name: 'Hip Abductor Machine', category: 'Machines (Lower)', isCore: true, sortOrder: 200 },
  { id: 'hip_adductor', name: 'Hip Adductor Machine', category: 'Machines (Lower)', isCore: true, sortOrder: 210 },
  { id: 'calf_raise_machine', name: 'Calf Raise Machine', category: 'Machines (Lower)', isCore: true, sortOrder: 220 },
  { id: 'ab_crunch_machine', name: 'Ab Crunch Machine', category: 'Core', isCore: true, sortOrder: 230 },
  { id: 'back_extension_bench', name: 'Back Extension Bench', category: 'Core', isCore: true, sortOrder: 240 },
  { id: 'treadmill', name: 'Treadmill', category: 'Cardio', isCore: true, sortOrder: 250 },
  { id: 'stationary_bike', name: 'Stationary Bike', category: 'Cardio', isCore: true, sortOrder: 260 },
  { id: 'rower', name: 'Rowing Machine', category: 'Cardio', isCore: true, sortOrder: 270 },
  { id: 'elliptical', name: 'Elliptical', category: 'Cardio', isCore: true, sortOrder: 280 },
  { id: 'stair_climber', name: 'Stair Climber', category: 'Cardio', isCore: true, sortOrder: 290 },

  // Optional equipment
  { id: 'adjustable_dumbbells', name: 'Adjustable Dumbbells', category: 'Free Weights', isCore: false, sortOrder: 310 },
  { id: 'kettlebells', name: 'Kettlebells', category: 'Free Weights', isCore: false, sortOrder: 320 },
  { id: 'medicine_ball', name: 'Medicine Ball', category: 'Accessories', isCore: false, sortOrder: 330 },
  { id: 'slam_ball', name: 'Slam Ball', category: 'Accessories', isCore: false, sortOrder: 340 },
  { id: 'resistance_bands', name: 'Resistance Bands', category: 'Accessories', isCore: false, sortOrder: 350 },
  { id: 'trx', name: 'TRX / Suspension Trainer', category: 'Accessories', isCore: false, sortOrder: 360 },
  { id: 'pullup_bar', name: 'Pull-Up Bar', category: 'Bodyweight Stations', isCore: false, sortOrder: 370 },
  { id: 'dip_bars', name: 'Dip Bars', category: 'Bodyweight Stations', isCore: false, sortOrder: 380 },
  { id: 'plyo_box', name: 'Plyo Box', category: 'Bodyweight Stations', isCore: false, sortOrder: 390 },
  { id: 'ab_wheel', name: 'Ab Wheel', category: 'Core', isCore: false, sortOrder: 400 },
  { id: 'lying_leg_curl', name: 'Lying Leg Curl', category: 'Machines (Lower)', isCore: false, sortOrder: 410 },
  { id: 'hack_squat', name: 'Hack Squat', category: 'Machines (Lower)', isCore: false, sortOrder: 420 },
  { id: 'hip_thrust_machine', name: 'Hip Thrust Machine', category: 'Machines (Lower)', isCore: false, sortOrder: 430 },
  { id: 'glute_kickback_machine', name: 'Glute Kickback Machine', category: 'Machines (Lower)', isCore: false, sortOrder: 440 },
  { id: 'battle_ropes', name: 'Battle Ropes', category: 'Conditioning', isCore: false, sortOrder: 450 },
  { id: 'sled', name: 'Sled / Turf Push', category: 'Conditioning', isCore: false, sortOrder: 460 },
  { id: 'landmine', name: 'Landmine Attachment', category: 'Accessories', isCore: false, sortOrder: 470 },
];

// Get equipment by ID
export function getEquipmentById(id: string): EquipmentItem | undefined {
  return EQUIPMENT_CATALOG.find(e => e.id === id);
}

// Get equipment grouped by category
export function getEquipmentByCategory(coreOnly: boolean = false): Record<string, EquipmentItem[]> {
  const filtered = coreOnly ? EQUIPMENT_CATALOG.filter(e => e.isCore) : EQUIPMENT_CATALOG;
  return filtered.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, EquipmentItem[]>);
}

// Get core equipment
export function getCoreEquipment(): EquipmentItem[] {
  return EQUIPMENT_CATALOG.filter(e => e.isCore).sort((a, b) => a.sortOrder - b.sortOrder);
}

// Get optional equipment
export function getOptionalEquipment(): EquipmentItem[] {
  return EQUIPMENT_CATALOG.filter(e => !e.isCore).sort((a, b) => a.sortOrder - b.sortOrder);
}
