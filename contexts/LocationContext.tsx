import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { supabase } from '../lib/supabase';
import { getEquipmentAvailability as getEquipmentAvailabilityFromService, reportEquipmentBroken, reportEquipmentBusy } from '../services/equipmentStatusService';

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

export interface GymLocation {
  id: string;
  name: string;
  address: string | null;
  place_id: string | null;
  lat: number | null;
  lng: number | null;
  is_home_gym: boolean;
  created_by: string | null;
}

export interface EquipmentAvailability {
  equipment_id: string;
  available_count: number;
  unavailable_count: number;
  in_use_count: number;
  latest_report: string;
}

interface LocationContextType {
  currentLocation: GymLocation | null;
  savedLocations: GymLocation[];
  loading: boolean;
  isHomeGym: boolean;
  setCurrentLocation: (location: GymLocation) => Promise<void>;
  addGymLocation: (location: Omit<GymLocation, 'id' | 'created_by'>) => Promise<GymLocation | null>;
  addHomeGym: (name: string) => Promise<GymLocation | null>;
  loadSavedLocations: () => Promise<void>;
  removeLocation: (locationId: string) => Promise<void>;
  getEquipmentAvailability: (locationId: string) => Promise<EquipmentAvailability[]>;
  reportEquipmentStatus: (equipmentId: string, status: 'available' | 'unavailable' | 'in-use') => Promise<void>;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export const LocationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentLocation, setCurrentLocationState] = useState<GymLocation | null>(null);
  const [savedLocations, setSavedLocations] = useState<GymLocation[]>([]);
  const [loading, setLoading] = useState(true);

  const isHomeGym = currentLocation?.is_home_gym ?? false;

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load current location from local storage
      const savedLocationId = await storage.getItem('currentLocationId');
      
      // Load saved locations from Supabase
      await loadSavedLocations();
      
      // Set current location if we have a saved ID
      if (savedLocationId) {
        const { data } = await supabase
          .from('gym_locations')
          .select('*')
          .eq('id', savedLocationId)
          .single();
        
        if (data) {
          setCurrentLocationState(data);
        }
      }
    } catch (error) {
      console.error('Error loading location data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSavedLocations = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('user_preferred_locations')
        .select(`
          location_id,
          is_default,
          gym_locations (*)
        `)
        .eq('user_id', user.id);

      if (error) throw error;

      if (data) {
        const locations = data
          .map((item: any) => item.gym_locations)
          .filter(Boolean) as GymLocation[];
        setSavedLocations(locations);
      }
    } catch (error) {
      console.error('Error loading saved locations:', error);
    }
  };

  const setCurrentLocation = async (location: GymLocation) => {
    try {
      setCurrentLocationState(location);
      await storage.setItem('currentLocationId', location.id);
      
      // Also save to user preferences if not already there
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from('user_preferred_locations')
          .upsert({
            user_id: user.id,
            location_id: location.id,
            is_default: true,
          }, {
            onConflict: 'user_id,location_id'
          });
        
        // Update other locations to not be default
        await supabase
          .from('user_preferred_locations')
          .update({ is_default: false })
          .eq('user_id', user.id)
          .neq('location_id', location.id);
      }
    } catch (error) {
      console.error('Error setting current location:', error);
    }
  };

  const addGymLocation = async (locationData: Omit<GymLocation, 'id' | 'created_by'>): Promise<GymLocation | null> => {
    try {
      console.log('[addGymLocation] Starting with data:', locationData);
      
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) {
        console.error('[addGymLocation] User error:', userError);
        return null;
      }
      if (!user) {
        console.error('[addGymLocation] No user found');
        return null;
      }
      
      console.log('[addGymLocation] User ID:', user.id);

      // Check if location already exists by place_id
      if (locationData.place_id) {
        console.log('[addGymLocation] Checking for existing location with place_id:', locationData.place_id);
        const { data: existing, error: existingError } = await supabase
          .from('gym_locations')
          .select('*')
          .eq('place_id', locationData.place_id)
          .single();
        
        if (existingError && existingError.code !== 'PGRST116') {
          console.error('[addGymLocation] Error checking existing:', existingError);
        }
        
        if (existing) {
          console.log('[addGymLocation] Found existing location:', existing.id);
          // Location exists, just add to user's preferences
          const { error: prefError } = await supabase
            .from('user_preferred_locations')
            .upsert({
              user_id: user.id,
              location_id: existing.id,
            }, {
              onConflict: 'user_id,location_id'
            });
          
          if (prefError) {
            console.error('[addGymLocation] Error adding to preferences:', prefError);
          }
          
          await loadSavedLocations();
          return existing;
        }
      }

      // Create new location
      console.log('[addGymLocation] Creating new location');
      const { data, error } = await supabase
        .from('gym_locations')
        .insert({
          ...locationData,
          created_by: user.id,
        })
        .select()
        .single();

      if (error) {
        console.error('[addGymLocation] Insert error:', error);
        throw error;
      }
      
      console.log('[addGymLocation] Location created:', data);

      // Add to user's preferences
      console.log('[addGymLocation] Adding to user preferences');
      const { error: prefError } = await supabase
        .from('user_preferred_locations')
        .insert({
          user_id: user.id,
          location_id: data.id,
        });
      
      if (prefError) {
        console.error('[addGymLocation] Preference insert error:', prefError);
      }

      await loadSavedLocations();
      console.log('[addGymLocation] Success! Returning:', data);
      return data;
    } catch (error) {
      console.error('[addGymLocation] Caught error:', error);
      return null;
    }
  };

  const addHomeGym = async (name: string): Promise<GymLocation | null> => {
    return addGymLocation({
      name: name || 'Home Gym',
      address: null,
      place_id: null,
      lat: null,
      lng: null,
      is_home_gym: true,
    });
  };

  const removeLocation = async (locationId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      await supabase
        .from('user_preferred_locations')
        .delete()
        .eq('user_id', user.id)
        .eq('location_id', locationId);

      await loadSavedLocations();
      
      // If we removed the current location, clear it
      if (currentLocation?.id === locationId) {
        setCurrentLocationState(null);
        await storage.setItem('currentLocationId', '');
      }
    } catch (error) {
      console.error('Error removing location:', error);
    }
  };

  const getEquipmentAvailability = async (locationId: string): Promise<EquipmentAvailability[]> => {
    try {
      // Call the new equipment status service which aggregates crowd-sourced reports
      const availability = await getEquipmentAvailabilityFromService(locationId, 60);
      return availability || [];
    } catch (error) {
      console.error('Error getting equipment availability:', error);
      return [];
    }
  };

  const reportEquipmentStatus = async (
    equipmentId: string, 
    status: 'available' | 'unavailable' | 'in-use'
  ) => {
    try {
      if (!currentLocation) return;

      // Use the new equipment status service for reporting
      if (status === 'in-use') {
        await reportEquipmentBusy(currentLocation.id, equipmentId);
      } else if (status === 'unavailable') {
        await reportEquipmentBroken(currentLocation.id, equipmentId);
      }
      // Note: 'available' status is inferred when no reports exist
    } catch (error) {
      console.error('Error reporting equipment status:', error);
    }
  };

  return (
    <LocationContext.Provider value={{
      currentLocation,
      savedLocations,
      loading,
      isHomeGym,
      setCurrentLocation,
      addGymLocation,
      addHomeGym,
      loadSavedLocations,
      removeLocation,
      getEquipmentAvailability,
      reportEquipmentStatus,
    }}>
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = (): LocationContextType => {
  const context = useContext(LocationContext);
  if (context === undefined) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};
