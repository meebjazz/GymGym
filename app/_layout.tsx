import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { AuthProvider } from '../contexts/AuthContext';
import { LocationProvider } from '../contexts/LocationContext';
import { UserProfileProvider } from '../contexts/UserProfileContext';
import { WorkoutProvider } from '../contexts/WorkoutContext';

// Light theme for the entire app
const LightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#FFFFFF',
    card: '#FFFFFF',
    text: '#1A1A1A',
    border: '#E5E5E5',
    primary: '#007AFF',
  },
};

export default function RootLayout() {
  return (
    <AuthProvider>
      <UserProfileProvider>
        <LocationProvider>
          <WorkoutProvider>
            <ThemeProvider value={LightTheme}>
            <Stack
              screenOptions={{
                headerBackVisible: true,
                headerBackTitle: 'Back',
              }}
            >
              <Stack.Screen 
                name="index" 
                options={{ 
                  headerShown: false,
                  title: 'GymGym'
                }} 
              />
              <Stack.Screen 
                name="auth" 
                options={{ 
                  headerShown: false,
                  title: 'Sign In'
                }} 
              />
              <Stack.Screen 
                name="onboarding-goal" 
                options={{ 
                  title: 'Your Goal',
                  headerShown: true,
                  headerBackVisible: false,
                  gestureEnabled: false,
                }} 
              />
              <Stack.Screen 
                name="onboarding-experience" 
                options={{ 
                  title: 'Experience Level',
                  headerShown: true,
                }} 
              />
              <Stack.Screen 
                name="location-select" 
                options={{ 
                  title: 'Select Location',
                  headerShown: true,
                }} 
              />
              <Stack.Screen 
                name="equipment-select" 
                options={{ 
                  title: 'Select Equipment',
                  headerShown: true,
                }} 
              />
              <Stack.Screen 
                name="calendar" 
                options={{ 
                  title: 'Your Schedule',
                  headerShown: true,
                  headerBackVisible: false,
                  headerLeft: () => null,
                  gestureEnabled: false,
                }} 
              />
              <Stack.Screen 
                name="workout" 
                options={{ 
                  title: "Today's Workout",
                  headerShown: true,
                }} 
              />
            </Stack>
            <StatusBar style="dark" />
          </ThemeProvider>
        </WorkoutProvider>
      </LocationProvider>
    </UserProfileProvider>
  </AuthProvider>
  );
}
