# Equipment Selection: All Equipment Default + Location-Wide Removal

## Overview
Changed the default equipment selection logic so that:
1. **All equipment** (core + optional) is selected by default for any gym
2. When equipment is marked as "not here" or unselected, it's removed **location-wide** for all future users

## Changes Made

### 1. Updated Default Equipment Seeding
**File:** `services/gymEquipmentService.ts`

**Change:** Modified `ensureGymEquipmentSeeded()` to seed with ALL equipment instead of just core:

```typescript
// Before: Only core equipment
const coreEquipment = [
  'dumbbells', 'barbell', 'flat_bench', 'squat_rack', 
  'cable_station', 'lat_pulldown', 'treadmill',
];

// After: ALL equipment (core + optional)
const allEquipment = EQUIPMENT_CATALOG.map(eq => eq.id);
```

**Impact:**
- New users selecting a gym for the first time see all available equipment
- Includes optional items like kettlebells, TRX, battle ropes, etc.

### 2. Added Location-Wide Equipment Removal
**File:** `services/gymEquipmentService.ts`

**New Function:** `removeEquipmentFromLocation(locationId, equipmentId)`

```typescript
/**
 * Remove equipment location-wide (for all users at this location)
 * Used when a user marks equipment as "not here" at a gym
 */
export async function removeEquipmentFromLocation(
  locationId: string,
  equipmentId: string
): Promise<void> {
  // Removes equipment for ALL users at this location
  // DELETE FROM user_location_equipment 
  // WHERE location_id = ? AND equipment_id = ?
  // (no user_id constraint)
}
```

**Impact:**
- When ANY user marks equipment as "not here", ALL future users won't see it
- Creates a community-driven equipment inventory

### 3. Updated Workout Screen
**File:** `app/workout.tsx`

**Change:** Modified the "not_at_gym" handler to use location-wide removal:

```typescript
// Before: Removed only for this user
removeGymEquipment(user.id, currentLocation.id, equipmentId);

// After: Removed for all users at this location
removeEquipmentFromLocation(currentLocation.id, equipmentId);
```

### 4. Updated Equipment Selection Page
**File:** `app/equipment-select.tsx`

**Change:** When user saves equipment selection, deselected items are removed location-wide:

```typescript
// Get previously selected equipment
const previousEquipment = await getGymEquipment(user.id, currentLocation.id);

// Find deselected equipment
const deselectedEquipment = previousEquipment.filter(
  equipId => !selectedEquipment.has(equipId)
);

// Remove deselected equipment from location for all users
for (const equipId of deselectedEquipment) {
  await removeEquipmentFromLocation(currentLocation.id, equipId);
}
```

## User Flows

### New User at Existing Gym
1. User selects gym
2. Sees ALL equipment (core + optional) by default
3. Equipment includes: kettlebells, TRX, battle ropes, etc.
4. Can customize by going to equipment selection page

### User Marks Equipment "Not Here"
1. User in workout screen marks equipment status as "Not here"
2. Equipment is automatically substituted for that exercise
3. Equipment is removed location-wide (ALL users affected)
4. Future users selecting this gym won't see that equipment

### User Deselects Equipment in Selection Page
1. User opens equipment selection from menu
2. Unselects certain equipment
3. Saves changes
4. Deselected equipment removed location-wide
5. Next user selecting this gym won't see it

## Database Impact

**Table:** `user_location_equipment`

### Before
- Each user had independent equipment list per gym
- Removing equipment only affected that user
- Other users could see same equipment

### After
- Removing equipment removes entire row (no user-specific filtering)
- All users at location see the same available equipment
- Creates shared inventory per location

## Benefits
✅ All optional equipment visible by default
✅ Community-driven inventory (one user's "not here" helps all users)
✅ Seamless substitution with full catalog available
✅ No need for admin to update gym equipment manually
✅ Real-time equipment availability updates

## Testing Checklist
- [ ] New gym shows ALL equipment by default
- [ ] User can see optional equipment (kettlebells, TRX, etc.)
- [ ] Marking "not here" removes it for all users
- [ ] Other users don't see removed equipment after it's marked "not here"
- [ ] Equipment selection page shows all options
- [ ] Deselecting in equipment page removes it location-wide
- [ ] Subsequent users see the updated availability

## Files Modified
1. `services/gymEquipmentService.ts` - Core logic changes
2. `app/workout.tsx` - "Not here" handler
3. `app/equipment-select.tsx` - Equipment selection save logic
