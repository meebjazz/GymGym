import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Dimensions, Modal, Platform, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { useLocation } from '../contexts/LocationContext';
import { useUserProfile } from '../contexts/UserProfileContext';
import { ScheduleType, useWorkout } from '../contexts/WorkoutContext';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

// Motivational messages based on context
const MOTIVATIONAL_MESSAGES = {
  firstWorkout: [
    "Let's start your journey! 💪",
    "Every champion was once a beginner.",
    "Today is day one. Make it count!",
  ],
  restDay: [
    "Recovery is just as important. You're doing great! 🧘",
    "Rest well, your body thanks you. 😴",
    "Smart recovery leads to stronger workouts! 💪",
  ],
  streak: {
    3: "3 days strong! Keep the momentum! 🔥",
    5: "5 days in! You're on fire! 🔥🔥",
    7: "A full week! Incredible dedication! 🏆",
    14: "Two weeks! You're unstoppable! 💪🔥",
    30: "30 days! You're a legend! 👑",
  },
  dayOfWeek: {
    0: "Sunday funday - let's crush it! ☀️",
    1: "Let's conquer this week! 💪",
    2: "Tuesday grind - keep pushing! 🔥",
    3: "Midweek warrior - stay strong! ⚡",
    4: "Thursday thunder - almost there! 🌩️",
    5: "Friday finish strong! 🎯",
    6: "Saturday gains - make it count! 💪",
  },
  push: [
    "Push day: Time to crush it! 💪",
    "Chest, shoulders, triceps - let's go!",
    "Push your limits today!",
  ],
  pull: [
    "Pull day: Build that back! 🦍",
    "Back and biceps are calling!",
    "Strong back, strong life!",
  ],
  legs: [
    "Leg day: Don't skip it! 🦵",
    "Powerful legs, powerful foundation!",
    "Today we build pillars of strength!",
  ],
  mixed: [
    "Mixed day: Full body power! ⚡",
    "Hit every muscle group today!",
    "Balanced strength building!",
  ],
  cardio: [
    "Cardio time: Get your heart pumping! ❤️",
    "Strength + endurance = unstoppable!",
    "Build that engine!",
  ],
};

export default function CalendarScreen() {
  const router = useRouter();
  const { workoutHistory, scheduleStartDate, getScheduleType, resetAllWorkouts } = useWorkout();
  const { signOut } = useAuth();
  const { currentLocation } = useLocation();
  const { profile } = useUserProfile();
  
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [showEquipmentTooltip, setShowEquipmentTooltip] = useState(false);
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  // Check for one-time equipment tooltip on mount
  useEffect(() => {
    const checkTooltip = async () => {
      try {
        const hasSeenTooltip = Platform.OS === 'web' 
          ? window.localStorage.getItem('hasSeenEquipmentTooltip')
          : await AsyncStorage.getItem('hasSeenEquipmentTooltip');
        
        if (!hasSeenTooltip && currentLocation) {
          setShowEquipmentTooltip(true);
        }
      } catch (error) {
        console.error('Error checking tooltip:', error);
      }
    };
    checkTooltip();
  }, [currentLocation]);

  const dismissEquipmentTooltip = async () => {
    setShowEquipmentTooltip(false);
    try {
      if (Platform.OS === 'web') {
        window.localStorage.setItem('hasSeenEquipmentTooltip', 'true');
      } else {
        await AsyncStorage.setItem('hasSeenEquipmentTooltip', 'true');
      }
    } catch (error) {
      console.error('Error saving tooltip state:', error);
    }
  };

  const calendarDays = useMemo(() => {
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay();
    
    const days: (number | null)[] = [];
    
    // Add empty slots for days before the first day of the month
    for (let i = 0; i < startingDay; i++) {
      days.push(null);
    }
    
    // Add the days of the month
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }
    
    // Fill remaining cells to complete the grid (6 rows max)
    while (days.length < 42) {
      days.push(null);
    }
    
    return days;
  }, [currentYear, currentMonth]);

  // Calculate current streak (only consecutive workout days, rest days break streak)
  const currentStreak = useMemo(() => {
    let streak = 0;
    const today = new Date();
    const checkDate = new Date(today);
    
    // Go backwards from today counting consecutive workout days only
    while (true) {
      const dateStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
      const entry = workoutHistory.get(dateStr);
      
      if (entry && entry.type === 'workout') {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        // No entry or rest day - check if it's today (give a pass to continue)
        if (streak === 0 && checkDate.toDateString() === today.toDateString()) {
          checkDate.setDate(checkDate.getDate() - 1);
          continue;
        }
        // Rest day or no entry breaks the streak
        break;
      }
    }
    return streak;
  }, [workoutHistory]);

  // Get motivational message - deterministic based on day of year
  const motivationalMessage = useMemo(() => {
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const todaySchedule = getScheduleType(todayStr);
    const dayOfWeek = today.getDay();
    const dayOfYear = Math.floor((today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000);
    
    // Count completed workouts
    const completedWorkouts = Array.from(workoutHistory.values()).filter(e => e.type === 'workout').length;
    const completedRests = Array.from(workoutHistory.values()).filter(e => e.type === 'rest').length;
    
    // Check streak milestones first
    const streakMilestones = [30, 14, 7, 5, 3] as const;
    for (const milestone of streakMilestones) {
      if (currentStreak >= milestone) {
        return MOTIVATIONAL_MESSAGES.streak[milestone];
      }
    }
    
    // Check today's entry
    const todayEntry = workoutHistory.get(todayStr);
    if (todayEntry?.type === 'workout') {
      return `Great job completing today's workout! 💪 (${completedWorkouts} total)`;
    }
    if (todayEntry?.type === 'rest') {
      return `Recovery is just as important. You're doing great! 🧘`;
    }
    
    // First workout
    if (!scheduleStartDate) {
      const msgs = MOTIVATIONAL_MESSAGES.firstWorkout;
      return msgs[dayOfYear % msgs.length];
    }
    
    // Use day of week message occasionally (every other day based on dayOfYear)
    if (dayOfYear % 2 === 0) {
      return MOTIVATIONAL_MESSAGES.dayOfWeek[dayOfWeek as keyof typeof MOTIVATIONAL_MESSAGES.dayOfWeek];
    }
    
    // Based on today's schedule
    if (todaySchedule === 'Rest') {
      const msgs = MOTIVATIONAL_MESSAGES.restDay;
      return msgs[dayOfYear % msgs.length];
    }
    
    if (todaySchedule === 'Push' || todaySchedule === 'Push + Cardio') {
      const msgs = MOTIVATIONAL_MESSAGES.push;
      return msgs[dayOfYear % msgs.length];
    }
    
    if (todaySchedule === 'Pull' || todaySchedule === 'Pull + Cardio') {
      const msgs = MOTIVATIONAL_MESSAGES.pull;
      return msgs[dayOfYear % msgs.length];
    }
    
    if (todaySchedule === 'Legs') {
      const msgs = MOTIVATIONAL_MESSAGES.legs;
      return msgs[dayOfYear % msgs.length];
    }
    
    if (todaySchedule === 'Mixed') {
      const msgs = MOTIVATIONAL_MESSAGES.mixed;
      return msgs[dayOfYear % msgs.length];
    }
    
    return "Let's make today count! 💪";
  }, [scheduleStartDate, currentStreak, getScheduleType, workoutHistory]);

  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const handleResetAll = () => {
    if (Platform.OS === 'web') {
      setShowResetConfirm(true);
    } else {
      Alert.alert(
        'Reset All Workouts?',
        'This will delete all your workout history and start fresh. This action cannot be undone.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Reset All',
            style: 'destructive',
            onPress: async () => {
              await resetAllWorkouts();
            },
          },
        ]
      );
    }
  };

  const confirmResetAll = async () => {
    await resetAllWorkouts();
    setShowResetConfirm(false);
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/');
  };

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const handleDayPress = (day: number) => {
    const dateString = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    router.push({ pathname: '/workout', params: { date: dateString } } as any);
  };

  const getDateString = (day: number): string => {
    return `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  };

  const getDateEntry = (day: number) => {
    const dateString = getDateString(day);
    return workoutHistory.get(dateString);
  };

  const isWorkoutCompleted = (day: number): boolean => {
    const entry = getDateEntry(day);
    return entry?.type === 'workout';
  };

  const isRestDay = (day: number): boolean => {
    const entry = getDateEntry(day);
    return entry?.type === 'rest';
  };

  const getScheduleLabel = (day: number): ScheduleType | null => {
    if (!scheduleStartDate) return null;
    const dateString = getDateString(day);
    return getScheduleType(dateString);
  };

  const isToday = (day: number): boolean => {
    const today = new Date();
    return (
      day === today.getDate() &&
      currentMonth === today.getMonth() &&
      currentYear === today.getFullYear()
    );
  };

  return (
    <View style={styles.container}>
      {/* Header with Profile Icon */}
      <View style={styles.headerRow}>
        <View style={styles.headerSpacer} />
        <View style={styles.header}>
          <Text style={styles.monthText}>
            {MONTHS[currentMonth]} {currentYear}
          </Text>
        </View>
        <View>
          <Pressable
            style={styles.profileButton}
            onPress={() => setIsProfileOpen(true)}
          >
            <Text style={styles.profileIcon}>👤</Text>
          </Pressable>
          
          {/* Equipment Selection Tooltip */}
          {showEquipmentTooltip && (
            <>
              <Pressable 
                style={styles.tooltipOverlay}
                onPress={dismissEquipmentTooltip}
              />
              <View style={styles.tooltipContainer}>
                <View style={styles.tooltipArrow} />
                <View style={styles.tooltip}>
                  <Text style={styles.tooltipText}>
                    Click on 'Equipment Selection' in the profile menu to change equipment available to you
                  </Text>
                  <TouchableOpacity style={styles.tooltipButton} onPress={dismissEquipmentTooltip}>
                    <Text style={styles.tooltipButtonText}>Got it</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}
        </View>
      </View>

      {/* Days of Week Header */}
      <View style={styles.weekHeader}>
        {DAYS.map((day) => (
          <View key={day} style={styles.weekDay}>
            <Text style={styles.weekDayText}>{day}</Text>
          </View>
        ))}
      </View>

      {/* Calendar Grid */}
      <View style={styles.calendarGrid}>
        {calendarDays.map((day, index) => (
          <View key={index} style={styles.dayCell}>
            {day !== null ? (
              <Pressable
                style={({ pressed }) => [
                  styles.dayButton,
                  isToday(day) && styles.todayButton,
                  isWorkoutCompleted(day) && styles.completedButton,
                  isRestDay(day) && styles.restDayButton,
                  pressed && styles.dayButtonPressed,
                ]}
                onPress={() => handleDayPress(day)}
              >
                <View style={styles.dayContent}>
                  <Text
                    style={[
                      styles.dayText,
                      isToday(day) && styles.todayText,
                      isWorkoutCompleted(day) && styles.completedText,
                      isRestDay(day) && styles.restDayText,
                    ]}
                  >
                    {day}
                  </Text>
                  {isWorkoutCompleted(day) && (
                    <Text style={styles.statusIconLarge}>💪</Text>
                  )}
                  {isRestDay(day) && (
                    <Text style={styles.statusIconLarge}>⛑️</Text>
                  )}
                </View>
              </Pressable>
            ) : (
              <View style={styles.emptyDay} />
            )}
          </View>
        ))}
      </View>

      {/* Navigation Arrows */}
      <View style={styles.navigation}>
        <Pressable
          style={({ pressed }) => [
            styles.navButton,
            pressed && styles.navButtonPressed,
          ]}
          onPress={goToPreviousMonth}
        >
          <Text style={styles.navButtonText}>← Previous Month</Text>
        </Pressable>
        
        <Pressable
          style={({ pressed }) => [
            styles.navButton,
            pressed && styles.navButtonPressed,
          ]}
          onPress={goToNextMonth}
        >
          <Text style={styles.navButtonText}>Next Month →</Text>
        </Pressable>
      </View>

      {/* Reset All Button */}
      <Pressable
        style={({ pressed }) => [
          styles.resetAllButton,
          pressed && styles.resetAllButtonPressed,
        ]}
        onPress={handleResetAll}
      >
        <Text style={styles.resetAllButtonText}>Reset All</Text>
      </Pressable>

      {/* Reset Confirmation Modal (for Web) */}
      <Modal
        visible={showResetConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowResetConfirm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Reset All Workouts?</Text>
            <Text style={styles.modalMessage}>
              This will delete all your workout history and start fresh. This action cannot be undone.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalCancelButton]}
                onPress={() => setShowResetConfirm(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalDestructiveButton]}
                onPress={confirmResetAll}
              >
                <Text style={styles.modalDestructiveText}>Reset All</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Profile Side Pane */}
      <Modal
        visible={isProfileOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsProfileOpen(false)}
      >
        <Pressable style={styles.profileOverlay} onPress={() => setIsProfileOpen(false)}>
          <View />
        </Pressable>
        <View style={styles.profilePane}>
          <View style={styles.profileHeader}>
            <Text style={styles.profileTitle}>Profile</Text>
            <Pressable onPress={() => setIsProfileOpen(false)}>
              <Text style={styles.closeButton}>✕</Text>
            </Pressable>
          </View>

          {/* Current Location Indicator */}
          <View style={styles.locationIndicator}>
            <Text style={styles.locationIndicatorIcon}>
              {currentLocation?.is_home_gym ? '🏠' : '📍'}
            </Text>
            <View style={styles.locationIndicatorContent}>
              <Text style={styles.locationIndicatorLabel}>Current Gym</Text>
              <Text style={styles.locationIndicatorName} numberOfLines={1}>
                {currentLocation?.name || 'No location selected'}
              </Text>
            </View>
          </View>

          {/* Current Goal Indicator */}
          {profile && (
            <View style={styles.locationIndicator}>
              <Text style={styles.locationIndicatorIcon}>
                {profile.goal === 'build_muscle' ? '💪' :
                 profile.goal === 'lose_fat' ? '🔥' :
                 profile.goal === 'get_stronger' ? '🏋️' :
                 profile.goal === 'gain_weight' ? '📈' :
                 profile.goal === 'improve_fitness' ? '⚡' :
                 profile.goal === 'athletic_performance' ? '🏃' :
                 '❤️'}
              </Text>
              <View style={styles.locationIndicatorContent}>
                <Text style={styles.locationIndicatorLabel}>Current Goal</Text>
                <Text style={styles.locationIndicatorName} numberOfLines={1}>
                  {profile.goal === 'build_muscle' ? 'Build Muscle' :
                   profile.goal === 'lose_fat' ? 'Lose Fat' :
                   profile.goal === 'get_stronger' ? 'Get Stronger' :
                   profile.goal === 'gain_weight' ? 'Gain Weight' :
                   profile.goal === 'improve_fitness' ? 'Improve Fitness' :
                   profile.goal === 'athletic_performance' ? 'Athletic Performance' :
                   'General Health'}
                </Text>
              </View>
            </View>
          )}

          <View style={styles.profileOptions}>
            <TouchableOpacity
              style={styles.profileOption}
              onPress={() => {
                setIsProfileOpen(false);
                router.push('/location-select' as any);
              }}
            >
              <Text style={styles.profileOptionIcon}>🔄</Text>
              <View style={styles.profileOptionContent}>
                <Text style={styles.profileOptionText}>Switch Location</Text>
                <Text style={styles.profileOptionSubtext}>
                  Change Gym
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.profileOption}
              onPress={() => {
                setIsProfileOpen(false);
                router.push('/equipment-select' as any);
              }}
            >
              <Text style={styles.profileOptionIcon}>🏋️</Text>
              <View style={styles.profileOptionContent}>
                <Text style={styles.profileOptionText}>Equipment Selection</Text>
                <Text style={styles.profileOptionSubtext}>
                  Update available gym equipment
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.profileOption}
              onPress={() => {
                setIsProfileOpen(false);
                router.push('/onboarding-goal' as any);
              }}
            >
              <Text style={styles.profileOptionIcon}>🎯</Text>
              <View style={styles.profileOptionContent}>
                <Text style={styles.profileOptionText}>Change Goal</Text>
                <Text style={styles.profileOptionSubtext}>
                  Update your workout goal
                </Text>
                <Text style={styles.profileOptionNote}>
                  Changes apply from today onwards
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.profileOption}
              onPress={() => {
                setIsProfileOpen(false);
                // TODO: Navigate to edit profile page
              }}
            >
              <Text style={styles.profileOptionIcon}>✏️</Text>
              <View style={styles.profileOptionContent}>
                <Text style={styles.profileOptionText}>Edit Profile</Text>
                <Text style={styles.profileOptionSubtext}>
                  Update your personal information
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.profileFooter}>
            <TouchableOpacity
              style={styles.signOutButton}
              onPress={handleSignOut}
            >
              <Text style={styles.signOutIcon}>🚪</Text>
              <Text style={styles.signOutText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 16,
  },
  header: {
    alignItems: 'center',
    marginBottom: 8,
  },
  monthText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  motivationContainer: {
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  motivationText: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  streakText: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '600',
    marginTop: 4,
  },
  weekHeader: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekDay: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  weekDayText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666666',
  },
  calendarGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: '16.66%',
    padding: 2,
  },
  dayButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#F8F9FA',
  },
  dayButtonPressed: {
    opacity: 0.8,
  },
  todayButton: {
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  completedButton: {
    backgroundColor: '#4CAF50',
  },
  restDayButton: {
    backgroundColor: '#4CAF50',
  },
  emptyDay: {
    flex: 1,
    borderRadius: 8,
    backgroundColor: 'transparent',
  },
  dayText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1A1A1A',
  },
  todayText: {
    fontWeight: '700',
  },
  completedText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  restDayText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  scheduleLabel: {
    fontSize: 8,
    color: '#666666',
    marginTop: 1,
  },
  statusIcon: {
    position: 'absolute',
    top: 2,
    right: 2,
    fontSize: 16,
  },
  dayContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  statusIconLarge: {
    fontSize: 20,
  },
  navigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 16,
    paddingHorizontal: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  navButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: '#007AFF',
    borderRadius: 8,
  },
  navButtonPressed: {
    backgroundColor: '#0056b3',
  },
  navButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  resetAllButton: {
    marginTop: 12,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#FFD700',
    borderRadius: 8,
    alignSelf: 'center',
  },
  resetAllButtonPressed: {
    backgroundColor: '#E6C200',
  },
  resetAllButtonText: {
    color: '#1A1A1A',
    fontSize: 14,
    fontWeight: '600',
  },
  // Header row with profile
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerSpacer: {
    width: 40,
  },
  profileButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#007AFF',
    backgroundColor: '#F8F9FA',
  },
  profileIcon: {
    fontSize: 24,
  },
  // Tooltip styles
  tooltipOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9998,
  },
  tooltipContainer: {
    position: 'absolute',
    top: -200,
    right: 0,
    zIndex: 9999,
    maxWidth: 280,
  },
  tooltipArrow: {
    position: 'absolute',
    bottom: -8,
    right: 16,
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#007AFF',
  },
  tooltip: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    width: 260,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 100,
    marginRight: 8,
  },
  tooltipText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  tooltipButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'flex-end',
  },
  tooltipButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '85%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalCancelButton: {
    backgroundColor: '#E5E5E5',
  },
  modalCancelText: {
    color: '#1A1A1A',
    fontSize: 16,
    fontWeight: '600',
  },
  modalDestructiveButton: {
    backgroundColor: '#dc3545',
  },
  modalDestructiveText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  // Profile pane styles
  profileOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  profilePane: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 300,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: -2, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 10,
  },
  profileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  profileTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  closeButton: {
    fontSize: 24,
    color: '#666666',
    padding: 4,
  },
  profileOptions: {
    flex: 1,
    padding: 16,
  },
  profileOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: '#F8F9FA',
  },
  profileOptionIcon: {
    fontSize: 24,
    marginRight: 16,
  },
  profileOptionContent: {
    flex: 1,
  },
  profileOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 2,
  },
  profileOptionSubtext: {
    fontSize: 12,
    color: '#666666',
  },
  profileOptionNote: {
    fontSize: 11,
    color: '#888888',
    fontStyle: 'italic',
    marginTop: 4,
  },
  profileFooter: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    backgroundColor: '#dc3545',
    borderRadius: 12,
  },
  signOutIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  signOutText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  // Location indicator styles
  locationIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#E8F5E9',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  locationIndicatorIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  locationIndicatorContent: {
    flex: 1,
  },
  locationIndicatorLabel: {
    fontSize: 11,
    color: '#666666',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  locationIndicatorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginTop: 2,
  },
});
