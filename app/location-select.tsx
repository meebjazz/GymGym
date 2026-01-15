import { GymLocation, useLocation } from '@/contexts/LocationContext';
import { getPlaceDetails, NearbySearchResult, PlacePrediction, searchGyms, searchNearbyGyms } from '@/lib/google-places';
import { supabase } from '@/lib/supabase';
import { ensureGymEquipmentSeeded } from '@/services/gymEquipmentService';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';

export default function LocationSelectScreen() {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const isWideLayout = windowWidth >= 700;
  const { savedLocations, setCurrentLocation, addGymLocation, addHomeGym, loadSavedLocations, removeLocation } = useLocation();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PlacePrediction[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showHomeGymInput, setShowHomeGymInput] = useState(false);
  const [homeGymName, setHomeGymName] = useState('');

  // GPS location states
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [nearbyGyms, setNearbyGyms] = useState<NearbySearchResult[]>([]);
  const [locationPermissionDenied, setLocationPermissionDenied] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Remove gym confirmation modal
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [gymToRemove, setGymToRemove] = useState<GymLocation | null>(null);

  // Load saved locations on mount
  useEffect(() => {
    loadSavedLocations();
  }, []);

  // Auto-request location permission on mount
  useEffect(() => {
    const requestLocationOnMount = async () => {
      setIsLoadingLocation(true);
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        
        if (status === 'granted') {
          const position = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });

          const coords = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setUserCoords(coords);

          // Search for nearby gyms (5km radius)
          const nearby = await searchNearbyGyms(coords.lat, coords.lng, 5000);
          setNearbyGyms(nearby);
        } else {
          setLocationPermissionDenied(true);
        }
      } catch (error) {
        console.error('Error getting location on mount:', error);
        setLocationPermissionDenied(true);
      } finally {
        setIsLoadingLocation(false);
      }
    };

    requestLocationOnMount();
  }, []);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.length >= 2) {
        handleSearch(searchQuery);
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearch = async (query: string) => {
    setIsSearching(true);
    const results = await searchGyms(query);
    setSearchResults(results);
    setIsSearching(false);
  };

  // Request location permission and find nearby gyms
  const handleUseMyLocation = async () => {
    setIsLoadingLocation(true);
    setLocationPermissionDenied(false);
    setNearbyGyms([]);

    try {
      // Request permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        setLocationPermissionDenied(true);
        setIsLoadingLocation(false);
        return;
      }

      // Get current position
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const coords = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };
      setUserCoords(coords);

      // Search for nearby gyms (5km radius)
      const nearby = await searchNearbyGyms(coords.lat, coords.lng, 5000);
      setNearbyGyms(nearby);
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert(
        'Location Error',
        'Unable to get your current location. Please try again or search manually.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsLoadingLocation(false);
    }
  };

  // Handle selecting a nearby gym
  const handleSelectNearbyGym = async (gym: NearbySearchResult) => {
    setIsLoading(true);
    try {
      const details = await getPlaceDetails(gym.place_id);
      if (details) {
        const location = await addGymLocation({
          name: details.name,
          address: details.formatted_address,
          place_id: details.place_id,
          lat: details.geometry.location.lat,
          lng: details.geometry.location.lng,
          is_home_gym: false,
        });

        if (location) {
          await setCurrentLocation(location);
          // Seed equipment for this location, then navigate to calendar
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            await ensureGymEquipmentSeeded(user.id, location.id);
          }
          router.push('/calendar' as any);
        }
      }
    } catch (error) {
      console.error('Error selecting nearby gym:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Format distance for display
  const formatDistance = (km: number): string => {
    if (km < 1) {
      return `${Math.round(km * 1000)} m`;
    }
    return `${km.toFixed(1)} km`;
  };

  const handleSelectPlace = async (prediction: PlacePrediction) => {
    setIsLoading(true);
    try {
      const details = await getPlaceDetails(prediction.place_id);
      if (!details) {
        console.error('No details returned from getPlaceDetails');
        Alert.alert('Error', 'Unable to get gym details. Please try again.');
        setIsLoading(false);
        return;
      }

      const location = await addGymLocation({
        name: details.name,
        address: details.formatted_address,
        place_id: details.place_id,
        lat: details.geometry.location.lat,
        lng: details.geometry.location.lng,
        is_home_gym: false,
      });

      if (location) {
        await setCurrentLocation(location);
        // Seed equipment for this location, then navigate to calendar
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await ensureGymEquipmentSeeded(user.id, location.id);
        }
        router.push('/calendar' as any);
      } else {
        console.error('No location returned from addGymLocation');
        Alert.alert('Error', 'Unable to save gym. Please try again.');
      }
    } catch (error: any) {
      console.error('Error selecting place:', error);
      Alert.alert('Error', error.message || 'Unable to select gym. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectSavedLocation = async (location: GymLocation) => {
    await setCurrentLocation(location);
    // For saved locations, go directly to calendar (equipment already configured)
    router.push('/calendar' as any);
  };

  const handleAddHomeGym = async () => {
    setIsLoading(true);
    try {
      const location = await addHomeGym(homeGymName || 'Home Gym');
      if (location) {
        await setCurrentLocation(location);
        // Seed equipment for home gym, then navigate to calendar
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await ensureGymEquipmentSeeded(user.id, location.id);
        }
        router.push('/calendar' as any);
      }
    } catch (error) {
      console.error('Error adding home gym:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveGymPress = (location: GymLocation) => {
    setGymToRemove(location);
    setShowRemoveConfirm(true);
  };

  const confirmRemoveGym = async () => {
    if (gymToRemove) {
      await removeLocation(gymToRemove.id);
      setShowRemoveConfirm(false);
      setGymToRemove(null);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.loadingText}>Setting up your gym...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Where are you working out?</Text>
      <Text style={styles.subtitle}>
        Select your gym to see crowd-sourced equipment availability
      </Text>

      {/* Location Permission Banner */}
      {isLoadingLocation && (
        <View style={styles.permissionBanner}>
          <ActivityIndicator size="small" color="#4CAF50" />
          <Text style={styles.permissionBannerText}>
            📍 Finding nearby gyms...
          </Text>
        </View>
      )}

      {/* Location Permission Denied Warning */}
      {locationPermissionDenied && !isLoadingLocation && (
        <View style={styles.permissionDenied}>
          <Text style={styles.permissionIcon}>⚠️</Text>
          <View style={styles.permissionContent}>
            <Text style={styles.permissionTitle}>Location Required</Text>
            <Text style={styles.permissionText}>
              Please enable location services to find nearby gyms. You can also search manually below.
            </Text>
            <TouchableOpacity style={styles.retryButton} onPress={handleUseMyLocation}>
              <Text style={styles.retryButtonText}>Enable Location</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Two Column Layout: Search (left) + Nearby Gyms (right) */}
      <View style={isWideLayout ? styles.twoColumnLayout : styles.singleColumnLayout}>
        {/* Left Column: Search */}
        <View style={styles.leftColumn}>
          {/* Gym Search */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Find a Gym</Text>
            <View style={styles.searchContainer}>
              <Text style={styles.searchIcon}>🔍</Text>
              <TextInput
                style={styles.searchInput}
                placeholder="e.g., Planet Fitness Mississauga"
                placeholderTextColor="#999"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>
            
            {isSearching && (
              <View style={styles.searchLoaderContainer}>
                <ActivityIndicator size="small" color="#4CAF50" />
                <Text style={styles.searchingText}>Searching...</Text>
              </View>
            )}

            {searchResults.length > 0 && (
              <View style={styles.searchResultsContainer}>
                {searchResults.map((prediction) => (
                  <TouchableOpacity
                    key={prediction.place_id}
                    style={styles.searchResultItem}
                    onPress={() => handleSelectPlace(prediction)}
                  >
                    <Text style={styles.locationIcon}>📍</Text>
                    <View style={styles.locationInfo}>
                      <Text style={styles.locationName}>
                        {prediction.structured_formatting.main_text}
                      </Text>
                      <Text style={styles.locationAddress} numberOfLines={1}>
                        {prediction.structured_formatting.secondary_text}
                      </Text>
                    </View>
                    <Text style={styles.chevron}>›</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {searchQuery.length >= 2 && !isSearching && searchResults.length === 0 && (
              <View style={styles.noResults}>
                <Text style={styles.noResultsText}>
                  No gyms found. Try a different search term.
                </Text>
              </View>
            )}
          </View>

          {/* Saved Locations */}
          {savedLocations.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Your Gyms</Text>
              {savedLocations.map((location) => (
                <View key={location.id} style={styles.locationItem}>
                  <TouchableOpacity
                    style={styles.locationItemContent}
                    onPress={() => handleSelectSavedLocation(location)}
                  >
                    <Text style={styles.locationIcon}>{location.is_home_gym ? '🏠' : '🏋️'}</Text>
                    <View style={styles.locationInfo}>
                      <Text style={styles.locationName} numberOfLines={1} ellipsizeMode="tail">{location.name}</Text>
                      {location.address && (
                        <Text style={styles.locationAddress} numberOfLines={1}>
                          {location.address}
                        </Text>
                      )}
                    </View>
                    <Text style={styles.chevron}>›</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => handleRemoveGymPress(location)}
                  >
                    <Text style={styles.removeButtonText}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Right Column: Nearby Gyms */}
        <View style={styles.rightColumn}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              📍 Nearby Gyms (within 5 km)
            </Text>
            
            {isLoadingLocation && (
              <View style={styles.nearbyLoading}>
                <ActivityIndicator size="small" color="#4CAF50" />
                <Text style={styles.nearbyLoadingText}>
                  Searching for gyms near you...
                </Text>
              </View>
            )}

            {!isLoadingLocation && nearbyGyms.length === 0 && !locationPermissionDenied && (
              <View style={styles.nearbyEmpty}>
                <Text style={styles.nearbyEmptyIcon}>🏋️</Text>
                <Text style={styles.nearbyEmptyText}>
                  No gyms found within 5 km. Try searching manually.
                </Text>
              </View>
            )}

            {!isLoadingLocation && locationPermissionDenied && (
              <View style={styles.nearbyEmpty}>
                <Text style={styles.nearbyEmptyIcon}>📍</Text>
                <Text style={styles.nearbyEmptyText}>
                  Enable location to see nearby gyms
                </Text>
                <TouchableOpacity style={styles.enableLocationBtn} onPress={handleUseMyLocation}>
                  <Text style={styles.enableLocationBtnText}>Enable Location</Text>
                </TouchableOpacity>
              </View>
            )}

            {nearbyGyms.length > 0 && (
              <View style={styles.nearbyList}>
                {nearbyGyms.map((gym) => (
                  <TouchableOpacity
                    key={gym.place_id}
                    style={styles.locationItem}
                    onPress={() => handleSelectNearbyGym(gym)}
                  >
                    <View style={styles.locationInfo}>
                      <Text style={styles.locationName} numberOfLines={1} ellipsizeMode="tail">{gym.name}</Text>
                      <Text style={styles.locationAddress} numberOfLines={1}>
                        {gym.vicinity}
                      </Text>
                    </View>
                    <View style={styles.distanceBadge}>
                      <Text style={styles.distanceText}>{formatDistance(gym.distance || 0)}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Info Note */}
      <View style={styles.infoNote}>
        <Text style={styles.infoIcon}>💡</Text>
        <Text style={styles.infoText}>
          When you select a gym, you'll be able to contribute to crowd-sourced equipment availability 
          - helping others know what's available in real-time!
        </Text>
      </View>

      {/* Remove Gym Confirmation Modal */}
      <Modal
        visible={showRemoveConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRemoveConfirm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalIcon}>🗑️</Text>
            <Text style={styles.modalTitle}>Remove Gym?</Text>
            <Text style={styles.modalMessage}>
              Are you sure you want to remove "{gymToRemove?.name}"? This will remove all equipment data for this gym from your profile.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel]}
                onPress={() => setShowRemoveConfirm(false)}
              >
                <Text style={styles.modalButtonCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonRemove]}
                onPress={confirmRemoveGym}
              >
                <Text style={styles.modalButtonRemoveText}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 20,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 24,
    lineHeight: 20,
  },
  loadingText: {
    fontSize: 16,
    marginTop: 16,
    color: '#666666',
  },
  // Use My Location Button
  useLocationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4CAF50',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    gap: 10,
  },
  useLocationButtonDisabled: {
    opacity: 0.7,
  },
  useLocationIcon: {
    fontSize: 18,
  },
  useLocationText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  // Permission Denied
  permissionDenied: {
    flexDirection: 'row',
    backgroundColor: '#FFF3CD',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FFE69C',
  },
  permissionIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  permissionContent: {
    flex: 1,
  },
  permissionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  permissionText: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: '#FFE69C',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  retryButtonText: {
    color: '#664D03',
    fontWeight: '600',
    fontSize: 14,
  },
  // Distance Badge
  distanceBadge: {
    backgroundColor: '#E8F5E9',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginLeft: 8,
    minWidth: 60,
    alignItems: 'center',
  },
  distanceText: {
    color: '#4CAF50',
    fontSize: 13,
    fontWeight: '600',
  },
  homeGymButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  homeGymButtonActive: {
    backgroundColor: '#E8F5E9',
    borderWidth: 2,
    borderColor: '#4CAF50',
  },
  homeGymIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  homeGymContent: {
    flex: 1,
  },
  homeGymText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  homeGymSubtext: {
    fontSize: 13,
    color: '#666666',
    marginTop: 2,
  },
  homeGymInputContainer: {
    marginBottom: 24,
    paddingLeft: 8,
  },
  input: {
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    padding: 14,
    fontSize: 16,
    marginBottom: 12,
    color: '#1A1A1A',
  },
  confirmButton: {
    backgroundColor: '#4CAF50',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F8F9FA',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
  },
  locationItemContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  locationIcon: {
    fontSize: 28,
    marginRight: 14,
  },
  locationInfo: {
    flex: 1,
    minWidth: 0,
  },
  locationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    flexShrink: 1,
  },
  locationAddress: {
    fontSize: 13,
    color: '#666666',
    marginTop: 2,
    flexShrink: 1,
  },
  chevron: {
    fontSize: 24,
    color: '#666666',
    marginLeft: 8,
  },
  removeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#dc3545',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  removeButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  searchIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    padding: 14,
    fontSize: 16,
    color: '#1A1A1A',
    backgroundColor: 'transparent',
  },
  searchLoaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  searchingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666666',
  },
  searchResultsContainer: {
    marginTop: 4,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F8F9FA',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
  },
  noResults: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  noResultsText: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
  },
  infoNote: {
    flexDirection: 'row',
    backgroundColor: '#FFF9E6',
    padding: 16,
    borderRadius: 12,
    marginBottom: 32,
  },
  infoIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#666666',
    lineHeight: 20,
  },
  // Two-column layout styles
  twoColumnLayout: {
    flexDirection: 'row',
    gap: 20,
  },
  singleColumnLayout: {
    flexDirection: 'column',
    gap: 0,
  },
  leftColumn: {
    flex: 1,
  },
  rightColumn: {
    flex: 1,
  },
  columnTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  permissionBanner: {
    backgroundColor: '#E3F2FD',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  permissionBannerText: {
    flex: 1,
    fontSize: 14,
    color: '#1A1A1A',
    marginLeft: 10,
  },
  nearbyLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  nearbyLoadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#666666',
  },
  nearbyEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
  },
  nearbyEmptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  nearbyEmptyText: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
    marginBottom: 16,
  },
  enableLocationBtn: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  enableLocationBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  nearbyList: {
    gap: 8,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
  },
  modalIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  modalMessage: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalButtonCancel: {
    backgroundColor: '#E5E5E5',
  },
  modalButtonCancelText: {
    color: '#1A1A1A',
    fontSize: 16,
    fontWeight: '600',
  },
  modalButtonRemove: {
    backgroundColor: '#dc3545',
  },
  modalButtonRemoveText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
