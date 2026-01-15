-- =====================================================
-- Migration: Equipment & Exercise Catalogs
-- Purpose: Seed master lists for equipment and exercises
-- =====================================================

-- Equipment catalog table
create table if not exists public.equipment_catalog (
  id text primary key,
  name text not null,
  category text not null,
  is_core boolean not null default true,
  sort_order integer not null default 0,
  image_key text,
  created_at timestamptz not null default now()
);

-- Enable RLS (public read)
alter table public.equipment_catalog enable row level security;

create policy "equipment_catalog_select_all"
  on public.equipment_catalog
  for select
  using (true);

-- Exercise catalog table
create table if not exists public.exercise_catalog (
  id text primary key,
  name text not null,
  movement_pattern text not null,
  equipment_ids text[] not null default '{}',
  min_experience_level text not null default 'new' check (min_experience_level in ('new', 'beginner', 'intermediate', 'advanced')),
  default_sets integer not null default 3,
  default_reps integer not null default 10,
  is_timed boolean not null default false,
  default_duration_seconds integer,
  image_key text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Enable RLS (public read)
alter table public.exercise_catalog enable row level security;

create policy "exercise_catalog_select_all"
  on public.exercise_catalog
  for select
  using (true);

-- =====================================================
-- SEED: Equipment Catalog (29 core + 17 optional)
-- =====================================================
insert into public.equipment_catalog (id, name, category, is_core, sort_order) values
  -- Core equipment (shown by default)
  ('dumbbells','Dumbbells','Free Weights',true,10),
  ('barbell','Barbell','Free Weights',true,20),
  ('ez_bar','EZ-Bar','Free Weights',true,30),
  ('flat_bench','Flat Bench','Benches & Racks',true,40),
  ('adjustable_bench','Adjustable Bench (Incline/Flat)','Benches & Racks',true,50),
  ('squat_rack','Squat Rack / Power Rack','Benches & Racks',true,60),
  ('smith_machine','Smith Machine','Benches & Racks',true,70),
  ('cable_station','Cable Station (Functional Trainer)','Cables',true,80),
  ('lat_pulldown','Lat Pulldown','Cables',true,90),
  ('seated_cable_row','Seated Cable Row','Cables',true,100),
  ('triceps_pushdown','Triceps Pushdown (Cable)','Cables',true,110),
  ('chest_press_machine','Chest Press Machine','Machines (Upper)',true,120),
  ('pec_deck','Pec Deck / Chest Fly','Machines (Upper)',true,130),
  ('shoulder_press_machine','Shoulder Press Machine','Machines (Upper)',true,140),
  ('assisted_pullup_dip','Assisted Pull-Up / Dip Machine','Machines (Upper)',true,150),
  ('biceps_curl_machine','Biceps Curl Machine','Machines (Upper)',true,160),
  ('leg_press','Leg Press','Machines (Lower)',true,170),
  ('leg_extension','Leg Extension','Machines (Lower)',true,180),
  ('seated_leg_curl','Seated Leg Curl','Machines (Lower)',true,190),
  ('hip_abductor','Hip Abductor Machine','Machines (Lower)',true,200),
  ('hip_adductor','Hip Adductor Machine','Machines (Lower)',true,210),
  ('calf_raise_machine','Calf Raise Machine','Machines (Lower)',true,220),
  ('ab_crunch_machine','Ab Crunch Machine','Core',true,230),
  ('back_extension_bench','Back Extension Bench','Core',true,240),
  ('treadmill','Treadmill','Cardio',true,250),
  ('stationary_bike','Stationary Bike','Cardio',true,260),
  ('rower','Rowing Machine','Cardio',true,270),
  ('elliptical','Elliptical','Cardio',true,280),
  ('stair_climber','Stair Climber','Cardio',true,290),

  -- Optional equipment (expandable "+ Add more")
  ('adjustable_dumbbells','Adjustable Dumbbells','Free Weights',false,310),
  ('kettlebells','Kettlebells','Free Weights',false,320),
  ('medicine_ball','Medicine Ball','Accessories',false,330),
  ('slam_ball','Slam Ball','Accessories',false,340),
  ('resistance_bands','Resistance Bands','Accessories',false,350),
  ('trx','TRX / Suspension Trainer','Accessories',false,360),
  ('pullup_bar','Pull-Up Bar','Bodyweight Stations',false,370),
  ('dip_bars','Dip Bars','Bodyweight Stations',false,380),
  ('plyo_box','Plyo Box','Bodyweight Stations',false,390),
  ('ab_wheel','Ab Wheel','Core',false,400),
  ('lying_leg_curl','Lying Leg Curl','Machines (Lower)',false,410),
  ('hack_squat','Hack Squat','Machines (Lower)',false,420),
  ('hip_thrust_machine','Hip Thrust Machine','Machines (Lower)',false,430),
  ('glute_kickback_machine','Glute Kickback Machine','Machines (Lower)',false,440),
  ('battle_ropes','Battle Ropes','Conditioning',false,450),
  ('sled','Sled / Turf Push','Conditioning',false,460),
  ('landmine','Landmine Attachment','Accessories',false,470)
on conflict (id) do update set
  name = excluded.name,
  category = excluded.category,
  is_core = excluded.is_core,
  sort_order = excluded.sort_order;

-- =====================================================
-- SEED: Exercise Catalog (~90 exercises)
-- =====================================================
insert into public.exercise_catalog (id, name, movement_pattern, equipment_ids, min_experience_level, default_sets, default_reps, is_timed, default_duration_seconds, sort_order) values

-- SQUAT PATTERN
('leg_press', 'Leg Press', 'squat', ARRAY['leg_press'], 'new', 3, 10, false, null, 10),
('smith_squat', 'Smith Machine Squat', 'squat', ARRAY['smith_machine'], 'beginner', 3, 8, false, null, 20),
('goblet_squat', 'Goblet Squat', 'squat', ARRAY['dumbbells'], 'new', 3, 10, false, null, 30),
('db_front_squat', 'Dumbbell Front Squat', 'squat', ARRAY['dumbbells'], 'beginner', 3, 10, false, null, 40),
('hack_squat', 'Hack Squat', 'squat', ARRAY['hack_squat'], 'beginner', 3, 10, false, null, 50),
('barbell_back_squat', 'Barbell Back Squat', 'squat', ARRAY['barbell', 'squat_rack'], 'intermediate', 3, 8, false, null, 60),
('barbell_front_squat', 'Barbell Front Squat', 'squat', ARRAY['barbell', 'squat_rack'], 'advanced', 3, 6, false, null, 70),

-- HINGE PATTERN
('back_extension', 'Back Extension', 'hinge', ARRAY['back_extension_bench'], 'new', 3, 12, false, null, 80),
('db_rdl', 'Dumbbell Romanian Deadlift', 'hinge', ARRAY['dumbbells'], 'beginner', 3, 10, false, null, 90),
('db_deadlift', 'Dumbbell Deadlift', 'hinge', ARRAY['dumbbells'], 'beginner', 3, 8, false, null, 100),
('barbell_rdl', 'Barbell Romanian Deadlift', 'hinge', ARRAY['barbell'], 'intermediate', 3, 8, false, null, 110),
('conventional_deadlift', 'Conventional Deadlift', 'hinge', ARRAY['barbell'], 'intermediate', 3, 5, false, null, 120),
('trap_bar_deadlift', 'Trap Bar Deadlift', 'hinge', ARRAY['barbell'], 'intermediate', 3, 6, false, null, 130),
('hip_thrust_machine', 'Hip Thrust Machine', 'hinge', ARRAY['hip_thrust_machine'], 'new', 3, 12, false, null, 140),
('barbell_hip_thrust', 'Barbell Hip Thrust', 'hinge', ARRAY['barbell', 'flat_bench'], 'intermediate', 3, 10, false, null, 150),
('kettlebell_swing', 'Kettlebell Swing', 'hinge', ARRAY['kettlebells'], 'beginner', 3, 15, false, null, 160),

-- UNILATERAL LEGS
('db_split_squat', 'Dumbbell Split Squat', 'unilateral', ARRAY['dumbbells'], 'beginner', 2, 10, false, null, 170),
('db_reverse_lunge', 'Dumbbell Reverse Lunge', 'unilateral', ARRAY['dumbbells'], 'beginner', 2, 10, false, null, 180),
('walking_lunge', 'Walking Lunge', 'unilateral', ARRAY['dumbbells'], 'beginner', 2, 12, false, null, 190),
('step_up', 'Step Up', 'unilateral', ARRAY['dumbbells', 'plyo_box'], 'beginner', 2, 10, false, null, 200),
('bulgarian_split_squat', 'Bulgarian Split Squat', 'unilateral', ARRAY['dumbbells', 'flat_bench'], 'intermediate', 3, 8, false, null, 210),

-- QUAD ACCESSORY
('leg_extension', 'Leg Extension', 'quad_accessory', ARRAY['leg_extension'], 'new', 2, 12, false, null, 220),
('sissy_squat', 'Sissy Squat', 'quad_accessory', ARRAY['dumbbells'], 'intermediate', 2, 12, false, null, 230),

-- HAMSTRING ACCESSORY
('seated_leg_curl', 'Seated Leg Curl', 'hamstring_accessory', ARRAY['seated_leg_curl'], 'new', 2, 12, false, null, 240),
('lying_leg_curl', 'Lying Leg Curl', 'hamstring_accessory', ARRAY['lying_leg_curl'], 'new', 2, 12, false, null, 250),
('nordic_curl_assisted', 'Nordic Curl (Assisted)', 'hamstring_accessory', ARRAY['lat_pulldown'], 'intermediate', 2, 6, false, null, 260),

-- GLUTE ACCESSORY
('glute_kickback_machine', 'Glute Kickback Machine', 'glute_accessory', ARRAY['glute_kickback_machine'], 'new', 2, 12, false, null, 270),
('cable_pull_through', 'Cable Pull-Through', 'glute_accessory', ARRAY['cable_station'], 'beginner', 2, 12, false, null, 280),
('hip_abductor', 'Hip Abductor Machine', 'glute_accessory', ARRAY['hip_abductor'], 'new', 2, 15, false, null, 290),
('hip_adductor', 'Hip Adductor Machine', 'glute_accessory', ARRAY['hip_adductor'], 'new', 2, 15, false, null, 300),

-- CALVES
('standing_calf_raise', 'Standing Calf Raise Machine', 'calves', ARRAY['calf_raise_machine'], 'new', 2, 15, false, null, 310),
('seated_calf_raise', 'Seated Calf Raise', 'calves', ARRAY['calf_raise_machine'], 'new', 2, 15, false, null, 320),
('db_calf_raise', 'Dumbbell Calf Raise', 'calves', ARRAY['dumbbells'], 'new', 2, 15, false, null, 330),

-- HORIZONTAL PRESS
('machine_chest_press', 'Chest Press Machine', 'horizontal_press', ARRAY['chest_press_machine'], 'new', 3, 10, false, null, 340),
('smith_bench_press', 'Smith Machine Bench Press', 'horizontal_press', ARRAY['smith_machine', 'flat_bench'], 'beginner', 3, 8, false, null, 350),
('db_bench_press', 'Dumbbell Bench Press', 'horizontal_press', ARRAY['dumbbells', 'flat_bench'], 'beginner', 3, 10, false, null, 360),
('db_incline_press', 'Dumbbell Incline Press', 'horizontal_press', ARRAY['dumbbells', 'adjustable_bench'], 'beginner', 3, 10, false, null, 370),
('barbell_bench_press', 'Barbell Bench Press', 'horizontal_press', ARRAY['barbell', 'flat_bench', 'squat_rack'], 'intermediate', 3, 8, false, null, 380),
('barbell_incline_press', 'Barbell Incline Press', 'horizontal_press', ARRAY['barbell', 'adjustable_bench', 'squat_rack'], 'intermediate', 3, 8, false, null, 390),
('push_up', 'Push-Up', 'horizontal_press', ARRAY[]::text[], 'new', 3, 10, false, null, 400),

-- VERTICAL PRESS
('machine_shoulder_press', 'Shoulder Press Machine', 'vertical_press', ARRAY['shoulder_press_machine'], 'new', 3, 10, false, null, 410),
('db_shoulder_press', 'Dumbbell Shoulder Press', 'vertical_press', ARRAY['dumbbells'], 'beginner', 3, 10, false, null, 420),
('db_arnold_press', 'Arnold Press', 'vertical_press', ARRAY['dumbbells'], 'intermediate', 3, 10, false, null, 430),
('barbell_overhead_press', 'Barbell Overhead Press', 'vertical_press', ARRAY['barbell', 'squat_rack'], 'intermediate', 3, 6, false, null, 440),
('landmine_press', 'Landmine Press', 'vertical_press', ARRAY['landmine', 'barbell'], 'beginner', 3, 10, false, null, 450),

-- HORIZONTAL PULL
('seated_cable_row', 'Seated Cable Row', 'horizontal_pull', ARRAY['seated_cable_row'], 'new', 3, 10, false, null, 460),
('machine_row', 'Machine Row', 'horizontal_pull', ARRAY['chest_press_machine'], 'new', 3, 10, false, null, 470),
('chest_supported_db_row', 'Chest-Supported Dumbbell Row', 'horizontal_pull', ARRAY['dumbbells', 'adjustable_bench'], 'beginner', 3, 10, false, null, 480),
('one_arm_db_row', 'One-Arm Dumbbell Row', 'horizontal_pull', ARRAY['dumbbells', 'flat_bench'], 'beginner', 3, 10, false, null, 490),
('barbell_row', 'Barbell Row', 'horizontal_pull', ARRAY['barbell'], 'intermediate', 3, 8, false, null, 500),
('pendlay_row', 'Pendlay Row', 'horizontal_pull', ARRAY['barbell'], 'advanced', 3, 6, false, null, 510),
('cable_row_wide', 'Wide-Grip Cable Row', 'horizontal_pull', ARRAY['cable_station'], 'beginner', 3, 12, false, null, 520),

-- VERTICAL PULL
('lat_pulldown', 'Lat Pulldown', 'vertical_pull', ARRAY['lat_pulldown'], 'new', 3, 10, false, null, 530),
('lat_pulldown_close', 'Close-Grip Lat Pulldown', 'vertical_pull', ARRAY['lat_pulldown'], 'new', 3, 10, false, null, 540),
('assisted_pullup', 'Assisted Pull-Up', 'vertical_pull', ARRAY['assisted_pullup_dip'], 'beginner', 3, 8, false, null, 550),
('pullup', 'Pull-Up', 'vertical_pull', ARRAY['pullup_bar'], 'intermediate', 3, 6, false, null, 560),
('chin_up', 'Chin-Up', 'vertical_pull', ARRAY['pullup_bar'], 'intermediate', 3, 6, false, null, 570),
('straight_arm_pulldown', 'Straight-Arm Pulldown', 'vertical_pull', ARRAY['cable_station'], 'beginner', 2, 12, false, null, 580),

-- CHEST ACCESSORY / FLY
('pec_deck_fly', 'Pec Deck Fly', 'chest_accessory', ARRAY['pec_deck'], 'new', 2, 12, false, null, 590),
('cable_fly_low', 'Low Cable Fly', 'chest_accessory', ARRAY['cable_station'], 'beginner', 2, 12, false, null, 600),
('cable_fly_high', 'High Cable Fly', 'chest_accessory', ARRAY['cable_station'], 'beginner', 2, 12, false, null, 610),
('db_fly', 'Dumbbell Fly', 'chest_accessory', ARRAY['dumbbells', 'flat_bench'], 'intermediate', 2, 12, false, null, 620),

-- REAR DELT / UPPER BACK
('reverse_pec_deck', 'Reverse Pec Deck', 'rear_delt', ARRAY['pec_deck'], 'new', 2, 15, false, null, 630),
('face_pull', 'Face Pull', 'rear_delt', ARRAY['cable_station'], 'beginner', 2, 15, false, null, 640),
('cable_rear_delt_fly', 'Cable Rear Delt Fly', 'rear_delt', ARRAY['cable_station'], 'beginner', 2, 15, false, null, 650),
('db_rear_delt_fly', 'Dumbbell Rear Delt Fly', 'rear_delt', ARRAY['dumbbells', 'adjustable_bench'], 'beginner', 2, 15, false, null, 660),
('band_pull_apart', 'Band Pull-Apart', 'rear_delt', ARRAY['resistance_bands'], 'new', 2, 15, false, null, 670),

-- LATERAL DELTS
('db_lateral_raise', 'Dumbbell Lateral Raise', 'lateral_delt', ARRAY['dumbbells'], 'new', 2, 12, false, null, 680),
('cable_lateral_raise', 'Cable Lateral Raise', 'lateral_delt', ARRAY['cable_station'], 'beginner', 2, 12, false, null, 690),
('machine_lateral_raise', 'Machine Lateral Raise', 'lateral_delt', ARRAY['shoulder_press_machine'], 'new', 2, 12, false, null, 700),

-- BICEPS
('biceps_curl_machine', 'Biceps Curl Machine', 'biceps', ARRAY['biceps_curl_machine'], 'new', 2, 12, false, null, 710),
('db_biceps_curl', 'Dumbbell Biceps Curl', 'biceps', ARRAY['dumbbells'], 'new', 2, 12, false, null, 720),
('db_hammer_curl', 'Hammer Curl', 'biceps', ARRAY['dumbbells'], 'new', 2, 12, false, null, 730),
('cable_biceps_curl', 'Cable Biceps Curl', 'biceps', ARRAY['cable_station'], 'beginner', 2, 12, false, null, 740),
('ez_bar_curl', 'EZ-Bar Curl', 'biceps', ARRAY['ez_bar'], 'beginner', 2, 10, false, null, 750),
('incline_db_curl', 'Incline Dumbbell Curl', 'biceps', ARRAY['dumbbells', 'adjustable_bench'], 'intermediate', 2, 10, false, null, 760),
('preacher_curl', 'Preacher Curl', 'biceps', ARRAY['ez_bar'], 'beginner', 2, 10, false, null, 770),

-- TRICEPS
('triceps_pushdown_rope', 'Triceps Pushdown (Rope)', 'triceps', ARRAY['triceps_pushdown', 'cable_station'], 'new', 2, 12, false, null, 780),
('triceps_pushdown_bar', 'Triceps Pushdown (Bar)', 'triceps', ARRAY['triceps_pushdown', 'cable_station'], 'new', 2, 12, false, null, 790),
('overhead_triceps_extension', 'Overhead Triceps Extension (Cable)', 'triceps', ARRAY['cable_station'], 'beginner', 2, 12, false, null, 800),
('db_triceps_extension', 'Dumbbell Triceps Extension', 'triceps', ARRAY['dumbbells'], 'beginner', 2, 12, false, null, 810),
('triceps_dip_assisted', 'Assisted Triceps Dip', 'triceps', ARRAY['assisted_pullup_dip'], 'beginner', 2, 10, false, null, 820),
('triceps_dip', 'Triceps Dip', 'triceps', ARRAY['dip_bars'], 'intermediate', 2, 8, false, null, 830),
('close_grip_bench', 'Close-Grip Bench Press', 'triceps', ARRAY['barbell', 'flat_bench'], 'intermediate', 3, 8, false, null, 840),
('skull_crusher', 'Skull Crusher (EZ-Bar)', 'triceps', ARRAY['ez_bar', 'flat_bench'], 'intermediate', 2, 10, false, null, 850),

-- CORE (ANTI-EXTENSION)
('plank', 'Plank', 'core_anti_extension', ARRAY[]::text[], 'new', 3, 1, true, 30, 860),
('ab_wheel_rollout', 'Ab Wheel Rollout', 'core_anti_extension', ARRAY['ab_wheel'], 'intermediate', 2, 10, false, null, 870),
('dead_bug', 'Dead Bug', 'core_anti_extension', ARRAY[]::text[], 'new', 2, 10, false, null, 880),
('body_saw', 'Body Saw (Plank)', 'core_anti_extension', ARRAY[]::text[], 'intermediate', 2, 10, false, null, 890),

-- CORE (ANTI-ROTATION)
('pallof_press', 'Pallof Press', 'core_anti_rotation', ARRAY['cable_station', 'resistance_bands'], 'beginner', 2, 10, false, null, 900),
('pallof_hold', 'Pallof Hold', 'core_anti_rotation', ARRAY['cable_station', 'resistance_bands'], 'new', 2, 1, true, 20, 910),

-- CORE (FLEXION)
('ab_crunch_machine', 'Ab Crunch Machine', 'core_flexion', ARRAY['ab_crunch_machine'], 'new', 2, 15, false, null, 920),
('cable_crunch', 'Cable Crunch', 'core_flexion', ARRAY['cable_station'], 'beginner', 2, 15, false, null, 930),
('hanging_knee_raise', 'Hanging Knee Raise', 'core_flexion', ARRAY['pullup_bar'], 'intermediate', 2, 12, false, null, 940),
('hanging_leg_raise', 'Hanging Leg Raise', 'core_flexion', ARRAY['pullup_bar'], 'advanced', 2, 10, false, null, 950),
('captain_chair_knee_raise', 'Captain''s Chair Knee Raise', 'core_flexion', ARRAY['assisted_pullup_dip'], 'beginner', 2, 12, false, null, 960),

-- CARRIES
('farmer_carry', 'Farmer Carry', 'carry', ARRAY['dumbbells', 'kettlebells'], 'beginner', 2, 1, true, 30, 970),
('suitcase_carry', 'Suitcase Carry', 'carry', ARRAY['dumbbells', 'kettlebells'], 'beginner', 2, 1, true, 30, 980),

-- CONDITIONING (STRENGTH)
('sled_push', 'Sled Push', 'conditioning_strength', ARRAY['sled'], 'beginner', 3, 1, true, 20, 990),
('battle_rope_waves', 'Battle Rope Waves', 'conditioning_strength', ARRAY['battle_ropes'], 'beginner', 3, 1, true, 30, 1000),
('med_ball_slam', 'Medicine Ball Slam', 'conditioning_strength', ARRAY['medicine_ball', 'slam_ball'], 'beginner', 2, 10, false, null, 1010),

-- CARDIO
('treadmill_walk_incline', 'Incline Treadmill Walk', 'cardio', ARRAY['treadmill'], 'new', 1, 1, true, 600, 1020),
('treadmill_run', 'Treadmill Run', 'cardio', ARRAY['treadmill'], 'beginner', 1, 1, true, 600, 1030),
('bike_intervals', 'Bike Intervals', 'cardio', ARRAY['stationary_bike'], 'beginner', 1, 1, true, 600, 1040),
('bike_steady', 'Stationary Bike (Steady)', 'cardio', ARRAY['stationary_bike'], 'new', 1, 1, true, 900, 1050),
('rower_intervals', 'Rowing Intervals', 'cardio', ARRAY['rower'], 'beginner', 1, 1, true, 600, 1060),
('rower_steady', 'Rowing (Steady)', 'cardio', ARRAY['rower'], 'new', 1, 1, true, 900, 1070),
('stair_climber', 'Stair Climber', 'cardio', ARRAY['stair_climber'], 'new', 1, 1, true, 600, 1080),
('elliptical', 'Elliptical', 'cardio', ARRAY['elliptical'], 'new', 1, 1, true, 900, 1090)

on conflict (id) do update set
  name = excluded.name,
  movement_pattern = excluded.movement_pattern,
  equipment_ids = excluded.equipment_ids,
  min_experience_level = excluded.min_experience_level,
  default_sets = excluded.default_sets,
  default_reps = excluded.default_reps,
  is_timed = excluded.is_timed,
  default_duration_seconds = excluded.default_duration_seconds,
  sort_order = excluded.sort_order;
