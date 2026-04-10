import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { z } from 'zod';

import { Logo } from '@/components/Logo';
import { supabase } from '@/services/supabase/supabase-client';
import { getAuthErrorMessage } from '@/utils/auth/auth-errors';
import { showAuthMessage } from '@/utils/auth/auth-feedback';
import { Colors } from '@/utils/theme/colors';

const emailSchema = z.string().trim().email();
const passwordSchema = z.string().min(6);

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const slideAnim = React.useRef(new Animated.Value(30)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const emailError = useMemo(() => {
    const parsed = emailSchema.safeParse(email.trim());
    if (parsed.success) return null;
    if (email.trim().length === 0) return null;
    return 'Enter a valid email address.';
  }, [email]);

  const passwordError = useMemo(() => {
    const parsed = passwordSchema.safeParse(password);
    if (parsed.success) return null;
    if (password.length === 0) return null;
    return 'Password must be at least 6 characters.';
  }, [password]);

  const isFormValid = useMemo(() => {
    const emailValid = emailSchema.safeParse(email.trim()).success;
    const passwordValid = passwordSchema.safeParse(password).success;
    return emailValid && passwordValid;
  }, [email, password]);

  async function onLogin() {
    setIsLoading(true);
    setErrorText(null);
    try {
      const emailParsed = emailSchema.parse(email.trim());
      const passwordParsed = passwordSchema.parse(password);

      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailParsed,
        password: passwordParsed,
      });
      if (error) throw error;

      if (data.session) {
        router.replace('/');
        return;
      }

      // No session means email not confirmed
      setErrorText('Please confirm your email address before signing in.');
      showAuthMessage(
        'Check your email',
        'Please confirm your email address before signing in. Check your inbox for the confirmation link.',
      );
    } catch (e) {
      const msg = getAuthErrorMessage(e);
      setErrorText(msg);
      showAuthMessage('Login failed', msg);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: 'center',
      }}
      style={{
        flex: 1,
        backgroundColor: '#0a0a0a',
      }}
    >
      <View
        style={{
          padding: 24,
          gap: 20,
          maxWidth: 480,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            alignItems: 'center',
            marginBottom: 20,
          }}
        >
          <Logo size={120} />
          <Text style={{ fontSize: 32, fontWeight: '800', color: '#fff', marginTop: 16, letterSpacing: -0.5 }}>
            MzansiBuilds
          </Text>
          <Text style={{ color: '#a0a0a0', fontSize: 16, marginTop: 8, textAlign: 'center' }}>
            Build in public. Collaborate. Celebrate.
          </Text>
        </Animated.View>

        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
            borderRadius: 24,
            padding: 24,
            borderWidth: 1,
            borderColor: 'rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(20px)',
            gap: 16,
          }}
        >

        <TextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          placeholder="Email"
          placeholderTextColor="#666"
          accessibilityLabel="Email"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
            borderWidth: 1,
            borderColor: emailError ? '#ff4757' : 'rgba(255, 255, 255, 0.15)',
            borderRadius: 16,
            padding: 16,
            color: '#fff',
            fontSize: 16,
          }}
        />

        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete={Platform.OS === 'web' ? 'current-password' : 'password'}
          textContentType="password"
          placeholder="Password (min 6)"
          placeholderTextColor="#666"
          accessibilityLabel="Password"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
            borderWidth: 1,
            borderColor: passwordError ? '#ff4757' : 'rgba(255, 255, 255, 0.15)',
            borderRadius: 16,
            padding: 16,
            color: '#fff',
            fontSize: 16,
          }}
        />

        {emailError || passwordError || errorText ? (
          <Text style={{ color: '#ff4757', fontSize: 14, textAlign: 'center' }}>
            {errorText ?? emailError ?? passwordError}
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Login"
          disabled={isLoading || !isFormValid}
          onPress={() => void onLogin()}
          style={({ pressed }) => ({
            backgroundColor: isLoading || !isFormValid ? 'rgba(183, 229, 211, 0.3)' : Colors.primary,
            padding: 16,
            borderRadius: 16,
            opacity: pressed ? 0.8 : 1,
            ...(Platform.OS === 'web' ? { boxShadow: `0 4px 8px ${Colors.primary}4d` } : {
              shadowColor: Colors.primary,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 4,
            }),
          })}
        >
          <Text style={{ color: 'white', textAlign: 'center', fontWeight: '700', fontSize: 16 }}>
            {isLoading ? 'Signing in…' : 'Login'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/(auth)/reset-password')}
          style={({ pressed }) => ({
            padding: 8,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Text style={{ textAlign: 'center', color: Colors.primary, fontSize: 14, fontWeight: '500' }}>
            Forgot password?
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/(auth)/signup')}
          style={({ pressed }) => ({
            padding: 8,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Text style={{ textAlign: 'center', color: '#a0a0a0', fontSize: 14 }}>
            Don't have an account? <Text style={{ color: Colors.primary, fontWeight: '600' }}>Sign up</Text>
          </Text>
        </Pressable>
        </Animated.View>
      </View>
    </ScrollView>
  );
}
