# Visual Architecture Diagram

## Component Hierarchy

```
WorkoutScreen
├── Header
├── ScrollView
│   └── workout.map((slot) => (
│       <View key={slot.slotId} style={styles.exerciseCard}>
│           ├── View (exerciseImage)
│           │   └── Image or Emoji
│           │
│           ├── View (exerciseInfo)
│           │   ├── Text (exerciseName)
│           │   ├── Text (equipment)
│           │   ├── TextInput (weight)
│           │   └── Text (prescription)
│           │
│           └── View (actionPanel) ← NEW
│               └── View (actionRow)
│                   ├── ActionButton (busy) ← NEW
│                   ├── ActionButton (not_here) ← NEW
│                   └── ActionButton (completed) ← NEW
│   ))
├── UndoBar
├── Modals
│   ├── EquipmentSelector
│   └── SubstitutionModal
└── BottomBar
```

## State Flow Diagram

```
ExerciseLogs State
├── Map<slotId, ExerciseLog>
│   └── ExerciseLog
│       ├── slotId: string
│       ├── exerciseId: string
│       ├── completed: boolean  ← Completed button state
│       ├── sets: number
│       ├── reps: number
│       ├── weight?: number
│       └── equipmentStatus?: 'busy' | 'not_here' | null  ← NEW
│           ├── null = Neither button selected
│           ├── 'busy' = Busy button selected (dark yellow)
│           └── 'not_here' = Not here button selected (dark red)

User Interactions
├── Tap Busy Button
│   ├── setEquipmentStatus(slotId, 'busy')
│   ├── Sets completed=false
│   ├── handleEquipmentIssue(slot, 'busy')
│   └── Open Substitution Modal
│
├── Tap Not here Button
│   ├── setEquipmentStatus(slotId, 'not_here')
│   ├── Sets completed=false
│   ├── handleEquipmentIssue(slot, 'not_at_gym')
│   └── Open Substitution Modal
│
└── Tap Completed Button
    ├── setCompleted(slotId, !isCompleted)
    ├── If completed=true:
    │   └── equipmentStatus = null (clear)
    └── Update UI with dark green
```

## Color State Machine

```
                    ┌─────────────────────────────────┐
                    │  Initial State                  │
                    │  All buttons: LIGHT color       │
                    │  completed=false                │
                    │  equipmentStatus=null           │
                    └──────────┬──────────────────────┘
                              /│\
                      ┌───────┘ │ └───────┐
                      │         │         │
                      ▼         ▼         ▼
        ┌──────────────────┐ ┌────────────────────┐ ┌──────────────┐
        │  Busy Selected   │ │ Not here Selected  │ │ Completed    │
        │ (Dark Yellow)    │ │  (Dark Red)        │ │ (Dark Green) │
        │ completed=false  │ │ completed=false    │ │ completed=   │
        │ status='busy'    │ │ status='not_here'  │ │   true       │
        └──────────┬───────┘ └────────┬───────────┘ └──────┬───────┘
                   │                  │                    │
              Tap Completed       Tap Completed        Tap Busy
              or Not here         or Not here         or Not here
                   │                  │                    │
                   └──────────────────┼────────────────────┘
                                      │
                                      ▼
                          ┌───────────────────────────┐
                          │  State Cleared            │
                          │ Back to Light Colors      │
                          │ equipmentStatus=null      │
                          │ completed=false/true      │
                          └───────────────────────────┘
```

## Component Rendering Flow

```
ActionButton Component
┌─────────────────────────────────────────────────────────┐
│                                                         │
│  Props: { type, selected, onPress }                    │
│  ↓                                                      │
│  ┌────────────────────────────────────────────────┐   │
│  │ Lookup ACTIONS[type]                           │   │
│  │ → { icon: '⏳', label: 'Busy' }               │   │
│  └────────────────┬───────────────────────────────┘   │
│                   ↓                                    │
│  ┌────────────────────────────────────────────────┐   │
│  │ Lookup ACTION_COLORS[type]                     │   │
│  │ → { lightBg, darkBg, lightText, darkText }    │   │
│  └────────────────┬───────────────────────────────┘   │
│                   ↓                                    │
│  ┌────────────────────────────────────────────────┐   │
│  │ Select Colors Based on selected Prop:         │   │
│  │ if (selected) {                                │   │
│  │   bg = darkBg                                  │   │
│  │   textColor = darkText                         │   │
│  │ } else {                                       │   │
│  │   bg = lightBg                                 │   │
│  │   textColor = lightText                        │   │
│  │ }                                              │   │
│  └────────────────┬───────────────────────────────┘   │
│                   ↓                                    │
│  ┌────────────────────────────────────────────────┐   │
│  │ Render:                                        │   │
│  │ <TouchableOpacity style={{ backgroundColor }} │   │
│  │   <Text style={{ color }}>icon</Text>         │   │
│  │   <Text style={{ color }}>label</Text>        │   │
│  │ </TouchableOpacity>                           │   │
│  └────────────────────────────────────────────────┘   │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

## Data Flow Diagram

```
User Taps Busy Button
         │
         ▼
onPress Handler
├─ setEquipmentStatus(slotId, 'busy')
│  └─ Updates State Map
│     └─ React Re-render
│        └─ ActionButton gets selected={true}
│           └─ Button turns dark yellow ✓
│
└─ handleEquipmentIssue(slot, 'busy')
   ├─ Single Equipment → Immediate action
   │  └─ performEquipmentAction()
   │     ├─ reportEquipmentBusy()
   │     ├─ pickBestSubstitute()
   │     ├─ Update workout slots
   │     └─ Push to undo stack
   │
   └─ Multi Equipment → Show selector
      └─ setShowEquipmentSelector(true)
         └─ User picks equipment
            └─ performEquipmentAction()
               └─ (same as above)
```

## Responsive Layout

```
Desktop (≥900px)
┌──────────────────────────────────────┐
│ [Image] [Exercise Info] [⏳] [🚫] [✅] │ ← No wrapping
└──────────────────────────────────────┘

Mobile (<900px) - Single Row
┌──────────────────────────┐
│ [Image] [Exercise Info]  │
│                 [⏳][🚫][✅] │ ← All in one row
└──────────────────────────┘

Mobile (<900px) - Wrapped (very narrow)
┌──────────────────────────┐
│ [Image] [Exercise Info]  │
│              [⏳][🚫]     │
│                    [✅]   │ ← Wrapped to 2 rows
└──────────────────────────┘
```

## Size Comparison

```
Old Implementation          New Implementation
┌──────────────────┐        ┌──────────────────┐
│ [Image] [Info]   │        │ [Image] [Info]   │
│  [✓] [⏳][🔧]    │        │         [⏳]     │
│ (small buttons)  │        │         [🚫]     │
│                  │        │         [✅]     │
│                  │        │ (large buttons)  │
└──────────────────┘        └──────────────────┘

Old Button Size: 30-40px
New Button Size: 72px (mobile), 88px (desktop)
```

## Integration Points

```
ActionButton
     │
     └─ onPress Handler
         │
         ├─ setEquipmentStatus() ← Local state
         │
         └─ handleEquipmentIssue() ← Existing handler
             ├─ reportEquipmentBusy() ← Existing function
             ├─ getSubstituteCandidates() ← Existing function
             ├─ pickBestSubstitute() ← Existing function
             └─ performEquipmentAction() ← Existing function
                 ├─ Update workout slots
                 ├─ Update exercise logs
                 └─ Push undo action
```

## Type Definitions

```
ActionType = 'busy' | 'not_here' | 'completed'

ACTIONS[ActionType] = {
  icon: string        // '⏳', '🚫', '✅'
  label: string       // 'Busy', 'Not here', 'Completed'
}

ACTION_COLORS[ActionType] = {
  lightBg: string     // Light color when not selected
  darkBg: string      // Dark color when selected
  lightText: string   // Text color when light background
  darkText: string    // Text color when dark background
}

ExerciseLog = {
  slotId: string
  exerciseId: string
  completed: boolean
  sets: number
  reps: number
  weight?: number
  equipmentStatus?: 'busy' | 'not_here' | null  ← NEW
}
```

---

This diagram shows the complete architecture, state management, component hierarchy, and data flow of the new workout exercise card UI implementation.
