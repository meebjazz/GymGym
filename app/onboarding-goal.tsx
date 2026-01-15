import { useRouter } from 'expo-router';
import React from 'react';
import {
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useUserProfile } from '../contexts/UserProfileContext';
import { GOALS, UserGoal } from '../data/user-profile';

const GOAL_KEYS = Object.keys(GOALS) as UserGoal[];

export default function OnboardingGoalScreen() {
  const router = useRouter();
  const { profile, createProfile, setGoal } = useUserProfile();

  const handleSelectGoal = async (goal: UserGoal) => {
    // If profile exists, update the goal
    if (profile) {
      await setGoal(goal);
      // Navigate to calendar to reflect the change
      router.push('/calendar' as any);
    } else {
      // If no profile exists, create it with the selected goal
      // Experience level will be set in the next screen
      const success = await createProfile(goal, 'new');
      if (!success) {
        console.error('Failed to create profile');
        return;
      }
      router.push('/onboarding-experience');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>What's your main goal?</Text>
          <Text style={styles.subtitle}>
            This helps us create the perfect workout plan for you
          </Text>
        </View>

        <View style={styles.goalsContainer}>
          {GOAL_KEYS.map((goalKey) => {
            const goal = GOALS[goalKey];
            return (
              <TouchableOpacity
                key={goalKey}
                style={styles.goalCard}
                onPress={() => handleSelectGoal(goalKey)}
                activeOpacity={0.7}
              >
                <Text style={styles.goalEmoji}>{goal.emoji}</Text>
                <View style={styles.goalTextContainer}>
                  <Text style={styles.goalLabel}>{goal.label}</Text>
                  <Text style={styles.goalDescription}>{goal.description}</Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666666',
    lineHeight: 22,
  },
  goalsContainer: {
    gap: 12,
  },
  goalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  goalEmoji: {
    fontSize: 32,
    marginRight: 16,
  },
  goalTextContainer: {
    flex: 1,
  },
  goalLabel: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  goalDescription: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 18,
  },
  chevron: {
    fontSize: 24,
    color: '#999999',
    marginLeft: 8,
  },
});
