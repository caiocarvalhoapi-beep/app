import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { api } from '../src/services/api';
import { COLORS, PILLARS, STATUS_COLORS, STATUS_LABELS } from '../src/constants/theme';

export default function PillarDetailScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const pillar = PILLARS.find(p => p.key === key);
  const [inspirations, setInspirations] = useState<string[]>([]);
  const [scripts, setScripts] = useState<any[]>([]);
  const [loadingInspo, setLoadingInspo] = useState(true);
  const [loadingScripts, setLoadingScripts] = useState(true);
  const [showGen, setShowGen] = useState(false);
  const [topic, setTopic] = useState('');
  const [salesMode, setSalesMode] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (key && user?.token) { loadInspirations(); loadPillarScripts(); }
  }, [key, user?.token]);

  const loadInspirations = async () => {
    setLoadingInspo(true);
    try { const r = await api.getInspirations(key!, user!.token); setInspirations(r.inspirations || []); }
    catch { setInspirations([]); } finally { setLoadingInspo(false); }
  };

  const loadPillarScripts = async () => {
    setLoadingScripts(true);
    try {
      const all = await api.getScripts(user!.token);
      setScripts(all.filter((s: any) => s.pillar === key));
    } catch { setScripts([]); } finally { setLoadingScripts(false); }
  };

  const handleGenerate = async () => {
    if (!user?.token || !key) return;
    setGenerating(true);
    try {
      const r = await api.generateScript({ pillar: key, topic, sales_mode: salesMode }, user.token);
      setShowGen(false); setTopic('');
      router.push({ pathname: '/script-detail', params: { id: r._id } });
    } catch (e: any) { Alert.alert('Erro', e.message); }
    finally { setGenerating(false); }
  };

  const useAsBase = (inspo: string) => {
    setTopic(inspo);
    setShowGen(true);
  };

  if (!pillar) return null;

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <TouchableOpacity testID="pillar-back" onPress={() => router.back()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={20} color={COLORS.textMain} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>{pillar.name}</Text>
        <TouchableOpacity testID="create-script-btn" onPress={() => { setTopic(''); setShowGen(true); }} style={s.createBtn}>
          <Ionicons name="add" size={20} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={s.scroll}>
        {/* Inspirations Section */}
        <View style={s.inspoSection}>
          <View style={s.inspoHeader}>
            <Text style={s.inspoTitle}>💡 Inspirações</Text>
            <TouchableOpacity testID="refresh-inspo" onPress={loadInspirations}>
              <Ionicons name="refresh" size={18} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
          {loadingInspo ? (
            <ActivityIndicator size="small" color={COLORS.primary} style={{ paddingVertical: 20 }} />
          ) : (
            inspirations.map((inspo, i) => (
              <View testID={`inspo-card-${i}`} key={i} style={s.inspoCard}>
                <View style={[s.inspoIcon, { backgroundColor: pillar.bgColor }]}>
                  <Text style={{ fontSize: 18 }}>{pillar.emoji}</Text>
                </View>
                <View style={s.inspoContent}>
                  <Text style={s.inspoText}>{inspo}</Text>
                  <View style={s.inspoMeta}>
                    <View style={s.inspoTypeBadge}><Text style={s.inspoTypeText}>Reels</Text></View>
                  </View>
                </View>
                <TouchableOpacity testID={`use-inspo-${i}`} style={s.useBtn} onPress={() => useAsBase(inspo)}>
                  <Text style={s.useBtnText}>Usar</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        {/* Generation Form (inline) */}
        {showGen && (
          <View style={s.genCard}>
            <Text style={s.genTitle}>Criar Roteiro</Text>
            <Text style={s.fieldLabel}>Tema/Tópico</Text>
            <TextInput testID="pillar-topic-input" style={s.genInput} placeholder="Ex: Agachamento correto..." placeholderTextColor={COLORS.textLight} value={topic} onChangeText={setTopic} multiline />
            <View style={s.genRow}>
              <Text style={s.fieldLabel}>Modo Venda</Text>
              <TouchableOpacity testID="pillar-sales-toggle" style={[s.salesPill, salesMode && s.salesPillActive]} onPress={() => setSalesMode(!salesMode)}>
                <Text style={[s.salesPillText, salesMode && { color: COLORS.white }]}>{salesMode ? 'ON' : 'OFF'}</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity testID="pillar-generate-btn" style={[s.genBtn, generating && { opacity: 0.6 }]} onPress={handleGenerate} disabled={generating}>
              {generating ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <ActivityIndicator color={COLORS.white} />
                  <Text style={s.genBtnText}>Gerando com IA...</Text>
                </View>
              ) : (
                <Text style={s.genBtnText}>Gerar Roteiro</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity testID="cancel-gen" style={s.cancelBtn} onPress={() => setShowGen(false)}>
              <Text style={s.cancelBtnText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* My Scripts in this Pillar */}
        <Text style={s.section}>Meus Roteiros — {pillar.name}</Text>
        {loadingScripts ? (
          <ActivityIndicator size="small" color={COLORS.primary} />
        ) : scripts.length === 0 ? (
          <View style={s.emptyCard}>
            <Ionicons name="document-text-outline" size={28} color={COLORS.textLight} />
            <Text style={s.emptyText}>Nenhum roteiro neste pilar ainda</Text>
          </View>
        ) : (
          scripts.map(sc => (
            <TouchableOpacity testID={`pillar-script-${sc._id}`} key={sc._id} style={s.scriptRow} onPress={() => router.push({ pathname: '/script-detail', params: { id: sc._id } })}>
              <View style={[s.statusDot, { backgroundColor: STATUS_COLORS[sc.status] }]} />
              <View style={{ flex: 1 }}>
                <Text style={s.scriptTopic} numberOfLines={1}>{sc.topic}</Text>
                {sc.scheduled_date && <Text style={s.scriptSched}>📅 {sc.scheduled_date.slice(8)}/{sc.scheduled_date.slice(5,7)}{sc.scheduled_time ? ` · ${sc.scheduled_time}` : ''}</Text>}
              </View>
              <View style={[s.statusPill, { backgroundColor: (STATUS_COLORS[sc.status] || COLORS.textLight) + '15' }]}>
                <Text style={[s.statusPillText, { color: STATUS_COLORS[sc.status] }]}>{STATUS_LABELS[sc.status]}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textLight} />
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontFamily: 'Poppins_700Bold', color: COLORS.textMain },
  createBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 20, paddingBottom: 60 },
  inspoSection: { marginBottom: 24 },
  inspoHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  inspoTitle: { fontSize: 18, fontFamily: 'Poppins_600SemiBold', color: COLORS.textMain },
  inspoCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.white, borderRadius: 16, padding: 14, marginBottom: 10, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2, borderWidth: 1, borderColor: COLORS.border },
  inspoIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  inspoContent: { flex: 1 },
  inspoText: { fontSize: 13, fontFamily: 'Poppins_500Medium', color: COLORS.textMain, lineHeight: 18 },
  inspoMeta: { flexDirection: 'row', gap: 6, marginTop: 6 },
  inspoTypeBadge: { backgroundColor: COLORS.primaryLight, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  inspoTypeText: { fontSize: 10, fontFamily: 'Poppins_600SemiBold', color: COLORS.primaryDark },
  useBtn: { backgroundColor: COLORS.primary, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  useBtnText: { fontSize: 12, fontFamily: 'Poppins_600SemiBold', color: COLORS.white },
  genCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 20, marginBottom: 24, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2, borderWidth: 1, borderColor: COLORS.primary + '40' },
  genTitle: { fontSize: 18, fontFamily: 'Poppins_700Bold', color: COLORS.textMain, marginBottom: 16 },
  fieldLabel: { fontSize: 13, fontFamily: 'Poppins_600SemiBold', color: COLORS.textMuted, marginBottom: 6 },
  genInput: { backgroundColor: COLORS.background, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, padding: 14, color: COLORS.textMain, fontSize: 14, fontFamily: 'Poppins_400Regular', marginBottom: 16, minHeight: 60, textAlignVertical: 'top' },
  genRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  salesPill: { paddingHorizontal: 20, paddingVertical: 8, borderRadius: 10, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border },
  salesPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  salesPillText: { fontSize: 13, fontFamily: 'Poppins_700Bold', color: COLORS.textMuted },
  genBtn: { backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginBottom: 8 },
  genBtnText: { color: COLORS.white, fontSize: 15, fontFamily: 'Poppins_700Bold' },
  cancelBtn: { paddingVertical: 12, alignItems: 'center' },
  cancelBtnText: { fontSize: 14, fontFamily: 'Poppins_500Medium', color: COLORS.textMuted },
  section: { fontSize: 16, fontFamily: 'Poppins_700Bold', color: COLORS.textMain, marginBottom: 12 },
  emptyCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 32, alignItems: 'center', gap: 10, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 4, elevation: 1 },
  emptyText: { fontSize: 14, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted },
  scriptRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.white, borderRadius: 14, padding: 14, marginBottom: 8, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 4, elevation: 1 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  scriptTopic: { fontSize: 14, fontFamily: 'Poppins_600SemiBold', color: COLORS.textMain },
  scriptSched: { fontSize: 11, fontFamily: 'Poppins_500Medium', color: COLORS.primary, marginTop: 2 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statusPillText: { fontSize: 10, fontFamily: 'Poppins_700Bold' },
});
