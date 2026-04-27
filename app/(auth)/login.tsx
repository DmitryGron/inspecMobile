import { AxiosError } from 'axios';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { authService } from '@/services/auth';
import { useAuthStore } from '@/store/auth/authStore';
import { useTranslation } from '@/hooks/useTranslation';

export default function LoginScreen() {
  const { setTokens } = useAuthStore();
  const { dictionary } = useTranslation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError(dictionary.login.errorEmpty);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const tokens = await authService.login(email.trim(), password);
      await setTokens(tokens.accessToken, tokens.refreshToken);
      // Root layout routing triggers automatically via status change
    } catch (err) {
      const axiosErr = err as AxiosError;
      if (axiosErr.response?.status === 401) {
        setError(dictionary.login.errorInvalid);
      } else {
        setError(dictionary.login.errorNetwork);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-slate-800"
    >
      <View className="flex-1 items-center justify-center px-6">
        <Text className="text-white text-3xl font-bold mb-2">{dictionary.login.appName}</Text>
        <Text className="text-slate-400 text-base mb-8">{dictionary.login.subtitle}</Text>

        <View className="w-full bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg">
          {/* Email input */}
          <TextInput
            className="w-full bg-slate-100 dark:bg-gray-700 rounded-lg px-4 py-3 text-base text-slate-800 dark:text-white mb-4"
            placeholder={dictionary.login.emailPlaceholder}
            placeholderTextColor="#94a3b8"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setError(null);
            }}
            editable={!loading}
          />

          {/* Password input with show/hide toggle */}
          <View className="w-full flex-row items-center bg-slate-100 dark:bg-gray-700 rounded-lg mb-6">
            <TextInput
              className="flex-1 px-4 py-3 text-base text-slate-800 dark:text-white"
              placeholder={dictionary.login.passwordPlaceholder}
              placeholderTextColor="#94a3b8"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                setError(null);
              }}
              editable={!loading}
            />
            <TouchableOpacity className="px-3" onPress={() => setShowPassword((prev) => !prev)}>
              <Text>{showPassword ? '🙈' : '👁'}</Text>
            </TouchableOpacity>
          </View>

          {/* Submit button */}
          <TouchableOpacity
            className={`w-full bg-blue-600 rounded-lg py-3 items-center${loading ? ' opacity-50' : ''}`}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white text-base font-semibold">{dictionary.login.signIn}</Text>
            )}
          </TouchableOpacity>

          {/* Inline error display */}
          {error && <Text className="text-red-500 text-sm text-center mt-3">{error}</Text>}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
