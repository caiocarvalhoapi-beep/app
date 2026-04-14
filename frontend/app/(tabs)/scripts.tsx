import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput,
  ActivityIndicator, RefreshControl, Modal, Alert
} from 'react-native';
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
  const [showGenerator, setShowGenerator] = useState(false);
  const [selectedPillar, setSelectedPillar] = useState('');
  const [topic, setTopic] = useState('');
  const [salesMode, setSalesMode] = useState(false);
  const [weeklyGoal, setWeeklyGoal] = useState('');
  const [generating, setGenerating] = useState(false);

  const loadScripts = async () => {
    if (!user?.token) return;
    try {
      const data = await api.getScripts(user.token);
      setScripts(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { loadScripts(); }, [user?.token]));

  const handleGenerate = async () => {
    if (!selectedPillar || !user?.token) return;
    setGenerating(true);
    try {
      const result = await api.generateScript({
        pillar: selectedPillar,
        topic,
        sales_mode: salesMode,
        weekly_goal: weeklyGoal,
      }, user.token);
      setShowGenerator(false);
      setSelectedPillar('');
      setTopic('');
      router.push({ pathname: '/script-detail', params: { id: result._id } });
    } catch (e: any) {
      Alert.alert('Erro', e.message || 'Erro ao gerar roteiro');
    } finally {
      setGenerating(false);
    }
  };

  const openGenerator = (pillarKey: string) => {
    setSelectedPillar(pillarKey);
    setSalesMode(user?.sales_mode || false);
    setShowGenerator(true);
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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadScripts(); }} tintColor={COLORS.primary} />}
        contentContainerStyle={styles.scrollContent}
      >
        <Text style={styles.pageTitle}>ROTEIROS</Text>
        <Text style={styles.pageSubtitle}>Escolha um pilar para gerar</Text>

        {/* 7 Pillars Grid */}
        <View style={styles.pillarsGrid}>
          {PILLARS.map((p) => (
            <TouchableOpacity
              testID={`pillar-${p.key}`}
              key={p.key}
              style={styles.pillarCard}
              onPress={() => openGenerator(p.key)}
              activeOpacity={0.7}
            >
              <View style={[styles.pillarIconWrap, { backgroundColor: p.color + '18' }]}>
                <Ionicons name={p.icon as any} size={24} color={p.color} />
              </View>
              <Text style={styles.pillarName}>{p.name}</Text>
              <Text style={styles.pillarDesc} numberOfLines={2}>{p.description}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Scripts List */}
        {scripts.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>MEUS ROTEIROS</Text>
            {scripts.map((s) => (
              <TouchableOpacity
                testID={`script-item-${s._id}`}
                key={s._id}
                style={styles.scriptRow}
                onPress={() => router.push({ pathname: '/script-detail', params: { id: s._id } })}
              >
                <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[s.status] || COLORS.textMuted }]} />
                <View style={styles.scriptInfo}>
                  <Text style={styles.scriptPillar}>{s.pillar_name}</Text>
                  <Text style={styles.scriptTopic} numberOfLines={1}>{s.topic}</Text>
                </View>
                <View style={styles.statusBadge}>
                  <Text style={[styles.statusText, { color: STATUS_COLORS[s.status] }]}>
                    {STATUS_LABELS[s.status] || s.status}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            ))}
          </>
        )}
      </ScrollView>

      {/* Generator Modal */}
      <Modal visible={showGenerator} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>GERAR ROTEIRO</Text>
              <TouchableOpacity testID="close-generator" onPress={() => setShowGenerator(false)}>
                <Ionicons name="close" size={24} color={COLORS.textMain} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Pilar: {PILLARS.find(p => p.key === selectedPillar)?.name}</Text>

            <Text style={styles.fieldLabel}>Tema/Tópico (opcional)</Text>
            <TextInput
              testID="script-topic-input"
              style={styles.modalInput}
              placeholder="Ex: Agachamento correto, Treino em casa..."
              placeholderTextColor={COLORS.textMuted}
              value={topic}
              onChangeText={setTopic}
            />

            <View style={styles.toggleRow}>
              <Text style={styles.fieldLabel}>Modo Venda</Text>
              <TouchableOpacity
                testID="generator-sales-toggle"
                style={[styles.toggleBtn, salesMode && styles.toggleBtnActive]}
                onPress={() => setSalesMode(!salesMode)}
              >
                <Text style={[styles.toggleBtnText, salesMode && styles.toggleBtnTextActive]}>
                  {salesMode ? 'ON' : 'OFF'}
                </Text>
              </TouchableOpacity>
            </View>

            {salesMode && (
              <>
                <Text style={styles.fieldLabel}>Meta Semanal</Text>
                <TextInput
                  testID="weekly-goal-input"
                  style={styles.modalInput}
                  placeholder="Ex: Consultoria online, Desafio 30 dias..."
                  placeholderTextColor={COLORS.textMuted}
                  value={weeklyGoal}
                  onChangeText={setWeeklyGoal}
                />
              </>
            )}

            <TouchableOpacity
              testID="generate-script-button"
              style={[styles.generateBtn, generating && styles.generateBtnDisabled]}
              onPress={handleGenerate}
              disabled={generating}
            >
              {generating ? (
                <View style={styles.generatingRow}>
                  <ActivityIndicator color={COLORS.black} />
                  <Text style={styles.generateBtnText}> GERANDO COM IA...</Text>
                </View>
              ) : (
                <Text style={styles.generateBtnText}>GERAR ROTEIRO</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { padding: 20, paddingBottom: 40 },
  pageTitle: { fontSize: 28, fontWeight: '900', color: COLORS.textMain, letterSpacing: 2 },
  pageSubtitle: { fontSize: 14, color: COLORS.textMuted, marginBottom: 20, marginTop: 4 },
  pillarsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 28 },
  pillarCard: {
    width: '48%' as any, backgroundColor: COLORS.surface, borderRadius: 8,
    borderWidth: 1, borderColor: COLORS.border, padding: 14, flexGrow: 1,
    minWidth: 150,
  },
  pillarIconWrap: {
    width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 10,
  },
  pillarName: { fontSize: 14, fontWeight: '800', color: COLORS.textMain, letterSpacing: 1 },
  pillarDesc: { fontSize: 11, color: COLORS.textMuted, marginTop: 4, lineHeight: 16 },
  sectionTitle: {
    fontSize: 12, fontWeight: '800', color: COLORS.textMuted, letterSpacing: 2, marginBottom: 12,
  },
  scriptRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 14, marginBottom: 8,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  scriptInfo: { flex: 1 },
  scriptPillar: { fontSize: 13, fontWeight: '700', color: COLORS.textMain },
  scriptTopic: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, backgroundColor: COLORS.background },
  statusText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: COLORS.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16,
    padding: 24, paddingBottom: 40, borderWidth: 1, borderColor: COLORS.border,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: COLORS.textMain, letterSpacing: 2 },
  modalLabel: { fontSize: 14, color: COLORS.primary, fontWeight: '700', marginBottom: 16 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted, letterSpacing: 1, marginBottom: 8 },
  modalInput: {
    backgroundColor: COLORS.background, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 14, color: COLORS.textMain, fontSize: 14, marginBottom: 16,
  },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  toggleBtn: {
    paddingHorizontal: 20, paddingVertical: 8, borderRadius: 6, borderWidth: 1, borderColor: COLORS.border,
  },
  toggleBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  toggleBtnText: { fontSize: 13, fontWeight: '800', color: COLORS.textMuted, letterSpacing: 1 },
  toggleBtnTextActive: { color: COLORS.black },
  generateBtn: {
    backgroundColor: COLORS.primary, borderRadius: 8, paddingVertical: 16, alignItems: 'center', marginTop: 8,
  },
  generateBtnDisabled: { opacity: 0.6 },
  generatingRow: { flexDirection: 'row', alignItems: 'center' },
  generateBtnText: { color: COLORS.black, fontSize: 15, fontWeight: '900', letterSpacing: 2 },
});
