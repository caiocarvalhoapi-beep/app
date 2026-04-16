import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, RefreshControl, Switch, Alert, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { COLORS, STATUS_COLORS, STATUS_LABELS, PILLARS } from '../../src/constants/theme';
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
  const [notifs, setNotifs] = useState<any[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [trending, setTrending] = useState<any[]>([]);
  const [streakDays, setStreakDays] = useState(0);
  const [streakData, setStreakData] = useState<any>(null);
  const [showStreak, setShowStreak] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportData, setReportData] = useState<any>(null);

  const loadDashboard = async () => {
    if (!user?.token) return;
    try {
      const [dash, notifsRes] = await Promise.all([
        api.getDashboard(user.token),
        api.getNotifications(user.token),
      ]);
      setData(dash);
      setNotifs(notifsRes.notifications || []);
      try { const t = await api.getTrending(user.token); setTrending(t.trending || []); } catch { setTrending([]); }
      try { const sk = await api.getStreak(user.token); setStreakDays(sk.streak || 0); setStreakData(sk); } catch { setStreakDays(0); }
    } catch (e) { console.error(e); }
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

  const handleBatch = async () => {
    if (!user?.token) return;
    try {
      const r = await api.batchGenerate(user.token);
      Alert.alert('Batch Mode', `${r.count} roteiros gerados e agendados para a semana ${r.week}!`);
      loadDashboard();
    } catch (e: any) { Alert.alert('Erro', e.message); }
  };

  const loadReport = async () => {
    if (!user?.token) return;
    try { setReportData(await api.getMonthlyReport(user.token)); setShowReport(true); }
    catch (e: any) { Alert.alert('Erro', e.message); }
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
          <View style={s.headerRight}>
            <TouchableOpacity testID="notif-bell" style={s.bellBtn} onPress={() => setShowNotifs(true)}>
              <Ionicons name="notifications-outline" size={22} color={COLORS.textMain} />
              {notifs.length > 0 && <View style={s.bellBadge}><Text style={s.bellBadgeText}>{notifs.length}</Text></View>}
            </TouchableOpacity>
            <View style={s.logoSmall}><Ionicons name="flash" size={20} color={COLORS.white} /></View>
          </View>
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

        {/* TRENDING SECTION (PRO) */}
        {isPro && trending.length > 0 && (<>
          <View style={s.trendHeader}>
            <Text style={s.section}>🔥 Em Alta</Text>
            <View style={s.proPill}><Text style={s.proPillText}>PRO</Text></View>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.trendScroll}>
            {trending.map((t: any, i: number) => {
              const pillar = PILLARS.find(p => p.key === t.pillar);
              return (
                <TouchableOpacity testID={`trend-${i}`} key={i} style={s.trendCard} onPress={() => router.push({ pathname: '/pillar-detail', params: { key: t.pillar } })}>
                  <View style={s.trendTop}>
                    <Text style={{ fontSize: 18 }}>{pillar?.emoji || '🔥'}</Text>
                    <View style={[s.trendPillarBadge, { backgroundColor: (pillar?.bgColor || COLORS.primaryLight) }]}><Text style={[s.trendPillarText, { color: pillar?.color || COLORS.primary }]}>{pillar?.name || t.pillar}</Text></View>
                  </View>
                  <Text style={s.trendTitle}>{t.title}</Text>
                  <Text style={s.trendDesc} numberOfLines={2}>{t.desc}</Text>
                  <View style={s.trendTags}>{t.tags?.slice(0, 2).map((tag: string, ti: number) => <Text key={ti} style={s.trendTag}>#{tag}</Text>)}</View>
                  <View style={s.trendAction}><Ionicons name="add-circle" size={14} color={COLORS.primary} /><Text style={s.trendActionText}>Criar roteiro</Text></View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </>)}

        {/* Trending Teaser for FREE */}
        {!isPro && (
          <TouchableOpacity testID="trend-teaser" style={s.trendTeaser} onPress={() => { setPaywallFeature('Veja conteúdos em alta no nicho fitness'); setShowPaywall(true); }}>
            <Ionicons name="flame" size={20} color={COLORS.calendarRecorded} />
            <View style={{ flex: 1 }}><Text style={s.trendTeaserTitle}>🔥 Em Alta — Exclusivo PRO</Text><Text style={s.trendTeaserDesc}>Descubra tendências do nicho fitness</Text></View>
            <Ionicons name="lock-closed" size={16} color={COLORS.textLight} />
          </TouchableOpacity>
        )}

        {/* PRO FEATURES GRID */}
        {isPro && (
          <><Text style={s.section}>Features PRO</Text>
          <View style={s.proGrid}>
            <TouchableOpacity testID="batch-btn" style={s.proFeatureCard} onPress={handleBatch}>
              <Ionicons name="layers" size={22} color={COLORS.primary} />
              <Text style={s.proFeatureTitle}>Batch Mode</Text>
              <Text style={s.proFeatureDesc}>5 roteiros da semana</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="hooks-btn" style={s.proFeatureCard} onPress={() => router.push('/hooks-bank' as any)}>
              <Ionicons name="flash" size={22} color={COLORS.calendarRecorded} />
              <Text style={s.proFeatureTitle}>Banco de Hooks</Text>
              <Text style={s.proFeatureDesc}>Ganchos testados</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="streak-btn" style={s.proFeatureCard} onPress={() => setShowStreak(true)}>
              <Ionicons name="flame" size={22} color={COLORS.calendarEdited} />
              <Text style={s.proFeatureTitle}>Streak</Text>
              <Text style={s.proFeatureDesc}>{streakDays}🔥 dias</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="report-btn" style={s.proFeatureCard} onPress={loadReport}>
              <Ionicons name="document-text" size={22} color={COLORS.calendarPlanned} />
              <Text style={s.proFeatureTitle}>Relatório</Text>
              <Text style={s.proFeatureDesc}>Resumo mensal</Text>
            </TouchableOpacity>
          </View></>
        )}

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
      {/* STREAK MODAL */}
      <Modal visible={showStreak} animationType="slide" transparent>
        <View style={s.notifsOv}><View style={s.notifsCard}>
          <View style={s.notifsHeader}><Text style={s.notifsTitle}>🔥 Streak de Consistência</Text><TouchableOpacity onPress={() => setShowStreak(false)}><Ionicons name="close" size={24} color={COLORS.textMuted} /></TouchableOpacity></View>
          <View style={s.streakCenter}>
            <Text style={s.streakNum}>{streakDays}</Text>
            <Text style={s.streakLabel}>dias consecutivos</Text>
          </View>
          {streakData?.earned_badges?.length > 0 && (<><Text style={s.streakSection}>Badges Conquistadas</Text>
            <View style={s.badgesRow}>{streakData.earned_badges.map((b: any, i: number) => (
              <View key={i} style={s.badgeItem}><Text style={s.badgeEmoji}>{b.emoji}</Text><Text style={s.badgeLabel}>{b.label}</Text></View>
            ))}</View></>)}
          {streakData?.next_badge && <Text style={s.streakNext}>Próximo: {streakData.next_badge.emoji} {streakData.next_badge.label} — faltam {streakData.days_to_next} dias</Text>}
          {streakDays === 0 && <Text style={s.streakMotiv}>Publique conteúdo hoje para começar seu streak! 💪</Text>}
        </View></View>
      </Modal>
      {/* REPORT MODAL */}
      <Modal visible={showReport} animationType="slide" transparent>
        <View style={s.notifsOv}><View style={s.notifsCard}>
          <View style={s.notifsHeader}><Text style={s.notifsTitle}>📊 Relatório Mensal</Text><TouchableOpacity onPress={() => setShowReport(false)}><Ionicons name="close" size={24} color={COLORS.textMuted} /></TouchableOpacity></View>
          {reportData && (<>
            <Text style={s.reportMonth}>{reportData.month}</Text>
            <View style={s.reportGrid}>
              <View style={s.reportItem}><Text style={s.reportNum}>{reportData.total_scripts}</Text><Text style={s.reportLabel}>Roteiros</Text></View>
              <View style={s.reportItem}><Text style={[s.reportNum, { color: COLORS.primary }]}>{reportData.published}</Text><Text style={s.reportLabel}>Publicados</Text></View>
              <View style={s.reportItem}><Text style={s.reportNum}>{reportData.execution_rate}%</Text><Text style={s.reportLabel}>Execução</Text></View>
            </View>
            <Text style={s.reportBest}>Melhor pilar: {reportData.best_pillar}</Text>
            {reportData.pillar_breakdown && Object.entries(reportData.pillar_breakdown).map(([name, count]: [string, any]) => (
              <View key={name} style={s.reportPillarRow}><Text style={s.reportPillarName}>{name}</Text><Text style={s.reportPillarCount}>{count}</Text></View>
            ))}
            <View style={s.reportEngRow}>
              {[{ l: 'Views', v: reportData.engagement?.views }, { l: 'Curtidas', v: reportData.engagement?.likes }, { l: 'DMs', v: reportData.engagement?.dms }, { l: 'Vendas', v: reportData.engagement?.sales }].map(e => (
                <View key={e.l} style={s.reportEngItem}><Text style={s.reportEngNum}>{e.v || 0}</Text><Text style={s.reportEngLabel}>{e.l}</Text></View>
              ))}
            </View>
          </>)}
        </View></View>
      </Modal>
      {/* NOTIFICATION MODAL */}
      <Modal visible={showNotifs} animationType="slide" transparent>
        <View style={s.notifsOv}><View style={s.notifsCard}>
          <View style={s.notifsHeader}>
            <Text style={s.notifsTitle}>Notificações</Text>
            <TouchableOpacity testID="close-notifs" onPress={() => setShowNotifs(false)}><Ionicons name="close" size={24} color={COLORS.textMuted} /></TouchableOpacity>
          </View>
          {notifs.length === 0 ? (
            <View style={s.notifsEmpty}><Ionicons name="checkmark-circle" size={32} color={COLORS.primary} /><Text style={s.notifsEmptyText}>Tudo em dia!</Text></View>
          ) : (
            <ScrollView style={{ maxHeight: 400 }}>
              {notifs.map((n: any, i: number) => {
                const colors: Record<string, string> = { high: COLORS.error, medium: COLORS.calendarRecorded, low: COLORS.calendarPlanned };
                const icons: Record<string, string> = { festive: 'calendar', weekend: 'phone-portrait', reminder: 'videocam', publish: 'time' };
                return (
                  <View testID={`notif-${i}`} key={i} style={s.notifRow}>
                    <View style={[s.notifIcon, { backgroundColor: (colors[n.priority] || COLORS.primary) + '15' }]}>
                      <Ionicons name={(icons[n.type] || 'notifications') as any} size={18} color={colors[n.priority] || COLORS.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.notifTitle}>{n.title}</Text>
                      <Text style={s.notifBody}>{n.body}</Text>
                    </View>
                    <View style={[s.notifPrio, { backgroundColor: (colors[n.priority] || COLORS.primary) + '15' }]}>
                      <View style={[s.notifPrioDot, { backgroundColor: colors[n.priority] || COLORS.primary }]} />
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View></View>
      </Modal>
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
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bellBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border },
  bellBadge: { position: 'absolute', top: -2, right: -2, backgroundColor: COLORS.error, borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  bellBadgeText: { fontSize: 9, fontFamily: 'Poppins_700Bold', color: COLORS.white },
  trendHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  proPill: { backgroundColor: COLORS.primary, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  proPillText: { fontSize: 9, fontFamily: 'Poppins_700Bold', color: COLORS.white, letterSpacing: 1 },
  trendScroll: { marginBottom: 24 },
  trendCard: { width: 220, backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginRight: 12, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2, borderWidth: 1, borderColor: COLORS.border },
  trendTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  trendPillarBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  trendPillarText: { fontSize: 10, fontFamily: 'Poppins_600SemiBold' },
  trendTitle: { fontSize: 14, fontFamily: 'Poppins_700Bold', color: COLORS.textMain, marginBottom: 4 },
  trendDesc: { fontSize: 12, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted, lineHeight: 16, marginBottom: 8 },
  trendTags: { flexDirection: 'row', gap: 6, marginBottom: 10 },
  trendTag: { fontSize: 10, fontFamily: 'Poppins_500Medium', color: COLORS.primary },
  trendAction: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  trendActionText: { fontSize: 12, fontFamily: 'Poppins_600SemiBold', color: COLORS.primary },
  trendTeaser: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.white, borderRadius: 14, padding: 14, marginBottom: 24, borderWidth: 1, borderColor: COLORS.border, borderStyle: 'dashed' as any },
  trendTeaserTitle: { fontSize: 13, fontFamily: 'Poppins_600SemiBold', color: COLORS.textMain },
  trendTeaserDesc: { fontSize: 11, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted, marginTop: 2 },
  notifsOv: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  notifsCard: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  notifsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  notifsTitle: { fontSize: 20, fontFamily: 'Poppins_700Bold', color: COLORS.textMain },
  notifsEmpty: { alignItems: 'center', paddingVertical: 32, gap: 8 },
  notifsEmptyText: { fontSize: 14, fontFamily: 'Poppins_500Medium', color: COLORS.textMuted },
  notifRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  notifIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  notifTitle: { fontSize: 13, fontFamily: 'Poppins_600SemiBold', color: COLORS.textMain },
  notifBody: { fontSize: 12, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted, marginTop: 2 },
  notifPrio: { width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  notifPrioDot: { width: 8, height: 8, borderRadius: 4 },
  proGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  proFeatureCard: { width: '47%' as any, backgroundColor: COLORS.white, borderRadius: 14, padding: 14, alignItems: 'center', gap: 6, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 4, elevation: 1, borderWidth: 1, borderColor: COLORS.border, flexGrow: 1 },
  proFeatureTitle: { fontSize: 13, fontFamily: 'Poppins_700Bold', color: COLORS.textMain },
  proFeatureDesc: { fontSize: 11, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted },
  streakCenter: { alignItems: 'center', paddingVertical: 20 },
  streakNum: { fontSize: 48, fontFamily: 'Poppins_700Bold', color: COLORS.primary },
  streakLabel: { fontSize: 14, fontFamily: 'Poppins_500Medium', color: COLORS.textMuted },
  streakSection: { fontSize: 14, fontFamily: 'Poppins_700Bold', color: COLORS.textMain, marginBottom: 10, marginTop: 8 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 },
  badgeItem: { alignItems: 'center', gap: 4 },
  badgeEmoji: { fontSize: 28 },
  badgeLabel: { fontSize: 10, fontFamily: 'Poppins_600SemiBold', color: COLORS.textMuted },
  streakNext: { fontSize: 13, fontFamily: 'Poppins_500Medium', color: COLORS.textMuted, textAlign: 'center', marginTop: 8 },
  streakMotiv: { fontSize: 14, fontFamily: 'Poppins_500Medium', color: COLORS.textMuted, textAlign: 'center', marginTop: 8 },
  reportMonth: { fontSize: 16, fontFamily: 'Poppins_700Bold', color: COLORS.primary, textAlign: 'center', marginBottom: 16 },
  reportGrid: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  reportItem: { flex: 1, backgroundColor: COLORS.background, borderRadius: 12, padding: 14, alignItems: 'center' },
  reportNum: { fontSize: 22, fontFamily: 'Poppins_700Bold', color: COLORS.textMain },
  reportLabel: { fontSize: 11, fontFamily: 'Poppins_500Medium', color: COLORS.textMuted, marginTop: 2 },
  reportBest: { fontSize: 14, fontFamily: 'Poppins_600SemiBold', color: COLORS.textMain, marginBottom: 10 },
  reportPillarRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  reportPillarName: { fontSize: 13, fontFamily: 'Poppins_500Medium', color: COLORS.textMain },
  reportPillarCount: { fontSize: 13, fontFamily: 'Poppins_700Bold', color: COLORS.primary },
  reportEngRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
  reportEngItem: { flex: 1, alignItems: 'center', backgroundColor: COLORS.primaryLight, borderRadius: 10, paddingVertical: 10 },
  reportEngNum: { fontSize: 16, fontFamily: 'Poppins_700Bold', color: COLORS.primaryDark },
  reportEngLabel: { fontSize: 9, fontFamily: 'Poppins_500Medium', color: COLORS.textMuted },
});
