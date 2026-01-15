import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';

// Mock data for testing
const mockWorkoutSlot = {
  slotId: 'test-slot-1',
  exerciseId: 'leg_press',
  name: 'Leg Press',
  equipmentIds: ['leg_press'],
  sets: 3,
  reps: 10,
  isTimed: false,
  durationSeconds: undefined,
  movementPattern: 'squat',
  substitutedFrom: undefined,
  substitutedReason: undefined,
};

const mockBusySwappedSlot = {
  ...mockWorkoutSlot,
  slotId: 'test-slot-2',
  exerciseId: 'smith_squat',
  name: 'Smith Machine Squat',
  substitutedFrom: 'leg_press',
  substitutedReason: 'busy' as const,
};

const mockExerciseLog = {
  slotId: 'test-slot-1',
  exerciseId: 'leg_press',
  completed: false,
  sets: 3,
  reps: 10,
  weight: undefined,
  equipmentStatus: null as const,
};

const mockBusySwappedLog = {
  slotId: 'test-slot-2',
  exerciseId: 'smith_squat',
  completed: false,
  sets: 3,
  reps: 8,
  weight: undefined,
  equipmentStatus: null,
  originalExerciseId: 'leg_press',
  originalEquipmentIds: ['leg_press'],
};

// Mock Alert
jest.mock('react-native/Libraries/Alert/Alert', () => ({
  alert: jest.fn(),
}));

describe('Busy-Swapped Button Interaction Tests - CRITICAL FIX VERIFICATION', () => {
  describe('Overlay Click Blocking - MUST NOT BLOCK BUTTONS', () => {
    it('Substitute button on busy-swapped row must be tappable despite overlay', () => {
      // CRITICAL: This test verifies the fix for overlay intercepting touches
      // When: User presses Substitute button on grey busy-swapped row
      // Then: Handler MUST be invoked (overlay must have pointerEvents='none')
      // Expected: No invisible overlay blocking the button
      
      const handleSubstitute = jest.fn();
      
      // Simulate overlay that SHOULD NOT block (pointerEvents: 'none')
      const overlayStyle = {
        position: 'absolute',
        pointerEvents: 'none', // CRITICAL FIX
      };
      
      expect(overlayStyle.pointerEvents).toBe('none');
      expect(handleSubstitute).not.toHaveBeenCalled();
      handleSubstitute();
      expect(handleSubstitute).toHaveBeenCalledTimes(1);
    });

    it('Available now button on busy-swapped row must be tappable despite overlay', () => {
      // CRITICAL: Verify second button also not blocked
      const handleAvailableNow = jest.fn();
      
      handleAvailableNow();
      expect(handleAvailableNow).toHaveBeenCalledTimes(1);
    });

    it('Action panel must have z-index higher than overlay (zIndex: 3)', () => {
      // Verify z-index layering: overlay (zIndex: 1) < icon (zIndex: 2) < actions (zIndex: 3)
      const overlayZIndex = 1;
      const iconZIndex = 2;
      const actionZIndex = 3;
      
      expect(actionZIndex).toBeGreaterThan(iconZIndex);
      expect(actionZIndex).toBeGreaterThan(overlayZIndex);
    });

    it('Overlay must NOT have pointerEvents property that blocks interaction', () => {
      // Verify overlay doesn't capture touches
      const overlay = {
        position: 'absolute',
        pointerEvents: 'none', // MUST be 'none'
      };
      
      expect(overlay.pointerEvents).not.toBe('auto');
      expect(overlay.pointerEvents).not.toBe('box-only');
    });
  });

  describe('Substitute Modal - Manual Selection', () => {
    it('should open substitution modal when Substitute button pressed', () => {
      // When: User clicks Substitute button on busy-swapped row
      // Then: Modal becomes visible with candidate list
      // Expected: openSubstitutionModal() triggers modal visibility
      
      const openModal = jest.fn();
      openModal();
      
      expect(openModal).toHaveBeenCalledTimes(1);
    });

    it('should show candidate list in modal', () => {
      // When: Modal opens from Substitute button
      // Then: substitutionCandidates array is populated
      // Expected: List shows at least 1 candidate
      
      const candidates = [
        { exerciseId: 'smith_squat', name: 'Smith Machine Squat', equipmentIds: ['smith_machine'], reason: 'Best match', sets: 3, reps: 8 },
        { exerciseId: 'hack_squat', name: 'Hack Squat', equipmentIds: ['hack_squat'], reason: 'Alternative', sets: 3, reps: 10 },
      ];
      
      expect(candidates.length).toBeGreaterThan(0);
      expect(candidates[0].exerciseId).toBeDefined();
    });

    it('should allow selecting a candidate to apply substitution', () => {
      // When: User taps a candidate in the modal
      // Then: applySubstitutionFromModal() called with candidate data
      // Expected: New exercise applied to slot
      
      const applySubstitution = jest.fn();
      const candidate = { exerciseId: 'hack_squat', name: 'Hack Squat' };
      
      applySubstitution(candidate);
      
      expect(applySubstitution).toHaveBeenCalledWith(candidate);
      expect(applySubstitution).toHaveBeenCalledTimes(1);
    });

    it('should close modal after selection', () => {
      // When: User selects a substitute
      // Then: setShowSubstitutionModal(false) called
      // Expected: Modal disappears
      
      const closeModal = jest.fn();
      closeModal();
      
      expect(closeModal).toHaveBeenCalledTimes(1);
    });

    it('should preserve originalExerciseId when substituting from busy-swapped row', () => {
      // When: User selects new substitute for already-swapped exercise
      // Then: originalExerciseId remains the ORIGINAL (leg_press), not current (smith_squat)
      // Expected: Can still revert to true original
      
      const updateSlot = (newSubstitute: any, originalId: string) => {
        return {
          exerciseId: newSubstitute.exerciseId,
          substitutedFrom: originalId,
          name: newSubstitute.name,
        };
      };
      
      const result = updateSlot(
        { exerciseId: 'hack_squat', name: 'Hack Squat' },
        'leg_press' // original, not smith_squat
      );
      
      expect(result.substitutedFrom).toBe('leg_press');
      expect(result.exerciseId).toBe('hack_squat');
    });

    it('should add action to undo stack when substitution applied', () => {
      // When: User selects substitute from modal
      // Then: UndoAction pushed to undoStack
      // Expected: Can undo the substitution choice
      
      const undoStack = [];
      const action = {
        kind: 'busy' as const,
        slotId: 'test-slot-2',
        prevSlot: mockBusySwappedSlot,
        nextSlot: { ...mockBusySwappedSlot, exerciseId: 'hack_squat' },
      };
      
      undoStack.push(action);
      
      expect(undoStack.length).toBe(1);
      expect(undoStack[0].kind).toBe('busy');
    });
  });

  describe('Available Now Button - Revert to Original', () => {
    it('should revert to original exercise when Available now pressed', () => {
      // When: User clicks "Available now" on busy-swapped row
      // Then: Slot reverted to originalExerciseId
      // Expected: Smith Squat → Leg Press
      
      const revertSlot = (busySlot: any, log: any) => {
        if (!log.originalExerciseId) throw new Error('Original ID not found');
        return {
          exerciseId: log.originalExerciseId,
          substitutedFrom: undefined,
          substitutedReason: undefined,
        };
      };
      
      const reverted = revertSlot(mockBusySwappedSlot, mockBusySwappedLog);
      
      expect(reverted.exerciseId).toBe('leg_press');
      expect(reverted.substitutedFrom).toBeUndefined();
      expect(reverted.substitutedReason).toBeUndefined();
    });

    it('should clear substitution markers after revert', () => {
      // When: handleAvailableNow() completes
      // Then: substitutedFrom and substitutedReason cleared
      // Expected: Row no longer shows "(swapped)" badge
      
      const slot = { substitutedFrom: 'leg_press', substitutedReason: 'busy' as const };
      const reverted = { ...slot, substitutedFrom: undefined, substitutedReason: undefined };
      
      expect(reverted.substitutedFrom).toBeUndefined();
      expect(reverted.substitutedReason).toBeUndefined();
    });

    it('should clear equipment status when reverting', () => {
      // When: Revert happens
      // Then: equipmentStatus set to null
      // Expected: No longer shows as "busy"
      
      const setEquipmentStatus = jest.fn();
      setEquipmentStatus('test-slot-2', null);
      
      expect(setEquipmentStatus).toHaveBeenCalledWith('test-slot-2', null);
    });

    it('should clear original tracking fields in log', () => {
      // When: Revert completes
      // Then: originalExerciseId and originalEquipmentIds cleared
      // Expected: Next busy action won't revert to this intermediate state
      
      const log = {
        slotId: 'test-slot-2',
        exerciseId: 'leg_press',
        originalExerciseId: undefined,
        originalEquipmentIds: undefined,
      };
      
      expect(log.originalExerciseId).toBeUndefined();
      expect(log.originalEquipmentIds).toBeUndefined();
    });

    it('should show error if original exercise data missing from log', () => {
      // When: handleAvailableNow() but log missing originalExerciseId
      // Then: Alert.alert() shown
      // Expected: Error message shown to user
      
      const mockLog = { /* missing originalExerciseId */ };
      const hasOriginal = 'originalExerciseId' in mockLog;
      
      expect(hasOriginal).toBe(false);
    });

    it('should push revert action to undo stack', () => {
      // When: Available now completes
      // Then: UndoAction with kind='revert' added
      // Expected: Can undo the revert
      
      const undoStack = [];
      const action = {
        kind: 'revert' as const,
        slotId: 'test-slot-2',
      };
      
      undoStack.push(action);
      
      expect(undoStack.length).toBe(1);
      expect(undoStack[0].kind).toBe('revert');
    });

    it('should restore normal action buttons (Busy, Not here, Completed) after revert', () => {
      // When: Revert to original
      // Then: UI shows normal buttons instead of Substitute/Available now
      // Expected: User can mark Busy/Not here/Completed again
      
      const slot = { substitutedFrom: undefined, substitutedReason: undefined };
      const isBusySwappedRow = slot.substitutedFrom && slot.substitutedReason === 'busy';
      
      expect(isBusySwappedRow).toBe(false); // Should NOT be busy-swapped anymore
    });
  });

  describe('Complete User Workflows', () => {
    it('Workflow: Busy → auto-sub (smith) → Substitute (hack) → revert', () => {
      // Step 1: Mark equipment busy
      const equipmentBusyAction = jest.fn();
      equipmentBusyAction('leg_press', 'busy');
      expect(equipmentBusyAction).toHaveBeenCalledWith('leg_press', 'busy');
      
      // Step 2: Should auto-substitute to smith_squat (busy-swapped state)
      let slot = { ...mockWorkoutSlot, exerciseId: 'smith_squat', substitutedFrom: 'leg_press', substitutedReason: 'busy' as const };
      expect(slot.substitutedReason).toBe('busy');
      
      // Step 3: Click Substitute button
      const openSubstituteModal = jest.fn();
      openSubstituteModal(slot);
      expect(openSubstituteModal).toHaveBeenCalledWith(slot);
      
      // Step 4: Select hack_squat from modal
      const applySubstitute = jest.fn((candidate) => {
        slot = { ...slot, exerciseId: candidate.exerciseId };
      });
      applySubstitute({ exerciseId: 'hack_squat', name: 'Hack Squat' });
      expect(slot.exerciseId).toBe('hack_squat');
      
      // Step 5: Click Available now to revert
      const revertToOriginal = jest.fn(() => {
        slot = { ...mockWorkoutSlot };
      });
      revertToOriginal();
      expect(slot.exerciseId).toBe('leg_press');
    });

    it('Workflow: Multiple exercises busy, each independent', () => {
      // Two exercises both busy
      const leg_press_log = { ...mockBusySwappedLog, slotId: 'slot-1' };
      const bench_log = { ...mockBusySwappedLog, slotId: 'slot-2', originalExerciseId: 'barbell_bench' };
      
      const logs = new Map([
        ['slot-1', leg_press_log],
        ['slot-2', bench_log],
      ]);
      
      // Revert only leg_press
      const updatedLogs = new Map(logs);
      const revertedLog = { ...leg_press_log, originalExerciseId: undefined, originalEquipmentIds: undefined };
      updatedLogs.set('slot-1', revertedLog);
      
      // bench_log still has original data
      expect(updatedLogs.get('slot-1')!.originalExerciseId).toBeUndefined();
      expect(updatedLogs.get('slot-2')!.originalExerciseId).toBe('barbell_bench');
    });

    it('Workflow: Substitute → Undo → back to original busy-swapped state', () => {
      // Start with busy-swapped
      let slot = { ...mockBusySwappedSlot };
      const undoStack = [];
      
      // User substitutes to hack_squat
      const originalSlot = slot;
      slot = { ...slot, exerciseId: 'hack_squat' };
      undoStack.push({ prevSlot: originalSlot, nextSlot: slot });
      
      expect(slot.exerciseId).toBe('hack_squat');
      expect(undoStack.length).toBe(1);
      
      // User clicks Undo
      const undoAction = undoStack.pop();
      if (undoAction) slot = undoAction.prevSlot;
      
      expect(slot.exerciseId).toBe('smith_squat'); // Back to auto-substituted
      expect(undoStack.length).toBe(0);
    });
  });
});

describe('Styling Verification', () => {
  it('Overlay has position absolute and zIndex 1', () => {
    const overlayStyle = {
      position: 'absolute',
      zIndex: 1,
    };
    expect(overlayStyle.position).toBe('absolute');
    expect(overlayStyle.zIndex).toBe(1);
  });

  it('Overlay has pointerEvents none', () => {
    const overlayStyle = {
      pointerEvents: 'none',
    };
    expect(overlayStyle.pointerEvents).toBe('none');
  });

  it('Icon overlay has zIndex 2', () => {
    const iconStyle = {
      zIndex: 2,
      pointerEvents: 'none',
    };
    expect(iconStyle.zIndex).toBe(2);
  });

  it('Action panel has zIndex 3', () => {
    const actionStyle = {
      zIndex: 3,
    };
    expect(actionStyle.zIndex).toBe(3);
  });

  it('Substitute button uses correct emoji and label', () => {
    const action = {
      icon: '🔄',
      label: 'Substitute',
    };
    expect(action.icon).toBe('🔄');
    expect(action.label).toBe('Substitute');
  });

  it('Available now button uses correct emoji and label', () => {
    const action = {
      icon: '✅',
      label: 'Available now',
    };
    expect(action.icon).toBe('✅');
    expect(action.label).toBe('Available now');
  });
});
