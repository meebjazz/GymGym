import { useAuth } from '@/contexts/AuthContext';
import { useLocation } from '@/contexts/LocationContext';
import { useUserProfile } from '@/contexts/UserProfileContext';
import { useWorkout } from '@/contexts/WorkoutContext';
import { getEquipmentById } from '@/data/equipment-catalog';
import { EXERCISE_CATALOG } from '@/data/exercise-catalog';
import { getSubstituteCandidates, pickBestSubstitute, SubstituteCandidate } from '@/lib/substitution';
import { supabase } from '@/lib/supabase';
import {
    GeneratedExercise,
    generateWorkout,
    getWorkoutDayLabel,
} from '@/lib/workout-generator';
import { reportEquipmentBroken, reportEquipmentBusy } from '@/services/equipmentStatusService';
import { getGymEquipment, removeGymEquipment, removeEquipmentFromLocation } from '@/services/gymEquipmentService';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    Image,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Stable slot-based workout item with substitution tracking
interface WorkoutSlot extends GeneratedExercise {
  slotId: string;
  substitutedFrom?: string;
  substitutedReason?: 'busy' | 'not_at_gym';
}

// Exercise log tied to slot
interface ExerciseLog {
  slotId: string;
  exerciseId: string;
  completed: boolean;
  sets: number;
  reps: number;
  weight?: number;
  equipmentStatus?: 'busy' | 'not_here' | null;
  // Track original exercise/equipment for reverting busy-swapped state
  originalExerciseId?: string;
  originalEquipmentIds?: string[];
}

// Undo action captures full state
interface UndoAction {
  slotId: string;
  prevSlot: WorkoutSlot;
  prevLog: ExerciseLog;
  nextSlot: WorkoutSlot;
  nextLog: ExerciseLog;
  kind: 'busy' | 'not_at_gym' | 'revert';
  equipmentId: string;
  busyCountDelta?: 1;
  removedFromGym?: boolean;
}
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

// Reusable button component for labeled action buttons
function IssueButton({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.issueButton, disabled && styles.issueButtonDisabled]}
      onPress={onPress}
      disabled={disabled}
      accessible
      accessibilityLabel={`${label} (report equipment issue)`}
    >
      <Text style={styles.issueIcon}>{icon}</Text>
      <Text style={styles.issueLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

// Action button type
type ActionType = 'busy' | 'not_here' | 'completed' | 'substitute' | 'available_now';

// Action button configuration
const ACTIONS: Record<ActionType, { icon: string; label: string }> = {
  busy: { icon: '⏳', label: 'Busy' },
  not_here: { icon: '🚫', label: 'Not here' },
  completed: { icon: '✅', label: 'Completed' },
  substitute: { icon: '🔄', label: 'Substitute' },
  available_now: { icon: '✅', label: 'Available now' },
};

// Action button colors
const ACTION_COLORS: Record<ActionType, { lightBg: string; darkBg: string; lightText: string; darkText: string }> = {
  busy: {
    lightBg: '#FFF3CD',
    darkBg: '#F59E0B',
    lightText: '#664D03',
    darkText: '#FFFFFF',
  },
  not_here: {
    lightBg: '#FEE2E2',
    darkBg: '#DC2626',
    lightText: '#7F1D1D',
    darkText: '#FFFFFF',
  },
  completed: {
    lightBg: '#DCFCE7',
    darkBg: '#16A34A',
    lightText: '#14532D',
    darkText: '#FFFFFF',
  },
  substitute: {
    lightBg: '#DDD6FE',
    darkBg: '#6366F1',
    lightText: '#3730A3',
    darkText: '#FFFFFF',
  },
  available_now: {
    lightBg: '#DCFCE7',
    darkBg: '#10B981',
    lightText: '#065F46',
    darkText: '#FFFFFF',
  },
};

// Reusable action button component
function ActionButton({
  type,
  selected,
  onPress,
  isNarrow,
}: {
  type: ActionType;
  selected: boolean;
  onPress: () => void;
  isNarrow?: boolean;
}) {
  const action = ACTIONS[type];
  const colors = ACTION_COLORS[type];
  const bg = selected ? colors.darkBg : colors.lightBg;
  const textColor = selected ? colors.darkText : colors.lightText;

  return (
    <TouchableOpacity
      style={[
        isNarrow ? styles.actionButtonNarrow : styles.actionButton,
        { backgroundColor: bg },
      ]}
      onPress={onPress}
      accessible
      accessibilityLabel={action.label}
    >
      <Text style={[styles.actionIcon, { color: textColor }]}>{action.icon}</Text>
      <Text style={[styles.actionLabel, { color: textColor }]}>{action.label}</Text>
    </TouchableOpacity>
  );
}

export default function WorkoutScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  const isNarrow = screenWidth < 420;
  const { user } = useAuth();
  const { profile, isReturningAfterBreak, loading: profileLoading } = useUserProfile();
  const { currentLocation, getEquipmentAvailability } = useLocation();
  const { markWorkoutComplete, markRestDay, resetWorkout, workoutHistory, getScheduleType, getWorkoutDayNumber } = useWorkout();

  const [userEquipmentIds, setUserEquipmentIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [workout, setWorkout] = useState<WorkoutSlot[]>([]);
  const [exerciseLogs, setExerciseLogs] = useState<Map<string, ExerciseLog>>(new Map());
  
  // Busy equipment counts (allows same equipment to be marked busy from multiple swaps)
  const [busyEquipmentCounts, setBusyEquipmentCounts] = useState<Map<string, number>>(new Map());
  
  // Undo stack
  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);
  
  // Multi-equipment selector modal
  const [showEquipmentSelector, setShowEquipmentSelector] = useState(false);
  const [selectedSlotForEquipmentSelector, setSelectedSlotForEquipmentSelector] = useState<WorkoutSlot | null>(null);
  const [equipmentSelectorMode, setEquipmentSelectorMode] = useState<'busy' | 'not_at_gym'>('busy');

  // Substitution modal state
  const [showSubstitutionModal, setShowSubstitutionModal] = useState(false);
  const [substitutionCandidates, setSubstitutionCandidates] = useState<SubstituteCandidate[]>([]);
  const [selectedSlotForSub, setSelectedSlotForSub] = useState<WorkoutSlot | null>(null);
  const [subShowAll, setSubShowAll] = useState(false);
  const [subAttemptIndex, setSubAttemptIndex] = useState(0); // NEW: Track attemptIndex per modal session
  const INITIAL_VISIBLE = 6;
  const MAX_GENERATED = 12;

  // Day index calculation
  const dayIndex = useMemo(() => {
    if (!date) return 0;
    const scheduleType = getScheduleType(date);
    const scheduleToIndexMap: Record<string, number> = {
      'Push': 0,
      'Pull': 1,
      'Legs': 2,
      'Mixed': 3,
      'Push + Cardio': 4,
      'Pull + Cardio': 1,
      'Rest': 0,
    };
    return scheduleToIndexMap[scheduleType] ?? 0;
  }, [date, getScheduleType]);

  // Load user equipment for current location
  useEffect(() => {
    if (user && currentLocation) {
      loadUserEquipment();
    }
  }, [user, currentLocation]);

  // Generate workout when profile and equipment are ready
  useEffect(() => {
    if (profile?.goal && profile?.experience_level && userEquipmentIds.length > 0) {
      generateUserWorkout();
    } else if (profile && userEquipmentIds.length === 0) {
      // Profile loaded but no equipment - still stop loading
      setLoading(false);
    }
  }, [profile, userEquipmentIds, dayIndex]);

  const loadUserEquipment = async () => {
    if (!user || !currentLocation) {
      setLoading(false);
      return;
    }

    try {
      const equipmentIds = await getGymEquipment(user.id, currentLocation.id);
      setUserEquipmentIds(equipmentIds.length > 0 ? equipmentIds : []);
    } catch (error) {
      console.error('Error loading equipment:', error);
      setLoading(false);
    }
  };

  const generateUserWorkout = async () => {
    if (!profile?.goal || !profile?.experience_level) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const effectiveLevel = isReturningAfterBreak ? 'returning' : profile.experience_level;
    const generated = generateWorkout(dayIndex, profile.goal, effectiveLevel as any, userEquipmentIds, []);

    // Convert to slots with stable IDs
    const slots: WorkoutSlot[] = generated.map((exercise, index) => ({
      ...exercise,
      slotId: `slot-${Date.now()}-${index}`,
    }));

    setWorkout(slots);

    // Initialize logs
    const logs = new Map<string, ExerciseLog>();
    slots.forEach((slot) => {
      logs.set(slot.slotId, {
        slotId: slot.slotId,
        exerciseId: slot.exerciseId,
        completed: false,
        sets: slot.sets,
        reps: slot.reps,
        weight: undefined,
        equipmentStatus: null,
      });
    });
    setExerciseLogs(logs);
    setLoading(false);
  };

  const toggleExerciseComplete = (slotId: string) => {
    setExerciseLogs((prev) => {
      const newLogs = new Map(prev);
      const log = newLogs.get(slotId);
      if (log) {
        const newCompleted = !log.completed;
        newLogs.set(slotId, {
          ...log,
          completed: newCompleted,
          equipmentStatus: newCompleted ? null : log.equipmentStatus ?? null,
        });
      }
      return newLogs;
    });
  };

  const setEquipmentStatus = (slotId: string, status: 'busy' | 'not_here' | null) => {
    setExerciseLogs((prev) => {
      const newLogs = new Map(prev);
      const log = newLogs.get(slotId);
      if (log) {
        newLogs.set(slotId, {
          ...log,
          equipmentStatus: status,
          completed: false,
        });
      }
      return newLogs;
    });
  };

  const setCompleted = (slotId: string, completed: boolean) => {
    setExerciseLogs((prev) => {
      const newLogs = new Map(prev);
      const log = newLogs.get(slotId);
      if (log) {
        newLogs.set(slotId, {
          ...log,
          completed,
          equipmentStatus: completed ? null : log.equipmentStatus ?? null,
        });
      }
      return newLogs;
    });
  };

  const updateWeight = (slotId: string, weight: string) => {
    setExerciseLogs((prev) => {
      const newLogs = new Map(prev);
      const log = newLogs.get(slotId);
      if (log) {
        const weightNum = parseFloat(weight) || undefined;
        newLogs.set(slotId, { ...log, weight: weightNum });
      }
      return newLogs;
    });
  };

  // Handle equipment issue (Busy or Not at this gym)
  const handleEquipmentIssue = (slot: WorkoutSlot, mode: 'busy' | 'not_at_gym') => {
    if (slot.equipmentIds.length === 0) {
      Alert.alert('No Equipment', 'This exercise requires no equipment.');
      return;
    }

    if (slot.equipmentIds.length === 1) {
      // Single equipment: apply immediately
      performEquipmentAction(slot, slot.equipmentIds[0], mode);
    } else {
      // Multi-equipment: ask which one
      setSelectedSlotForEquipmentSelector(slot);
      setEquipmentSelectorMode(mode);
      setShowEquipmentSelector(true);
    }
  };

  // Perform the actual substitution/removal
  const performEquipmentAction = async (
    slot: WorkoutSlot,
    equipmentId: string,
    mode: 'busy' | 'not_at_gym'
  ) => {
    // Report to crowd-sourcing
    if (currentLocation) {
      if (mode === 'busy') {
        await reportEquipmentBusy(currentLocation.id, equipmentId);
      } else {
        await reportEquipmentBroken(currentLocation.id, equipmentId);
      }
    }

    // Update busy counts
    setBusyEquipmentCounts((prev) => {
      const newCounts = new Map(prev);
      newCounts.set(equipmentId, (newCounts.get(equipmentId) ?? 0) + 1);
      return newCounts;
    });

    // Build exclude set (all exerciseIds except this slot, plus check for duplicates)
    const excludeExerciseIds = new Set<string>();
    workout.forEach((s) => {
      if (s.slotId !== slot.slotId) {
        excludeExerciseIds.add(s.exerciseId);
      }
    });

    // Find best substitute
    const busySet = new Set<string>();
    if (mode === 'busy') {
      busySet.add(equipmentId);
    }

    const substitute = pickBestSubstitute({
      originalExercise: slot,
      userExperienceLevel: profile?.experience_level || 'beginner',
      availableGymEquipmentIds: new Set(userEquipmentIds),
      busyEquipmentCounts: mode === 'busy' ? busyEquipmentCounts : new Map(),
      excludeExerciseIds,
    });

    if (substitute) {
      // Perform substitution
      const oldLog = exerciseLogs.get(slot.slotId)!;
      const newSlot: WorkoutSlot = {
        ...substitute,
        slotId: slot.slotId, // keep same slot ID
        substitutedFrom: slot.exerciseId,
        substitutedReason: mode,
      };
      const newLog: ExerciseLog = {
        slotId: slot.slotId,
        exerciseId: substitute.exerciseId,
        completed: false,
        sets: substitute.sets,
        reps: substitute.reps,
        // Store original for revert capability
        originalExerciseId: slot.exerciseId,
        originalEquipmentIds: slot.equipmentIds,
      };

      // Update workout
      setWorkout((prev) =>
        prev.map((s) => (s.slotId === slot.slotId ? newSlot : s))
      );

      // Update logs
      setExerciseLogs((prev) => {
        const newLogs = new Map(prev);
        newLogs.set(slot.slotId, newLog);
        return newLogs;
      });

      // Push to undo stack
      setUndoStack((prev) => [
        ...prev,
        {
          slotId: slot.slotId,
          prevSlot: slot,
          prevLog: oldLog,
          nextSlot: newSlot,
          nextLog: newLog,
          kind: mode,
          equipmentId,
          busyCountDelta: mode === 'busy' ? 1 : undefined,
          removedFromGym: mode === 'not_at_gym',
        },
      ]);

      // If not_at_gym, remove equipment from this location for all users
      // This ensures future users selecting this gym won't see unavailable equipment
      if (mode === 'not_at_gym' && currentLocation) {
        removeEquipmentFromLocation(currentLocation.id, equipmentId);
        setUserEquipmentIds((prev) =>
          prev.filter((id) => id !== equipmentId)
        );
      }
    } else {
      Alert.alert('No Substitutes', 'No suitable alternatives available.');
    }

    setShowEquipmentSelector(false);
    setSelectedSlotForEquipmentSelector(null);
  };

  // Open substitution modal with full candidate pool
  const openSubstitutionModal = (slot: WorkoutSlot) => {
    // Build exclude set
    const excludeExerciseIds = new Set<string>();
    workout.forEach((s) => {
      if (s.slotId !== slot.slotId) {
        excludeExerciseIds.add(s.exerciseId);
      }
    });

    // Generate candidates (up to 12) with attemptIndex=0 (fresh start)
    const candidates = getSubstituteCandidates({
      originalExercise: slot,
      userExperienceLevel: profile?.experience_level || 'beginner',
      availableGymEquipmentIds: new Set(userEquipmentIds),
      busyEquipmentCounts,
      excludeExerciseIds,
      limit: MAX_GENERATED,
      attemptIndex: 0, // Always start with best candidates
    });

    setSubstitutionCandidates(candidates);
    setSelectedSlotForSub(slot);
    setSubShowAll(false); // Reset to collapsed
    setSubAttemptIndex(0); // Reset attemptIndex for new modal session
    setShowSubstitutionModal(true);
  };

  // Apply substitution from modal
  const applySubstitutionFromModal = (candidate: SubstituteCandidate) => {
    if (!selectedSlotForSub) return;

    const oldLog = exerciseLogs.get(selectedSlotForSub.slotId)!;
    const newSlot: WorkoutSlot = {
      ...candidate,
      slotId: selectedSlotForSub.slotId,
      substitutedFrom: selectedSlotForSub.exerciseId,
      substitutedReason: 'busy', // Manual choice tracked as 'busy' reason
    };
    const newLog: ExerciseLog = {
      slotId: selectedSlotForSub.slotId,
      exerciseId: candidate.exerciseId,
      completed: false,
      sets: candidate.sets,
      reps: candidate.reps,
    };

    // Update workout
    setWorkout((prev) =>
      prev.map((s) => (s.slotId === selectedSlotForSub.slotId ? newSlot : s))
    );

    // Update logs
    setExerciseLogs((prev) => {
      const newLogs = new Map(prev);
      newLogs.set(selectedSlotForSub.slotId, newLog);
      return newLogs;
    });

    // Push to undo stack
    setUndoStack((prev) => [
      ...prev,
      {
        slotId: selectedSlotForSub.slotId,
        prevSlot: selectedSlotForSub,
        prevLog: oldLog,
        nextSlot: newSlot,
        nextLog: newLog,
        kind: 'busy',
        equipmentId: '',
      },
    ]);

    // Close modal
    setShowSubstitutionModal(false);
    setSelectedSlotForSub(null);
    setSubShowAll(false);
  };

  // Handle "Substitute" button for busy-swapped rows
  const handleSubstituteFromBusy = (slot: WorkoutSlot) => {
    openSubstitutionModal(slot);
  };

  // Handle "Available now" button to revert busy-swapped state
  const handleAvailableNow = (slot: WorkoutSlot) => {
    const log = exerciseLogs.get(slot.slotId);
    if (!log || !log.originalExerciseId || !log.originalEquipmentIds) {
      Alert.alert('Error', 'Cannot revert: original exercise data not found.');
      return;
    }

    // Find the original exercise from the catalog using the original ID
    const originalExerciseData = EXERCISE_CATALOG.find((e) => e.id === log.originalExerciseId);
    if (!originalExerciseData) {
      Alert.alert('Error', 'Original exercise not found in catalog.');
      return;
    }

    const oldLog = log;
    
    // Reconstruct the original WorkoutSlot using the original exercise data and equipment
    const revertedSlot: WorkoutSlot = {
      exerciseId: originalExerciseData.id,
      name: originalExerciseData.name,
      equipmentIds: log.originalEquipmentIds,
      sets: originalExerciseData.defaultSets,
      reps: originalExerciseData.defaultReps,
      isTimed: originalExerciseData.isTimed,
      durationSeconds: originalExerciseData.isTimed ? 30 : undefined,
      movementPattern: originalExerciseData.movementPattern,
      slotId: slot.slotId,
      substitutedFrom: undefined, // Clear substitution marker
      substitutedReason: undefined,
    };
    
    const revertedLog: ExerciseLog = {
      slotId: slot.slotId,
      exerciseId: originalExerciseData.id,
      completed: false,
      sets: originalExerciseData.defaultSets,
      reps: originalExerciseData.defaultReps,
      // Clear the tracking fields
      originalExerciseId: undefined,
      originalEquipmentIds: undefined,
    };

    // Update workout
    setWorkout((prev) =>
      prev.map((s) => (s.slotId === slot.slotId ? revertedSlot : s))
    );

    // Update logs
    setExerciseLogs((prev) => {
      const newLogs = new Map(prev);
      newLogs.set(slot.slotId, revertedLog);
      return newLogs;
    });

    // Push to undo stack
    setUndoStack((prev) => [
      ...prev,
      {
        slotId: slot.slotId,
        prevSlot: slot,
        prevLog: oldLog,
        nextSlot: revertedSlot,
        nextLog: revertedLog,
        kind: 'revert',
        equipmentId: '',
      },
    ]);

    // Clear equipment status
    setEquipmentStatus(slot.slotId, null);
  };

  // Undo last action
  const handleUndo = () => {
    if (undoStack.length === 0) return;

    const action = undoStack[undoStack.length - 1];

    // Restore slot and log
    setWorkout((prev) =>
      prev.map((s) => (s.slotId === action.slotId ? action.prevSlot : s))
    );
    setExerciseLogs((prev) => {
      const newLogs = new Map(prev);
      newLogs.set(action.slotId, action.prevLog);
      return newLogs;
    });

    // Restore busy counts
    if (action.busyCountDelta && action.kind === 'busy') {
      setBusyEquipmentCounts((prev) => {
        const newCounts = new Map(prev);
        const current = newCounts.get(action.equipmentId) ?? 0;
        if (current > 1) {
          newCounts.set(action.equipmentId, current - 1);
        } else {
          newCounts.delete(action.equipmentId);
        }
        return newCounts;
      });
    }

    // Restore equipment to gym if needed
    if (action.removedFromGym && user && currentLocation) {
      // Re-add equipment
      const insertData = {
        user_id: user.id,
        location_id: currentLocation.id,
        equipment_id: action.equipmentId,
      };
      supabase.from('user_location_equipment').insert(insertData);
      setUserEquipmentIds((prev) => [...prev, action.equipmentId]);
    }

    // Pop from undo stack
    setUndoStack((prev) => prev.slice(0, -1));
  };


  const handleFinishWorkout = async () => {
    const completedCount = Array.from(exerciseLogs.values()).filter((l) => l.completed).length;
    const totalCount = workout.length;

    if (completedCount === 0) {
      router.push('/calendar' as any);
      return;
    }

    if (completedCount < totalCount) {
      const message = `You've completed ${completedCount}/${totalCount} exercises. Finish workout?`;
      if (Platform.OS === 'web') {
        if (!window.confirm(message)) return;
      } else {
        Alert.alert('Finish Workout?', message, [
          { text: 'Keep Going', style: 'cancel' },
          { text: 'Finish', onPress: () => saveAndExit() },
        ]);
        return;
      }
    }

    await saveAndExit();
  };

  const saveAndExit = async () => {
    if (user) {
      const logsToSave = Array.from(exerciseLogs.values())
        .filter((l) => l.completed && l.weight)
        .map((l) => ({
          user_id: user.id,
          exercise_id: l.exerciseId,
          sets: l.sets,
          reps: l.reps,
          weight: l.weight,
          logged_at: new Date().toISOString(),
        }));

      if (logsToSave.length > 0) {
        await supabase.from('exercise_logs').insert(logsToSave);
      }
    }

    if (date) {
      const scheduleType = getScheduleType(date);
      await markWorkoutComplete(date, scheduleType);
    }

    router.push('/calendar' as any);
  };

  const handleRestDay = async () => {
    if (!date) return;
    await markRestDay(date);
    router.push('/calendar' as any);
  };

  const handleResetDay = async () => {
    if (!date) return;
    const message = 'Reset this day? This will clear your workout completion.';
    if (Platform.OS === 'web') {
      if (!window.confirm(message)) return;
    } else {
      Alert.alert('Reset Day?', message, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await resetWorkout(date);
            router.push('/calendar' as any);
          },
        },
      ]);
      return;
    }
    await resetWorkout(date);
    router.push('/calendar' as any);
  };

  if (workout.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyEmoji}>🏋️</Text>
        <Text style={styles.emptyTitle}>No exercises available</Text>
        <Text style={styles.emptyText}>
          Make sure you have equipment selected in your profile.
        </Text>
        <TouchableOpacity
          style={styles.emptyButton}
          onPress={() => router.push('/equipment-select')}
        >
          <Text style={styles.emptyButtonText}>Select Equipment</Text>
        </TouchableOpacity>
      </View>
    );
  }


  const getEquipmentNames = (equipmentIds: string[]): string => {
    if (equipmentIds.length === 0) return 'Bodyweight';
    return equipmentIds
      .map((id) => getEquipmentById(id)?.name || id)
      .join(', ');
  };

  const workoutLabel = profile?.goal
    ? getWorkoutDayLabel(dayIndex, profile.goal)
    : "Today's Workout";

  if (loading || profileLoading || !profile) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading workout...</Text>
      </View>
    );
  }

  if (workout.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyEmoji}>🏋️</Text>
        <Text style={styles.emptyTitle}>No exercises available</Text>
        <Text style={styles.emptyText}>
          Make sure you have equipment selected in your profile.
        </Text>
        <TouchableOpacity
          style={styles.emptyButton}
          onPress={() => router.push('/equipment-select')}
        >
          <Text style={styles.emptyButtonText}>Select Equipment</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const completedCount = Array.from(exerciseLogs.values()).filter((l) => l.completed).length;
  const dayEntry = date ? workoutHistory.get(date) : null;
  const isDayCompleted = dayEntry?.type === 'workout' || dayEntry?.type === 'rest';

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.dayLabel}>{workoutLabel}</Text>
        <Text style={styles.progressText}>
          {completedCount}/{workout.length} completed
        </Text>
        {currentLocation && (
          <View style={styles.locationBanner}>
            <Text style={styles.locationText}>📍 {currentLocation.name}</Text>
          </View>
        )}
        {busyEquipmentCounts.size > 0 && (
          <View style={styles.busyBanner}>
            <Text style={styles.busyText}>
              ⚠️ Equipment status: {Array.from(busyEquipmentCounts.values()).reduce((a, b) => a + b, 0)} reports
            </Text>
          </View>
        )}
        {undoStack.length > 0 && (
          <View style={styles.undoCountBanner}>
            <Text style={styles.undoCountText}>
              ↶ {undoStack.length} substitution{undoStack.length > 1 ? 's' : ''} made
            </Text>
          </View>
        )}
        {isReturningAfterBreak && (
          <View style={styles.returningBanner}>
            <Text style={styles.returningText}>
              🔄 Welcome back! We've reduced your volume for this session.
            </Text>
          </View>
        )}
      </View>

      {/* Exercise List */}
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {workout.map((slot) => {
          const log = exerciseLogs.get(slot.slotId);
          const isCompleted = log?.completed || false;
          const isBusySwappedRow = slot.substitutedFrom && slot.substitutedReason === 'busy';

          return (
            <View
              key={slot.slotId}
              style={[
                isNarrow ? styles.exerciseCardNarrow : styles.exerciseCard,
                isCompleted && styles.exerciseCardCompleted,
              ]}
            >
              {isNarrow ? (
                // NARROW LAYOUT (phone): Stack header and actions vertically
                <>
                  {/* Header Row: Image + Details */}
                  <View style={styles.headerRowNarrow}>
                    {/* Equipment Image */}
                    <View style={[styles.exerciseImage, isCompleted && styles.exerciseImageCompleted]}>
                      {slot.equipmentIds.length === 0 ? (
                        <Text style={styles.noEquipmentText}>No{"\n"}Equipment{"\n"}Needed</Text>
                      ) : slot.equipmentIds.length === 1 ? (
                        EQUIPMENT_IMAGES[slot.equipmentIds[0]] ? (
                          <Image
                            source={EQUIPMENT_IMAGES[slot.equipmentIds[0]]}
                            style={styles.equipmentImageSingle}
                            resizeMode="cover"
                          />
                        ) : (
                          <Text style={styles.exerciseImageEmoji}>💪</Text>
                        )
                      ) : (
                        <View style={styles.multiEquipmentContainer}>
                          {slot.equipmentIds.slice(0, 2).map((eqId, idx) => (
                            EQUIPMENT_IMAGES[eqId] ? (
                              <Image
                                key={idx}
                                source={EQUIPMENT_IMAGES[eqId]}
                                style={styles.equipmentImageMulti}
                                resizeMode="cover"
                              />
                            ) : null
                          ))}
                        </View>
                      )}
                    </View>

                    {/* Details Column */}
                    <View style={styles.detailsColumnNarrow}>
                      <Text style={[styles.exerciseName, isCompleted && styles.exerciseNameCompleted]} numberOfLines={1} ellipsizeMode="tail">
                        {slot.name}
                        {slot.substitutedFrom && <Text style={styles.substitutedBadge}> (swapped)</Text>}
                      </Text>
                      {slot.substitutedFrom && (
                        <TouchableOpacity onPress={() => openSubstitutionModal(slot)}>
                          <Text style={styles.chooseAnotherLink} numberOfLines={1} ellipsizeMode="tail">
                            {slot.substitutedReason === 'busy' ? 'See substitute list →' : 'Choose another →'}
                          </Text>
                        </TouchableOpacity>
                      )}
                      <Text style={styles.exerciseEquipment} numberOfLines={1} ellipsizeMode="tail">{getEquipmentNames(slot.equipmentIds)}</Text>
                    </View>
                  </View>

                  {/* Meta Row: Sets, Reps, Weight */}
                  <View style={styles.metaRowNarrow}>
                    {!slot.isTimed && (
                      <TextInput
                        style={styles.weightInput}
                        placeholder="lbs"
                        placeholderTextColor="#999"
                        keyboardType="numeric"
                        value={log?.weight?.toString() || ''}
                        onChangeText={(text) => updateWeight(slot.slotId, text)}
                      />
                    )}
                    {slot.isTimed ? (
                      <Text style={styles.prescription}>
                        {slot.sets} × {slot.durationSeconds}s
                      </Text>
                    ) : (
                      <Text style={styles.prescription}>
                        {slot.sets} × {slot.reps} reps
                      </Text>
                    )}
                    <View style={styles.movementBadge}>
                      <Text style={styles.movementBadgeText}>{slot.movementPattern.replace(/_/g, ' ')}</Text>
                    </View>
                  </View>

                  {/* Actions Row: Below header on narrow screens */}
                  <View style={styles.actionsRowNarrow}>
                    {slot.equipmentIds.length > 0 ? (
                      <>
                        <ActionButton
                          type="busy"
                          selected={log?.equipmentStatus === 'busy'}
                          onPress={() => {
                            setEquipmentStatus(slot.slotId, 'busy');
                            handleEquipmentIssue(slot, 'busy');
                          }}
                          isNarrow={true}
                        />
                        <ActionButton
                          type="not_here"
                          selected={log?.equipmentStatus === 'not_here'}
                          onPress={() => {
                            setEquipmentStatus(slot.slotId, 'not_here');
                            handleEquipmentIssue(slot, 'not_at_gym');
                          }}
                          isNarrow={true}
                        />
                        <ActionButton
                          type="completed"
                          selected={isCompleted}
                          onPress={() => setCompleted(slot.slotId, !isCompleted)}
                          isNarrow={true}
                        />
                      </>
                    ) : (
                      <ActionButton
                        type="completed"
                        selected={isCompleted}
                        onPress={() => setCompleted(slot.slotId, !isCompleted)}
                        isNarrow={true}
                      />
                    )}
                  </View>
                </>
              ) : (
                // WIDE LAYOUT (tablet/web): Original side-by-side
                <>
                  {/* Equipment Image */}
                  <View style={[styles.exerciseImage, isCompleted && styles.exerciseImageCompleted]}>
                    {slot.equipmentIds.length === 0 ? (
                      <Text style={styles.noEquipmentText}>No{"\n"}Equipment{"\n"}Needed</Text>
                    ) : slot.equipmentIds.length === 1 ? (
                      EQUIPMENT_IMAGES[slot.equipmentIds[0]] ? (
                        <Image
                          source={EQUIPMENT_IMAGES[slot.equipmentIds[0]]}
                          style={styles.equipmentImageSingle}
                          resizeMode="cover"
                        />
                      ) : (
                        <Text style={styles.exerciseImageEmoji}>💪</Text>
                      )
                    ) : (
                      <View style={styles.multiEquipmentContainer}>
                        {slot.equipmentIds.slice(0, 2).map((eqId, idx) => (
                          EQUIPMENT_IMAGES[eqId] ? (
                            <Image
                              key={idx}
                              source={EQUIPMENT_IMAGES[eqId]}
                              style={styles.equipmentImageMulti}
                              resizeMode="cover"
                            />
                          ) : null
                        ))}
                      </View>
                    )}
                  </View>

                  {/* Exercise Info */}
                  <View style={styles.exerciseInfo}>
                    <Text style={[styles.exerciseName, isCompleted && styles.exerciseNameCompleted]} numberOfLines={1} ellipsizeMode="tail">
                      {slot.name}
                      {slot.substitutedFrom && <Text style={styles.substitutedBadge}> (swapped)</Text>}
                    </Text>
                    {slot.substitutedFrom && (
                      <TouchableOpacity onPress={() => openSubstitutionModal(slot)}>
                        <Text style={styles.chooseAnotherLink}>
                          {slot.substitutedReason === 'busy' ? 'See substitute list →' : 'Choose another →'}
                        </Text>
                      </TouchableOpacity>
                    )}
                    <Text style={styles.exerciseEquipment}>{getEquipmentNames(slot.equipmentIds)}</Text>
                    <View style={styles.prescriptionRow}>
                      {!slot.isTimed && (
                        <TextInput
                          style={styles.weightInput}
                          placeholder="lbs"
                          placeholderTextColor="#999"
                          keyboardType="numeric"
                          value={log?.weight?.toString() || ''}
                          onChangeText={(text) => updateWeight(slot.slotId, text)}
                        />
                      )}
                      {slot.isTimed ? (
                        <Text style={styles.prescription}>
                          {slot.sets} × {slot.durationSeconds}s
                        </Text>
                      ) : (
                        <Text style={styles.prescription}>
                          {slot.sets} × {slot.reps} reps
                        </Text>
                      )}
                      <View style={styles.movementBadge}>
                        <Text style={styles.movementBadgeText}>{slot.movementPattern.replace(/_/g, ' ')}</Text>
                      </View>
                    </View>
                  </View>

                  {/* Action Buttons: Side-by-side on wide screens */}
                  <View style={styles.actionPanel}>
                    {slot.equipmentIds.length > 0 ? (
                      <View style={styles.actionRow}>
                        <ActionButton
                          type="busy"
                          selected={log?.equipmentStatus === 'busy'}
                          onPress={() => {
                            setEquipmentStatus(slot.slotId, 'busy');
                            handleEquipmentIssue(slot, 'busy');
                          }}
                        />
                        <ActionButton
                          type="not_here"
                          selected={log?.equipmentStatus === 'not_here'}
                          onPress={() => {
                            setEquipmentStatus(slot.slotId, 'not_here');
                            handleEquipmentIssue(slot, 'not_at_gym');
                          }}
                        />
                        <ActionButton
                          type="completed"
                          selected={isCompleted}
                          onPress={() => setCompleted(slot.slotId, !isCompleted)}
                        />
                      </View>
                    ) : (
                      <View style={styles.actionRow}>
                        <ActionButton
                          type="completed"
                          selected={isCompleted}
                          onPress={() => setCompleted(slot.slotId, !isCompleted)}
                        />
                      </View>
                    )}
                  </View>
                </>
              )}
            </View>
          );
        })}
      </ScrollView>

      {/* Undo Bar */}
      {undoStack.length > 0 && (
        <View style={styles.undoBar}>
          <Text style={styles.undoText}>
            {undoStack.length} substitution{undoStack.length > 1 ? 's' : ''} made
          </Text>
          <TouchableOpacity style={styles.undoButton} onPress={handleUndo}>
            <Text style={styles.undoButtonText}>↶ Undo</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Equipment Selector Modal (for multi-equipment exercises) */}
      {selectedSlotForEquipmentSelector && (
        <Modal visible={showEquipmentSelector} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Which equipment is the issue?</Text>
              <ScrollView style={styles.equipmentSelectorList}>
                {selectedSlotForEquipmentSelector.equipmentIds.map((equipmentId) => (
                  <TouchableOpacity
                    key={equipmentId}
                    style={styles.equipmentSelectorItem}
                    onPress={() =>
                      performEquipmentAction(selectedSlotForEquipmentSelector, equipmentId, equipmentSelectorMode)
                    }
                  >
                    <Text style={styles.equipmentSelectorItemText}>
                      {getEquipmentById(equipmentId)?.name || equipmentId}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => {
                  setShowEquipmentSelector(false);
                  setSelectedSlotForEquipmentSelector(null);
                }}
              >
                <Text style={styles.modalCloseButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Substitution Modal (Show more/fewer) */}
      {selectedSlotForSub && (
        <Modal visible={showSubstitutionModal} transparent animationType="fade">
          <View style={styles.subModalOverlay}>
            <View style={styles.subModalContent}>
              {/* Title and Subtitle */}
              <View style={styles.subModalHeader}>
                <Text style={styles.subModalTitle}>Choose a substitute</Text>
                <Text style={styles.subModalSubtitle}>
                  {subShowAll ? 'All options' : 'Top picks'}
                </Text>
              </View>

              {/* Candidates List */}
              <ScrollView style={styles.subModalList}>
                {(subShowAll
                  ? substitutionCandidates
                  : substitutionCandidates.slice(0, INITIAL_VISIBLE)
                ).map((candidate, idx) => (
                  <TouchableOpacity
                    key={candidate.exerciseId}
                    style={styles.subCandidateRow}
                    onPress={() => applySubstitutionFromModal(candidate)}
                    activeOpacity={0.7}
                  >
                    {/* Recommended badge on first item */}
                    {idx === 0 && (
                      <View style={styles.recommendedBadge}>
                        <Text style={styles.recommendedBadgeText}>⭐</Text>
                      </View>
                    )}

                    {/* Candidate Info */}
                    <View style={styles.subCandidateInfo}>
                      <Text style={styles.subCandidateName} numberOfLines={1}>
                        {candidate.name}
                      </Text>
                      <Text style={styles.subCandidateReason} numberOfLines={1}>
                        {candidate.reason} • {candidate.sets}×{candidate.reps || 'sec'}
                      </Text>
                      <Text style={styles.subCandidateEquipment} numberOfLines={1}>
                        {getEquipmentNames(candidate.equipmentIds) || 'No equipment'}
                      </Text>
                    </View>

                    {/* Chevron */}
                    <Text style={styles.subCandidateChevron}>›</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Show More / Show Fewer Button */}
              {substitutionCandidates.length > INITIAL_VISIBLE && (
                <TouchableOpacity
                  style={styles.subShowMoreButton}
                  onPress={() => setSubShowAll(!subShowAll)}
                >
                  <Text style={styles.subShowMoreButtonText}>
                    {subShowAll
                      ? 'Show fewer'
                      : `Show more (${substitutionCandidates.length - INITIAL_VISIBLE})`}
                  </Text>
                </TouchableOpacity>
              )}

              {/* Try Another Button - New: Cycles to next alternative set */}
              <TouchableOpacity
                style={styles.subShowMoreButton}
                onPress={() => {
                  if (!selectedSlotForSub) return;
                  const nextAttempt = subAttemptIndex + 1;
                  setSubAttemptIndex(nextAttempt);

                  // Build exclude set
                  const excludeExerciseIds = new Set<string>();
                  workout.forEach((s) => {
                    if (s.slotId !== selectedSlotForSub.slotId) {
                      excludeExerciseIds.add(s.exerciseId);
                    }
                  });

                  // Regenerate with new attemptIndex
                  const candidates = getSubstituteCandidates({
                    originalExercise: selectedSlotForSub,
                    userExperienceLevel: profile?.experience_level || 'beginner',
                    availableGymEquipmentIds: new Set(userEquipmentIds),
                    busyEquipmentCounts,
                    excludeExerciseIds,
                    limit: MAX_GENERATED,
                    attemptIndex: nextAttempt,
                  });

                  setSubstitutionCandidates(candidates);
                  setSubShowAll(false); // Reset to collapsed view
                }}
              >
                <Text style={styles.subShowMoreButtonText}>
                  Try another set →
                </Text>
              </TouchableOpacity>

              {/* Bottom Actions */}
              <View style={styles.subModalActions}>
                <TouchableOpacity
                  style={styles.subCancelButton}
                  onPress={() => {
                    setShowSubstitutionModal(false);
                    setSelectedSlotForSub(null);
                    setSubShowAll(false);
                    setSubAttemptIndex(0); // Reset attemptIndex when closing modal
                  }}
                >
                  <Text style={styles.subCancelButtonText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* Bottom Bar */}
      <View style={styles.bottomBar}>
        {isDayCompleted ? (
          <TouchableOpacity style={styles.resetButton} onPress={handleResetDay}>
            <Text style={styles.resetButtonText}>Reset Day</Text>
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity style={styles.restButton} onPress={handleRestDay}>
              <Text style={styles.restButtonText}>Rest</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.finishButton} onPress={handleFinishWorkout}>
              <Text style={styles.finishButtonText}>
                {completedCount === workout.length ? 'Complete 🎉' : 'Finish'}
              </Text>
            </TouchableOpacity>
          </>
        )}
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 24,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 15,
    color: '#666666',
    textAlign: 'center',
    marginBottom: 24,
  },
  emptyButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
    backgroundColor: '#FFFFFF',
  },
  dayLabel: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  progressText: {
    fontSize: 15,
    color: '#666666',
  },
  locationBanner: {
    marginTop: 12,
    backgroundColor: '#E3F2FD',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#90CAF9',
  },
  locationText: {
    fontSize: 12,
    color: '#1565C0',
    fontWeight: '500',
  },
  busyBanner: {
    marginTop: 8,
    backgroundColor: '#FFF3CD',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FFE69C',
  },
  busyText: {
    fontSize: 12,
    color: '#856404',
    fontWeight: '500',
  },
  returningBanner: {
    marginTop: 12,
    backgroundColor: '#FFF3E0',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FFE0B2',
  },
  returningText: {
    fontSize: 13,
    color: '#E65100',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  exerciseCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 12,
  },
  exerciseCardNarrow: {
    flexDirection: 'column',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 8,
  },
  exerciseCardCompleted: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
  },
  // Narrow layout styles (phone)
  headerRowNarrow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  detailsColumnNarrow: {
    flex: 1,
    minWidth: 0,
  },
  metaRowNarrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  actionsRowNarrow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  busySwappedCard: {
    position: 'relative',
    overflow: 'hidden',
  },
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
    pointerEvents: 'none',
  },
  busyIconOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
    pointerEvents: 'none',
  },
  busyIconText: {
    fontSize: 48,
  },
  exerciseImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  exerciseImageCompleted: {
    backgroundColor: '#4CAF50',
  },
  exerciseImageEmoji: {
    fontSize: 40,
  },
  equipmentImageSingle: {
    width: 80,
    height: 80,
    borderRadius: 12,
  },
  multiEquipmentContainer: {
    flexDirection: 'row',
    width: 80,
    height: 80,
    gap: 2,
  },
  equipmentImageMulti: {
    flex: 1,
    height: 80,
    borderRadius: 8,
  },
  noEquipmentText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#666666',
    textAlign: 'center',
    lineHeight: 14,
  },
  exerciseInfo: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'flex-start',
  },
  exerciseMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionPanel: {
    justifyContent: 'center',
    zIndex: 3,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'flex-end',
  },
  actionButton: {
    width: SCREEN_WIDTH >= 900 ? 88 : 72,
    height: SCREEN_WIDTH >= 900 ? 88 : 72,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  actionButtonNarrow: {
    flex: 1,
    height: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  actionIcon: {
    fontSize: 22,
    marginBottom: 6,
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 4,
    flexShrink: 1,
  },
  exerciseNameCompleted: {
    color: '#2E7D32',
  },
  substitutedBadge: {
    fontSize: 11,
    color: '#FF9800',
    fontWeight: '600',
  },
  chooseAnotherLink: {
    fontSize: 11,
    color: '#007AFF',
    fontWeight: '500',
    marginBottom: 6,
  },
  exerciseEquipment: {
    fontSize: 13,
    color: '#666666',
    marginBottom: 6,
    flexShrink: 1,
  },
  prescriptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  prescription: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
    flexShrink: 1,
  },
  movementBadge: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  movementBadgeText: {
    fontSize: 11,
    color: '#1976D2',
    textTransform: 'capitalize',
  },
  weightInput: {
    width: 60,
    height: 32,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    textAlign: 'center',
    fontSize: 10,
    color: '#1A1A1A',
    fontWeight: '500',
  },
  actionButtonsContainer: {
    flexDirection: 'column',
    gap: 6,
    alignItems: 'flex-end',
  },
  completeButton: {
    width: 50,
    height: 50,
    backgroundColor: '#E0E0E0',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  completeButtonDone: {
    backgroundColor: '#4CAF50',
  },
  completeButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#666666',
  },
  completeButtonTextDone: {
    color: '#FFFFFF',
  },
  equipmentIssueButtonsContainer: {
    flexDirection: 'column',
    gap: 4,
  },
  issueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 8,
    backgroundColor: '#FFF3CD',
    borderRadius: 8,
    minWidth: 80,
    justifyContent: 'center',
  },
  issueButtonDisabled: {
    opacity: 0.5,
  },
  issueIcon: {
    fontSize: 14,
  },
  issueLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#856404',
  },
  undoCountBanner: {
    marginTop: 8,
    backgroundColor: '#E8F5E9',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  undoCountText: {
    fontSize: 12,
    color: '#2E7D32',
    fontWeight: '500',
  },
  undoBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#E8F5E9',
    borderTopWidth: 1,
    borderTopColor: '#4CAF50',
  },
  undoText: {
    fontSize: 14,
    color: '#2E7D32',
    fontWeight: '500',
  },
  undoButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#4CAF50',
    borderRadius: 6,
  },
  undoButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  bottomBar: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    backgroundColor: '#FFFFFF',
    gap: 12,
  },
  restButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#4CAF50',
    alignItems: 'center',
  },
  restButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  resetButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#dc3545',
    alignItems: 'center',
  },
  resetButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  finishButton: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#007AFF',
    alignItems: 'center',
  },
  finishButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 16,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  equipmentSelectorList: {
    maxHeight: 250,
    marginBottom: 16,
  },
  equipmentSelectorItem: {
    padding: 14,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    marginBottom: 8,
  },
  equipmentSelectorItemText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1A1A1A',
  },
  modalCloseButton: {
    paddingVertical: 12,
    backgroundColor: '#E0E0E0',
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCloseButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666666',
  },

  // Substitution Modal Styles
  subModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  subModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    width: '90%',
    maxWidth: 420,
    maxHeight: '80%',
  },
  subModalHeader: {
    marginBottom: 16,
  },
  subModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  subModalSubtitle: {
    fontSize: 14,
    color: '#666666',
    fontWeight: '500',
  },
  subModalList: {
    maxHeight: 350,
    marginBottom: 12,
  },
  subCandidateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    gap: 12,
  },
  recommendedBadge: {
    backgroundColor: '#E8F5E9',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recommendedBadgeText: {
    fontSize: 16,
  },
  subCandidateInfo: {
    flex: 1,
  },
  subCandidateName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 2,
  },
  subCandidateReason: {
    fontSize: 12,
    color: '#666666',
    marginBottom: 2,
  },
  subCandidateEquipment: {
    fontSize: 11,
    color: '#999999',
  },
  subCandidateChevron: {
    fontSize: 24,
    color: '#007AFF',
    fontWeight: '300',
  },
  subShowMoreButton: {
    paddingVertical: 12,
    marginBottom: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  subShowMoreButtonText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '600',
  },
  subModalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  subCancelButton: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#E0E0E0',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  subCancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666666',
  },
});
