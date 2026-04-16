import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, RefreshControl, Switch, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { COLORS, STATUS_COLORS, STATUS_LABELS } from '../../src/constants/theme';
import PaywallModal from '../../src/components/PaywallModal';

export default function DashboardScreen() {
  const { user, updateUser } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [paywallFeature, setPaywallFeature] = useState('');

  const loadDashboard = async () => {
    if (!user?.token) return;
    try { setData(await api.getDashboard(user.token)); } catch (e) { console.error(e); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useFocusEffect(useCallback(() => { loadDashboard(); }, [user?.token]));

  const handleToggleSales = async () => {
    if (!user?.token || toggling) return;
    const plan = data?.plan;
    if (plan && !plan.is_pro) {
      setPaywallFeature('Toggle de venda é exclusivo do plano PRO');
      setShowPaywall(true);
      return;
    }
    setToggling(true);
    try {
      const res = await api.toggleSalesMode(user.token);
      updateUser({ sales_mode: res.sales_mode });
      setData((p: any) => p ? { ...p, sales_mode: res.sales_mode } : p);
    } catch (e: any) {
      if (e.message?.includes('PRO')) { setPaywallFeature(e.message); setShowPaywall(true); }
      else console.error(e);
    } finally { setToggling(false); }
  };

  const handleUpgrade = async () => {
    if (!user?.token) return;
    try {
      await api.upgradePlan(user.token);
      setShowPaywall(false);
      loadDashboard();
      Alert.alert('Sucesso!', 'Upgrade para PRO realizado!');
    } catch (e: any) { Alert.alert('Erro', e.message); }
  };

  if (loading) return (<SafeAreaView style={s.container}><View style={s.centered}><ActivityIndicator size="large" color={COLORS.primary} /></View></SafeAreaView>);

  const wk: Record<number, string> = { 1: 'Autoridade + Conexão', 2: 'Valor + Confiança', 3: 'Desejo + Urgência', 4: 'Conversão' };
  const plan = data?.plan;
  const isPro = plan?.is_pro;
  const remaining = plan?.remaining ?? 5;
  const limit = plan?.limit ?? 5;

  return (
    <SafeAreaView style={s.container}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadDashboard(); }} tintColor={COLORS.primary} />} contentContainerStyle={s.scroll}>
        <View style={s.header}>
          <View><Text style={s.greeting}>Olá,</Text><Text style={s.userName}>{data?.user_name || 'PT'}</Text></View>
          <View style={s.logoSmall}><Ionicons name="flash" size={20} color={COLORS.white} /></View>
        </View>

        <View style={s.weekCard}>
          <View style={s.weekTop}><View style={s.weekBadge}><Text style={s.weekBadgeText}>Semana {data?.current_week || 1}</Text></View>
            {plan?.plan === 'trial' && <View style={[s.weekBadge, { backgroundColor: '#FEF3C7' }]}><Text style={[s.weekBadgeText, { color: '#92400E' }]}>Trial · {plan.trial_days_left}d</Text></View>}
            {isPro && <View style={[s.weekBadge, { backgroundColor: COLORS.primaryLight }]}><Text style={[s.weekBadgeText, { color: COLORS.primaryDark }]}>PRO</Text></View>}
          </View>
          <Text style={s.weekPhase}>{data?.week_label || wk[1]}</Text>
          <View style={s.weekDots}>{[1,2,3,4].map(w => <View key={w} style={[s.weekDot, w <= (data?.current_week || 1) && s.weekDotActive]} />)}</View>
        </View>

        {/* Week 4 Alert */}
        {(data?.current_week === 4 && !data?.sales_mode) && (
          <View testID="week4-alert" style={s.week4Alert}>
            <Ionicons name="warning" size={16} color="#92400E" />
            <Text style={s.week4Text}>Você está na semana de conversão. Considere ativar o modo venda.</Text>
          </View>
        )}

        {/* Plan Counter (Free only) */}
        {!isPro && (
          <TouchableOpacity testID="plan-counter" style={s.planCard} onPress={() => { setPaywallFeature('Desbloqueie roteiros ilimitados com o plano PRO'); setShowPaywall(true); }}>
            <View style={s.planLeft}>
              <Text style={s.planLabel}>Roteiros restantes</Text>
              <Text style={s.planCount}>{Math.max(remaining, 0)}<Text style={s.planTotal}>/{limit}</Text></Text>
            </View>
            <View style={s.planBarBg}><View style={[s.planBar, { width: `${Math.max(((limit - Math.max(remaining, 0)) / limit) * 100, 0)}%` }]} /></View>
            <View style={s.proUpgrade}><Ionicons name="flash" size={14} color={COLORS.white} /><Text style={s.proUpgradeText}>PRO</Text></View>
          </TouchableOpacity>
        )}

        <View style={s.toggleCard}>
          <View style={s.toggleLeft}>
            <View style={[s.toggleIcon, data?.sales_mode && s.toggleIconActive]}><Ionicons name="megaphone" size={18} color={data?.sales_mode ? COLORS.white : COLORS.textMuted} /></View>
            <View><Text style={s.toggleTitle}>Modo Venda</Text><Text style={s.toggleDesc}>{data?.sales_mode ? 'CTAs ativos nos roteiros' : 'Apenas conteúdo de valor'}</Text></View>
          </View>
          <Switch testID="sales-toggle" value={data?.sales_mode || false} onValueChange={handleToggleSales} disabled={toggling} trackColor={{ false: COLORS.border, true: COLORS.primaryLight }} thumbColor={data?.sales_mode ? COLORS.primary : COLORS.textLight} />
        </View>

        <View style={s.statsGrid}>
          {[
            { label: 'Roteiros', val: data?.total_scripts || 0, color: COLORS.primary, icon: 'document-text', route: '/(tabs)/scripts' },
            { label: 'Publicados', val: data?.published || 0, color: COLORS.calendarPublished, icon: 'checkmark-circle', route: '/(tabs)/metrics' },
            { label: 'Gravados', val: data?.recorded || 0, color: COLORS.calendarRecorded, icon: 'videocam', route: '/(tabs)/scripts' },
            { label: 'Hoje', val: data?.today_items || 0, color: COLORS.calendarPlanned, icon: 'today', route: '/(tabs)/calendar' },
          ].map(st => (
            <TouchableOpacity key={st.label} testID={`stat-${st.label}`} style={s.statCard} onPress={() => router.push(st.route as any)}>
              <View style={[s.statIconWrap, { backgroundColor: st.color + '12' }]}><Ionicons name={st.icon as any} size={18} color={st.color} /></View>
              <Text style={[s.statNum, { color: st.color }]}>{st.val}</Text>
              <Text style={s.statLabel}>{st.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={s.section}>Ações Rápidas</Text>
        <View style={s.actionsRow}>
          {[
            { label: 'Novo Roteiro', icon: 'add-circle', color: COLORS.primary, route: '/(tabs)/scripts' },
            { label: 'Agenda', icon: 'calendar', color: COLORS.calendarPlanned, route: '/(tabs)/calendar' },
            { label: 'Métricas', icon: 'trending-up', color: COLORS.calendarPublished, route: '/(tabs)/metrics' },
          ].map(a => (
            <TouchableOpacity key={a.label} testID={`quick-${a.label}`} style={s.actionBtn} onPress={() => router.push(a.route as any)}>
              <View style={[s.actionIcon, { backgroundColor: a.color + '12' }]}><Ionicons name={a.icon as any} size={22} color={a.color} /></View>
              <Text style={s.actionText}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={s.section}>Recentes</Text>
        {(!data?.recent_scripts?.length) ? (
          <View style={s.emptyCard}><Ionicons name="sparkles-outline" size={28} color={COLORS.textLight} /><Text style={s.emptyText}>Crie seu primeiro roteiro!</Text>
            <TouchableOpacity testID="empty-create" style={s.emptyBtn} onPress={() => router.push('/(tabs)/scripts')}><Text style={s.emptyBtnText}>Começar</Text></TouchableOpacity></View>
        ) : data.recent_scripts.map((sc: any) => (
          <TouchableOpacity key={sc._id} testID={`recent-${sc._id}`} style={s.scriptRow} onPress={() => router.push({ pathname: '/script-detail', params: { id: sc._id } })}>
            <View style={[s.statusDot, { backgroundColor: STATUS_COLORS[sc.status] }]} />
            <View style={{ flex: 1 }}><Text style={s.scriptPillar}>{sc.pillar_name}</Text><Text style={s.scriptTopic} numberOfLines={1}>{sc.topic}</Text></View>
            {sc.scheduled_date && <Text style={s.schedText}>📅 {sc.scheduled_date.slice(5)}</Text>}
            <Ionicons name="chevron-forward" size={16} color={COLORS.textLight} />
          </TouchableOpacity>
        ))}
      </ScrollView>
      <PaywallModal visible={showPaywall} onClose={() => setShowPaywall(false)} onUpgrade={handleUpgrade} feature={paywallFeature} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 20, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  greeting: { fontSize: 14, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted },
  userName: { fontSize: 22, fontFamily: 'Poppins_700Bold', color: COLORS.textMain, letterSpacing: -0.5 },
  logoSmall: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  weekCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 18, marginBottom: 14, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2 },
  weekTop: { flexDirection: 'row', marginBottom: 8 },
  weekBadge: { backgroundColor: COLORS.primaryLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  weekBadgeText: { fontSize: 12, fontFamily: 'Poppins_600SemiBold', color: COLORS.primaryDark },
  weekPhase: { fontSize: 20, fontFamily: 'Poppins_700Bold', color: COLORS.textMain, marginBottom: 10 },
  weekDots: { flexDirection: 'row', gap: 6 },
  weekDot: { flex: 1, height: 4, borderRadius: 2, backgroundColor: COLORS.border },
  weekDotActive: { backgroundColor: COLORS.primary },
  toggleCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2 },
  toggleLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  toggleIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' },
  toggleIconActive: { backgroundColor: COLORS.primary },
  toggleTitle: { fontSize: 14, fontFamily: 'Poppins_700Bold', color: COLORS.textMain },
  toggleDesc: { fontSize: 12, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted, marginTop: 1 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  statCard: { width: '47%' as any, backgroundColor: COLORS.white, borderRadius: 16, padding: 16, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2, flexGrow: 1 },
  statIconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  statNum: { fontSize: 28, fontFamily: 'Poppins_700Bold' },
  statLabel: { fontSize: 11, fontFamily: 'Poppins_500Medium', color: COLORS.textMuted, marginTop: 2, textTransform: 'uppercase', letterSpacing: 1.2 },
  section: { fontSize: 16, fontFamily: 'Poppins_700Bold', color: COLORS.textMain, marginBottom: 12 },
  actionsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  actionBtn: { flex: 1, alignItems: 'center', gap: 8 },
  actionIcon: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontSize: 12, color: COLORS.textMuted, textAlign: 'center' },
  emptyCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 32, alignItems: 'center', gap: 10, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2 },
  emptyText: { fontSize: 14, color: COLORS.textMuted },
  emptyBtn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 24, paddingVertical: 10, marginTop: 4 },
  emptyBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  scriptRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.white, borderRadius: 14, padding: 14, marginBottom: 8, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 4, elevation: 1 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  scriptPillar: { fontSize: 14, fontWeight: '600', color: COLORS.textMain },
  scriptTopic: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  schedText: { fontSize: 11, color: COLORS.primary, fontWeight: '600' },
  week4Alert: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FEF3C7', borderRadius: 12, padding: 14, marginBottom: 14 },
  week4Text: { fontSize: 12, fontFamily: 'Poppins_500Medium', color: '#92400E', flex: 1 },
  planCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.white, borderRadius: 14, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: COLORS.border, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 4, elevation: 1 },
  planLeft: {},
  planLabel: { fontSize: 11, fontFamily: 'Poppins_500Medium', color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 1 },
  planCount: { fontSize: 22, fontFamily: 'Poppins_700Bold', color: COLORS.textMain },
  planTotal: { fontSize: 14, fontFamily: 'Poppins_400Regular', color: COLORS.textLight },
  planBarBg: { flex: 1, height: 6, backgroundColor: COLORS.background, borderRadius: 3 },
  planBar: { height: 6, borderRadius: 3, backgroundColor: COLORS.primary },
  proUpgrade: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.primary, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  proUpgradeText: { fontSize: 11, fontFamily: 'Poppins_700Bold', color: COLORS.white },
});
