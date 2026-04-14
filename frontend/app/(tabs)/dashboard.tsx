import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, RefreshControl, Switch
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { COLORS, STATUS_COLORS, STATUS_LABELS, PILLARS } from '../../src/constants/theme';

export default function DashboardScreen() {
  const { user, updateUser } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toggling, setToggling] = useState(false);

  const loadDashboard = async () => {
    if (!user?.token) return;
    try {
      const d = await api.getDashboard(user.token);
      setData(d);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { loadDashboard(); }, [user?.token]));

  const handleToggleSales = async () => {
    if (!user?.token || toggling) return;
    setToggling(true);
    try {
      const res = await api.toggleSalesMode(user.token);
      updateUser({ sales_mode: res.sales_mode });
      setData((prev: any) => prev ? { ...prev, sales_mode: res.sales_mode } : prev);
    } catch (e) {
      console.error(e);
    } finally {
      setToggling(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const weekLabels: Record<number, string> = {
    1: 'Autoridade + Conexão',
    2: 'Valor + Confiança',
    3: 'Desejo + Urgência',
    4: 'Conversão',
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadDashboard(); }} tintColor={COLORS.primary} />}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Olá,</Text>
            <Text style={styles.userName}>{data?.user_name || user?.name || 'PT'}</Text>
          </View>
          <View style={styles.logoSmall}>
            <Ionicons name="flash" size={24} color={COLORS.primary} />
          </View>
        </View>

        {/* Week Indicator */}
        <View style={styles.weekCard}>
          <View style={styles.weekRow}>
            <Ionicons name="calendar-outline" size={18} color={COLORS.primary} />
            <Text style={styles.weekLabel}>SEMANA {data?.current_week || 1}</Text>
          </View>
          <Text style={styles.weekPhase}>{data?.week_label || weekLabels[1]}</Text>
          <View style={styles.weekDots}>
            {[1, 2, 3, 4].map(w => (
              <View key={w} style={[styles.weekDot, w === (data?.current_week || 1) && styles.weekDotActive]} />
            ))}
          </View>
        </View>

        {/* Sales Toggle */}
        <View style={styles.toggleCard}>
          <View style={styles.toggleLeft}>
            <Ionicons name="megaphone" size={22} color={data?.sales_mode ? COLORS.primary : COLORS.textMuted} />
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleTitle}>MODO VENDA</Text>
              <Text style={styles.toggleDesc}>
                {data?.sales_mode ? 'CTAs de venda ativos' : 'Apenas conteúdo de valor'}
              </Text>
            </View>
          </View>
          <Switch
            testID="sales-toggle"
            value={data?.sales_mode || false}
            onValueChange={handleToggleSales}
            disabled={toggling}
            trackColor={{ false: COLORS.border, true: COLORS.primary + '60' }}
            thumbColor={data?.sales_mode ? COLORS.primary : COLORS.textMuted}
          />
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <TouchableOpacity
            testID="stat-total-scripts"
            style={styles.statCard}
            onPress={() => router.push('/(tabs)/scripts')}
          >
            <Text style={styles.statNumber}>{data?.total_scripts || 0}</Text>
            <Text style={styles.statLabel}>Roteiros</Text>
          </TouchableOpacity>
          <TouchableOpacity
            testID="stat-published"
            style={styles.statCard}
            onPress={() => router.push('/(tabs)/metrics')}
          >
            <Text style={[styles.statNumber, { color: COLORS.calendarPublished }]}>{data?.published || 0}</Text>
            <Text style={styles.statLabel}>Publicados</Text>
          </TouchableOpacity>
          <TouchableOpacity
            testID="stat-today"
            style={styles.statCard}
            onPress={() => router.push('/(tabs)/calendar')}
          >
            <Text style={[styles.statNumber, { color: COLORS.calendarPlanned }]}>{data?.today_items || 0}</Text>
            <Text style={styles.statLabel}>Hoje</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>AÇÕES RÁPIDAS</Text>
        <View style={styles.actionsRow}>
          <TouchableOpacity testID="quick-new-script" style={styles.actionBtn} onPress={() => router.push('/(tabs)/scripts')}>
            <View style={[styles.actionIcon, { backgroundColor: COLORS.primary + '15' }]}>
              <Ionicons name="add" size={24} color={COLORS.primary} />
            </View>
            <Text style={styles.actionText}>Novo Roteiro</Text>
          </TouchableOpacity>
          <TouchableOpacity testID="quick-calendar" style={styles.actionBtn} onPress={() => router.push('/(tabs)/calendar')}>
            <View style={[styles.actionIcon, { backgroundColor: COLORS.calendarPlanned + '15' }]}>
              <Ionicons name="calendar" size={24} color={COLORS.calendarPlanned} />
            </View>
            <Text style={styles.actionText}>Calendário</Text>
          </TouchableOpacity>
          <TouchableOpacity testID="quick-metrics" style={styles.actionBtn} onPress={() => router.push('/(tabs)/metrics')}>
            <View style={[styles.actionIcon, { backgroundColor: COLORS.calendarPublished + '15' }]}>
              <Ionicons name="trending-up" size={24} color={COLORS.calendarPublished} />
            </View>
            <Text style={styles.actionText}>Métricas</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Scripts */}
        <Text style={styles.sectionTitle}>ROTEIROS RECENTES</Text>
        {(!data?.recent_scripts || data.recent_scripts.length === 0) ? (
          <View style={styles.emptyCard}>
            <Ionicons name="document-text-outline" size={32} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>Nenhum roteiro ainda</Text>
            <TouchableOpacity
              testID="empty-create-script"
              style={styles.emptyBtn}
              onPress={() => router.push('/(tabs)/scripts')}
            >
              <Text style={styles.emptyBtnText}>Criar Primeiro Roteiro</Text>
            </TouchableOpacity>
          </View>
        ) : (
          data.recent_scripts.map((s: any) => (
            <TouchableOpacity
              testID={`recent-script-${s._id}`}
              key={s._id}
              style={styles.scriptRow}
              onPress={() => router.push({ pathname: '/script-detail', params: { id: s._id } })}
            >
              <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[s.status] || COLORS.textMuted }]} />
              <View style={styles.scriptInfo}>
                <Text style={styles.scriptPillar}>{s.pillar_name}</Text>
                <Text style={styles.scriptTopic} numberOfLines={1}>{s.topic}</Text>
              </View>
              <View style={styles.scriptStatusBadge}>
                <Text style={[styles.scriptStatusText, { color: STATUS_COLORS[s.status] || COLORS.textMuted }]}>
                  {STATUS_LABELS[s.status] || s.status}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { padding: 20, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  greeting: { fontSize: 14, color: COLORS.textMuted },
  userName: { fontSize: 26, fontWeight: '900', color: COLORS.textMain, letterSpacing: 1 },
  logoSmall: {
    width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.surface,
    borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center',
  },
  weekCard: {
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 16, marginBottom: 16,
  },
  weekRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  weekLabel: { fontSize: 12, fontWeight: '800', color: COLORS.primary, letterSpacing: 2 },
  weekPhase: { fontSize: 18, fontWeight: '700', color: COLORS.textMain, marginBottom: 10 },
  weekDots: { flexDirection: 'row', gap: 8 },
  weekDot: { width: 32, height: 4, borderRadius: 2, backgroundColor: COLORS.border },
  weekDotActive: { backgroundColor: COLORS.primary },
  toggleCard: {
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16,
  },
  toggleLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  toggleInfo: {},
  toggleTitle: { fontSize: 12, fontWeight: '800', color: COLORS.textMain, letterSpacing: 2 },
  toggleDesc: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  statsGrid: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  statCard: {
    flex: 1, backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1,
    borderColor: COLORS.border, padding: 16, alignItems: 'center',
  },
  statNumber: { fontSize: 28, fontWeight: '900', color: COLORS.primary },
  statLabel: { fontSize: 11, color: COLORS.textMuted, marginTop: 4, textTransform: 'uppercase', letterSpacing: 1 },
  sectionTitle: {
    fontSize: 12, fontWeight: '800', color: COLORS.textMuted,
    letterSpacing: 2, marginBottom: 12, textTransform: 'uppercase',
  },
  actionsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  actionBtn: { flex: 1, alignItems: 'center', gap: 8 },
  actionIcon: {
    width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  actionText: { fontSize: 11, color: COLORS.textMuted, textAlign: 'center' },
  emptyCard: {
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 32, alignItems: 'center', gap: 12,
  },
  emptyText: { fontSize: 14, color: COLORS.textMuted },
  emptyBtn: { backgroundColor: COLORS.primary, borderRadius: 6, paddingHorizontal: 20, paddingVertical: 10, marginTop: 4 },
  emptyBtnText: { color: COLORS.black, fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  scriptRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 14, marginBottom: 8,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  scriptInfo: { flex: 1 },
  scriptPillar: { fontSize: 13, fontWeight: '700', color: COLORS.textMain },
  scriptTopic: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  scriptStatusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, backgroundColor: COLORS.background },
  scriptStatusText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
});
