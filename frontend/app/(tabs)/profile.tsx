import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  TextInput, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { COLORS } from '../../src/constants/theme';

export default function ProfileScreen() {
  const { user, logout, updateUser } = useAuth();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [specialty, setSpecialty] = useState(user?.specialty || '');
  const [monthlyGoal, setMonthlyGoal] = useState(user?.monthly_goal || '');
  const [instagram, setInstagram] = useState(user?.instagram_handle || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!user?.token) return;
    setSaving(true);
    try {
      const updated = await api.updateProfile({
        name, specialty, monthly_goal: monthlyGoal, instagram_handle: instagram,
      }, user.token);
      updateUser(updated);
      setEditing(false);
      Alert.alert('Sucesso', 'Perfil atualizado!');
    } catch (e: any) {
      Alert.alert('Erro', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert('Sair', 'Deseja realmente sair?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair', style: 'destructive', onPress: async () => {
          await logout();
          router.replace('/');
        },
      },
    ]);
  };

  const weekDescriptions = [
    { week: 1, label: 'Autoridade + Conexão', pillars: 'Técnico + Engraçado', desc: 'Atrair e identificar público' },
    { week: 2, label: 'Valor + Confiança', pillars: 'Tutorial + Prova Social', desc: 'Entregar valor, mostrar resultados' },
    { week: 3, label: 'Desejo + Urgência', pillars: 'Motivacional + Correção', desc: 'Criar desejo de transformação' },
    { week: 4, label: 'Conversão', pillars: 'Venda/CTA + Prova Social', desc: 'CTA direto, fechar vendas' },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.pageTitle}>PERFIL</Text>

        {/* User Card */}
        <View style={styles.userCard}>
          <View style={styles.avatarWrap}>
            <Ionicons name="person" size={32} color={COLORS.primary} />
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.name || 'Personal Trainer'}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
          </View>
          <TouchableOpacity
            testID="edit-profile-button"
            style={styles.editBtn}
            onPress={() => setEditing(!editing)}
          >
            <Ionicons name={editing ? 'close' : 'create'} size={20} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {/* Edit Form */}
        {editing && (
          <View style={styles.editCard}>
            <Text style={styles.fieldLabel}>Nome</Text>
            <TextInput
              testID="profile-name-input"
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholderTextColor={COLORS.textMuted}
            />
            <Text style={styles.fieldLabel}>Especialidade</Text>
            <TextInput
              testID="profile-specialty-input"
              style={styles.input}
              value={specialty}
              onChangeText={setSpecialty}
              placeholder="Ex: Hipertrofia, Funcional..."
              placeholderTextColor={COLORS.textMuted}
            />
            <Text style={styles.fieldLabel}>Meta Mensal</Text>
            <TextInput
              testID="profile-goal-input"
              style={styles.input}
              value={monthlyGoal}
              onChangeText={setMonthlyGoal}
              placeholder="Ex: 10 alunos novos"
              placeholderTextColor={COLORS.textMuted}
            />
            <Text style={styles.fieldLabel}>Instagram</Text>
            <TextInput
              testID="profile-instagram-input"
              style={styles.input}
              value={instagram}
              onChangeText={setInstagram}
              placeholder="@seuperfil"
              placeholderTextColor={COLORS.textMuted}
            />
            <TouchableOpacity
              testID="save-profile-button"
              style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color={COLORS.black} />
              ) : (
                <Text style={styles.saveBtnText}>SALVAR</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Sales Funnel Guide */}
        <Text style={styles.sectionTitle}>CICLO DE VENDAS 4 SEMANAS</Text>
        <View style={styles.funnelGuide}>
          {weekDescriptions.map((w) => (
            <View key={w.week} style={styles.weekRow}>
              <View style={styles.weekNumber}>
                <Text style={styles.weekNumberText}>{w.week}</Text>
              </View>
              <View style={styles.weekInfo}>
                <Text style={styles.weekLabel}>{w.label}</Text>
                <Text style={styles.weekPillars}>{w.pillars}</Text>
                <Text style={styles.weekDesc}>{w.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* 7 Pillars Info */}
        <Text style={styles.sectionTitle}>OS 7 PILARES</Text>
        <View style={styles.infoCard}>
          {[
            { name: 'Técnico', purpose: 'Autoridade' },
            { name: 'Engraçado', purpose: 'Conexão' },
            { name: 'Motivacional', purpose: 'Retenção' },
            { name: 'Tutorial', purpose: 'Utilidade' },
            { name: 'Correção', purpose: 'Diferenciação' },
            { name: 'Venda/CTA', purpose: 'Conversão' },
            { name: 'Prova Social', purpose: 'Confiança' },
          ].map((p) => (
            <View key={p.name} style={styles.pillarInfoRow}>
              <Text style={styles.pillarInfoName}>{p.name}</Text>
              <Text style={styles.pillarInfoPurpose}>{p.purpose}</Text>
            </View>
          ))}
        </View>

        {/* Logout */}
        <TouchableOpacity
          testID="logout-button"
          style={styles.logoutBtn}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
          <Text style={styles.logoutText}>Sair da Conta</Text>
        </TouchableOpacity>

        <Text style={styles.version}>KREATOR v1.0 · Powered by IA</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 20, paddingBottom: 60 },
  pageTitle: { fontSize: 28, fontWeight: '900', color: COLORS.textMain, letterSpacing: 2, marginBottom: 20 },
  userCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 16, marginBottom: 16,
  },
  avatarWrap: {
    width: 56, height: 56, borderRadius: 16, backgroundColor: COLORS.primary + '15',
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.primary + '40',
  },
  userInfo: { flex: 1 },
  userName: { fontSize: 18, fontWeight: '800', color: COLORS.textMain },
  userEmail: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  editBtn: {
    width: 40, height: 40, borderRadius: 10, backgroundColor: COLORS.primary + '15',
    alignItems: 'center', justifyContent: 'center',
  },
  editCard: {
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 20, marginBottom: 24,
  },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted, letterSpacing: 1, marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: COLORS.background, borderRadius: 6, borderWidth: 1, borderColor: COLORS.border,
    padding: 12, color: COLORS.textMain, fontSize: 14,
  },
  saveBtn: {
    backgroundColor: COLORS.primary, borderRadius: 8, paddingVertical: 14, alignItems: 'center', marginTop: 20,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: COLORS.black, fontSize: 14, fontWeight: '900', letterSpacing: 2 },
  sectionTitle: { fontSize: 12, fontWeight: '800', color: COLORS.textMuted, letterSpacing: 2, marginBottom: 12, marginTop: 8 },
  funnelGuide: {
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 16, marginBottom: 24, gap: 16,
  },
  weekRow: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  weekNumber: {
    width: 32, height: 32, borderRadius: 8, backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  weekNumberText: { fontSize: 16, fontWeight: '900', color: COLORS.black },
  weekInfo: { flex: 1 },
  weekLabel: { fontSize: 14, fontWeight: '800', color: COLORS.textMain },
  weekPillars: { fontSize: 12, color: COLORS.primary, marginTop: 2 },
  weekDesc: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  infoCard: {
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 16, marginBottom: 24, gap: 10,
  },
  pillarInfoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pillarInfoName: { fontSize: 14, fontWeight: '700', color: COLORS.textMain },
  pillarInfoPurpose: { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.error + '40',
    padding: 16, marginBottom: 16,
  },
  logoutText: { fontSize: 14, fontWeight: '700', color: COLORS.error },
  version: { textAlign: 'center', fontSize: 12, color: COLORS.textMuted, marginTop: 8 },
});
