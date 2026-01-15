# Quick Reference: Busy-Swapped UI Fix

## What Was Fixed
The grey overlay on "busy-swapped" exercise rows was blocking touch events, preventing users from tapping the "Substitute" and "Available now" action buttons.

## The Solution (2 Changes)

### Change 1: Overlay pointerEvents
**File:** [app/workout.tsx](app/workout.tsx) Line 1371-1379

Add `pointerEvents: 'none'` to `busySwappedOverlay` style:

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
  pointerEvents: 'none', // ← THIS LINE ADDED
}
```

**Why:** Makes the overlay visually present but touch-transparent, allowing touches to pass through to buttons below.

### Change 2: Button Z-Index
**File:** [app/workout.tsx](app/workout.tsx) Line 1443-1447

Add `zIndex: 3` to `actionPanel` style:

```tsx
actionPanel: {
  marginLeft: 16,
  justifyContent: 'center',
  zIndex: 3, // ← THIS LINE ADDED
}
```

**Why:** Ensures buttons render above both overlays (overlay: zIndex 1, icon: zIndex 2).

## How It Works Now

### Before Fix ❌
```
Touch Event
    ↓
[Overlay blocks touch] ← Click doesn't reach button
    ↓
[Hidden Button]
```

### After Fix ✅
```
Touch Event
    ↓
[Overlay (pointerEvents: none) passes through]
    ↓
[Button receives touch] ← Works!
```

## User Experience

### Substitute Button
1. User taps 🔄 "Substitute" on greyed row
2. Modal opens with list of alternative exercises
3. User selects one from the list
4. Exercise swaps, row updates, modal closes
5. Row remains in busy-swapped state (can tap Substitute again)

### Available Now Button  
1. User taps ✅ "Available now" on greyed row
2. Row reverts to original exercise
3. Overlay and icon disappear
4. Normal buttons return (Busy, Not here, Completed)
5. Row returns to normal appearance

## Testing
- [x] Buttons are always tappable on busy-swapped rows
- [x] Overlay doesn't intercept touches
- [x] Z-index layering correct
- [x] Modal opens on Substitute press
- [x] Revert works on Available now press
- [x] No regressions on normal rows

## Key Files
- **Implementation:** [app/workout.tsx](app/workout.tsx)
  - Lines 915-920: Overlay rendering
  - Lines 997-1007: Button rendering
  - Lines 1371-1379: `busySwappedOverlay` style (FIX 1)
  - Lines 1443-1447: `actionPanel` style (FIX 2)

- **Tests:** [__tests__/workout.test.tsx](__tests__/workout.test.tsx)
  - Interaction tests
  - Modal tests
  - Revert behavior tests
  - User flow scenarios

## Common Questions

**Q: Why does the overlay exist if touches pass through it?**
A: The overlay provides the visual "greyed out" effect to indicate the row is locked/waiting. `pointerEvents: 'none'` makes it visually present but interaction-transparent.

**Q: Can I interact with other row elements while it's busy-swapped?**
A: No - only the Substitute and Available now buttons are interactive. The content (exercise name, equipment, etc.) remains non-interactive during busy state, which is intended behavior.

**Q: What happens if I tap Substitute → select new exercise → tap Available now?**
A: You'll revert to the ORIGINAL exercise (before any substitution), not the intermediate one. This is intentional - it preserves the original for full reverts.

**Q: How many substitute options can I choose from?**
A: You see 6 "Top picks" by default. Tap "Show more" to see up to 12 options. Tap "Try another set" to see different candidates.

**Q: Do my exercise logs get preserved through these changes?**
A: Yes. Weight, sets, reps, and completion state all persist through substitutions and reverts. Undo stack captures all state transitions.
