    -- Migration: Add gym location tables for crowd-sourced equipment availability
    -- Created: 2026-01-01
    -- 
    -- INSTRUCTIONS: Run this migration in your Supabase SQL Editor
    -- Go to: https://supabase.com/dashboard → Your Project → SQL Editor → New Query
    -- Paste this entire file and click "Run"

    -- ============================================
    -- 1. GYM LOCATIONS TABLE
    -- ============================================
    CREATE TABLE IF NOT EXISTS gym_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    address TEXT,
    place_id TEXT UNIQUE, -- Google Places ID (null for home gyms)
    lat DECIMAL(10, 7),
    lng DECIMAL(10, 7),
    is_home_gym BOOLEAN DEFAULT FALSE,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
    );

    -- Index for quick lookup by place_id
    CREATE INDEX IF NOT EXISTS idx_gym_locations_place_id ON gym_locations(place_id);

    -- RLS Policies
    ALTER TABLE gym_locations ENABLE ROW LEVEL SECURITY;

    -- Anyone can read gym locations
    CREATE POLICY "Gym locations are viewable by everyone" 
    ON gym_locations FOR SELECT 
    USING (true);

    -- Authenticated users can create gym locations
    CREATE POLICY "Authenticated users can create gym locations" 
    ON gym_locations FOR INSERT 
    TO authenticated 
    WITH CHECK (auth.uid() = created_by);

    -- ============================================
    -- 2. LOCATION EQUIPMENT TABLE
    -- (What equipment exists at each gym)
    -- ============================================
    CREATE TABLE IF NOT EXISTS location_equipment (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID REFERENCES gym_locations(id) ON DELETE CASCADE,
    equipment_id TEXT NOT NULL,
    added_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(location_id, equipment_id)
    );

    -- Index for fast equipment lookup by location
    CREATE INDEX IF NOT EXISTS idx_location_equipment_location ON location_equipment(location_id);

    -- RLS Policies
    ALTER TABLE location_equipment ENABLE ROW LEVEL SECURITY;

    -- Anyone can read location equipment
    CREATE POLICY "Location equipment is viewable by everyone" 
    ON location_equipment FOR SELECT 
    USING (true);

    -- Authenticated users can add equipment to locations
    CREATE POLICY "Authenticated users can add location equipment" 
    ON location_equipment FOR INSERT 
    TO authenticated 
    WITH CHECK (auth.uid() = added_by);

    -- Users can update equipment they added
    CREATE POLICY "Users can update their added equipment" 
    ON location_equipment FOR UPDATE 
    TO authenticated 
    USING (auth.uid() = added_by);

    -- Users can delete equipment they added
    CREATE POLICY "Users can delete their added equipment" 
    ON location_equipment FOR DELETE 
    TO authenticated 
    USING (auth.uid() = added_by);

    -- ============================================
    -- 3. EQUIPMENT AVAILABILITY TABLE
    -- (Crowd-sourced real-time status with 2-hour TTL)
    -- ============================================
    CREATE TABLE IF NOT EXISTS equipment_availability (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID REFERENCES gym_locations(id) ON DELETE CASCADE,
    equipment_id TEXT NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('available', 'unavailable', 'in-use')),
    reported_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '2 hours')
    );

    -- Index for efficient TTL filtering and location queries
    CREATE INDEX IF NOT EXISTS idx_equipment_availability_location ON equipment_availability(location_id);
    CREATE INDEX IF NOT EXISTS idx_equipment_availability_expires ON equipment_availability(expires_at);

    -- RLS Policies
    ALTER TABLE equipment_availability ENABLE ROW LEVEL SECURITY;

    -- Anyone can read availability reports (anonymous aggregate)
    CREATE POLICY "Equipment availability is viewable by everyone" 
    ON equipment_availability FOR SELECT 
    USING (true);

    -- Authenticated users can report availability
    CREATE POLICY "Authenticated users can report availability" 
    ON equipment_availability FOR INSERT 
    TO authenticated 
    WITH CHECK (auth.uid() = user_id);

    -- Users can update their own reports
    CREATE POLICY "Users can update their own reports" 
    ON equipment_availability FOR UPDATE 
    TO authenticated 
    USING (auth.uid() = user_id);

    -- Users can delete their own reports
    CREATE POLICY "Users can delete their own reports" 
    ON equipment_availability FOR DELETE 
    TO authenticated 
    USING (auth.uid() = user_id);

    -- ============================================
    -- 4. USER PREFERRED LOCATIONS TABLE
    -- (Quick access to saved gyms)
    -- ============================================
    CREATE TABLE IF NOT EXISTS user_preferred_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    location_id UUID REFERENCES gym_locations(id) ON DELETE CASCADE,
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, location_id)
    );

    -- Index for user's locations
    CREATE INDEX IF NOT EXISTS idx_user_preferred_locations_user ON user_preferred_locations(user_id);

    -- RLS Policies
    ALTER TABLE user_preferred_locations ENABLE ROW LEVEL SECURITY;

    -- Users can only see their own preferred locations
    CREATE POLICY "Users can view their own preferred locations" 
    ON user_preferred_locations FOR SELECT 
    TO authenticated 
    USING (auth.uid() = user_id);

    -- Users can add their own preferred locations
    CREATE POLICY "Users can add their own preferred locations" 
    ON user_preferred_locations FOR INSERT 
    TO authenticated 
    WITH CHECK (auth.uid() = user_id);

    -- Users can update their own preferred locations
    CREATE POLICY "Users can update their own preferred locations" 
    ON user_preferred_locations FOR UPDATE 
    TO authenticated 
    USING (auth.uid() = user_id);

    -- Users can delete their own preferred locations
    CREATE POLICY "Users can delete their own preferred locations" 
    ON user_preferred_locations FOR DELETE 
    TO authenticated 
    USING (auth.uid() = user_id);

    -- ============================================
    -- 5. HELPER FUNCTION: Get active availability reports
    -- ============================================
    CREATE OR REPLACE FUNCTION get_equipment_availability(p_location_id UUID)
    RETURNS TABLE (
    equipment_id TEXT,
    available_count BIGINT,
    unavailable_count BIGINT,
    in_use_count BIGINT,
    latest_report TIMESTAMPTZ
    ) AS $$
    BEGIN
    RETURN QUERY
    SELECT 
        ea.equipment_id,
        COUNT(*) FILTER (WHERE ea.status = 'available') AS available_count,
        COUNT(*) FILTER (WHERE ea.status = 'unavailable') AS unavailable_count,
        COUNT(*) FILTER (WHERE ea.status = 'in-use') AS in_use_count,
        MAX(ea.reported_at) AS latest_report
    FROM equipment_availability ea
    WHERE ea.location_id = p_location_id
        AND ea.expires_at > NOW()
    GROUP BY ea.equipment_id;
    END;
    $$ LANGUAGE plpgsql;
