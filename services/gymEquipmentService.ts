import { supabase } from '@/lib/supabase';
import { EQUIPMENT_CATALOG } from '@/data/equipment-catalog';

/**
 * Get all equipment IDs enabled for a user at a specific location
 * @param userId - The user ID
 * @param locationId - The location/gym ID
 * @returns Array of equipment IDs
 */
export async function getGymEquipment(userId: string, locationId: string): Promise<string[]> {
  try {
    const { data, error } = await supabase
      .from('user_location_equipment')
      .select('equipment_id')
      .eq('user_id', userId)
      .eq('location_id', locationId);

    if (error) throw error;
    return data?.map(item => item.equipment_id) || [];
  } catch (error) {
    console.error('Error getting gym equipment:', error);
    return [];
  }
}

/**
 * Add a piece of equipment to a user's enabled equipment at a location
 * @param userId - The user ID
 * @param locationId - The location/gym ID
 * @param equipmentId - The equipment ID to add
 */
export async function addGymEquipment(
  userId: string,
  locationId: string,
  equipmentId: string
): Promise<void> {
  try {
    const { error } = await supabase
      .from('user_location_equipment')
      .insert({
        user_id: userId,
        location_id: locationId,
        equipment_id: equipmentId,
      });

    if (error) throw error;
  } catch (error) {
    console.error('Error adding gym equipment:', error);
  }
}

/**
 * Remove a piece of equipment from a user's enabled equipment at a location
 * @param userId - The user ID
 * @param locationId - The location/gym ID
 * @param equipmentId - The equipment ID to remove
 */
export async function removeGymEquipment(
  userId: string,
  locationId: string,
  equipmentId: string
): Promise<void> {
  try {
    const { error } = await supabase
      .from('user_location_equipment')
      .delete()
      .eq('user_id', userId)
      .eq('location_id', locationId)
      .eq('equipment_id', equipmentId);

    if (error) throw error;
  } catch (error) {
    console.error('Error removing gym equipment:', error);
  }
}

/**
 * Remove equipment location-wide (for all users at this location)
 * Used when a user marks equipment as "not here" at a gym
 * Future users selecting this gym will not see this equipment
 * @param locationId - The location/gym ID
 * @param equipmentId - The equipment ID to remove from the location
 */
export async function removeEquipmentFromLocation(
  locationId: string,
  equipmentId: string
): Promise<void> {
  try {
    // Remove this equipment for ALL users at this location
    const { error } = await supabase
      .from('user_location_equipment')
      .delete()
      .eq('location_id', locationId)
      .eq('equipment_id', equipmentId);

    if (error) throw error;
  } catch (error) {
    console.error('Error removing equipment from location:', error);
  }
}

/**
 * Set all equipment for a user at a location (replaces existing)
 * @param userId - The user ID
 * @param locationId - The location/gym ID
 * @param equipmentIds - Array of equipment IDs to set
 */
export async function setGymEquipment(
  userId: string,
  locationId: string,
  equipmentIds: string[]
): Promise<void> {
  try {
    // Delete all existing equipment for this user at this location
    const { error: deleteError } = await supabase
      .from('user_location_equipment')
      .delete()
      .eq('user_id', userId)
      .eq('location_id', locationId);

    if (deleteError) throw deleteError;

    // Insert new equipment list
    if (equipmentIds.length > 0) {
      const insertData = equipmentIds.map(equipmentId => ({
        user_id: userId,
        location_id: locationId,
        equipment_id: equipmentId,
      }));

      const { error: insertError } = await supabase
        .from('user_location_equipment')
        .insert(insertData);

      if (insertError) throw insertError;
    }
  } catch (error) {
    console.error('Error setting gym equipment:', error);
  }
}

/**
 * Ensure equipment is seeded for a user at a location
 * Migrates from legacy global equipment or seeds with core equipment
 * @param userId - The user ID
 * @param locationId - The location/gym ID
 */
export async function ensureGymEquipmentSeeded(
  userId: string,
  locationId: string
): Promise<void> {
  try {
    // Check if user already has equipment at this location
    const existing = await getGymEquipment(userId, locationId);
    if (existing.length > 0) {
      return; // Already seeded
    }

    // Try to migrate from legacy user_equipment table
    const { data: legacyData, error: legacyError } = await supabase
      .from('user_equipment')
      .select('equipment_id')
      .eq('user_id', userId);

    if (!legacyError && legacyData && legacyData.length > 0) {
      // Migrate legacy equipment to location-specific
      const equipmentIds = legacyData.map(item => item.equipment_id);
      await setGymEquipment(userId, locationId, equipmentIds);
      return;
    }

    // No legacy equipment, seed with ALL equipment (core + optional)
    // This ensures all users start with the full equipment catalog for new gyms
    // When equipment is marked "not here", it's removed location-wide (not just per-user)
    const allEquipment = EQUIPMENT_CATALOG.map(eq => eq.id);

    // Set all equipment for this user at this location
    await setGymEquipment(userId, locationId, allEquipment);
    
    // Verify seeding was successful
    const verifyExisting = await getGymEquipment(userId, locationId);
    console.log(`Seeded ${verifyExisting.length} equipment items for user ${userId} at location ${locationId}`);
  } catch (error) {
    console.error('Error seeding gym equipment:', error);
  }
}
