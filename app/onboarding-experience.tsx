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
import { EXPERIENCE_LEVELS, ExperienceLevel } from '../data/user-profile';

// Only show selectable levels (not 'returning' which is auto-detected)
const SELECTABLE_LEVELS: ExperienceLevel[] = ['new', 'beginner', 'intermediate', 'advanced'];

export default function OnboardingExperienceScreen() {
  const router = useRouter();
  const { profile, setExperienceLevel, createProfile } = useUserProfile();

  const handleSelectLevel = async (level: ExperienceLevel) => {
    // If no profile exists yet, we need to create it with the goal from the previous screen
    // The profile should have been created in goal screen, but if not, we can't proceed
    if (!profile) {
      console.error('No profile found - user should select goal first');
      router.push('/onboarding-goal');
      return;
    }

    await setExperienceLevel(level);
    router.push('/location-select');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>What's your experience?</Text>
          <Text style={styles.subtitle}>
            Be honest - we'll adjust your workouts accordingly
          </Text>
        </View>

        <View style={styles.levelsContainer}>
          {SELECTABLE_LEVELS.map((levelKey) => {
            const level = EXPERIENCE_LEVELS[levelKey];
            return (
              <TouchableOpacity
                key={levelKey}
                style={styles.levelCard}
                onPress={() => handleSelectLevel(levelKey)}
                activeOpacity={0.7}
              >
                <Text style={styles.levelEmoji}>{level.emoji}</Text>
                <View style={styles.levelTextContainer}>
                  <Text style={styles.levelLabel}>{level.label}</Text>
                  <Text style={styles.levelDescription}>{level.description}</Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.noteContainer}>
          <Text style={styles.noteText}>
            💡 Don't worry if you're unsure - we'll start you with simpler 
            exercises and you can adjust as you go.
          </Text>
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
  levelsContainer: {
    gap: 12,
  },
  levelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  levelEmoji: {
    fontSize: 32,
    marginRight: 16,
  },
  levelTextContainer: {
    flex: 1,
  },
  levelLabel: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  levelDescription: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 18,
  },
  chevron: {
    fontSize: 24,
    color: '#999999',
    marginLeft: 8,
  },
  noteContainer: {
    marginTop: 24,
    backgroundColor: '#F0F7FF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#D0E4FF',
  },
  noteText: {
    fontSize: 14,
    color: '#0066CC',
    lineHeight: 20,
  },
});
