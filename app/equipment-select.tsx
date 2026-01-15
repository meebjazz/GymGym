import { useAuth } from '@/contexts/AuthContext';
import { EquipmentAvailability, useLocation } from '@/contexts/LocationContext';
import {
    EquipmentItem,
    EQUIPMENT_CATALOG,
    getCoreEquipment,
    getOptionalEquipment,
} from '@/data/equipment-catalog';
import { getGymEquipment, setGymEquipment, removeEquipmentFromLocation } from '@/services/gymEquipmentService';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

const { width } = Dimensions.get('window');
const CARD_MARGIN = 8;
const NUM_COLUMNS = 3;
const CARD_WIDTH = 120;

// Equipment image mapping
const EQUIPMENT_IMAGES: Record<string, any> = {
  'dumbbells': require('@/assets/images/equipment/dumbbells.png'),
  'barbell': require('@/assets/images/equipment/barbell.png'),
  'ez_bar': require('@/assets/images/equipment/ez_bar.png'),
  'flat_bench': require('@/assets/images/equipment/flat_bench.png'),
  'adjustable_bench': require('@/assets/images/equipment/adjustable_bench.png'),
  'squat_rack': require('@/assets/images/equipment/squat_rack.png'),
  'smith_machine': require('@/assets/images/equipment/smith_machine.png'),
  'cable_station': require('@/assets/images/equipment/cable_station.png'),
  'lat_pulldown': require('@/assets/images/equipment/lat_pulldown.png'),
  'seated_cable_row': require('@/assets/images/equipment/seated_cable_row.png'),
  'triceps_pushdown': require('@/assets/images/equipment/triceps_pushdown.png'),
  'chest_press_machine': require('@/assets/images/equipment/chest_press_machine.png'),
  'pec_deck': require('@/assets/images/equipment/pec_deck.png'),
  'shoulder_press_machine': require('@/assets/images/equipment/shoulder_press_machine.png'),
  'assisted_pullup_dip': require('@/assets/images/equipment/assisted_pullup_dip.png'),
  'biceps_curl_machine': require('@/assets/images/equipment/biceps_curl_machine.png'),
  'leg_press': require('@/assets/images/equipment/leg_press.png'),
  'leg_extension': require('@/assets/images/equipment/leg_extension.png'),
  'seated_leg_curl': require('@/assets/images/equipment/seated_leg_curl.png'),
  'hip_abductor': require('@/assets/images/equipment/hip_abductor.png'),
  'hip_adductor': require('@/assets/images/equipment/hip_adductor.png'),
  'calf_raise_machine': require('@/assets/images/equipment/calf_raise_machine.png'),
  'ab_crunch_machine': require('@/assets/images/equipment/ab_crunch_machine.png'),
  'back_extension_bench': require('@/assets/images/equipment/back_extension_bench.png'),
  'treadmill': require('@/assets/images/equipment/treadmill.png'),
  'stationary_bike': require('@/assets/images/equipment/stationary_bike.png'),
  'rower': require('@/assets/images/equipment/rower.png'),
  'elliptical': require('@/assets/images/equipment/elliptical.png'),
  'stair_climber': require('@/assets/images/equipment/stair_climber.png'),
  'adjustable_dumbbells': require('@/assets/images/equipment/adjustable_dumbbells.png'),
  'kettlebells': require('@/assets/images/equipment/kettlebells.png'),
  'medicine_ball': require('@/assets/images/equipment/medicine_ball.png'),
  'slam_ball': require('@/assets/images/equipment/slam_ball.png'),
  'resistance_bands': require('@/assets/images/equipment/resistance_bands.png'),
  'trx': require('@/assets/images/equipment/trx.png'),
  'pullup_bar': require('@/assets/images/equipment/pullup_bar.png'),
  'dip_bars': require('@/assets/images/equipment/dip_bars.png'),
  'plyo_box': require('@/assets/images/equipment/plyo_box.png'),
  'ab_wheel': require('@/assets/images/equipment/ab_wheel.png'),
  'lying_leg_curl': require('@/assets/images/equipment/lying_leg_curl.png'),
  'hack_squat': require('@/assets/images/equipment/hack_squat.png'),
  'hip_thrust_machine': require('@/assets/images/equipment/hip_thrust_machine.png'),
  'glute_kickback_machine': require('@/assets/images/equipment/glute_kickback_machine.png'),
  'battle_ropes': require('@/assets/images/equipment/battle_ropes.png'),
  'sled': require('@/assets/images/equipment/sled.png'),
  'landmine': require('@/assets/images/equipment/landmine.png'),
};

// Category display order - matches equipment-catalog.ts categories
const CATEGORY_ORDER = [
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
];

const CATEGORY_LABELS: Record<string, string> = {
  'Free Weights': '🏋️ Free Weights',
  'Benches & Racks': '🪑 Benches & Racks',
  'Cables': '🔗 Cables',
  'Machines (Upper)': '⚙️ Upper Body Machines',
  'Machines (Lower)': '🦵 Lower Body Machines',
  'Core': '💪 Core',
  'Cardio': '❤️ Cardio',
  'Bodyweight Stations': '🤸 Bodyweight',
  'Accessories': '📦 Accessories',
  'Conditioning': '🔥 Conditioning',
};

export default function EquipmentSelectScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { currentLocation, getEquipmentAvailability } = useLocation();
  const [selectedEquipment, setSelectedEquipment] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [availability, setAvailability] = useState<Map<string, EquipmentAvailability>>(new Map());
  const [showOptional, setShowOptional] = useState(false);

  // Load user's saved equipment on mount
  useEffect(() => {
    if (currentLocation) {
      loadUserEquipment();
    }
  }, [user, currentLocation]);

  // Load availability data when location changes
  useEffect(() => {
    if (currentLocation) {
      loadAvailability();
    }
  }, [currentLocation]);

  const loadAvailability = async () => {
    if (!currentLocation) return;
    const data = await getEquipmentAvailability(currentLocation.id);
    const availMap = new Map<string, EquipmentAvailability>();
    data.forEach((item) => availMap.set(item.equipment_id, item));
    setAvailability(availMap);
  };

  const loadUserEquipment = async () => {
    if (!user || !currentLocation) {
      setLoading(false);
      return;
    }

    try {
      // Start with ALL equipment from the catalog
      const allEquipmentIds = EQUIPMENT_CATALOG.map(eq => eq.id);
      const selectedSet = new Set(allEquipmentIds);
      
      // Load equipment that has been explicitly saved by this user
      const savedEquipmentIds = await getGymEquipment(user.id, currentLocation.id);
      
      // If saved equipment count matches the full catalog, user has consciously saved selections
      // Otherwise, show all equipment selected (either first time or incomplete data)
      if (savedEquipmentIds.length === allEquipmentIds.length) {
        // User has saved a complete selection, use exactly those items
        selectedSet.clear();
        savedEquipmentIds.forEach(id => selectedSet.add(id));
      }
      // else: keep all equipment selected by default
      
      setSelectedEquipment(selectedSet);
    } catch (error: any) {
      console.error('Error loading equipment:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleEquipment = (equipmentId: string) => {
    const newSelected = new Set(selectedEquipment);
    if (newSelected.has(equipmentId)) {
      newSelected.delete(equipmentId);
    } else {
      newSelected.add(equipmentId);
    }
    setSelectedEquipment(newSelected);
  };

  const handleSelectAllCore = () => {
    const coreIds = getCoreEquipment().map(e => e.id);
    const newSelected = new Set(selectedEquipment);
    coreIds.forEach(id => newSelected.add(id));
    setSelectedEquipment(newSelected);
  };

  const handleReset = () => {
    setSelectedEquipment(new Set());
  };

  const handleDone = async () => {
    if (selectedEquipment.size === 0) {
      Alert.alert('No Equipment Selected', 'Please select at least one piece of equipment.');
      return;
    }

    if (!user || !currentLocation) {
      Alert.alert('Error', 'You must be logged in and have a location selected.');
      return;
    }

    setSaving(true);
    try {
      // Get previously selected equipment
      const previousEquipment = await getGymEquipment(user.id, currentLocation.id);
      
      // Find equipment that was deselected (removed by user)
      const deselectedEquipment = previousEquipment.filter(
        equipId => !selectedEquipment.has(equipId)
      );

      // Remove deselected equipment from location for all users
      // This indicates the equipment is not available at this gym
      for (const equipId of deselectedEquipment) {
        await removeEquipmentFromLocation(currentLocation.id, equipId);
      }

      // Save equipment for this specific user at this location
      await setGymEquipment(user.id, currentLocation.id, Array.from(selectedEquipment));

      // Navigate to calendar
      router.replace('/calendar');
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setSaving(false);
    }
  };

  const renderEquipmentCard = (equipment: EquipmentItem) => {
    const isSelected = selectedEquipment.has(equipment.id);
    const equipAvailability = availability.get(equipment.id);
    const hasAvailabilityData = equipAvailability && 
      (equipAvailability.available_count > 0 || equipAvailability.unavailable_count > 0);
    const isUnavailable = hasAvailabilityData && 
      equipAvailability.unavailable_count > equipAvailability.available_count;

    return (
      <TouchableOpacity
        key={equipment.id}
        style={[styles.card, isSelected && styles.cardSelected]}
        onPress={() => toggleEquipment(equipment.id)}
        activeOpacity={0.7}
      >
        {/* Availability Badge */}
        {hasAvailabilityData && (
          <View style={[
            styles.availabilityBadge, 
            isUnavailable ? styles.unavailableBadge : styles.availableBadge
          ]}>
            <Text style={styles.availabilityText}>
              {isUnavailable ? '⚠️' : '✓'}
            </Text>
          </View>
        )}

        {/* Checkmark for selected */}
        {isSelected && (
          <View style={styles.checkmark}>
            <Text style={styles.checkmarkText}>✓</Text>
          </View>
        )}

        {/* Equipment Image/Placeholder */}
        <View style={[styles.imageContainer, isSelected && styles.imageContainerSelected]}>
          {EQUIPMENT_IMAGES[equipment.id] ? (
            <Image
              source={EQUIPMENT_IMAGES[equipment.id]}
              style={styles.equipmentImage}
              resizeMode="cover"
            />
          ) : (
            <Text style={styles.placeholderEmoji}>📷</Text>
          )}
        </View>

        {/* Equipment Name */}
        <Text 
          style={[styles.cardName, isSelected && styles.cardNameSelected]}
          numberOfLines={2}
        >
          {equipment.name}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderCategorySection = (items: EquipmentItem[], category: string) => {
    const categoryItems = items.filter(e => e.category === category);
    if (categoryItems.length === 0) return null;

    return (
      <View key={category} style={styles.categorySection}>
        <Text style={styles.categoryTitle}>
          {CATEGORY_LABELS[category] || category}
        </Text>
        <View style={styles.grid}>
          {categoryItems.map(renderEquipmentCard)}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading your equipment...</Text>
      </View>
    );
  }

  // Show location selection prompt if no current location
  if (!currentLocation) {
    return (
      <View style={styles.container}>
        <View style={[styles.loadingContainer, { backgroundColor: '#f5f5f5' }]}>
          <Text style={styles.loadingText}>📍 Select a gym location first</Text>
          <TouchableOpacity 
            style={styles.selectLocationButton}
            onPress={() => router.replace('/location-select')}
          >
            <Text style={styles.selectLocationButtonText}>Select Location</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const coreEquipment = getCoreEquipment();
  const optionalEquipment = getOptionalEquipment();
  const coreSelectedCount = coreEquipment.filter(e => selectedEquipment.has(e.id)).length;
  const optionalSelectedCount = optionalEquipment.filter(e => selectedEquipment.has(e.id)).length;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>What equipment do you have?</Text>
        <Text style={styles.subtitle}>
          Select all equipment available at your gym
        </Text>
        <View style={styles.counterRow}>
          <Text style={styles.counter}>
            {selectedEquipment.size} selected
          </Text>
          <TouchableOpacity onPress={handleSelectAllCore} style={styles.selectAllButton}>
            <Text style={styles.selectAllText}>Select All Core</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Core Equipment Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>🎯 Core Equipment</Text>
          <Text style={styles.sectionSubtitle}>
            Essential items found in most gyms ({coreSelectedCount}/{coreEquipment.length})
          </Text>
        </View>
        
        {CATEGORY_ORDER.map(category => renderCategorySection(coreEquipment, category))}

        {/* Optional Equipment Section */}
        <TouchableOpacity 
          style={styles.optionalToggle}
          onPress={() => setShowOptional(!showOptional)}
        >
          <View>
            <Text style={styles.sectionTitle}>✨ Optional Equipment</Text>
            <Text style={styles.sectionSubtitle}>
              Specialty items for variety ({optionalSelectedCount}/{optionalEquipment.length})
            </Text>
          </View>
          <Text style={styles.toggleArrow}>{showOptional ? '▼' : '▶'}</Text>
        </TouchableOpacity>

        {showOptional && (
          <View style={styles.optionalContent}>
            {CATEGORY_ORDER.map(category => renderCategorySection(optionalEquipment, category))}
          </View>
        )}
      </ScrollView>

      {/* Bottom Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.resetButton}
          onPress={handleReset}
          disabled={saving}
        >
          <Text style={styles.resetButtonText}>Reset</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.doneButton, saving && styles.buttonDisabled]}
          onPress={handleDone}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.doneButtonText}>Continue</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666666',
  },
  header: {
    padding: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    color: '#666666',
    marginBottom: 12,
  },
  counterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  counter: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
  selectAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F0F7FF',
    borderRadius: 8,
  },
  selectAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#007AFF',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  sectionHeader: {
    paddingTop: 20,
    paddingBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#666666',
    marginTop: 2,
  },
  categorySection: {
    marginBottom: 20,
  },
  categoryTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 10,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: CARD_MARGIN,
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_WIDTH,
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    padding: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    position: 'relative',
    overflow: 'hidden',
  },
  cardSelected: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
  },
  imageContainer: {
    width: '100%',
    height: '100%',
    backgroundColor: '#EEEEEE',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageContainerSelected: {
    backgroundColor: '#FFFFFF',
  },
  equipmentImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  image: {
    width: '80%',
    height: '80%',
  },
  placeholderEmoji: {
    fontSize: 48,
    color: '#999999',
  },
  cardName: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    textAlign: 'center',
    lineHeight: 14,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  cardNameSelected: {
    backgroundColor: 'rgba(76, 175, 80, 0.9)',
    color: '#FFFFFF',
    fontWeight: '700',
  },
  checkmark: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  checkmarkText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  availabilityBadge: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  availableBadge: {
    backgroundColor: '#DCFCE7',
  },
  unavailableBadge: {
    backgroundColor: '#FEE2E2',
  },
  availabilityText: {
    fontSize: 10,
  },
  optionalToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 4,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  toggleArrow: {
    fontSize: 16,
    color: '#666666',
  },
  optionalContent: {
    paddingTop: 8,
  },
  bottomBar: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    backgroundColor: '#FFFFFF',
    gap: 12,
  },
  resetButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  resetButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666666',
  },
  doneButton: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#007AFF',
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  doneButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  selectLocationButton: {
    marginTop: 20,
    paddingVertical: 14,
    paddingHorizontal: 32,
    backgroundColor: '#007AFF',
    borderRadius: 12,
    alignItems: 'center',
  },
  selectLocationButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
