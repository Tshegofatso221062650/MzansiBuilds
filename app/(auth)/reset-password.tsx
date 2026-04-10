import * as Linking from 'expo-linking';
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

export default function ResetPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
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

  const isFormValid = useMemo(() => {
    return emailSchema.safeParse(email.trim()).success;
  }, [email]);

  async function onPasswordReset() {
    setIsLoading(true);
    setErrorText(null);
    try {
      const emailParsed = emailSchema.parse(email.trim());

      const emailRedirectTo = Linking.createURL('/');

      const { error } = await supabase.auth.resetPasswordForEmail(emailParsed, {
        redirectTo: emailRedirectTo,
      });
      if (error) throw error;

      showAuthMessage(
        'Check your email',
        'We sent a password reset link. Open it to reset your password.',
      );
      router.replace('/(auth)/login');
    } catch (e) {
      const msg = getAuthErrorMessage(e);
      setErrorText(msg);
      showAuthMessage('Reset failed', msg);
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

        {emailError || errorText ? (
          <Text style={{ color: '#ff4757', fontSize: 14, textAlign: 'center' }}>
            {errorText ?? emailError}
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send reset link"
          disabled={isLoading || !isFormValid}
          onPress={() => void onPasswordReset()}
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
            {isLoading ? 'Sending…' : 'Send reset link'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.replace('/(auth)/login')}
          style={({ pressed }) => ({
            padding: 8,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Text style={{ textAlign: 'center', color: Colors.primary, fontSize: 14, fontWeight: '500' }}>
            Back to login
          </Text>
        </Pressable>
        </Animated.View>
      </View>
    </ScrollView>
  );
}
