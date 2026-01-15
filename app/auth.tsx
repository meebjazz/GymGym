import { supabase } from '@/lib/supabase';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView, Linking, Platform, ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

WebBrowser.maybeCompleteAuthSession();

type OnboardingStatus = 'new' | 'incomplete' | 'complete' | 'returning';
type StringMap = Record<string, string>;

// Check if user has completed onboarding
const checkUserOnboarding = async (userId: string): Promise<OnboardingStatus> => {
  try {
    const { data: profile, error } = await supabase
      .from('user_profiles')
      .select('goal, experience_level, last_active_at')
      .eq('id', userId)
      .single();

    if (error || !profile) return 'new';

    if (profile.last_active_at) {
      const lastActive = new Date(profile.last_active_at);
      const daysSinceActive = Math.floor((Date.now() - lastActive.getTime()) / (1000 * 60 * 60 * 24));
      if (daysSinceActive >= 14) return 'returning';
    }

    if (!profile.goal || !profile.experience_level) return 'incomplete';
    return 'complete';
  } catch {
    return 'new';
  }
};

// Route user based on onboarding status
const routeAfterAuth = async (router: any, userId: string) => {
  const status = await checkUserOnboarding(userId);

  switch (status) {
    case 'new':
    case 'incomplete':
      router.replace('/onboarding-goal');
      break;
    case 'returning':
    case 'complete':
      await supabase.from('user_profiles').update({ last_active_at: new Date().toISOString() }).eq('id', userId);
      router.replace('/calendar');
      break;
  }
};

// Robust param parsing: split on first '=' only
function parseParams(str: string): StringMap {
  const out: StringMap = {};
  if (!str) return out;
  for (const part of str.split('&')) {
    const idx = part.indexOf('=');
    const k = idx >= 0 ? part.slice(0, idx) : part;
    const v = idx >= 0 ? part.slice(idx + 1) : '';
    out[decodeURIComponent(k)] = decodeURIComponent(v);
  }
  return out;
}

function parseQuery(url: string): StringMap {
  const q = url.split('?')[1]?.split('#')[0] ?? '';
  return parseParams(q);
}

function parseFragment(url: string): StringMap {
  const frag = url.split('#')[1] ?? '';
  return parseParams(frag);
}

// Helper: Wait for OAuth redirect via Linking (works around Android Custom Tabs returning url undefined)
function waitForRedirect(redirectBase: string, timeoutMs = 60000): Promise<string> {
  return new Promise((resolve, reject) => {
    let finished = false;

    const cleanup = (sub: any, handler: any, timer: any) => {
      if (finished) return;
      finished = true;
      if (sub && typeof sub.remove === 'function') sub.remove();
      else if (typeof (Linking as any).removeEventListener === 'function')
        (Linking as any).removeEventListener('url', handler);
      clearTimeout(timer);
    };

    const timer = setTimeout(() => {
      cleanup(sub, handler, timer);
      reject(new Error('Timed out waiting for OAuth redirect'));
    }, timeoutMs);

    const handler = ({ url }: { url: string }) => {
      if (!url) return;
      if (url.startsWith(redirectBase)) {
        cleanup(sub, handler, timer);
        resolve(url);
      }
    };

    // RN versions differ: some return subscription with remove(), some require removeEventListener
    const sub = (Linking as any).addEventListener
      ? (Linking as any).addEventListener('url', handler)
      : (Linking as any).addEventListener('url', handler);

    Linking.getInitialURL()
      .then((initial) => {
        if (initial && initial.startsWith(redirectBase)) {
          cleanup(sub, handler, timer);
          resolve(initial);
        }
      })
      .catch(() => {});
  });
}

export default function AuthScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);

  useEffect(() => {
    checkSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkSession = async () => {
    try {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (error) {
        console.error('[Auth] Session error:', error);
        await supabase.auth.signOut();
        return;
      }

      if (session) {
        const { error: userError } = await supabase.auth.getUser();
        if (userError) {
          console.error('[Auth] User validation error:', userError);
          await supabase.auth.signOut();
          if (Platform.OS === 'web') {
            // avoid TS window issues by using globalThis
            (globalThis as any).alert?.('Your session has expired. Please sign in again.');
          } else {
            Alert.alert('Session Expired', 'Please sign in again.');
          }
          return;
        }

        await routeAfterAuth(router, session.user.id);
      }
    } catch (error) {
      console.error('[Auth] Unexpected error:', error);
      await supabase.auth.signOut();
    }
  };

  const handleEmailAuth = async () => {
    if (!email || !password) {
      if (Platform.OS === 'web') {
        (globalThis as any).alert?.('Please enter email and password');
      } else {
        Alert.alert('Error', 'Please enter email and password');
      }
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: Platform.OS === 'web' ? (globalThis as any)?.location?.origin : undefined,
          },
        });
        if (error) throw error;

        if (data.session) {
          await routeAfterAuth(router, data.session.user.id);
        } else {
          if (Platform.OS === 'web') {
            (globalThis as any).alert?.('Check your email for verification link!');
          } else {
            Alert.alert('Success', 'Check your email for verification link!');
          }
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (data.session) {
          await routeAfterAuth(router, data.session.user.id);
        }
      }
    } catch (error: any) {
      console.error('[Auth] Email auth error:', error);
      if (Platform.OS === 'web') {
        (globalThis as any).alert?.(error.message);
      } else {
        Alert.alert('Error', error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      // Expo Go: must use auth.expo.io proxy (NOT exp://)
      // Use the correct redirectUri for Expo Go Google OAuth
      const redirectUri = 'https://auth.expo.io/@muneebejaz/GymGym';
      console.log('[auth] redirectUri', redirectUri);

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUri,
          skipBrowserRedirect: true,
        },
      });
      if (error) throw error;
      if (!data?.url) throw new Error('No OAuth URL returned');

      const authUrl = data.url;
      console.log('[auth] Opening browser with authUrl:', authUrl);

      // Race: browser result vs Linking redirect (Android often returns url undefined)
      const redirectPromise = waitForRedirect(redirectUri);
      const browserPromise = WebBrowser.openAuthSessionAsync(authUrl, redirectUri);

        type OAuthWinner =
          | { source: 'linking'; url: string }
          | { source: 'browser'; res: WebBrowser.WebBrowserAuthSessionResult };

        const winner: OAuthWinner = await Promise.race([
          redirectPromise.then((url) => ({ source: 'linking' as 'linking', url })),
          browserPromise.then((res) => ({ source: 'browser' as 'browser', res })),
        ]);

        let finalUrl: string | undefined;
        if (winner.source === 'linking') {
          finalUrl = winner.url;
        } else {
          // Only WebBrowserRedirectResult (type === 'success') has url
          if (winner.res.type === 'success') {
            finalUrl = (winner.res as WebBrowser.WebBrowserRedirectResult).url;
          } else {
            finalUrl = undefined;
          }
          if (!finalUrl) {
            // Browser may dismiss without URL; wait for Linking
            finalUrl = await redirectPromise;
          }
        }

      console.log('[auth] OAuth finalUrl:', finalUrl);

      const query = finalUrl ? parseQuery(finalUrl) : {};
      const fragment = finalUrl ? parseFragment(finalUrl) : {};

      if (!finalUrl) {
        console.error('[auth] No OAuth redirect URL received', { finalUrl, query, fragment });
        throw new Error('[auth] No OAuth redirect URL received');
      }

      if (query.error || query.error_description) {
        console.error('[auth] OAuth error in query', { finalUrl, query, fragment });
        Alert.alert('Authentication Error', query.error_description || query.error);
        return;
      }

      if (query.code) {
        try {
          const { data: exchangeData, error: exchangeError } = await supabase.auth.exchangeCodeForSession(query.code);
          if (exchangeError) {
            console.error('[auth] exchangeCodeForSession error', { finalUrl, query, fragment, exchangeError });
            Alert.alert('Authentication Error', exchangeError.message || 'Failed to exchange code for session');
            return;
          }
          const session = exchangeData.session ?? (await supabase.auth.getSession()).data.session;
          if (!session) {
            console.error('[auth] No session after code exchange', { finalUrl, query, fragment });
            Alert.alert('Authentication Error', 'No session after code exchange');
            return;
          }
          await routeAfterAuth(router, session.user.id);
          return;
        } catch (err) {
          console.error('[auth] Exception during code exchange', { finalUrl, query, fragment, err });
          throw err;
        }
      }

      // Fallback: tokens in fragment (older/implicit flows)
      if (fragment.access_token && fragment.refresh_token) {
        try {
          const { error: sessionError } = await supabase.auth.setSession({
            access_token: fragment.access_token,
            refresh_token: fragment.refresh_token,
          });
          if (sessionError) {
            console.error('[auth] setSession error', { finalUrl, query, fragment, sessionError });
            Alert.alert('Authentication Error', sessionError.message || 'Failed to set session');
            return;
          }
          const { data: sessionData } = await supabase.auth.getSession();
          if (!sessionData.session) {
            console.error('[auth] No session after setSession', { finalUrl, query, fragment });
            Alert.alert('Authentication Error', 'No session after setSession');
            return;
          }
          await routeAfterAuth(router, sessionData.session.user.id);
          return;
        } catch (err) {
          console.error('[auth] Exception during setSession', { finalUrl, query, fragment, err });
          throw err;
        }
      }

      console.error('[auth] No code/tokens in finalUrl', { finalUrl, query, fragment });
      throw new Error(`[auth] No code/tokens. finalUrl=${finalUrl}`);
    } catch (error: any) {
      console.error('[auth] Google auth error:', error);
      Alert.alert('Authentication Error', error.message || 'Failed to sign in with Google');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.logoContainer}>
          <Text style={styles.logoText}>
            Gym<Text style={styles.logoAccent}>Gym</Text>
          </Text>
          <View style={styles.logoUnderline} />
        </View>

        <Text style={styles.title}>{isSignUp ? 'Create Account' : 'Welcome Back'}</Text>
        <Text style={styles.subtitle}>{isSignUp ? 'Sign up to get started' : 'Sign in to continue'}</Text>

        <TouchableOpacity style={styles.socialButton} onPress={handleGoogleSignIn} disabled={loading}>
          <Text style={styles.socialIcon}>G</Text>
          <Text style={styles.socialButtonText}>Continue with Google</Text>
        </TouchableOpacity>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor="#999"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          editable={!loading}
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#999"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          editable={!loading}
        />

        <TouchableOpacity style={[styles.primaryButton, loading && styles.buttonDisabled]} onPress={handleEmailAuth} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryButtonText}>{isSignUp ? 'Sign Up' : 'Sign In'}</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.toggleButton} onPress={() => setIsSignUp(!isSignUp)} disabled={loading}>
          <Text style={styles.toggleText}>
            {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
            <Text style={styles.toggleTextBold}>{isSignUp ? 'Sign In' : 'Sign Up'}</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoText: {
    fontSize: 48,
    fontWeight: '800',
    color: '#1A1A1A',
    letterSpacing: -1,
  },
  logoAccent: {
    color: '#007AFF',
  },
  logoUnderline: {
    width: 60,
    height: 4,
    backgroundColor: '#007AFF',
    marginTop: 4,
    borderRadius: 2,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    marginBottom: 32,
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  socialIcon: {
    fontSize: 20,
    fontWeight: '700',
    marginRight: 12,
    color: '#4285F4',
  },
  socialButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E5E5',
  },
  dividerText: {
    paddingHorizontal: 16,
    color: '#999999',
    fontSize: 14,
  },
  input: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    color: '#1A1A1A',
  },
  primaryButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  toggleButton: {
    marginTop: 24,
    alignItems: 'center',
  },
  toggleText: {
    fontSize: 14,
    color: '#666666',
  },
  toggleTextBold: {
    fontWeight: '700',
    color: '#007AFF',
  },
});
