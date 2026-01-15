import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { supabase } from '../lib/supabase';

// Platform-agnostic storage helper
const storage = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        return window.localStorage.getItem(key);
      }
      return null;
    }
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    return AsyncStorage.getItem(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, value);
      }
      return;
    }
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    return AsyncStorage.setItem(key, value);
  },
};

// Workout entry types
export type WorkoutEntryType = 'workout' | 'rest';

// Schedule types for the 7-day rotation
export type ScheduleType = 'Push' | 'Pull' | 'Legs' | 'Mixed' | 'Push + Cardio' | 'Pull + Cardio' | 'Rest';

// 7-day workout schedule pattern
const SCHEDULE_PATTERN: ScheduleType[] = [
  'Push',           // Day 1
  'Pull',           // Day 2
  'Legs',           // Day 3
  'Mixed',          // Day 4
  'Push + Cardio',  // Day 5
  'Pull + Cardio',  // Day 6
  'Rest',           // Day 7
];

interface WorkoutEntry {
  type: WorkoutEntryType;
  scheduleType?: ScheduleType; // What was scheduled for that day
}

interface WorkoutContextType {
  workoutHistory: Map<string, WorkoutEntry>; // date -> entry
  scheduleStartDate: string | null; // First workout date (schedule begins here)
  loading: boolean;
  markWorkoutComplete: (date: string, workoutType: string) => Promise<void>;
  markRestDay: (date: string) => Promise<void>;
  resetWorkout: (date: string) => Promise<void>;
  resetAllWorkouts: () => Promise<void>;
  getWorkoutForDate: (date: string) => Promise<{ completed: boolean; type?: WorkoutEntryType } | null>;
  getScheduleType: (date: string) => ScheduleType;
  getWorkoutDayNumber: (date: string) => number; // 1-7 based on non-rest workout count
  refreshData: () => Promise<void>;
}

const WorkoutContext = createContext<WorkoutContextType | undefined>(undefined);

// Helper to parse date string to Date object
const parseDate = (dateStr: string): Date => new Date(dateStr + 'T00:00:00');

// Helper to format date to string
const formatDate = (date: Date): string => {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

// Helper to get all dates between two dates (inclusive)
const getDatesBetween = (start: string, end: string): string[] => {
  const dates: string[] = [];
  const startDate = parseDate(start);
  const endDate = parseDate(end);
  const current = new Date(startDate);
  
  while (current <= endDate) {
    dates.push(formatDate(current));
    current.setDate(current.getDate() + 1);
  }
  return dates;
};

export const WorkoutProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [workoutHistory, setWorkoutHistory] = useState<Map<string, WorkoutEntry>>(new Map());
  const [scheduleStartDate, setScheduleStartDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // 1. Load from local storage first (instant)
      const localHistory = await storage.getItem('workoutHistory');
      const localStartDate = await storage.getItem('scheduleStartDate');
      
      if (localHistory) {
        const parsed = JSON.parse(localHistory);
        setWorkoutHistory(new Map(Object.entries(parsed)));
      }
      if (localStartDate) {
        setScheduleStartDate(localStartDate);
      }

      // 2. Sync with Supabase (background)
      const { data: workoutLogs, error } = await supabase
        .from('workout_logs')
        .select('workout_date, completed, workout_type')
        .order('workout_date', { ascending: true });

      if (!error && workoutLogs && workoutLogs.length > 0) {
        const newHistory = new Map<string, WorkoutEntry>();
        let firstWorkoutDate: string | null = null;
        
        workoutLogs.forEach(log => {
          const entryType: WorkoutEntryType = log.workout_type === 'rest' ? 'rest' : 'workout';
          newHistory.set(log.workout_date, { type: entryType });
          
          // Track first actual workout (not rest) for schedule start
          if (entryType === 'workout' && !firstWorkoutDate) {
            firstWorkoutDate = log.workout_date;
          }
        });
        
        // Merge with local data
        const localParsed = localHistory ? JSON.parse(localHistory) : {};
        Object.entries(localParsed).forEach(([date, entry]) => {
          if (!newHistory.has(date)) {
            newHistory.set(date, entry as WorkoutEntry);
            if ((entry as WorkoutEntry).type === 'workout' && (!firstWorkoutDate || date < firstWorkoutDate)) {
              firstWorkoutDate = date;
            }
          }
        });
        
        setWorkoutHistory(newHistory);
        
        // Set schedule start to first workout date
        if (firstWorkoutDate && !scheduleStartDate) {
          setScheduleStartDate(firstWorkoutDate);
          await storage.setItem('scheduleStartDate', firstWorkoutDate);
        }
        
        // Save merged history to local storage
        const historyObj = Object.fromEntries(newHistory);
        await storage.setItem('workoutHistory', JSON.stringify(historyObj));
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate workout day number (1-7) for a given date
  // Counts only actual workouts (not rest days) from schedule start
  const getWorkoutDayNumber = (date: string): number => {
    if (!scheduleStartDate) return 1;
    
    // Get all dates from schedule start to target date
    const dates = getDatesBetween(scheduleStartDate, date);
    
    // Count actual workouts (not rest days)
    let workoutCount = 0;
    for (const d of dates) {
      const entry = workoutHistory.get(d);
      // If date is in the past and not logged, assume it was a missed day (counts as workout slot)
      // If logged as workout, count it
      // If logged as rest on a non-rest day, don't count it (schedule shifts)
      if (d === date) {
        // For the target date, count it as the next workout
        workoutCount++;
        break;
      }
      
      if (entry) {
        if (entry.type === 'workout') {
          workoutCount++;
        }
        // Rest days don't increment the count - schedule shifts
      } else {
        // Date in past with no entry - consider it a skipped workout day
        // This still counts toward the schedule
        workoutCount++;
      }
    }
    
    // Return position in 7-day cycle (1-7)
    return ((workoutCount - 1) % 7) + 1;
  };

  // Get the scheduled workout type for a date
  const getScheduleType = (date: string): ScheduleType => {
    if (!scheduleStartDate) return 'Push'; // Default to first day type
    
    const dayNumber = getWorkoutDayNumber(date);
    return SCHEDULE_PATTERN[dayNumber - 1];
  };

  const markWorkoutComplete = async (date: string, workoutType: string) => {
    try {
      const scheduledType = getScheduleType(date);
      
      // Set schedule start date if this is the first workout
      if (!scheduleStartDate) {
        setScheduleStartDate(date);
        await storage.setItem('scheduleStartDate', date);
      }

      // 1. Optimistic update
      setWorkoutHistory(prev => {
        const newMap = new Map(prev);
        newMap.set(date, { type: 'workout', scheduleType: scheduledType });
        return newMap;
      });

      // 2. Save to local storage
      const updatedHistory = new Map(workoutHistory);
      updatedHistory.set(date, { type: 'workout', scheduleType: scheduledType });
      const historyObj = Object.fromEntries(updatedHistory);
      await storage.setItem('workoutHistory', JSON.stringify(historyObj));

      // 3. Sync to Supabase
      const { error } = await supabase
        .from('workout_logs')
        .upsert({
          workout_date: date,
          completed: true,
          workout_type: 'workout',
        }, {
          onConflict: 'workout_date'
        });

      if (error) {
        console.error('Error syncing to Supabase:', error);
      }
    } catch (error) {
      console.error('Error marking workout complete:', error);
    }
  };

  const markRestDay = async (date: string) => {
    try {
      // Set schedule start date if this is somehow the first entry
      if (!scheduleStartDate) {
        setScheduleStartDate(date);
        await storage.setItem('scheduleStartDate', date);
      }

      // 1. Optimistic update
      setWorkoutHistory(prev => {
        const newMap = new Map(prev);
        newMap.set(date, { type: 'rest' });
        return newMap;
      });

      // 2. Save to local storage
      const updatedHistory = new Map(workoutHistory);
      updatedHistory.set(date, { type: 'rest' });
      const historyObj = Object.fromEntries(updatedHistory);
      await storage.setItem('workoutHistory', JSON.stringify(historyObj));

      // 3. Sync to Supabase
      const { error } = await supabase
        .from('workout_logs')
        .upsert({
          workout_date: date,
          completed: true,
          workout_type: 'rest',
        }, {
          onConflict: 'workout_date'
        });

      if (error) {
        console.error('Error syncing to Supabase:', error);
      }
    } catch (error) {
      console.error('Error marking rest day:', error);
    }
  };

  const resetWorkout = async (date: string) => {
    try {
      // 1. Optimistic update
      setWorkoutHistory(prev => {
        const newMap = new Map(prev);
        newMap.delete(date);
        return newMap;
      });

      // 2. Update local storage
      const updatedHistory = new Map(workoutHistory);
      updatedHistory.delete(date);
      const historyObj = Object.fromEntries(updatedHistory);
      await storage.setItem('workoutHistory', JSON.stringify(historyObj));

      // 3. Delete from Supabase
      const { error } = await supabase
        .from('workout_logs')
        .delete()
        .eq('workout_date', date);

      if (error) {
        console.error('Error deleting from Supabase:', error);
      }
    } catch (error) {
      console.error('Error resetting workout:', error);
    }
  };

  const resetAllWorkouts = async () => {
    try {
      // 1. Clear local state
      setWorkoutHistory(new Map());
      setScheduleStartDate(null);

      // 2. Clear local storage
      await storage.setItem('workoutHistory', JSON.stringify({}));
      await storage.setItem('scheduleStartDate', '');

      // 3. Delete all from Supabase
      const { error } = await supabase
        .from('workout_logs')
        .delete()
        .neq('workout_date', '1900-01-01'); // Delete all rows

      if (error) {
        console.error('Error deleting all from Supabase:', error);
      }
    } catch (error) {
      console.error('Error resetting all workouts:', error);
    }
  };

  const getWorkoutForDate = async (date: string): Promise<{ completed: boolean; type?: WorkoutEntryType } | null> => {
    try {
      const { data, error } = await supabase
        .from('workout_logs')
        .select('completed, workout_type')
        .eq('workout_date', date)
        .single();

      if (error || !data) {
        return null;
      }

      return {
        completed: data.completed,
        type: data.workout_type as WorkoutEntryType,
      };
    } catch (error) {
      console.error('Error getting workout for date:', error);
      return null;
    }
  };

  const refreshData = async () => {
    await loadData();
  };

  return (
    <WorkoutContext.Provider value={{
      workoutHistory,
      scheduleStartDate,
      loading,
      markWorkoutComplete,
      markRestDay,
      resetWorkout,
      resetAllWorkouts,
      getWorkoutForDate,
      getScheduleType,
      getWorkoutDayNumber,
      refreshData,
    }}>
      {children}
    </WorkoutContext.Provider>
  );
};

export const useWorkout = (): WorkoutContextType => {
  const context = useContext(WorkoutContext);
  if (context === undefined) {
    throw new Error('useWorkout must be used within a WorkoutProvider');
  }
  return context;
};