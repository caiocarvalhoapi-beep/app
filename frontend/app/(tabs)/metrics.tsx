import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { COLORS } from '../../src/constants/theme';

export default function MetricsScreen() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    if (!user?.token) return;
    try { setData(await api.getMetricsSummary(user.token)); } catch (e) { console.error(e); }
    finally { setLoading(false); setRefreshing(false); }
  };
  useFocusEffect(useCallback(() => { load(); }, [user?.token]));

  if (loading) return (<SafeAreaView style={s.container}><View style={s.centered}><ActivityIndicator size="large" color={COLORS.primary} /></View></SafeAreaView>);

  const totalBar = Math.max(data?.total_scripts || 1, 1);
  const stats = [
    { label: 'Total', val: data?.total_scripts || 0, icon: 'document-text', color: COLORS.primary },
    { label: 'Execução', val: `${data?.execution_rate || 0}%`, icon: 'checkmark-done', color: COLORS.calendarRecorded },
    { label: 'Publicação', val: `${data?.publication_rate || 0}%`, icon: 'rocket', color: COLORS.calendarPublished },
  ];
  const funnel = [
    { label: 'Planejados', val: data?.by_status?.planejado || 0, color: COLORS.calendarPlanned },
    { label: 'Gravados', val: data?.by_status?.gravado || 0, color: COLORS.calendarRecorded },
    { label: 'Editados', val: data?.by_status?.editado || 0, color: COLORS.calendarEdited },
    { label: 'Publicados', val: data?.by_status?.publicado || 0, color: COLORS.calendarPublished },
  ];

  return (
    <SafeAreaView style={s.container}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.primary} />} contentContainerStyle={s.scroll}>
        <Text style={s.title}>Métricas</Text><Text style={s.sub}>Dashboard de Performance</Text>
        <View style={s.statsRow}>{stats.map(st => (
          <View key={st.label} testID={`metric-${st.label}`} style={s.statCard}>
            <View style={[s.statIcon, { backgroundColor: st.color + '12' }]}><Ionicons name={st.icon as any} size={18} color={st.color} /></View>
            <Text style={[s.statVal, { color: st.color }]}>{st.val}</Text><Text style={s.statLabel}>{st.label}</Text>
          </View>
        ))}</View>

        <Text style={s.section}>Funil de Produção</Text>
        <View style={s.funnelCard}>{funnel.map(f => (
          <View key={f.label} style={s.funnelRow}>
            <View style={s.funnelTop}><View style={[s.funnelDot, { backgroundColor: f.color }]} /><Text style={s.funnelLabel}>{f.label}</Text><Text style={[s.funnelVal, { color: f.color }]}>{f.val}</Text></View>
            <View style={s.barBg}><View style={[s.bar, { backgroundColor: f.color, width: `${Math.max((f.val / totalBar) * 100, 3)}%` }]} /></View>
          </View>
        ))}</View>

        <Text style={s.section}>Pilares Mais Usados</Text>
        {data?.pillar_counts && Object.keys(data.pillar_counts).length > 0 ? (
          <View style={s.pillarCard}>{Object.entries(data.pillar_counts).map(([n, c]: [string, any]) => (
            <View key={n} style={s.pillarRow}><Text style={s.pillarName}>{n}</Text><View style={s.barBg}><View style={[s.bar, { width: `${Math.max((c / totalBar) * 100, 5)}%` }]} /></View><Text style={s.pillarCount}>{c}</Text></View>
          ))}</View>
        ) : <View style={s.empty}><Ionicons name="analytics-outline" size={28} color={COLORS.textLight} /><Text style={s.emptyText}>Gere roteiros para ver dados</Text></View>}

        <Text style={s.section}>Engajamento</Text>
        <View style={s.engGrid}>{[
          { label: 'Views', val: data?.engagement?.total_views || 0, icon: 'eye' },
          { label: 'Curtidas', val: data?.engagement?.total_likes || 0, icon: 'heart' },
          { label: 'Comentários', val: data?.engagement?.total_comments || 0, icon: 'chatbubble' },
          { label: 'Salvos', val: data?.engagement?.total_saves || 0, icon: 'bookmark' },
          { label: 'DMs', val: data?.engagement?.total_dms || 0, icon: 'mail' },
          { label: 'Vendas', val: data?.engagement?.total_sales || 0, icon: 'cash' },
        ].map(e => (
          <View key={e.label} testID={`eng-${e.label}`} style={s.engCard}>
            <Ionicons name={e.icon as any} size={16} color={COLORS.primary} /><Text style={s.engVal}>{e.val}</Text><Text style={s.engLabel}>{e.label}</Text>
          </View>
        ))}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.textMain },
  sub: { fontSize: 14, color: COLORS.textMuted, marginBottom: 20, marginTop: 4 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  statCard: { flex: 1, backgroundColor: COLORS.white, borderRadius: 16, padding: 14, alignItems: 'center', gap: 6, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2 },
  statIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  statVal: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 11, color: COLORS.textMuted, textAlign: 'center' },
  section: { fontSize: 16, fontWeight: '700', color: COLORS.textMain, marginBottom: 12 },
  funnelCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 24, gap: 14, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2 },
  funnelRow: { gap: 6 },
  funnelTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  funnelDot: { width: 8, height: 8, borderRadius: 4 },
  funnelLabel: { flex: 1, fontSize: 13, fontWeight: '600', color: COLORS.textMain },
  funnelVal: { fontSize: 14, fontWeight: '700' },
  barBg: { height: 6, backgroundColor: COLORS.background, borderRadius: 3 },
  bar: { height: 6, borderRadius: 3, backgroundColor: COLORS.primary },
  pillarCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 24, gap: 12, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2 },
  pillarRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pillarName: { fontSize: 12, fontWeight: '600', color: COLORS.textMain, width: 80 },
  pillarCount: { fontSize: 13, fontWeight: '700', color: COLORS.primary, width: 30, textAlign: 'right' },
  empty: { backgroundColor: COLORS.white, borderRadius: 16, padding: 32, alignItems: 'center', gap: 10, marginBottom: 24, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 4, elevation: 1 },
  emptyText: { fontSize: 14, color: COLORS.textMuted },
  engGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  engCard: { width: '31%' as any, backgroundColor: COLORS.white, borderRadius: 14, padding: 14, alignItems: 'center', gap: 4, flexGrow: 1, minWidth: 100, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 4, elevation: 1 },
  engVal: { fontSize: 18, fontWeight: '800', color: COLORS.textMain },
  engLabel: { fontSize: 10, color: COLORS.textMuted },
});
