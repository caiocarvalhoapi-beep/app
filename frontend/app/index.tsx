import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { COLORS } from '../src/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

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

  useEffect(() => {
    if (user && !authLoading) router.replace('/(tabs)/dashboard');
  }, [user, authLoading]);

  const handleSubmit = async () => {
    setError('');
    if (!email || !password || (!isLogin && !name)) { setError('Preencha todos os campos'); return; }
    setLoading(true);
    try {
      if (isLogin) await login(email, password);
      else await register(name, email, password);
      router.replace('/(tabs)/dashboard');
    } catch (e: any) { setError(e.message || 'Erro ao processar'); }
    finally { setLoading(false); }
  };

  if (authLoading || user) {
    return (<View style={[styles.container, styles.centered]}><ActivityIndicator size="large" color={COLORS.primary} /></View>);
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.logoArea}>
            <View style={styles.logoIcon}><Ionicons name="flash" size={32} color={COLORS.white} /></View>
            <Text style={styles.brandName}>KREATOR</Text>
            <Text style={styles.brandTag}>Seu Diretor de Criação com IA</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{isLogin ? 'Bem-vindo de volta' : 'Criar sua conta'}</Text>
            <Text style={styles.cardSub}>{isLogin ? 'Entre para continuar criando' : 'Comece a criar conteúdo agora'}</Text>
            {!isLogin && (
              <View style={styles.inputWrap}>
                <Ionicons name="person-outline" size={18} color={COLORS.textLight} style={styles.inputIcon} />
                <TextInput testID="register-name-input" style={styles.input} placeholder="Seu nome" placeholderTextColor={COLORS.textLight} value={name} onChangeText={setName} autoCapitalize="words" />
              </View>
            )}
            <View style={styles.inputWrap}>
              <Ionicons name="mail-outline" size={18} color={COLORS.textLight} style={styles.inputIcon} />
              <TextInput testID="auth-email-input" style={styles.input} placeholder="Email" placeholderTextColor={COLORS.textLight} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
            </View>
            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={18} color={COLORS.textLight} style={styles.inputIcon} />
              <TextInput testID="auth-password-input" style={[styles.input, { paddingRight: 44 }]} placeholder="Senha" placeholderTextColor={COLORS.textLight} value={password} onChangeText={setPassword} secureTextEntry={!showPassword} />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}><Ionicons name={showPassword ? 'eye-off' : 'eye'} size={18} color={COLORS.textLight} /></TouchableOpacity>
            </View>
            {error ? (<View style={styles.errorRow}><Ionicons name="alert-circle" size={14} color={COLORS.error} /><Text testID="auth-error" style={styles.errorText}>{error}</Text></View>) : null}
            <TouchableOpacity testID="auth-submit-button" style={[styles.submitBtn, loading && { opacity: 0.6 }]} onPress={handleSubmit} disabled={loading} activeOpacity={0.85}>
              {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.submitText}>{isLogin ? 'Entrar' : 'Criar Conta'}</Text>}
            </TouchableOpacity>
            <TouchableOpacity testID="auth-toggle-button" style={styles.toggleBtn} onPress={() => { setIsLogin(!isLogin); setError(''); }}>
              <Text style={styles.toggleText}>{isLogin ? 'Não tem conta? ' : 'Já tem conta? '}<Text style={styles.toggleAccent}>{isLogin ? 'Cadastre-se' : 'Entrar'}</Text></Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 40 },
  logoArea: { alignItems: 'center', marginBottom: 32 },
  logoIcon: { width: 60, height: 60, borderRadius: 16, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 12, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
  brandName: { fontSize: 28, fontWeight: '800', color: COLORS.textMain, letterSpacing: 4 },
  brandTag: { fontSize: 14, color: COLORS.textMuted, marginTop: 4 },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 24, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 12, elevation: 3 },
  cardTitle: { fontSize: 22, fontWeight: '700', color: COLORS.textMain, marginBottom: 4 },
  cardSub: { fontSize: 14, color: COLORS.textMuted, marginBottom: 24 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.background, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, marginBottom: 12, paddingHorizontal: 14 },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, color: COLORS.textMain, fontSize: 15, paddingVertical: 14 },
  eyeBtn: { position: 'absolute', right: 14, padding: 4 },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12, backgroundColor: COLORS.errorLight, padding: 10, borderRadius: 8 },
  errorText: { color: COLORS.error, fontSize: 13 },
  submitBtn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginTop: 8, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 6, elevation: 4 },
  submitText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  toggleBtn: { marginTop: 18, alignItems: 'center' },
  toggleText: { color: COLORS.textMuted, fontSize: 14 },
  toggleAccent: { color: COLORS.primary, fontWeight: '700' },
});
