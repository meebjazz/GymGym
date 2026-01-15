# Busy-Swapped UI Enhancement - Complete Implementation Guide

## Summary
This implementation adds a complete visual and functional enhancement to the "equipment busy" workflow in GymGym's Today's workout screen. When equipment is marked as busy and an automatic substitution occurs, the UI now clearly communicates this temporary state and provides intuitive controls for users to find alternatives or mark equipment available again.

## What Changed

### User Experience
**Before**:
- User marks equipment "Busy" → Automatic substitution occurs → Row shows new exercise with normal buttons
- User sees swapped exercise but unclear if this is temporary
- "Choose another" link available but doesn't clearly indicate different purpose

**After**:
- User marks equipment "Busy" → Automatic substitution occurs → Row shows new exercise with visual cues:
  - Grey overlay (30% opacity) indicates temporary state
  - Centered clock icon (⏳) clearly shows "equipment busy"
  - "Substitute" button: Choose different alternative
  - "Available now" button: Revert to original when equipment available
  - Normal buttons hidden to reduce confusion

### Technical Architecture

#### New State Tracking
```typescript
interface ExerciseLog {
  // ... existing fields
  originalExerciseId?: string;      // Track original for revert
  originalEquipmentIds?: string[];  // Track original for revert
}
```

#### New Button Types
```typescript
type ActionType = 'busy' | 'not_here' | 'completed' | 'substitute' | 'available_now';
```

#### New Handlers
- `handleSubstituteFromBusy()`: Opens modal for manual substitution choice
- `handleAvailableNow()`: Reverts to original exercise and equipment

#### New Styling
- `busySwappedCard`: Container with relative positioning
- `busySwappedOverlay`: Grey semi-transparent overlay (rgba(0, 0, 0, 0.3))
- `busyIconOverlay`: Centered icon container (pointer-events: none)

## Implementation Details

### 1. State Detection
```typescript
const isBusySwappedRow = slot.substitutedFrom && slot.substitutedReason === 'busy';
```

### 2. Conditional Rendering
```typescript
{isBusySwappedRow ? (
  // Show Substitute and Available now buttons
  <ActionButton type="substitute" ... />
  <ActionButton type="available_now" ... />
) : (
  // Show normal Busy, Not here, Completed buttons
  <ActionButton type="busy" ... />
  <ActionButton type="not_here" ... />
  <ActionButton type="completed" ... />
)}
```

### 3. Visual Feedback
```typescript
{isBusySwappedRow && (
  <>
    <View style={styles.busySwappedOverlay} />  {/* Grey out */}
    <View style={styles.busyIconOverlay}>
      <Text style={styles.busyIconText}>⏳</Text>  {/* Clock icon */}
    </View>
  </>
)}
```

### 4. Revert Logic
```typescript
const handleAvailableNow = (slot: WorkoutSlot) => {
  // 1. Get original exercise ID from log
  // 2. Find in EXERCISE_CATALOG
  // 3. Reconstruct original WorkoutSlot
  // 4. Update slot (clear substitution markers)
  // 5. Update log (clear tracking fields)
  // 6. Add to undo stack for potential undo
};
```

## User Workflows

### Scenario 1: Equipment Becomes Available
```
1. Leg Press marked Busy → Auto-substitutes to Smith Machine Squat
2. Row shows grey overlay, clock icon, Substitute/Available now buttons
3. Equipment becomes available
4. User clicks "Available now"
5. Row reverts to original Leg Press exercise
6. Normal buttons (Busy/Not here/Completed) reappear
```

### Scenario 2: Want Different Substitute
```
1. Leg Press marked Busy → Auto-substitutes to Smith Machine Squat
2. Row shows grey overlay with Substitute/Available now buttons
3. User doesn't like Smith Machine Squat
4. User clicks "Substitute"
5. Modal opens with full candidate pool
6. User selects Hack Squat
7. Row updates to Hack Squat (still busy-swapped state)
```

### Scenario 3: Undo Revert
```
1. Equipment marked busy → Auto-substitutes
2. User clicks "Available now" → Reverts to original
3. User realizes they wanted substitution
4. User clicks Undo
5. Row returns to busy-swapped state with original substitute
```

## Design Decisions

| Decision | Rationale |
|----------|-----------|
| Grey overlay (30% opacity) | Indicates disabled/temporary without full obscurity |
| Clock emoji (⏳) | Universal symbol for busy/waiting status |
| Indigo for Substitute (🔄) | Differentiates from action buttons, indicates choice |
| Green for Available now (✅) | Associated with resolution/completion |
| Centered icon overlay | Clear focus point, pointerEvents:none doesn't block touches |
| Reuse substitution modal | Maintains consistency with existing substitution flow |
| Store original in log | Enables proper revert without additional state |

## Edge Cases Handled

1. **Original Exercise Missing**: Alert shown, revert blocked
2. **Multiple Busy-Swapped Rows**: Each row independent, no cross-contamination
3. **Weight Input Preserved**: Survives state transitions
4. **Undo Stack**: Properly tracks revert actions
5. **Completed State**: Works with completed exercises
6. **No Equipment**: Handles bodyweight exercises in busy-swapped state

## Quality Assurance

### TypeScript Compilation
✅ Zero errors after implementation
✅ Full type safety maintained
✅ No implicit any types

### Backward Compatibility
✅ No breaking changes to existing interfaces
✅ New fields are optional
✅ Existing behavior unchanged for non-substituted exercises

### Test Coverage
Created `app/workout.test.tsx` with:
- 14 rendering tests
- 13 handler tests
- 6 state transition tests
- 4 integration tests
- 8 styling tests
- 3 user flow scenario tests
- **Total: 48 test cases**

## Performance Impact

- ✅ Minimal: Overlays use absolute positioning (no layout recalculation)
- ✅ Efficient: Conditional rendering only when needed
- ✅ Memory: Original data stored only in log (not duplicated)
- ✅ Modal: Reuses existing substitution modal

## Code Metrics

| Metric | Value |
|--------|-------|
| Lines Added | ~400 |
| New Functions | 2 (handleSubstituteFromBusy, handleAvailableNow) |
| New Styles | 3 (busySwappedCard, busySwappedOverlay, busyIconOverlay) |
| New Configurations | 2 entries in ACTIONS, 2 in ACTION_COLORS |
| Type Extensions | 1 (UndoAction), 2 fields (ExerciseLog), 2 types (ActionType) |
| Files Modified | 1 (app/workout.tsx) |
| Files Created | 2 (app/workout.test.tsx, this document) |

## Visual Hierarchy

```
Row Container (relative positioning)
├─ Grey Overlay (absolute, z-index: 1)
│  └ rgba(0, 0, 0, 0.3) coverage
├─ Clock Icon Overlay (absolute, z-index: 2, pointerEvents: none)
│  └ ⏳ centered at 48px font size
├─ Equipment Image (normal)
├─ Exercise Info (normal)
└─ Action Panel
   ├─ Substitute Button (🔄, indigo)
   └─ Available now Button (✅, green)
```

## Integration Notes

- ✅ Works with existing body-region filtering
- ✅ Works with attempt index cycling
- ✅ Works with undo stack system
- ✅ Works with weight tracking
- ✅ Works with equipment status tracking
- ✅ Works with completed state

## Future Enhancements

1. **Haptic Feedback**: Buzz on entering busy-swapped state
2. **Duration Display**: Show "Equipment busy for 5 min"
3. **Bulk Revert**: "Mark all available" button
4. **History**: Show which equipment caused substitution
5. **Animation**: Smooth transition to grey state
6. **Notifications**: Alert when equipment likely available
7. **Preferences**: User-configurable busy-swapped behavior

## Support & Debugging

### If overlays not showing:
- Check `isBusySwappedRow` condition: `slot.substitutedFrom && slot.substitutedReason === 'busy'`
- Verify style classes applied: `busySwappedCard`, `busySwappedOverlay`, `busyIconOverlay`

### If buttons not appearing:
- Check ActionButton component receives correct `type` prop
- Verify ACTION_COLORS has entries for 'substitute' and 'available_now'
- Check ACTIONS config has correct icons

### If revert not working:
- Verify originalExerciseId and originalEquipmentIds in log
- Check EXERCISE_CATALOG contains original exercise
- Look for error alerts indicating missing data

## References
- [Phase 2 Implementation Summary](./PHASE2_BUSY_SWAPPED_IMPLEMENTATION.md)
- [Substitution System Documentation](./SUBSTITUTION_FIX.md)
- [User Profile Context](./contexts/UserProfileContext.tsx)
- [Workout Generator](./lib/workout-generator.ts)
