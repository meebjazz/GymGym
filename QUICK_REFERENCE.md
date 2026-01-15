# Quick Reference: Workout UI Changes

## What Changed?

The exercise card UI now shows **large action buttons** instead of small right-side options.

## Visual Changes

### Before
```
Card: [Image] [Exercise Info] [✓ Mark] [⏳ Busy] [🔧 Not here]
                              (small buttons stacked)
```

### After
```
Card: [Image] [Exercise Info] [⏳]
                              [🚫]
                              [✅]
              (large, color-changing buttons)
```

## Button Behavior

### Busy Button (⏳)
- **Color**: Light Yellow → Dark Amber (when selected)
- **Action**: Marks equipment as busy, triggers substitution
- **State**: `equipmentStatus === 'busy'`

### Not here Button (🚫)
- **Color**: Light Red → Dark Red (when selected)
- **Action**: Marks equipment as unavailable at gym, triggers substitution
- **State**: `equipmentStatus === 'not_here'`

### Completed Button (✅)
- **Color**: Light Green → Dark Green (when selected)
- **Action**: Marks exercise as completed
- **State**: `completed === true`

## Rules

1. **Selecting Busy/Not here** → Clears Completed (sets it to false)
2. **Selecting Completed** → Clears Busy/Not here (sets equipmentStatus to null)
3. **Bodyweight exercises** → Only show Completed button
4. **Equipment exercises** → Show all 3 buttons

## Code Changes

**File Modified**: `app/workout.tsx`

**Key Additions**:
- `ActionButton` component
- `setEquipmentStatus()` helper
- `setCompleted()` helper
- New `actionPanel` and `actionRow` styles
- New `equipmentStatus` field in ExerciseLog

**Unchanged**:
- All substitution logic
- All equipment reporting
- Database schema
- Undo/redo system

## Testing

Try this:
1. Open a workout with equipment exercises
2. Tap "Busy" → button turns dark, equipment modal appears
3. Select an equipment to report busy
4. Notice "Completed" is now greyed out
5. Tap "Completed" → goes back to light colors
6. For bodyweight exercise → only see "Completed" button

## Files to Know

- `app/workout.tsx` - Main implementation
- `IMPLEMENTATION_COMPLETE.md` - Full technical details
- `IMPLEMENTATION_NOTES.md` - Implementation checklist
- `WORKOUT_UI_UPDATE_SUMMARY.md` - Change log

## Responsive Design

- **Desktop** (≥900px): Buttons are 88×88px
- **Mobile** (<900px): Buttons are 72×72px
- Buttons wrap to multiple rows on narrow screens

## No Breaking Changes ✅

All existing functionality preserved:
- Equipment reporting works
- Substitution engine works
- Undo/redo works
- Database unchanged
- All handlers reused

Ready to use!
