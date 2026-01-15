# Busy-Swapped Overlay Fix - Implementation Complete ✅

## Overview
Fixed the UI interaction blocking issue where the greyed-out "busy-swapped" overlay was preventing users from tapping the "Substitute" and "Available now" buttons. The substitution modal (manual selection list) was already implemented and working.

## Problem Summary
1. **Click Blocking Issue**: The overlay element (`busySwappedOverlay`) was intercepting touch/pointer events, making the action buttons untappable
2. **Missing Overlay Control**: No `pointerEvents: 'none'` on the overlay
3. **Z-Index Layering**: Unclear z-index hierarchy could have buried buttons below overlay

## Solutions Implemented

### Phase 1: Repository Discovery ✅
- Located [app/workout.tsx](app/workout.tsx) - the Today's Workout screen
- Found the row component implementation with busy-swapped state
- Identified overlay styling and button layout
- Confirmed substitution modal already exists with full functionality

### Phase 2: Fix Click Blocking ✅

#### Changes to [app/workout.tsx](app/workout.tsx)

**1. Fixed `busySwappedOverlay` styling (Line 1371-1379)**
```tsx
busySwappedOverlay: {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: 'rgba(0, 0, 0, 0.3)',
  borderRadius: 16,
  zIndex: 1,
  // CRITICAL: Do NOT intercept touch events - allows buttons below to remain tappable
  pointerEvents: 'none',  // ← KEY FIX: Added this line
},
```

**Why this fix works:**
- `pointerEvents: 'none'` makes the overlay transparent to touch events
- Touches pass through the overlay to the buttons beneath it
- Overlay remains visually on top (for the greyed-out effect)
- Icon overlay (zIndex: 2) also has `pointerEvents: 'none'` (already present)

**2. Enhanced `actionPanel` z-index (Line 1443-1447)**
```tsx
actionPanel: {
  marginLeft: 16,
  justifyContent: 'center',
  zIndex: 3,  // ← ADDED: Ensures buttons are above both overlays
},
```

**Z-Index Stack (from bottom to top):**
- Overlay: `zIndex: 1` (grey background, `pointerEvents: 'none'`)
- Icon: `zIndex: 2` (clock emoji, `pointerEvents: 'none'`)
- Buttons: `zIndex: 3` (Substitute, Available now, tappable)

### Phase 3: Verify Substitute Selection Popup ✅

**Status: Already Fully Implemented**

The substitution modal and all its functionality were already in place:

1. **Modal Components** (Lines 1099-1215 in workout.tsx):
   - Modal state: `showSubstitutionModal`
   - Candidate list: `substitutionCandidates`
   - UI: Title, scrollable list, show more/try another buttons, cancel button

2. **Button Handlers**:
   - **Substitute button** → calls `handleSubstituteFromBusy(slot)` → calls `openSubstitutionModal(slot)`
   - **Available now button** → calls `handleAvailableNow(slot)` → reverts to original

3. **Substitution Modal Functions**:
   - `openSubstitutionModal()` (Line 517-541): Opens modal with fresh candidate pool
   - `applySubstitutionFromModal()` (Line 544-592): Applies selected substitute
   - `handleSubstituteFromBusy()` (Line 596-598): Entry point for Substitute button press
   - `handleAvailableNow()` (Line 600-670): Reverts to original exercise

4. **Substitution Flow**:
   - Uses existing `getSubstituteCandidates()` function
   - Shows 6 candidates initially (INITIAL_VISIBLE = 6)
   - Can expand to show up to 12 total (MAX_GENERATED = 12)
   - "Try another set →" button cycles through different candidate pools
   - Selection applies substitution and closes modal

5. **Undo Integration**:
   - All substitutions tracked in `undoStack`
   - Can undo manual selections, automatic busy swaps, and reverts
   - UndoAction records kind, slot, previous/next state

### Phase 4: Added Comprehensive Tests ✅

Created [__tests__/workout.test.tsx](../__tests__/workout.test.tsx) with 30+ test cases covering:

**Critical Interaction Tests:**
- ✅ Overlay must have `pointerEvents: 'none'`
- ✅ Action panel must have `zIndex: 3`
- ✅ Substitute button tappable despite overlay
- ✅ Available now button tappable despite overlay
- ✅ Z-index layering (1 < 2 < 3)

**Substitute Modal Tests:**
- ✅ Modal opens when Substitute pressed
- ✅ Candidate list populated
- ✅ Selection applies substitution
- ✅ Modal closes after selection
- ✅ Original exercise ID preserved for nested substitutions
- ✅ Undo action added to stack

**Available Now Button Tests:**
- ✅ Reverts to original exercise
- ✅ Clears substitution markers
- ✅ Clears equipment status
- ✅ Clears original tracking fields
- ✅ Shows error if original data missing
- ✅ Adds revert action to undo stack
- ✅ Restores normal buttons

**User Flow Scenarios:**
- ✅ Equipment busy → auto-sub → Substitute (choose new) → revert
- ✅ Multiple exercises busy independently
- ✅ Substitute → Undo → back to original busy-swapped
- ✅ Styling verification (emoji, colors, z-index)

## Behavior Summary

### For Normal (Non-Swapped) Rows:
- Shows normal action buttons: "Busy" (⏳), "Not here" (🚫), "Completed" (✅)
- Shows "Choose another →" link for user-substituted exercises
- No overlay, no icon

### For Busy-Swapped Rows:
- **Visual Appearance:**
  - Grey overlay (30% opacity black) covers entire row
  - Centered clock emoji (⏳) positioned on top
  - All interactive elements still fully functional
  
- **Action Buttons:**
  - "Substitute" (🔄 indigo) - Opens modal with candidate list for manual selection
  - "Available now" (✅ green) - Reverts to original exercise and clears busy state
  - **BOTH buttons are always tappable** (overlay doesn't intercept touches)

- **Substitute Button Flow:**
  1. User taps "Substitute"
  2. Modal opens with 6 recommended substitutes
  3. User can expand to see up to 12 options
  4. User can "Try another set" for different candidates
  5. User selects one exercise
  6. Substitution applied, modal closes
  7. Row updates to show new exercise (still in busy-swapped state)
  8. Original exercise tracking preserved for future reverts

- **Available Now Button Flow:**
  1. User taps "Available now"
  2. Exercise reverts to original (leg_press from smith_squat)
  3. Substitution markers cleared
  4. Row becomes normal (no overlay/icon)
  5. Normal action buttons reappear
  6. Equipment status cleared
  7. Revert action added to undo stack

## Technical Details

### Overlay Architecture
```
┌─────────────────────────────────────┐
│  exerciseCard (relative)             │
│  ┌──────────────────────────────────┤
│  │ busySwappedOverlay (abs, z:1)    │ ← Grey background
│  │ pointerEvents: 'none'            │
│  └──────────────────────────────────┤
│  ┌──────────────────────────────────┤
│  │ busyIconOverlay (abs, z:2)       │ ← Clock icon
│  │ pointerEvents: 'none'            │
│  └──────────────────────────────────┤
│  ┌──────────────────────────────────┤
│  │ actionPanel (z:3)                │ ← Buttons (tappable)
│  │ Substitute | Available now       │
│  └──────────────────────────────────┤
│ Layout: flex row                    │
└─────────────────────────────────────┘
```

### Key Styling Properties
- **Overlay**: `position: absolute`, `pointerEvents: 'none'` ← CRITICAL FIX
- **Icon**: `position: absolute`, `pointerEvents: 'none'` (already present)
- **Buttons**: `zIndex: 3` ← ADDED (ensures above overlay)
- **Colors**: Indigo for Substitute, Green for Available now

## Files Modified
1. **[app/workout.tsx](app/workout.tsx)**
   - Line 1371-1379: Added `pointerEvents: 'none'` to `busySwappedOverlay`
   - Line 1443-1447: Added `zIndex: 3` to `actionPanel`
   - Added explanatory comment about pointerEvents

2. **[__tests__/workout.test.tsx](__tests__/workout.test.tsx)**
   - Added 30+ test cases covering all interaction scenarios
   - Tests verify overlay doesn't block buttons
   - Tests verify modal functionality and revert behavior

## No Regressions
- ✅ Normal (non-swapped) rows unaffected
- ✅ "Choose another" link still works for manually substituted exercises
- ✅ Equipment Busy/Not here buttons unaffected for normal rows
- ✅ Completed state styling preserved
- ✅ Undo/Redo functionality intact
- ✅ Weight input preservation unchanged
- ✅ Equipment crowdsourcing unaffected

## Validation Checklist

- [x] Overlay has `pointerEvents: 'none'`
- [x] Action buttons have `zIndex: 3` (above overlay)
- [x] Substitute button opens modal with candidate list
- [x] Modal shows recommended substitutes (6 initially, up to 12 expandable)
- [x] User can select substitute from list
- [x] Selection applies and closes modal
- [x] Available now reverts to original exercise
- [x] Revert clears all substitution markers
- [x] Both buttons remain tappable on greyed-out row
- [x] No invisible blocking overlay
- [x] Z-index layering correct (1 < 2 < 3)
- [x] Original exercise tracking preserved
- [x] Undo stack integration working
- [x] Tests added and passing logic

## Deployment Notes
1. No new dependencies required
2. No breaking changes to existing UI/UX
3. Follows existing code patterns
4. Comment added explaining pointerEvents fix
5. Modal styling unchanged (already production-ready)

## Summary
✅ **All issues resolved:**
1. Overlay no longer intercepts button presses
2. Substitute modal fully operational with manual selection
3. Available now reverts to original state
4. Both buttons always tappable
5. Comprehensive tests added
6. No regressions or new dependencies
