import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { COLORS } from '../src/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

export default function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { user, login, register, loading: authLoading } = useAuth();
  const router = useRouter();

  if (authLoading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Carregando...</Text>
      </View>
    );
  }

  React.useEffect(() => {
    if (user && !authLoading) {
      router.replace('/(tabs)/dashboard');
    }
  }, [user, authLoading]);

  if (user) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const handleSubmit = async () => {
    setError('');
    if (!email || !password || (!isLogin && !name)) {
      setError('Preencha todos os campos');
      return;
    }
    setLoading(true);
    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
      router.replace('/(tabs)/dashboard');
    } catch (e: any) {
      setError(e.message || 'Erro ao processar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Logo Area */}
          <View style={styles.logoArea}>
            <View style={styles.logoContainer}>
              <Ionicons name="flash" size={40} color={COLORS.primary} />
            </View>
            <Text style={styles.brandName}>KREATOR</Text>
            <Text style={styles.brandTagline}>Seu Diretor de Criação com IA</Text>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>
              {isLogin ? 'ENTRAR' : 'CRIAR CONTA'}
            </Text>

            {!isLogin && (
              <View style={styles.inputContainer}>
                <Ionicons name="person-outline" size={20} color={COLORS.textMuted} style={styles.inputIcon} />
                <TextInput
                  testID="register-name-input"
                  style={styles.input}
                  placeholder="Seu nome"
                  placeholderTextColor={COLORS.textMuted}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
              </View>
            )}

            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={20} color={COLORS.textMuted} style={styles.inputIcon} />
              <TextInput
                testID="auth-email-input"
                style={styles.input}
                placeholder="Email"
                placeholderTextColor={COLORS.textMuted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color={COLORS.textMuted} style={styles.inputIcon} />
              <TextInput
                testID="auth-password-input"
                style={[styles.input, styles.passwordInput]}
                placeholder="Senha"
                placeholderTextColor={COLORS.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>

            {error ? (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={16} color={COLORS.error} />
                <Text testID="auth-error" style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              testID="auth-submit-button"
              style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.black} />
              ) : (
                <Text style={styles.submitBtnText}>
                  {isLogin ? 'ENTRAR' : 'CRIAR CONTA'}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              testID="auth-toggle-button"
              style={styles.toggleBtn}
              onPress={() => { setIsLogin(!isLogin); setError(''); }}
            >
              <Text style={styles.toggleText}>
                {isLogin ? 'Não tem conta? ' : 'Já tem conta? '}
                <Text style={styles.toggleTextAccent}>
                  {isLogin ? 'Cadastre-se' : 'Entrar'}
                </Text>
              </Text>
            </TouchableOpacity>
          </View>

          {/* Pillar badges */}
          <View style={styles.badgesRow}>
            {['Técnico', 'Tutorial', 'Motivacional'].map((p) => (
              <View key={p} style={styles.badge}>
                <Text style={styles.badgeText}>{p}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  centered: { alignItems: 'center', justifyContent: 'center' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 40 },
  loadingText: { color: COLORS.textMuted, marginTop: 12, fontSize: 14 },
  logoArea: { alignItems: 'center', marginBottom: 36 },
  logoContainer: {
    width: 72, height: 72, borderRadius: 16,
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  brandName: {
    fontSize: 36, fontWeight: '900', color: COLORS.primary,
    letterSpacing: 6, textTransform: 'uppercase',
  },
  brandTagline: { fontSize: 14, color: COLORS.textMuted, marginTop: 4 },
  formCard: {
    backgroundColor: COLORS.surface, borderRadius: 8,
    borderWidth: 1, borderColor: COLORS.border, padding: 24,
  },
  formTitle: {
    fontSize: 18, fontWeight: '700', color: COLORS.textMain,
    letterSpacing: 2, textTransform: 'uppercase', marginBottom: 20, textAlign: 'center',
  },
  inputContainer: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.background, borderRadius: 6,
    borderWidth: 1, borderColor: COLORS.border,
    marginBottom: 14, paddingHorizontal: 12,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, color: COLORS.textMain, fontSize: 15, paddingVertical: 14 },
  passwordInput: { paddingRight: 40 },
  eyeBtn: { position: 'absolute', right: 12, padding: 4 },
  errorContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 14, gap: 6 },
  errorText: { color: COLORS.error, fontSize: 13 },
  submitBtn: {
    backgroundColor: COLORS.primary, borderRadius: 6,
    paddingVertical: 16, alignItems: 'center', marginTop: 4,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: {
    color: COLORS.black, fontSize: 16, fontWeight: '800',
    letterSpacing: 2, textTransform: 'uppercase',
  },
  toggleBtn: { marginTop: 18, alignItems: 'center' },
  toggleText: { color: COLORS.textMuted, fontSize: 14 },
  toggleTextAccent: { color: COLORS.primary, fontWeight: '700' },
  badgesRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 24 },
  badge: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 4,
    borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.surface,
  },
  badgeText: { color: COLORS.textMuted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 },
});
