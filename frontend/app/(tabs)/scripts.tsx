import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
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

  const load = async () => {
    if (!user?.token) return;
    try { setScripts(await api.getScripts(user.token)); } catch (e) { console.error(e); }
    finally { setLoading(false); setRefreshing(false); }
  };
  useFocusEffect(useCallback(() => { load(); }, [user?.token]));

  if (loading) return (<SafeAreaView style={st.container}><View style={st.centered}><ActivityIndicator size="large" color={COLORS.primary} /></View></SafeAreaView>);

  return (
    <SafeAreaView style={st.container} edges={[]}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.primary} />} contentContainerStyle={st.scroll}>
        <Text style={st.title}>Roteiros</Text>
        <Text style={st.sub}>Escolha um pilar para criar</Text>

        {/* 7 Pillars Grid - 2 columns */}
        <View style={st.pillarsGrid}>
          {PILLARS.map(p => (
            <TouchableOpacity testID={`pillar-${p.key}`} key={p.key} style={st.pillarCard} onPress={() => router.push({ pathname: '/pillar-detail', params: { key: p.key } })} activeOpacity={0.7}>
              <View style={[st.pillarIcon, { backgroundColor: p.bgColor }]}>
                <Ionicons name={p.icon as any} size={24} color={p.color} />
              </View>
              <Text style={st.pillarName}>{p.name}</Text>
              <Text style={st.pillarDesc} numberOfLines={1}>{p.description}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent Scripts */}
        {scripts.length > 0 && (<>
          <Text style={st.section}>Todos os Roteiros</Text>
          {scripts.map(sc => (
            <TouchableOpacity testID={`script-${sc._id}`} key={sc._id} style={st.row} onPress={() => router.push({ pathname: '/script-detail', params: { id: sc._id } })}>
              <View style={[st.dot, { backgroundColor: STATUS_COLORS[sc.status] }]} />
              <View style={{ flex: 1 }}>
                <Text style={st.rowPillar}>{sc.pillar_name}</Text>
                <Text style={st.rowTopic} numberOfLines={1}>{sc.topic}</Text>
              </View>
              {sc.scheduled_date && <Text style={st.schedBadge}>📅 {sc.scheduled_date.slice(8)}/{sc.scheduled_date.slice(5,7)}</Text>}
              <View style={[st.statusPill, { backgroundColor: (STATUS_COLORS[sc.status] || COLORS.textLight) + '15' }]}>
                <Text style={[st.statusPillText, { color: STATUS_COLORS[sc.status] }]}>{STATUS_LABELS[sc.status]}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textLight} />
            </TouchableOpacity>
          ))}
        </>)}
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 24, fontFamily: 'Poppins_700Bold', color: COLORS.textMain, letterSpacing: -0.5 },
  sub: { fontSize: 14, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted, marginBottom: 20, marginTop: 4 },
  pillarsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 28 },
  pillarCard: {
    width: '47%' as any, backgroundColor: COLORS.white, borderRadius: 16, padding: 20,
    shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8,
    elevation: 2, flexGrow: 1, minWidth: 140, borderWidth: 1, borderColor: COLORS.border,
  },
  pillarIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  pillarName: { fontSize: 16, fontFamily: 'Poppins_700Bold', color: COLORS.textMain },
  pillarDesc: { fontSize: 13, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted, marginTop: 4 },
  section: { fontSize: 16, fontFamily: 'Poppins_700Bold', color: COLORS.textMain, marginBottom: 12 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.white, borderRadius: 14,
    padding: 14, marginBottom: 8, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1, shadowRadius: 4, elevation: 1, borderWidth: 1, borderColor: COLORS.border,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  rowPillar: { fontSize: 14, fontFamily: 'Poppins_600SemiBold', color: COLORS.textMain },
  rowTopic: { fontSize: 12, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted, marginTop: 2 },
  schedBadge: { fontSize: 10, fontFamily: 'Poppins_600SemiBold', color: COLORS.primary, backgroundColor: COLORS.primaryLight, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statusPillText: { fontSize: 10, fontFamily: 'Poppins_700Bold' },
});
