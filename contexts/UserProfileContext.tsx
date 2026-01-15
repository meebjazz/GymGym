import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { ExperienceLevel, UserGoal, UserProfile } from '../data/user-profile';
import { supabase } from '../lib/supabase';

interface UserProfileContextType {
  profile: UserProfile | null;
  loading: boolean;
  hasProfile: boolean;
  isReturningAfterBreak: boolean;
  setGoal: (goal: UserGoal) => Promise<void>;
  setExperienceLevel: (level: ExperienceLevel) => Promise<void>;
  createProfile: (goal: UserGoal, experienceLevel: ExperienceLevel) => Promise<boolean>;
  refreshProfile: () => Promise<void>;
  updateLastActive: () => Promise<void>;
}

const UserProfileContext = createContext<UserProfileContextType | undefined>(undefined);

// 14 days in milliseconds
const RETURNING_THRESHOLD_MS = 14 * 24 * 60 * 60 * 1000;

export const UserProfileProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isReturningAfterBreak, setIsReturningAfterBreak] = useState(false);

  const hasProfile = profile !== null;

  useEffect(() => {
    loadProfile();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        loadProfile();
      } else {
        setProfile(null);
        setIsReturningAfterBreak(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setProfile(null);
        return;
      }

      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        // PGRST116 = no rows returned (profile doesn't exist yet)
        console.error('Error loading profile:', error);
      }

      if (data) {
        setProfile(data as UserProfile);

        // Check if returning after break
        const lastActive = new Date(data.last_active_at).getTime();
        const now = Date.now();
        const daysSinceActive = now - lastActive;

        if (daysSinceActive >= RETURNING_THRESHOLD_MS) {
          setIsReturningAfterBreak(true);
        } else {
          setIsReturningAfterBreak(false);
        }
      } else {
        setProfile(null);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  const refreshProfile = async () => {
    await loadProfile();
  };

  const createProfile = async (goal: UserGoal, experienceLevel: ExperienceLevel): Promise<boolean> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;

      const { data, error } = await supabase
        .from('user_profiles')
        .insert({
          user_id: user.id,
          goal,
          experience_level: experienceLevel,
          last_active_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      setProfile(data as UserProfile);
      setIsReturningAfterBreak(false);
      return true;
    } catch (error) {
      console.error('Error creating profile:', error);
      return false;
    }
  };

  const setGoal = async (goal: UserGoal) => {
    if (!profile) return;

    try {
      const { error } = await supabase
        .from('user_profiles')
        .update({ goal, updated_at: new Date().toISOString() })
        .eq('id', profile.id);

      if (error) throw error;

      setProfile({ ...profile, goal });
    } catch (error) {
      console.error('Error updating goal:', error);
    }
  };

  const setExperienceLevel = async (level: ExperienceLevel) => {
    if (!profile) return;

    try {
      const { error } = await supabase
        .from('user_profiles')
        .update({ experience_level: level, updated_at: new Date().toISOString() })
        .eq('id', profile.id);

      if (error) throw error;

      setProfile({ ...profile, experience_level: level });
    } catch (error) {
      console.error('Error updating experience level:', error);
    }
  };

  const updateLastActive = async () => {
    if (!profile) return;

    try {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from('user_profiles')
        .update({ last_active_at: now, updated_at: now })
        .eq('id', profile.id);

      if (error) throw error;

      setProfile({ ...profile, last_active_at: now });
      setIsReturningAfterBreak(false);
    } catch (error) {
      console.error('Error updating last active:', error);
    }
  };

  return (
    <UserProfileContext.Provider value={{
      profile,
      loading,
      hasProfile,
      isReturningAfterBreak,
      setGoal,
      setExperienceLevel,
      createProfile,
      refreshProfile,
      updateLastActive,
    }}>
      {children}
    </UserProfileContext.Provider>
  );
};

export const useUserProfile = (): UserProfileContextType => {
  const context = useContext(UserProfileContext);
  if (context === undefined) {
    throw new Error('useUserProfile must be used within a UserProfileProvider');
  }
  return context;
};
