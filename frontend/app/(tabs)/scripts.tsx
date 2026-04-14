import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator, RefreshControl, Modal, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { COLORS, PILLARS, STATUS_COLORS, STATUS_LABELS } from '../../src/constants/theme';

export default function ScriptsScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [scripts, setScripts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showGen, setShowGen] = useState(false);
  const [selPillar, setSelPillar] = useState('');
  const [topic, setTopic] = useState('');
  const [salesMode, setSalesMode] = useState(false);
  const [weeklyGoal, setWeeklyGoal] = useState('');
  const [generating, setGenerating] = useState(false);
  const [inspirations, setInspirations] = useState<string[]>([]);
  const [loadingInspo, setLoadingInspo] = useState(false);

  const load = async () => {
    if (!user?.token) return;
    try { setScripts(await api.getScripts(user.token)); } catch (e) { console.error(e); }
    finally { setLoading(false); setRefreshing(false); }
  };
  useFocusEffect(useCallback(() => { load(); }, [user?.token]));

  const openGen = async (key: string) => {
    setSelPillar(key); setSalesMode(user?.sales_mode || false); setTopic(''); setShowGen(true);
    setLoadingInspo(true);
    try { const r = await api.getInspirations(key, user?.token || ''); setInspirations(r.inspirations || []); }
    catch { setInspirations([]); } finally { setLoadingInspo(false); }
  };

  const handleGen = async () => {
    if (!selPillar || !user?.token) return;
    setGenerating(true);
    try {
      const r = await api.generateScript({ pillar: selPillar, topic, sales_mode: salesMode, weekly_goal: weeklyGoal }, user.token);
      setShowGen(false); setSelPillar(''); setTopic('');
      router.push({ pathname: '/script-detail', params: { id: r._id } });
    } catch (e: any) { Alert.alert('Erro', e.message); } finally { setGenerating(false); }
  };

  if (loading) return (<SafeAreaView style={st.container}><View style={st.centered}><ActivityIndicator size="large" color={COLORS.primary} /></View></SafeAreaView>);

  return (
    <SafeAreaView style={st.container}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.primary} />} contentContainerStyle={st.scroll}>
        <Text style={st.title}>Roteiros</Text>
        <Text style={st.sub}>Escolha um pilar para criar</Text>
        <View style={st.pillarsGrid}>
          {PILLARS.map(p => (
            <TouchableOpacity testID={`pillar-${p.key}`} key={p.key} style={st.pillarCard} onPress={() => openGen(p.key)} activeOpacity={0.7}>
              <View style={[st.pillarEmoji, { backgroundColor: p.color + '12' }]}><Text style={{ fontSize: 22 }}>{p.emoji}</Text></View>
              <Text style={st.pillarName}>{p.name}</Text>
              <Text style={st.pillarDesc} numberOfLines={1}>{p.description}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {scripts.length > 0 && (<><Text style={st.section}>Meus Roteiros</Text>
          {scripts.map(sc => (
            <TouchableOpacity testID={`script-${sc._id}`} key={sc._id} style={st.row} onPress={() => router.push({ pathname: '/script-detail', params: { id: sc._id } })}>
              <View style={[st.dot, { backgroundColor: STATUS_COLORS[sc.status] }]} />
              <View style={{ flex: 1 }}><Text style={st.rowPillar}>{sc.pillar_name}</Text><Text style={st.rowTopic} numberOfLines={1}>{sc.topic}</Text></View>
              {sc.scheduled_date && <Text style={st.schedBadge}>📅 {sc.scheduled_date.slice(5)}{sc.scheduled_time ? ` ${sc.scheduled_time}` : ''}</Text>}
              <View style={[st.statusPill, { backgroundColor: (STATUS_COLORS[sc.status] || COLORS.textLight) + '15' }]}><Text style={[st.statusPillText, { color: STATUS_COLORS[sc.status] }]}>{STATUS_LABELS[sc.status]}</Text></View>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textLight} />
            </TouchableOpacity>
          ))}
        </>)}
      </ScrollView>

      <Modal visible={showGen} animationType="slide" transparent>
        <View style={st.modalOv}>
          <View style={st.modalC}>
            <View style={st.modalH}><Text style={st.modalT}>Gerar Roteiro</Text><TouchableOpacity testID="close-gen" onPress={() => setShowGen(false)}><Ionicons name="close" size={24} color={COLORS.textMuted} /></TouchableOpacity></View>
            <View style={[st.pillarBadgeLg, { backgroundColor: (PILLARS.find(p=>p.key===selPillar)?.color || COLORS.primary) + '12' }]}>
              <Text style={{ fontSize: 20 }}>{PILLARS.find(p=>p.key===selPillar)?.emoji}</Text><Text style={[st.pillarBadgeText, { color: PILLARS.find(p=>p.key===selPillar)?.color }]}>{PILLARS.find(p=>p.key===selPillar)?.name}</Text>
            </View>

            <Text style={st.fieldLabel}>Inspirações</Text>
            {loadingInspo ? <ActivityIndicator size="small" color={COLORS.primary} style={{ marginBottom: 12 }} /> :
              <View style={st.inspoList}>{inspirations.map((ins, i) => (
                <TouchableOpacity key={i} testID={`inspo-${i}`} style={st.inspoChip} onPress={() => setTopic(ins)}>
                  <Ionicons name="sparkles" size={14} color={COLORS.primary} /><Text style={st.inspoText} numberOfLines={2}>{ins}</Text>
                </TouchableOpacity>
              ))}</View>
            }

            <Text style={st.fieldLabel}>Tema/Tópico</Text>
            <TextInput testID="script-topic-input" style={st.modalInput} placeholder="Ex: Agachamento correto..." placeholderTextColor={COLORS.textLight} value={topic} onChangeText={setTopic} />
            <View style={st.toggleRow}>
              <Text style={st.fieldLabel}>Modo Venda</Text>
              <TouchableOpacity testID="gen-sales-toggle" style={[st.togglePill, salesMode && st.togglePillActive]} onPress={() => setSalesMode(!salesMode)}>
                <Text style={[st.togglePillText, salesMode && { color: COLORS.white }]}>{salesMode ? 'ON' : 'OFF'}</Text>
              </TouchableOpacity>
            </View>
            {salesMode && (<><Text style={st.fieldLabel}>Meta Semanal</Text><TextInput testID="weekly-goal" style={st.modalInput} placeholder="Ex: Consultoria online..." placeholderTextColor={COLORS.textLight} value={weeklyGoal} onChangeText={setWeeklyGoal} /></>)}
            <TouchableOpacity testID="generate-btn" style={[st.genBtn, generating && { opacity: 0.6 }]} onPress={handleGen} disabled={generating}>
              {generating ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><ActivityIndicator color={COLORS.white} /><Text style={st.genBtnText}>Gerando com IA...</Text></View> : <Text style={st.genBtnText}>Gerar Roteiro</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.textMain },
  sub: { fontSize: 14, color: COLORS.textMuted, marginBottom: 20, marginTop: 4 },
  pillarsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 28 },
  pillarCard: { width: '47%' as any, backgroundColor: COLORS.white, borderRadius: 16, padding: 16, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2, flexGrow: 1, minWidth: 150 },
  pillarEmoji: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  pillarName: { fontSize: 14, fontWeight: '700', color: COLORS.textMain },
  pillarDesc: { fontSize: 12, color: COLORS.textMuted, marginTop: 3 },
  section: { fontSize: 16, fontWeight: '700', color: COLORS.textMain, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.white, borderRadius: 14, padding: 14, marginBottom: 8, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 4, elevation: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  rowPillar: { fontSize: 14, fontWeight: '600', color: COLORS.textMain },
  rowTopic: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  schedBadge: { fontSize: 10, color: COLORS.primary, fontWeight: '600', backgroundColor: COLORS.primaryLight, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statusPillText: { fontSize: 10, fontWeight: '700' },
  modalOv: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalC: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalH: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalT: { fontSize: 20, fontWeight: '700', color: COLORS.textMain },
  pillarBadgeLg: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, alignSelf: 'flex-start', marginBottom: 16 },
  pillarBadgeText: { fontSize: 14, fontWeight: '700' },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textMuted, marginBottom: 8 },
  inspoList: { gap: 6, marginBottom: 16 },
  inspoChip: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: COLORS.primaryLight, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10 },
  inspoText: { fontSize: 13, color: COLORS.textSecondary, flex: 1 },
  modalInput: { backgroundColor: COLORS.background, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, padding: 14, color: COLORS.textMain, fontSize: 14, marginBottom: 16 },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  togglePill: { paddingHorizontal: 20, paddingVertical: 8, borderRadius: 10, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border },
  togglePillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  togglePillText: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted },
  genBtn: { backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center', shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 6, elevation: 4 },
  genBtnText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
});
