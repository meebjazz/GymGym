// Exercise catalog with movement patterns and experience gating
import { ExerciseItem } from './equipment-catalog';

export const EXERCISE_CATALOG: ExerciseItem[] = [
  // SQUAT PATTERN
  { id: 'leg_press', name: 'Leg Press', movementPattern: 'squat', equipmentIds: ['leg_press'], minExperienceLevel: 'new', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'smith_squat', name: 'Smith Machine Squat', movementPattern: 'squat', equipmentIds: ['smith_machine'], minExperienceLevel: 'beginner', defaultSets: 3, defaultReps: 8, isTimed: false },
  { id: 'goblet_squat', name: 'Goblet Squat', movementPattern: 'squat', equipmentIds: ['dumbbells'], minExperienceLevel: 'new', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'db_front_squat', name: 'Dumbbell Front Squat', movementPattern: 'squat', equipmentIds: ['dumbbells'], minExperienceLevel: 'beginner', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'hack_squat', name: 'Hack Squat', movementPattern: 'squat', equipmentIds: ['hack_squat'], minExperienceLevel: 'beginner', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'barbell_back_squat', name: 'Barbell Back Squat', movementPattern: 'squat', equipmentIds: ['barbell', 'squat_rack'], minExperienceLevel: 'intermediate', defaultSets: 3, defaultReps: 8, isTimed: false },
  { id: 'barbell_front_squat', name: 'Barbell Front Squat', movementPattern: 'squat', equipmentIds: ['barbell', 'squat_rack'], minExperienceLevel: 'advanced', defaultSets: 3, defaultReps: 6, isTimed: false },

  // HINGE PATTERN
  { id: 'back_extension', name: 'Back Extension', movementPattern: 'hinge', equipmentIds: ['back_extension_bench'], minExperienceLevel: 'new', defaultSets: 3, defaultReps: 12, isTimed: false },
  { id: 'db_rdl', name: 'Dumbbell Romanian Deadlift', movementPattern: 'hinge', equipmentIds: ['dumbbells'], minExperienceLevel: 'beginner', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'db_deadlift', name: 'Dumbbell Deadlift', movementPattern: 'hinge', equipmentIds: ['dumbbells'], minExperienceLevel: 'beginner', defaultSets: 3, defaultReps: 8, isTimed: false },
  { id: 'barbell_rdl', name: 'Barbell Romanian Deadlift', movementPattern: 'hinge', equipmentIds: ['barbell'], minExperienceLevel: 'intermediate', defaultSets: 3, defaultReps: 8, isTimed: false },
  { id: 'conventional_deadlift', name: 'Conventional Deadlift', movementPattern: 'hinge', equipmentIds: ['barbell'], minExperienceLevel: 'intermediate', defaultSets: 3, defaultReps: 5, isTimed: false },
  { id: 'trap_bar_deadlift', name: 'Trap Bar Deadlift', movementPattern: 'hinge', equipmentIds: ['barbell'], minExperienceLevel: 'intermediate', defaultSets: 3, defaultReps: 6, isTimed: false },
  { id: 'hip_thrust_machine', name: 'Hip Thrust Machine', movementPattern: 'hinge', equipmentIds: ['hip_thrust_machine'], minExperienceLevel: 'new', defaultSets: 3, defaultReps: 12, isTimed: false },
  { id: 'barbell_hip_thrust', name: 'Barbell Hip Thrust', movementPattern: 'hinge', equipmentIds: ['barbell', 'flat_bench'], minExperienceLevel: 'intermediate', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'kettlebell_swing', name: 'Kettlebell Swing', movementPattern: 'hinge', equipmentIds: ['kettlebells'], minExperienceLevel: 'beginner', defaultSets: 3, defaultReps: 15, isTimed: false },

  // UNILATERAL LEGS
  { id: 'db_split_squat', name: 'Dumbbell Split Squat', movementPattern: 'unilateral', equipmentIds: ['dumbbells'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 10, isTimed: false },
  { id: 'db_reverse_lunge', name: 'Dumbbell Reverse Lunge', movementPattern: 'unilateral', equipmentIds: ['dumbbells'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 10, isTimed: false },
  { id: 'walking_lunge', name: 'Walking Lunge', movementPattern: 'unilateral', equipmentIds: ['dumbbells'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'step_up', name: 'Step Up', movementPattern: 'unilateral', equipmentIds: ['dumbbells', 'plyo_box'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 10, isTimed: false },
  { id: 'bulgarian_split_squat', name: 'Bulgarian Split Squat', movementPattern: 'unilateral', equipmentIds: ['dumbbells', 'flat_bench'], minExperienceLevel: 'intermediate', defaultSets: 3, defaultReps: 8, isTimed: false },

  // QUAD ACCESSORY
  { id: 'leg_extension', name: 'Leg Extension', movementPattern: 'quad_accessory', equipmentIds: ['leg_extension'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'sissy_squat', name: 'Sissy Squat', movementPattern: 'quad_accessory', equipmentIds: ['dumbbells'], minExperienceLevel: 'intermediate', defaultSets: 2, defaultReps: 12, isTimed: false },

  // HAMSTRING ACCESSORY
  { id: 'seated_leg_curl', name: 'Seated Leg Curl', movementPattern: 'hamstring_accessory', equipmentIds: ['seated_leg_curl'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'lying_leg_curl', name: 'Lying Leg Curl', movementPattern: 'hamstring_accessory', equipmentIds: ['lying_leg_curl'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'nordic_curl_assisted', name: 'Nordic Curl (Assisted)', movementPattern: 'hamstring_accessory', equipmentIds: ['lat_pulldown'], minExperienceLevel: 'intermediate', defaultSets: 2, defaultReps: 6, isTimed: false },

  // GLUTE ACCESSORY
  { id: 'glute_kickback_machine', name: 'Glute Kickback Machine', movementPattern: 'glute_accessory', equipmentIds: ['glute_kickback_machine'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'cable_pull_through', name: 'Cable Pull-Through', movementPattern: 'glute_accessory', equipmentIds: ['cable_station'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'hip_abductor', name: 'Hip Abductor Machine', movementPattern: 'glute_accessory', equipmentIds: ['hip_abductor'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 15, isTimed: false },
  { id: 'hip_adductor', name: 'Hip Adductor Machine', movementPattern: 'glute_accessory', equipmentIds: ['hip_adductor'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 15, isTimed: false },

  // CALVES
  { id: 'standing_calf_raise', name: 'Standing Calf Raise Machine', movementPattern: 'calves', equipmentIds: ['calf_raise_machine'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 15, isTimed: false },
  { id: 'seated_calf_raise', name: 'Seated Calf Raise', movementPattern: 'calves', equipmentIds: ['calf_raise_machine'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 15, isTimed: false },
  { id: 'db_calf_raise', name: 'Dumbbell Calf Raise', movementPattern: 'calves', equipmentIds: ['dumbbells'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 15, isTimed: false },

  // HORIZONTAL PRESS
  { id: 'machine_chest_press', name: 'Chest Press Machine', movementPattern: 'horizontal_press', equipmentIds: ['chest_press_machine'], minExperienceLevel: 'new', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'smith_bench_press', name: 'Smith Machine Bench Press', movementPattern: 'horizontal_press', equipmentIds: ['smith_machine', 'flat_bench'], minExperienceLevel: 'beginner', defaultSets: 3, defaultReps: 8, isTimed: false },
  { id: 'db_bench_press', name: 'Dumbbell Bench Press', movementPattern: 'horizontal_press', equipmentIds: ['dumbbells', 'flat_bench'], minExperienceLevel: 'beginner', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'db_incline_press', name: 'Dumbbell Incline Press', movementPattern: 'horizontal_press', equipmentIds: ['dumbbells', 'adjustable_bench'], minExperienceLevel: 'beginner', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'barbell_bench_press', name: 'Barbell Bench Press', movementPattern: 'horizontal_press', equipmentIds: ['barbell', 'flat_bench', 'squat_rack'], minExperienceLevel: 'intermediate', defaultSets: 3, defaultReps: 8, isTimed: false },
  { id: 'barbell_incline_press', name: 'Barbell Incline Press', movementPattern: 'horizontal_press', equipmentIds: ['barbell', 'adjustable_bench', 'squat_rack'], minExperienceLevel: 'intermediate', defaultSets: 3, defaultReps: 8, isTimed: false },
  { id: 'push_up', name: 'Push-Up', movementPattern: 'horizontal_press', equipmentIds: [], minExperienceLevel: 'new', defaultSets: 3, defaultReps: 10, isTimed: false },

  // VERTICAL PRESS
  { id: 'machine_shoulder_press', name: 'Shoulder Press Machine', movementPattern: 'vertical_press', equipmentIds: ['shoulder_press_machine'], minExperienceLevel: 'new', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'db_shoulder_press', name: 'Dumbbell Shoulder Press', movementPattern: 'vertical_press', equipmentIds: ['dumbbells'], minExperienceLevel: 'beginner', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'db_arnold_press', name: 'Arnold Press', movementPattern: 'vertical_press', equipmentIds: ['dumbbells'], minExperienceLevel: 'intermediate', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'barbell_overhead_press', name: 'Barbell Overhead Press', movementPattern: 'vertical_press', equipmentIds: ['barbell', 'squat_rack'], minExperienceLevel: 'intermediate', defaultSets: 3, defaultReps: 6, isTimed: false },
  { id: 'landmine_press', name: 'Landmine Press', movementPattern: 'vertical_press', equipmentIds: ['landmine', 'barbell'], minExperienceLevel: 'beginner', defaultSets: 3, defaultReps: 10, isTimed: false },

  // HORIZONTAL PULL
  { id: 'seated_cable_row', name: 'Seated Cable Row', movementPattern: 'horizontal_pull', equipmentIds: ['seated_cable_row'], minExperienceLevel: 'new', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'machine_row', name: 'Machine Row', movementPattern: 'horizontal_pull', equipmentIds: ['chest_press_machine'], minExperienceLevel: 'new', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'chest_supported_db_row', name: 'Chest-Supported Dumbbell Row', movementPattern: 'horizontal_pull', equipmentIds: ['dumbbells', 'adjustable_bench'], minExperienceLevel: 'beginner', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'one_arm_db_row', name: 'One-Arm Dumbbell Row', movementPattern: 'horizontal_pull', equipmentIds: ['dumbbells', 'flat_bench'], minExperienceLevel: 'beginner', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'barbell_row', name: 'Barbell Row', movementPattern: 'horizontal_pull', equipmentIds: ['barbell'], minExperienceLevel: 'intermediate', defaultSets: 3, defaultReps: 8, isTimed: false },
  { id: 'pendlay_row', name: 'Pendlay Row', movementPattern: 'horizontal_pull', equipmentIds: ['barbell'], minExperienceLevel: 'advanced', defaultSets: 3, defaultReps: 6, isTimed: false },
  { id: 'cable_row_wide', name: 'Wide-Grip Cable Row', movementPattern: 'horizontal_pull', equipmentIds: ['cable_station'], minExperienceLevel: 'beginner', defaultSets: 3, defaultReps: 12, isTimed: false },

  // VERTICAL PULL
  { id: 'lat_pulldown', name: 'Lat Pulldown', movementPattern: 'vertical_pull', equipmentIds: ['lat_pulldown'], minExperienceLevel: 'new', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'lat_pulldown_close', name: 'Close-Grip Lat Pulldown', movementPattern: 'vertical_pull', equipmentIds: ['lat_pulldown'], minExperienceLevel: 'new', defaultSets: 3, defaultReps: 10, isTimed: false },
  { id: 'assisted_pullup', name: 'Assisted Pull-Up', movementPattern: 'vertical_pull', equipmentIds: ['assisted_pullup_dip'], minExperienceLevel: 'beginner', defaultSets: 3, defaultReps: 8, isTimed: false },
  { id: 'pullup', name: 'Pull-Up', movementPattern: 'vertical_pull', equipmentIds: ['pullup_bar'], minExperienceLevel: 'intermediate', defaultSets: 3, defaultReps: 6, isTimed: false },
  { id: 'chin_up', name: 'Chin-Up', movementPattern: 'vertical_pull', equipmentIds: ['pullup_bar'], minExperienceLevel: 'intermediate', defaultSets: 3, defaultReps: 6, isTimed: false },
  { id: 'straight_arm_pulldown', name: 'Straight-Arm Pulldown', movementPattern: 'vertical_pull', equipmentIds: ['cable_station'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 12, isTimed: false },

  // CHEST ACCESSORY / FLY
  { id: 'pec_deck_fly', name: 'Pec Deck Fly', movementPattern: 'chest_accessory', equipmentIds: ['pec_deck'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'cable_fly_low', name: 'Low Cable Fly', movementPattern: 'chest_accessory', equipmentIds: ['cable_station'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'cable_fly_high', name: 'High Cable Fly', movementPattern: 'chest_accessory', equipmentIds: ['cable_station'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'db_fly', name: 'Dumbbell Fly', movementPattern: 'chest_accessory', equipmentIds: ['dumbbells', 'flat_bench'], minExperienceLevel: 'intermediate', defaultSets: 2, defaultReps: 12, isTimed: false },

  // REAR DELT / UPPER BACK
  { id: 'reverse_pec_deck', name: 'Reverse Pec Deck', movementPattern: 'rear_delt', equipmentIds: ['pec_deck'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 15, isTimed: false },
  { id: 'face_pull', name: 'Face Pull', movementPattern: 'rear_delt', equipmentIds: ['cable_station'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 15, isTimed: false },
  { id: 'cable_rear_delt_fly', name: 'Cable Rear Delt Fly', movementPattern: 'rear_delt', equipmentIds: ['cable_station'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 15, isTimed: false },
  { id: 'db_rear_delt_fly', name: 'Dumbbell Rear Delt Fly', movementPattern: 'rear_delt', equipmentIds: ['dumbbells', 'adjustable_bench'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 15, isTimed: false },
  { id: 'band_pull_apart', name: 'Band Pull-Apart', movementPattern: 'rear_delt', equipmentIds: ['resistance_bands'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 15, isTimed: false },

  // LATERAL DELTS
  { id: 'db_lateral_raise', name: 'Dumbbell Lateral Raise', movementPattern: 'lateral_delt', equipmentIds: ['dumbbells'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'cable_lateral_raise', name: 'Cable Lateral Raise', movementPattern: 'lateral_delt', equipmentIds: ['cable_station'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'machine_lateral_raise', name: 'Machine Lateral Raise', movementPattern: 'lateral_delt', equipmentIds: ['shoulder_press_machine'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 12, isTimed: false },

  // BICEPS
  { id: 'biceps_curl_machine', name: 'Biceps Curl Machine', movementPattern: 'biceps', equipmentIds: ['biceps_curl_machine'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'db_biceps_curl', name: 'Dumbbell Biceps Curl', movementPattern: 'biceps', equipmentIds: ['dumbbells'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'db_hammer_curl', name: 'Hammer Curl', movementPattern: 'biceps', equipmentIds: ['dumbbells'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'cable_biceps_curl', name: 'Cable Biceps Curl', movementPattern: 'biceps', equipmentIds: ['cable_station'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'ez_bar_curl', name: 'EZ-Bar Curl', movementPattern: 'biceps', equipmentIds: ['ez_bar'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 10, isTimed: false },
  { id: 'incline_db_curl', name: 'Incline Dumbbell Curl', movementPattern: 'biceps', equipmentIds: ['dumbbells', 'adjustable_bench'], minExperienceLevel: 'intermediate', defaultSets: 2, defaultReps: 10, isTimed: false },
  { id: 'preacher_curl', name: 'Preacher Curl', movementPattern: 'biceps', equipmentIds: ['ez_bar'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 10, isTimed: false },

  // TRICEPS
  { id: 'triceps_pushdown_rope', name: 'Triceps Pushdown (Rope)', movementPattern: 'triceps', equipmentIds: ['triceps_pushdown', 'cable_station'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'triceps_pushdown_bar', name: 'Triceps Pushdown (Bar)', movementPattern: 'triceps', equipmentIds: ['triceps_pushdown', 'cable_station'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'overhead_triceps_extension', name: 'Overhead Triceps Extension (Cable)', movementPattern: 'triceps', equipmentIds: ['cable_station'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'db_triceps_extension', name: 'Dumbbell Triceps Extension', movementPattern: 'triceps', equipmentIds: ['dumbbells'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'triceps_dip_assisted', name: 'Assisted Triceps Dip', movementPattern: 'triceps', equipmentIds: ['assisted_pullup_dip'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 10, isTimed: false },
  { id: 'triceps_dip', name: 'Triceps Dip', movementPattern: 'triceps', equipmentIds: ['dip_bars'], minExperienceLevel: 'intermediate', defaultSets: 2, defaultReps: 8, isTimed: false },
  { id: 'close_grip_bench', name: 'Close-Grip Bench Press', movementPattern: 'triceps', equipmentIds: ['barbell', 'flat_bench'], minExperienceLevel: 'intermediate', defaultSets: 3, defaultReps: 8, isTimed: false },
  { id: 'skull_crusher', name: 'Skull Crusher (EZ-Bar)', movementPattern: 'triceps', equipmentIds: ['ez_bar', 'flat_bench'], minExperienceLevel: 'intermediate', defaultSets: 2, defaultReps: 10, isTimed: false },

  // CORE (ANTI-EXTENSION)
  { id: 'plank', name: 'Plank', movementPattern: 'core_anti_extension', equipmentIds: [], minExperienceLevel: 'new', defaultSets: 3, defaultReps: 1, isTimed: true, defaultDurationSeconds: 30 },
  { id: 'ab_wheel_rollout', name: 'Ab Wheel Rollout', movementPattern: 'core_anti_extension', equipmentIds: ['ab_wheel'], minExperienceLevel: 'intermediate', defaultSets: 2, defaultReps: 10, isTimed: false },
  { id: 'dead_bug', name: 'Dead Bug', movementPattern: 'core_anti_extension', equipmentIds: [], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 10, isTimed: false },
  { id: 'body_saw', name: 'Body Saw (Plank)', movementPattern: 'core_anti_extension', equipmentIds: [], minExperienceLevel: 'intermediate', defaultSets: 2, defaultReps: 10, isTimed: false },

  // CORE (ANTI-ROTATION)
  { id: 'pallof_press', name: 'Pallof Press', movementPattern: 'core_anti_rotation', equipmentIds: ['cable_station', 'resistance_bands'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 10, isTimed: false },
  { id: 'pallof_hold', name: 'Pallof Hold', movementPattern: 'core_anti_rotation', equipmentIds: ['cable_station', 'resistance_bands'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 1, isTimed: true, defaultDurationSeconds: 20 },

  // CORE (FLEXION)
  { id: 'ab_crunch_machine', name: 'Ab Crunch Machine', movementPattern: 'core_flexion', equipmentIds: ['ab_crunch_machine'], minExperienceLevel: 'new', defaultSets: 2, defaultReps: 15, isTimed: false },
  { id: 'cable_crunch', name: 'Cable Crunch', movementPattern: 'core_flexion', equipmentIds: ['cable_station'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 15, isTimed: false },
  { id: 'hanging_knee_raise', name: 'Hanging Knee Raise', movementPattern: 'core_flexion', equipmentIds: ['pullup_bar'], minExperienceLevel: 'intermediate', defaultSets: 2, defaultReps: 12, isTimed: false },
  { id: 'hanging_leg_raise', name: 'Hanging Leg Raise', movementPattern: 'core_flexion', equipmentIds: ['pullup_bar'], minExperienceLevel: 'advanced', defaultSets: 2, defaultReps: 10, isTimed: false },
  { id: 'captain_chair_knee_raise', name: "Captain's Chair Knee Raise", movementPattern: 'core_flexion', equipmentIds: ['assisted_pullup_dip'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 12, isTimed: false },

  // CARRIES
  { id: 'farmer_carry', name: 'Farmer Carry', movementPattern: 'carry', equipmentIds: ['dumbbells', 'kettlebells'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 1, isTimed: true, defaultDurationSeconds: 30 },
  { id: 'suitcase_carry', name: 'Suitcase Carry', movementPattern: 'carry', equipmentIds: ['dumbbells', 'kettlebells'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 1, isTimed: true, defaultDurationSeconds: 30 },

  // CONDITIONING (STRENGTH)
  { id: 'sled_push', name: 'Sled Push', movementPattern: 'conditioning_strength', equipmentIds: ['sled'], minExperienceLevel: 'beginner', defaultSets: 3, defaultReps: 1, isTimed: true, defaultDurationSeconds: 20 },
  { id: 'battle_rope_waves', name: 'Battle Rope Waves', movementPattern: 'conditioning_strength', equipmentIds: ['battle_ropes'], minExperienceLevel: 'beginner', defaultSets: 3, defaultReps: 1, isTimed: true, defaultDurationSeconds: 30 },
  { id: 'med_ball_slam', name: 'Medicine Ball Slam', movementPattern: 'conditioning_strength', equipmentIds: ['medicine_ball', 'slam_ball'], minExperienceLevel: 'beginner', defaultSets: 2, defaultReps: 10, isTimed: false },

  // CARDIO
  { id: 'treadmill_walk_incline', name: 'Incline Treadmill Walk', movementPattern: 'cardio', equipmentIds: ['treadmill'], minExperienceLevel: 'new', defaultSets: 1, defaultReps: 1, isTimed: true, defaultDurationSeconds: 600 },
  { id: 'treadmill_run', name: 'Treadmill Run', movementPattern: 'cardio', equipmentIds: ['treadmill'], minExperienceLevel: 'beginner', defaultSets: 1, defaultReps: 1, isTimed: true, defaultDurationSeconds: 600 },
  { id: 'bike_intervals', name: 'Bike Intervals', movementPattern: 'cardio', equipmentIds: ['stationary_bike'], minExperienceLevel: 'beginner', defaultSets: 1, defaultReps: 1, isTimed: true, defaultDurationSeconds: 600 },
  { id: 'bike_steady', name: 'Stationary Bike (Steady)', movementPattern: 'cardio', equipmentIds: ['stationary_bike'], minExperienceLevel: 'new', defaultSets: 1, defaultReps: 1, isTimed: true, defaultDurationSeconds: 900 },
  { id: 'rower_intervals', name: 'Rowing Intervals', movementPattern: 'cardio', equipmentIds: ['rower'], minExperienceLevel: 'beginner', defaultSets: 1, defaultReps: 1, isTimed: true, defaultDurationSeconds: 600 },
  { id: 'rower_steady', name: 'Rowing (Steady)', movementPattern: 'cardio', equipmentIds: ['rower'], minExperienceLevel: 'new', defaultSets: 1, defaultReps: 1, isTimed: true, defaultDurationSeconds: 900 },
  { id: 'stair_climber', name: 'Stair Climber', movementPattern: 'cardio', equipmentIds: ['stair_climber'], minExperienceLevel: 'new', defaultSets: 1, defaultReps: 1, isTimed: true, defaultDurationSeconds: 600 },
  { id: 'elliptical', name: 'Elliptical', movementPattern: 'cardio', equipmentIds: ['elliptical'], minExperienceLevel: 'new', defaultSets: 1, defaultReps: 1, isTimed: true, defaultDurationSeconds: 900 },
];

// Get exercise by ID
export function getExerciseById(id: string): ExerciseItem | undefined {
  return EXERCISE_CATALOG.find(e => e.id === id);
}

// Get exercises by movement pattern
export function getExercisesByPattern(pattern: string): ExerciseItem[] {
  return EXERCISE_CATALOG.filter(e => e.movementPattern === pattern);
}

// Get exercises that can be done with specific equipment
export function getExercisesForEquipment(equipmentIds: string[]): ExerciseItem[] {
  const equipmentSet = new Set(equipmentIds);
  return EXERCISE_CATALOG.filter(exercise => {
    // Bodyweight exercises (no equipment needed)
    if (exercise.equipmentIds.length === 0) return true;
    // Check if user has ANY of the required equipment
    return exercise.equipmentIds.some(eId => equipmentSet.has(eId));
  });
}
