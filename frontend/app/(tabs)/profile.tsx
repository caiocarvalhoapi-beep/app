import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, ActivityIndicator } from 'react-native';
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
  const [spec, setSpec] = useState(user?.specialty || '');
  const [goal, setGoal] = useState(user?.monthly_goal || '');
  const [ig, setIg] = useState(user?.instagram_handle || '');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!user?.token) return; setSaving(true);
    try { const u = await api.updateProfile({ name, specialty: spec, monthly_goal: goal, instagram_handle: ig }, user.token); updateUser(u); setEditing(false); Alert.alert('Sucesso', 'Perfil atualizado!'); }
    catch (e: any) { Alert.alert('Erro', e.message); } finally { setSaving(false); }
  };

  const handleLogout = () => Alert.alert('Sair', 'Deseja realmente sair?', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Sair', style: 'destructive', onPress: async () => { await logout(); router.replace('/'); } }]);

  const weeks = [
    { w: 1, label: 'Autoridade + Conexão', pillars: 'Técnico + Engraçado', desc: 'Atrair e identificar público' },
    { w: 2, label: 'Valor + Confiança', pillars: 'Tutorial + Prova Social', desc: 'Entregar valor, mostrar resultados' },
    { w: 3, label: 'Desejo + Urgência', pillars: 'Motivacional + Correção', desc: 'Criar desejo de transformação' },
    { w: 4, label: 'Conversão', pillars: 'Venda/CTA + Prova Social', desc: 'CTA direto, fechar vendas' },
  ];

  return (
    <SafeAreaView style={s.container}>
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={s.title}>Perfil</Text>
        <View style={s.userCard}>
          <View style={s.avatar}><Ionicons name="person" size={28} color={COLORS.white} /></View>
          <View style={{ flex: 1 }}><Text style={s.userName}>{user?.name || 'PT'}</Text><Text style={s.userEmail}>{user?.email}</Text></View>
          <TouchableOpacity testID="edit-profile" style={s.editBtn} onPress={() => setEditing(!editing)}><Ionicons name={editing ? 'close' : 'create-outline'} size={18} color={COLORS.primary} /></TouchableOpacity>
        </View>
        {editing && (<View style={s.editCard}>
          {[{ l: 'Nome', v: name, sv: setName, p: '' }, { l: 'Especialidade', v: spec, sv: setSpec, p: 'Ex: Hipertrofia...' }, { l: 'Meta Mensal', v: goal, sv: setGoal, p: 'Ex: 10 alunos' }, { l: 'Instagram', v: ig, sv: setIg, p: '@seuperfil' }].map(f => (
            <View key={f.l}><Text style={s.fl}>{f.l}</Text><TextInput testID={`prof-${f.l}`} style={s.fi} value={f.v} onChangeText={f.sv} placeholder={f.p} placeholderTextColor={COLORS.textLight} /></View>
          ))}
          <TouchableOpacity testID="save-prof" style={[s.saveBtn, saving && { opacity: 0.6 }]} onPress={save} disabled={saving}>
            {saving ? <ActivityIndicator color={COLORS.white} /> : <Text style={s.saveBtnText}>Salvar</Text>}
          </TouchableOpacity>
        </View>)}

        <Text style={s.section}>Ciclo de Vendas</Text>
        <View style={s.funnelCard}>{weeks.map(w => (
          <View key={w.w} style={s.weekRow}>
            <View style={s.weekNum}><Text style={s.weekNumText}>{w.w}</Text></View>
            <View style={{ flex: 1 }}><Text style={s.weekLabel}>{w.label}</Text><Text style={s.weekPillars}>{w.pillars}</Text><Text style={s.weekDesc}>{w.desc}</Text></View>
          </View>
        ))}</View>

        <Text style={s.section}>Os 7 Pilares</Text>
        <View style={s.pillarsCard}>{[
          { n: 'Técnico', p: 'Autoridade', e: '🧠' }, { n: 'Engraçado', p: 'Conexão', e: '😂' },
          { n: 'Motivacional', p: 'Retenção', e: '🔥' }, { n: 'Tutorial', p: 'Utilidade', e: '📹' },
          { n: 'Correção', p: 'Diferenciação', e: '✅' }, { n: 'Venda/CTA', p: 'Conversão', e: '💰' },
          { n: 'Prova Social', p: 'Confiança', e: '⭐' },
        ].map(pl => (
          <View key={pl.n} style={s.plRow}><Text style={{ fontSize: 16 }}>{pl.e}</Text><Text style={s.plName}>{pl.n}</Text><Text style={s.plPurpose}>{pl.p}</Text></View>
        ))}</View>

        <TouchableOpacity testID="logout-btn" style={s.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={18} color={COLORS.error} /><Text style={s.logoutText}>Sair da Conta</Text>
        </TouchableOpacity>
        <Text style={s.version}>KREATOR v2.0 · Powered by IA</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 20, paddingBottom: 60 },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.textMain, marginBottom: 20 },
  userCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 16, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2 },
  avatar: { width: 52, height: 52, borderRadius: 14, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  userName: { fontSize: 18, fontWeight: '700', color: COLORS.textMain },
  userEmail: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  editBtn: { width: 38, height: 38, borderRadius: 10, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  editCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 20, marginBottom: 24, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2 },
  fl: { fontSize: 13, fontWeight: '600', color: COLORS.textMuted, marginBottom: 6, marginTop: 12 },
  fi: { backgroundColor: COLORS.background, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border, padding: 12, color: COLORS.textMain, fontSize: 14 },
  saveBtn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 20 },
  saveBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  section: { fontSize: 16, fontWeight: '700', color: COLORS.textMain, marginBottom: 12, marginTop: 8 },
  funnelCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 24, gap: 16, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2 },
  weekRow: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  weekNum: { width: 30, height: 30, borderRadius: 8, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  weekNumText: { fontSize: 14, fontWeight: '800', color: COLORS.white },
  weekLabel: { fontSize: 14, fontWeight: '700', color: COLORS.textMain },
  weekPillars: { fontSize: 12, color: COLORS.primary, marginTop: 2 },
  weekDesc: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  pillarsCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 24, gap: 10, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2 },
  plRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  plName: { flex: 1, fontSize: 14, fontWeight: '600', color: COLORS.textMain },
  plPurpose: { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: COLORS.white, borderRadius: 14, borderWidth: 1, borderColor: COLORS.errorLight, padding: 16, marginBottom: 16 },
  logoutText: { fontSize: 14, fontWeight: '600', color: COLORS.error },
  version: { textAlign: 'center', fontSize: 12, color: COLORS.textLight, marginTop: 8 },
});
