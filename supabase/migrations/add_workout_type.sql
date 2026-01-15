-- Migration: Add workout_type column to workout_logs table
-- This allows tracking whether an entry is a 'workout' or 'rest' day

-- Step 1: Add the workout_type column with a default of 'workout'
ALTER TABLE workout_logs 
ADD COLUMN IF NOT EXISTS workout_type TEXT DEFAULT 'workout';

-- Step 2: Update existing records to have 'workout' type (if they have completed = true)
UPDATE workout_logs 
SET workout_type = 'workout' 
WHERE workout_type IS NULL AND completed = true;

-- Step 3: Add a check constraint to ensure only valid types
ALTER TABLE workout_logs 
ADD CONSTRAINT workout_type_check 
CHECK (workout_type IN ('workout', 'rest'));

-- Step 4: Create an index for faster queries by workout_type
CREATE INDEX IF NOT EXISTS idx_workout_logs_workout_type 
ON workout_logs(workout_type);

-- Step 5: Create an index for faster queries by date (if not exists)
CREATE INDEX IF NOT EXISTS idx_workout_logs_workout_date 
ON workout_logs(workout_date);

-- Optional: Add a composite index for user + date queries (if user_id column exists)
-- CREATE INDEX IF NOT EXISTS idx_workout_logs_user_date 
-- ON workout_logs(user_id, workout_date);

-- Verification query (run this to check the migration)
-- SELECT column_name, data_type, column_default 
-- FROM information_schema.columns 
-- WHERE table_name = 'workout_logs';
