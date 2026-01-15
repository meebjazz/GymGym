# Busy-Swapped UI Architecture Diagram

## Visual Layout of Fixed Component

```
┌──────────────────────────────────────────────────────────┐
│              EXERCISE CARD COMPONENT                     │
│                                                           │
│  ┌─────────────────────────────────────────────────────┐ │
│  │  busySwappedCard (position: relative)              │ │
│  │                                                     │ │
│  │  ┌────────────────────────────────────────────┐   │ │
│  │  │ busySwappedOverlay (absolute)              │   │ │
│  │  │ pointerEvents: 'none'                      │   │ │
│  │  │ zIndex: 1                                  │   │ │
│  │  │ → Grey background (30% opacity)            │   │ │
│  │  └────────────────────────────────────────────┘   │ │
│  │                                                     │ │
│  │  ┌────────────────────────────────────────────┐   │ │
│  │  │ busyIconOverlay (absolute)                 │   │ │
│  │  │ pointerEvents: 'none'                      │   │ │
│  │  │ zIndex: 2                                  │   │ │
│  │  │ → Centered: ⏳                              │   │ │
│  │  └────────────────────────────────────────────┘   │ │
│  │                                                     │ │
│  │  ┌────────────────────────────────────────────┐   │ │
│  │  │ actionPanel (relative)                     │   │ │
│  │  │ zIndex: 3  ← ADDED (ensures above overlay) │   │ │
│  │  │                                             │   │ │
│  │  │  ┌─────────────────────────────────────┐  │   │ │
│  │  │  │ actionRow (flex: row)               │  │   │ │
│  │  │  │                                     │  │   │ │
│  │  │  │  [🔄 Substitute] [✅ Available now] │  │   │ │
│  │  │  │  (ALWAYS TAPPABLE)                  │  │   │ │
│  │  │  └─────────────────────────────────────┘  │   │ │
│  │  └────────────────────────────────────────────┘   │ │
│  │                                                     │ │
│  │  Full flex-row layout:                            │ │
│  │  [Equipment Image] [Exercise Info] [Action Panel] │ │
│  │                                                     │ │
│  └─────────────────────────────────────────────────────┘ │
│                                                           │
└──────────────────────────────────────────────────────────┘
```

## Z-Index Stack (from back to front)

```
Z-Index Layers:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  3  ┌─────────────────────────────────────┐
     │  actionPanel (BUTTONS)              │
     │  ✓ Tappable                         │
     │  ✓ Receives touch events            │
     └─────────────────────────────────────┘
                     ▲
  2  ┌─────────────────────────────────────┐
     │  busyIconOverlay (ICON)             │
     │  ⏳ pointerEvents: 'none'            │
     │  → Visual only, passes touches      │
     └─────────────────────────────────────┘
                     ▲
  1  ┌─────────────────────────────────────┐
     │  busySwappedOverlay (GREY)          │
     │  pointerEvents: 'none' ← KEY FIX    │
     │  → Visual only, passes touches      │
     └─────────────────────────────────────┘
                     ▲
     ┌─────────────────────────────────────┐
     │  Background (exerciseCard)          │
     │  Images, text, etc.                 │
     └─────────────────────────────────────┘
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

## Interaction Flow

### User Taps Substitute Button

```
Touch Event on Substitute Button (🔄)
    ↓
[Is overlay? NO → pointerEvents: 'none']
    ↓
[Is icon? NO → pointerEvents: 'none']
    ↓
[Is button? YES ✓]
    ↓
handleSubstituteFromBusy(slot)
    ↓
openSubstitutionModal(slot)
    ↓
Modal Opens with Candidate List
┌──────────────────────────────────┐
│  Choose a substitute             │
│  ─────────────────────────────   │
│  ⭐ Smith Machine Squat (3×8)    │ ← Recommended
│  Hack Squat (3×10)               │
│  Leg Extension (4×10)            │
│  [Show more...]                  │
│  [Try another set →]             │
│  [Cancel]                        │
└──────────────────────────────────┘
    ↓
User Selects One Option
    ↓
applySubstitutionFromModal(candidate)
    ↓
- Row updates with new exercise
- Original exercise ID preserved
- Substitution added to undo stack
- Modal closes
    ↓
Row Still Shows Busy-Swapped State ✓
(Can tap Substitute again if desired)
```

### User Taps Available Now Button

```
Touch Event on Available Now Button (✅)
    ↓
[Is overlay? NO → pointerEvents: 'none']
    ↓
[Is icon? NO → pointerEvents: 'none']
    ↓
[Is button? YES ✓]
    ↓
handleAvailableNow(slot)
    ↓
Load Original Exercise from EXERCISE_CATALOG
    ↓
- Exercise: leg_press (original)
- Equipment: ['leg_press']
- Sets: 3, Reps: 10
    ↓
Revert Slot
- exerciseId = 'leg_press'
- substitutedFrom = undefined
- substitutedReason = undefined
- name = 'Leg Press'
    ↓
Clear Log
- originalExerciseId = undefined
- originalEquipmentIds = undefined
- equipmentStatus = null
    ↓
Add Revert to Undo Stack
    ↓
UI Update
- Remove overlay (grey)
- Remove icon (⏳)
- Show normal buttons (Busy, Not here, Completed)
- Normal row appearance ✓
```

## State Transitions

```
                    ┌─────────────────────────┐
                    │   NORMAL ROW STATE      │
                    │                         │
                    │ Buttons:                │
                    │ Busy, Not here, Done    │
                    │                         │
                    │ No overlay, no icon     │
                    └────────────┬────────────┘
                                 │
                          User taps "Busy"
                                 │
                                 ▼
                    ┌─────────────────────────┐
                    │  AUTO-SUBSTITUTED       │
                    │  (BUSY SWAP STATE)      │
                    │                         │
                    │ Buttons:                │
                    │ Substitute, Available   │
                    │                         │
                    │ Grey overlay + ⏳ icon  │
                    │ (Buttons still tappable)│
                    └────────────┬────────────┘
                                 │
              ┌──────────────────┼──────────────────┐
              │                  │                  │
         User taps          User taps          User taps
      "Substitute"      "Available now"      "Busy" again
              │                  │                  │
              ▼                  ▼                  ▼
         Modal Opens      Back to NORMAL      ┌──────────┐
         (See users       (overlay gone)      │ Another  │
          select)         Buttons change      │ Auto-sub │
              │                  │                  │
              ├──────────────────┴──────────────────┤
              │                                     │
              └─────────────────┬───────────────────┘
                                │
                           Undo Stack
              (Can undo any action, restore prior state)
```

## Touch Event Handling - BEFORE vs AFTER Fix

### BEFORE FIX ❌
```
USER TAP ON BUTTON
        ↓
[overlay receives event - has NO pointerEvents]
        ↓
[overlay consumes event, button never sees it]
        ↓
❌ BUTTON HANDLER NOT CALLED
❌ User sees no response
```

### AFTER FIX ✅
```
USER TAP ON BUTTON
        ↓
[overlay passes through - pointerEvents: 'none']
        ↓
[touch continues to button below]
        ↓
✅ BUTTON RECEIVES EVENT
✅ Handler called: handleSubstituteFromBusy()
✅ Modal opens
```

## Color & Styling Reference

### Button Colors (ACTION_COLORS)

#### Substitute Button (🔄)
- **Unselected**: Light indigo bg (#DDD6FE), Dark indigo text (#3730A3)
- **Selected**: Dark indigo bg (#6366F1), White text (#FFFFFF)

#### Available Now Button (✅)
- **Unselected**: Light green bg (#DCFCE7), Dark green text (#065F46)
- **Selected**: Dark green bg (#10B981), White text (#FFFFFF)

### Overlay Styling

| Element | Property | Value | Purpose |
|---------|----------|-------|---------|
| busySwappedOverlay | backgroundColor | rgba(0,0,0,0.3) | 30% dark overlay |
| busySwappedOverlay | pointerEvents | 'none' | **KEY FIX** - Lets touches pass |
| busySwappedOverlay | zIndex | 1 | Behind icon and buttons |
| busyIconOverlay | zIndex | 2 | Above grey, below buttons |
| busyIconOverlay | pointerEvents | 'none' | Icon doesn't block touches |
| actionPanel | zIndex | 3 | **ADDED** - Above all overlays |

## Component Hierarchy

```
WorkoutScreen
├── ScrollView
│   └── workout.map(slot => 
│       ├── View (exerciseCard)
│       │   ├── View (busySwappedOverlay) [if busy]
│       │   │   └── opacity: 0.3
│       │   │   └── pointerEvents: 'none' ← FIX
│       │   ├── View (busyIconOverlay) [if busy]
│       │   │   ├── Text "⏳"
│       │   │   └── pointerEvents: 'none'
│       │   ├── View (equipmentImage)
│       │   ├── View (exerciseInfo)
│       │   └── View (actionPanel) [zIndex: 3] ← FIX
│       │       ├── ActionButton "Substitute"
│       │       └── ActionButton "Available now" [or normal buttons]
│       │
│       {/* Modals for multi-equipment */}
│       ├── Modal (equipmentSelector) [if multi-equipment]
│       │
│       {/* Modal for substitution */}
│       └── Modal (substitutionModal) [if substitute pressed]
│           ├── Title: "Choose a substitute"
│           ├── ScrollView (candidate list)
│           │   └── TouchableOpacity per candidate
│           ├── "Show more/fewer" button
│           ├── "Try another set →" button
│           └── "Cancel" button
```

## Mobile vs Web Considerations

### React Native (Mobile)
- Uses `pointerEvents` prop directly on View components
- Z-index supported via StyleSheet
- Touch/press events handled by Pressable/TouchableOpacity
- Flexbox layout native

### React Native Web / Web
- CSS `pointer-events: none` equivalent to `pointerEvents: 'none'`
- Z-index via `zIndex` style property
- Works the same way on web
- No special handling needed

**Fix works on both mobile AND web** ✓

## Performance Notes
- No performance impact: `pointerEvents: 'none'` is zero-cost
- No rerenderings triggered: purely styling change
- Overlay still renders (for visual effect), just doesn't capture events
- Modal still lazy-loaded: only renders when needed

---

**Key Takeaway:** The overlay is now a **visual layer only** that doesn't interfere with interactions. Users can see it's greyed out (visual feedback) but still interact with buttons beneath it (functional feedback).
