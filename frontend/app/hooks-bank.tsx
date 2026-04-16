import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { api } from '../src/services/api';
import { COLORS, PILLARS } from '../src/constants/theme';

const FILTERS = [
  { key: '', label: 'Todos' },
  ...PILLARS.map(p => ({ key: p.key, label: p.name })),
];
const SORT_OPTIONS = [
  { key: '', label: 'Score' },
  { key: 'views', label: 'Views' },
  { key: 'saves', label: 'Salvos' },
  { key: 'dms', label: 'DMs' },
];

export default function HooksBankScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [hooks, setHooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pillar, setPillar] = useState('');
  const [sortBy, setSortBy] = useState('');

  useEffect(() => { load(); }, [pillar, sortBy]);

  const load = async () => {
    if (!user?.token) return;
    setLoading(true);
    try { const r = await api.getHooks(user.token, pillar || undefined, sortBy || undefined); setHooks(r.hooks || []); }
    catch (e: any) { Alert.alert('Erro', e.message); }
    finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <TouchableOpacity testID="hooks-back" onPress={() => router.back()} style={s.backBtn}><Ionicons name="arrow-back" size={20} color={COLORS.textMain} /></TouchableOpacity>
        <Text style={s.headerTitle}>Banco de Hooks</Text>
        <View style={{ width: 28 }} />
      </View>
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={s.sub}>Ganchos testados pela comunidade KREATOR</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterScroll}>
          {FILTERS.map(f => (
            <TouchableOpacity key={f.key} testID={`filter-${f.key || 'all'}`} style={[s.chip, pillar === f.key && s.chipActive]} onPress={() => setPillar(f.key)}>
              <Text style={[s.chipText, pillar === f.key && s.chipTextActive]}>{f.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterScroll}>
          {SORT_OPTIONS.map(so => (
            <TouchableOpacity key={so.key} testID={`sort-${so.key || 'score'}`} style={[s.chip, s.chipSort, sortBy === so.key && s.chipSortActive]} onPress={() => setSortBy(so.key)}>
              <Text style={[s.chipText, sortBy === so.key && { color: COLORS.primaryDark }]}>{so.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        {loading ? <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} /> :
          hooks.map((h, i) => {
            const pl = PILLARS.find(p => p.key === h.pillar);
            return (
              <View testID={`hook-${i}`} key={i} style={s.hookCard}>
                <View style={s.hookTop}>
                  <View style={[s.hookPillarBadge, { backgroundColor: pl?.bgColor || COLORS.primaryLight }]}>
                    <Text style={[s.hookPillarText, { color: pl?.color || COLORS.primary }]}>{pl?.name || h.pillar}</Text>
                  </View>
                  <View style={s.hookScore}><Ionicons name="trending-up" size={12} color={COLORS.primary} /><Text style={s.hookScoreText}>{h.score}</Text></View>
                </View>
                <Text style={s.hookText}>"{h.hook}"</Text>
                <View style={s.hookBottom}>
                  <View style={s.hookMetric}><Ionicons name={h.metric === 'views' ? 'eye' : h.metric === 'saves' ? 'bookmark' : 'mail'} size={14} color={COLORS.textMuted} /><Text style={s.hookMetricText}>Melhor para {h.metric}</Text></View>
                  <TouchableOpacity testID={`use-hook-${i}`} style={s.useHookBtn} onPress={() => router.push({ pathname: '/pillar-detail', params: { key: h.pillar } })}>
                    <Text style={s.useHookText}>Usar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        }
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontFamily: 'Poppins_700Bold', color: COLORS.textMain },
  scroll: { padding: 20, paddingBottom: 60 },
  sub: { fontSize: 13, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted, marginBottom: 12 },
  filterScroll: { marginBottom: 12 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, marginRight: 8 },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipSort: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primaryLight },
  chipSortActive: { borderColor: COLORS.primary, borderWidth: 1.5 },
  chipText: { fontSize: 12, fontFamily: 'Poppins_600SemiBold', color: COLORS.textMuted },
  chipTextActive: { color: COLORS.white },
  hookCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 12, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2, borderWidth: 1, borderColor: COLORS.border },
  hookTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  hookPillarBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 8 },
  hookPillarText: { fontSize: 11, fontFamily: 'Poppins_600SemiBold' },
  hookScore: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.primaryLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  hookScoreText: { fontSize: 12, fontFamily: 'Poppins_700Bold', color: COLORS.primary },
  hookText: { fontSize: 16, fontFamily: 'Poppins_600SemiBold', color: COLORS.textMain, lineHeight: 24, fontStyle: 'italic' },
  hookBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  hookMetric: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  hookMetricText: { fontSize: 11, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted },
  useHookBtn: { backgroundColor: COLORS.primary, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  useHookText: { fontSize: 12, fontFamily: 'Poppins_700Bold', color: COLORS.white },
});
