import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl,
} from 'react-native';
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

  const loadMetrics = async () => {
    if (!user?.token) return;
    try {
      const summary = await api.getMetricsSummary(user.token);
      setData(summary);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { loadMetrics(); }, [user?.token]));

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const statCards = [
    { label: 'Total Roteiros', value: data?.total_scripts || 0, icon: 'document-text', color: COLORS.primary },
    { label: 'Taxa Execução', value: `${data?.execution_rate || 0}%`, icon: 'checkmark-done', color: COLORS.calendarRecorded },
    { label: 'Taxa Publicação', value: `${data?.publication_rate || 0}%`, icon: 'rocket', color: COLORS.calendarPublished },
  ];

  const statusItems = [
    { label: 'Planejados', value: data?.by_status?.planejado || 0, color: COLORS.calendarPlanned },
    { label: 'Gravados', value: data?.by_status?.gravado || 0, color: COLORS.calendarRecorded },
    { label: 'Editados', value: data?.by_status?.editado || 0, color: COLORS.calendarEdited },
    { label: 'Publicados', value: data?.by_status?.publicado || 0, color: COLORS.calendarPublished },
  ];

  const totalForBar = Math.max(data?.total_scripts || 1, 1);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadMetrics(); }} tintColor={COLORS.primary} />}
        contentContainerStyle={styles.scrollContent}
      >
        <Text style={styles.pageTitle}>MÉTRICAS</Text>
        <Text style={styles.pageSubtitle}>Dashboard de Performance</Text>

        {/* Main Stats */}
        <View style={styles.statsRow}>
          {statCards.map((s) => (
            <View key={s.label} testID={`metric-${s.label}`} style={styles.statCard}>
              <Ionicons name={s.icon as any} size={22} color={s.color} />
              <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Funnel Status */}
        <Text style={styles.sectionTitle}>FUNIL DE PRODUÇÃO</Text>
        <View style={styles.funnelCard}>
          {statusItems.map((s) => (
            <View key={s.label} style={styles.funnelRow}>
              <View style={styles.funnelLabelRow}>
                <View style={[styles.funnelDot, { backgroundColor: s.color }]} />
                <Text style={styles.funnelLabel}>{s.label}</Text>
                <Text style={[styles.funnelValue, { color: s.color }]}>{s.value}</Text>
              </View>
              <View style={styles.funnelBarBg}>
                <View style={[styles.funnelBar, { backgroundColor: s.color, width: `${Math.max((s.value / totalForBar) * 100, 2)}%` }]} />
              </View>
            </View>
          ))}
        </View>

        {/* Pillar Distribution */}
        <Text style={styles.sectionTitle}>PILARES MAIS USADOS</Text>
        {data?.pillar_counts && Object.keys(data.pillar_counts).length > 0 ? (
          <View style={styles.pillarCard}>
            {Object.entries(data.pillar_counts).map(([name, count]: [string, any]) => (
              <View key={name} style={styles.pillarRow}>
                <Text style={styles.pillarName}>{name}</Text>
                <View style={styles.pillarBarBg}>
                  <View style={[styles.pillarBar, { width: `${Math.max((count / (data?.total_scripts || 1)) * 100, 5)}%` }]} />
                </View>
                <Text style={styles.pillarCount}>{count}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons name="analytics-outline" size={32} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>Gere roteiros para ver os dados</Text>
          </View>
        )}

        {/* Engagement */}
        <Text style={styles.sectionTitle}>ENGAJAMENTO</Text>
        <View style={styles.engageGrid}>
          {[
            { label: 'Views', value: data?.engagement?.total_views || 0, icon: 'eye' },
            { label: 'Curtidas', value: data?.engagement?.total_likes || 0, icon: 'heart' },
            { label: 'Comentários', value: data?.engagement?.total_comments || 0, icon: 'chatbubble' },
            { label: 'Salvos', value: data?.engagement?.total_saves || 0, icon: 'bookmark' },
            { label: 'DMs', value: data?.engagement?.total_dms || 0, icon: 'mail' },
            { label: 'Vendas', value: data?.engagement?.total_sales || 0, icon: 'cash' },
          ].map((e) => (
            <View key={e.label} testID={`engage-${e.label}`} style={styles.engageCard}>
              <Ionicons name={e.icon as any} size={18} color={COLORS.primary} />
              <Text style={styles.engageValue}>{e.value}</Text>
              <Text style={styles.engageLabel}>{e.label}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { padding: 20, paddingBottom: 40 },
  pageTitle: { fontSize: 28, fontWeight: '900', color: COLORS.textMain, letterSpacing: 2 },
  pageSubtitle: { fontSize: 14, color: COLORS.textMuted, marginBottom: 20, marginTop: 4 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  statCard: {
    flex: 1, backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 16, alignItems: 'center', gap: 6,
  },
  statValue: { fontSize: 24, fontWeight: '900' },
  statLabel: { fontSize: 10, color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 1, textAlign: 'center' },
  sectionTitle: { fontSize: 12, fontWeight: '800', color: COLORS.textMuted, letterSpacing: 2, marginBottom: 12 },
  funnelCard: {
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 16, marginBottom: 24, gap: 14,
  },
  funnelRow: { gap: 6 },
  funnelLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  funnelDot: { width: 8, height: 8, borderRadius: 4 },
  funnelLabel: { flex: 1, fontSize: 13, fontWeight: '600', color: COLORS.textMain },
  funnelValue: { fontSize: 14, fontWeight: '800' },
  funnelBarBg: { height: 6, backgroundColor: COLORS.background, borderRadius: 3 },
  funnelBar: { height: 6, borderRadius: 3 },
  pillarCard: {
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 16, marginBottom: 24, gap: 12,
  },
  pillarRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pillarName: { fontSize: 12, fontWeight: '700', color: COLORS.textMain, width: 80 },
  pillarBarBg: { flex: 1, height: 8, backgroundColor: COLORS.background, borderRadius: 4 },
  pillarBar: { height: 8, borderRadius: 4, backgroundColor: COLORS.primary },
  pillarCount: { fontSize: 13, fontWeight: '800', color: COLORS.primary, width: 30, textAlign: 'right' },
  emptyCard: {
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 32, alignItems: 'center', gap: 12, marginBottom: 24,
  },
  emptyText: { fontSize: 14, color: COLORS.textMuted },
  engageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  engageCard: {
    width: '31%' as any, backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1,
    borderColor: COLORS.border, padding: 14, alignItems: 'center', gap: 4, flexGrow: 1, minWidth: 100,
  },
  engageValue: { fontSize: 20, fontWeight: '900', color: COLORS.textMain },
  engageLabel: { fontSize: 10, color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 1 },
});
