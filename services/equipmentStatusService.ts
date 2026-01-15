import { supabase } from '@/lib/supabase';

export interface EquipmentAvailability {
  equipment_id: string;
  available_count: number;
  unavailable_count: number;
  in_use_count: number;
  latest_report: string;
}

/**
 * Get crowd-sourced equipment availability for a gym location
 * Only includes reports that are still active (not expired)
 * @param locationId - The gym location ID
 * @returns Array of equipment availability data
 */
export async function getEquipmentAvailability(
  locationId: string
): Promise<EquipmentAvailability[]> {
  try {
    const { data, error } = await supabase.rpc('get_equipment_availability', {
      p_location_id: locationId,
    });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error getting equipment availability:', error);
    return [];
  }
}

/**
 * Report that a piece of equipment is currently busy
 * Uses fire-and-forget pattern for non-blocking operation
 * @param locationId - The gym location ID
 * @param equipmentId - The equipment ID
 */
export async function reportEquipmentBusy(
  locationId: string,
  equipmentId: string
): Promise<void> {
  try {
    const { error } = await supabase.rpc('report_equipment_status', {
      p_location_id: locationId,
      p_equipment_id: equipmentId,
      p_status: 'busy',
    });

    if (error) throw error;
  } catch (error) {
    console.error('Error reporting equipment busy:', error);
    // Non-blocking - don't throw
  }
}

/**
 * Report that a piece of equipment is broken or unavailable
 * Uses fire-and-forget pattern for non-blocking operation
 * @param locationId - The gym location ID
 * @param equipmentId - The equipment ID
 */
export async function reportEquipmentBroken(
  locationId: string,
  equipmentId: string
): Promise<void> {
  try {
    const { error } = await supabase.rpc('report_equipment_status', {
      p_location_id: locationId,
      p_equipment_id: equipmentId,
      p_status: 'unavailable',
    });

    if (error) throw error;
  } catch (error) {
    console.error('Error reporting equipment broken:', error);
    // Non-blocking - don't throw
  }
}
