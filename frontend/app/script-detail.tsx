import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { api } from '../src/services/api';
import { COLORS, STATUS_COLORS, STATUS_LABELS } from '../src/constants/theme';

const CHECKLIST_ITEMS = [
  { key: 'iluminacao', label: 'Iluminação', icon: 'sunny' },
  { key: 'audio', label: 'Áudio/Microfone', icon: 'mic' },
  { key: 'enquadramento', label: 'Enquadramento', icon: 'crop' },
  { key: 'lente', label: 'Lente/Câmera', icon: 'camera' },
  { key: 'cenario', label: 'Cenário/Fundo', icon: 'image' },
];

const STATUSES = ['planejado', 'gravado', 'editado', 'publicado'];

export default function ScriptDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const [script, setScript] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadScript();
  }, [id]);

  const loadScript = async () => {
    if (!user?.token || !id) return;
    try {
      const data = await api.getScript(id, user.token);
      setScript(data);
    } catch (e: any) {
      Alert.alert('Erro', e.message);
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!user?.token || !id) return;
    try {
      await api.updateScriptStatus(id, newStatus, user.token);
      setScript((prev: any) => ({ ...prev, status: newStatus }));
    } catch (e: any) {
      Alert.alert('Erro', e.message);
    }
  };

  const handleChecklistToggle = async (key: string) => {
    if (!user?.token || !id || !script) return;
    const newChecklist = { ...script.checklist, [key]: !script.checklist[key] };
    try {
      await api.updateChecklist(id, newChecklist, user.token);
      setScript((prev: any) => ({ ...prev, checklist: newChecklist }));
    } catch (e: any) {
      Alert.alert('Erro', e.message);
    }
  };

  const handleDelete = () => {
    Alert.alert('Excluir', 'Excluir este roteiro?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir', style: 'destructive', onPress: async () => {
          if (!user?.token || !id) return;
          try {
            await api.deleteScript(id, user.token);
            router.back();
          } catch (e: any) {
            Alert.alert('Erro', e.message);
          }
        },
      },
    ]);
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

  if (!script) return null;

  const completedChecks = Object.values(script.checklist || {}).filter(Boolean).length;
  const totalChecks = CHECKLIST_ITEMS.length;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity testID="back-button" onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textMain} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{script.pillar_name}</Text>
        <TouchableOpacity testID="delete-script-button" onPress={handleDelete}>
          <Ionicons name="trash-outline" size={22} color={COLORS.error} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Status & Meta */}
        <View style={styles.metaRow}>
          <View style={[styles.statusBadge, { borderColor: STATUS_COLORS[script.status] }]}>
            <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[script.status] }]} />
            <Text style={[styles.statusText, { color: STATUS_COLORS[script.status] }]}>
              {STATUS_LABELS[script.status]}
            </Text>
          </View>
          {script.sales_mode && (
            <View style={styles.salesBadge}>
              <Ionicons name="megaphone" size={12} color={COLORS.primary} />
              <Text style={styles.salesBadgeText}>VENDA</Text>
            </View>
          )}
        </View>

        <Text style={styles.topicText}>{script.topic}</Text>

        {/* Status Progress */}
        <Text style={styles.sectionTitle}>STATUS DO ROTEIRO</Text>
        <View style={styles.statusRow}>
          {STATUSES.map((s, idx) => {
            const isActive = STATUSES.indexOf(script.status) >= idx;
            const isCurrent = script.status === s;
            return (
              <TouchableOpacity
                testID={`status-${s}`}
                key={s}
                style={[styles.statusStep, isActive && styles.statusStepActive, isCurrent && styles.statusStepCurrent]}
                onPress={() => handleStatusChange(s)}
              >
                <Text style={[styles.statusStepText, isActive && styles.statusStepTextActive]}>
                  {STATUS_LABELS[s]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Recording Checklist */}
        <Text style={styles.sectionTitle}>
          CHECKLIST DE GRAVAÇÃO ({completedChecks}/{totalChecks})
        </Text>
        <View style={styles.checklistCard}>
          {CHECKLIST_ITEMS.map((item) => {
            const checked = script.checklist?.[item.key] || false;
            return (
              <TouchableOpacity
                testID={`checklist-${item.key}`}
                key={item.key}
                style={styles.checklistRow}
                onPress={() => handleChecklistToggle(item.key)}
              >
                <Ionicons
                  name={checked ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={checked ? COLORS.primary : COLORS.textMuted}
                />
                <Ionicons name={item.icon as any} size={18} color={checked ? COLORS.primary : COLORS.textMuted} />
                <Text style={[styles.checklistText, checked && styles.checklistTextChecked]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Script Content */}
        <Text style={styles.sectionTitle}>ROTEIRO GERADO</Text>
        <View style={styles.contentCard}>
          <Text style={styles.contentText}>{script.content}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textMain, letterSpacing: 2, textTransform: 'uppercase' },
  scrollContent: { padding: 20, paddingBottom: 60 },
  metaRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, borderWidth: 1,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
  salesBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6,
    backgroundColor: COLORS.primary + '15', borderWidth: 1, borderColor: COLORS.primary + '30',
  },
  salesBadgeText: { fontSize: 11, fontWeight: '800', color: COLORS.primary, letterSpacing: 1 },
  topicText: { fontSize: 20, fontWeight: '800', color: COLORS.textMain, marginBottom: 20 },
  sectionTitle: {
    fontSize: 12, fontWeight: '800', color: COLORS.textMuted, letterSpacing: 2, marginBottom: 12, marginTop: 4,
  },
  statusRow: { flexDirection: 'row', gap: 6, marginBottom: 24 },
  statusStep: {
    flex: 1, paddingVertical: 10, borderRadius: 6, borderWidth: 1, borderColor: COLORS.border,
    alignItems: 'center', backgroundColor: COLORS.surface,
  },
  statusStepActive: { backgroundColor: COLORS.primary + '15', borderColor: COLORS.primary + '40' },
  statusStepCurrent: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  statusStepText: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted, letterSpacing: 1 },
  statusStepTextActive: { color: COLORS.textMain },
  checklistCard: {
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 4, marginBottom: 24,
  },
  checklistRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  checklistText: { fontSize: 14, fontWeight: '600', color: COLORS.textMain },
  checklistTextChecked: { color: COLORS.textMuted, textDecorationLine: 'line-through' },
  contentCard: {
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 20,
  },
  contentText: { fontSize: 14, color: COLORS.textMain, lineHeight: 22 },
});
