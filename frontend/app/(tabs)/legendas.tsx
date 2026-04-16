import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator, Alert, RefreshControl, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { COLORS } from '../../src/constants/theme';

const STYLES = [
  { key: 'basico', label: 'Básico', desc: 'Texto branco com sombra', icon: 'text' },
  { key: 'karaoke', label: 'Karaokê', desc: 'Palavra por palavra', icon: 'musical-notes' },
  { key: 'bloco', label: 'Bloco', desc: 'Frase inteira', icon: 'albums' },
  { key: 'minimalista', label: 'Minimalista', desc: 'Fonte fina, canto', icon: 'remove' },
  { key: 'bold', label: 'Bold Impact', desc: 'Grande, centro', icon: 'text' },
];

export default function LegendasScreen() {
  const { user } = useAuth();
  const [subs, setSubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [text, setText] = useState('');
  const [duration, setDuration] = useState('60');
  const [style, setStyle] = useState('basico');
  const [generating, setGenerating] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [detailSub, setDetailSub] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  const load = async () => {
    if (!user?.token) return;
    try { setSubs(await api.getSubtitles(user.token)); } catch (e) { console.error(e); }
    finally { setLoading(false); setRefreshing(false); }
  };
  useEffect(() => { load(); }, [user?.token]);
  useFocusEffect(useCallback(() => { if (!loading) load(); }, [user?.token]));

  const handleCreate = async () => {
    if (!text.trim() || !user?.token) { Alert.alert('Erro', 'Cole o texto do seu roteiro'); return; }
    setGenerating(true);
    try {
      const result = await api.transcribeText(text, parseInt(duration) || 60, style, user.token);
      setShowCreate(false); setText('');
      load();
      // Small delay to let create modal close before opening detail
      setTimeout(() => { setDetailSub(result); setShowDetail(true); }, 400);
    } catch (e: any) { Alert.alert('Erro', e.message); }
    finally { setGenerating(false); }
  };

  const handleCopySrt = async (srt: string) => {
    await Clipboard.setStringAsync(srt);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };

  const handleDelete = async (id: string) => {
    if (!user?.token) return;
    Alert.alert('Excluir', 'Remover esta legenda?', [{ text: 'Cancelar' }, { text: 'Excluir', style: 'destructive', onPress: async () => {
      try { await api.deleteSubtitle(id, user.token!); load(); } catch {}
    }}]);
  };

  return (
    <SafeAreaView style={s.container} edges={[]}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.primary} />} contentContainerStyle={s.scroll}>
        <View style={s.header}>
          <View>
            <Text style={s.title}>Legendas</Text>
            <Text style={s.sub}>Gere legendas sincronizadas para seus vídeos</Text>
          </View>
          <TouchableOpacity testID="new-subtitle-btn" style={s.createBtn} onPress={() => setShowCreate(true)}>
            <Ionicons name="add" size={20} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        {/* How it works */}
        <View style={s.howCard}>
          <Text style={s.howTitle}>Como funciona</Text>
          {[
            { step: '1', text: 'Cole o texto do seu roteiro', icon: 'clipboard' },
            { step: '2', text: 'Defina a duração do vídeo', icon: 'time' },
            { step: '3', text: 'Escolha o estilo da legenda', icon: 'color-palette' },
            { step: '4', text: 'Copie o SRT e use no editor', icon: 'copy' },
          ].map(h => (
            <View key={h.step} style={s.howRow}>
              <View style={s.howStep}><Text style={s.howStepText}>{h.step}</Text></View>
              <Ionicons name={h.icon as any} size={16} color={COLORS.primary} />
              <Text style={s.howText}>{h.text}</Text>
            </View>
          ))}
        </View>

        {/* Saved Subtitles */}
        <Text style={s.section}>Minhas Legendas</Text>
        {loading ? <ActivityIndicator color={COLORS.primary} /> :
          subs.length === 0 ? (
            <View style={s.empty}><Ionicons name="text-outline" size={28} color={COLORS.textLight} /><Text style={s.emptyText}>Nenhuma legenda ainda</Text></View>
          ) : subs.map(sub => (
            <TouchableOpacity testID={`sub-${sub._id}`} key={sub._id} style={s.subCard} onPress={() => { setDetailSub(sub); setShowDetail(true); }}>
              <View style={s.subIcon}><Ionicons name="text" size={18} color={COLORS.primary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.subTitle} numberOfLines={1}>{sub.text?.slice(0, 50)}...</Text>
                <Text style={s.subMeta}>{sub.duration}s · {sub.style} · {sub.segments?.length || 0} segmentos</Text>
              </View>
              <TouchableOpacity onPress={() => handleDelete(sub._id)}><Ionicons name="trash-outline" size={16} color={COLORS.error} /></TouchableOpacity>
            </TouchableOpacity>
          ))
        }
      </ScrollView>

      {/* CREATE MODAL */}
      <Modal visible={showCreate} animationType="slide" transparent>
        <View style={s.modalOv}><View style={s.modalC}>
          <View style={s.modalH}><Text style={s.modalT}>Nova Legenda</Text><TouchableOpacity testID="close-create" onPress={() => setShowCreate(false)}><Ionicons name="close" size={24} color={COLORS.textMuted} /></TouchableOpacity></View>
          <Text style={s.label}>Texto do roteiro</Text>
          <TextInput testID="subtitle-text" style={s.textArea} placeholder="Cole aqui o texto que você vai falar no vídeo..." placeholderTextColor={COLORS.textLight} value={text} onChangeText={setText} multiline numberOfLines={6} textAlignVertical="top" />
          <Text style={s.label}>Duração do vídeo (segundos)</Text>
          <TextInput testID="subtitle-duration" style={s.input} value={duration} onChangeText={setDuration} keyboardType="numeric" placeholder="60" placeholderTextColor={COLORS.textLight} />
          <Text style={s.label}>Estilo</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
            {STYLES.map(st => (
              <TouchableOpacity key={st.key} testID={`style-${st.key}`} style={[s.styleChip, style === st.key && s.styleChipActive]} onPress={() => setStyle(st.key)}>
                <Ionicons name={st.icon as any} size={14} color={style === st.key ? COLORS.white : COLORS.textMuted} />
                <Text style={[s.styleText, style === st.key && { color: COLORS.white }]}>{st.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity testID="generate-subtitle" style={[s.genBtn, generating && { opacity: 0.6 }]} onPress={handleCreate} disabled={generating}>
            {generating ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><ActivityIndicator color={COLORS.white} /><Text style={s.genBtnText}>Gerando...</Text></View> :
              <Text style={s.genBtnText}>Gerar Legendas</Text>}
          </TouchableOpacity>
        </View></View>
      </Modal>

      {/* DETAIL MODAL */}
      <Modal visible={showDetail} animationType="slide" transparent>
        <View style={s.modalOv}><View style={s.modalC}>
          <View style={s.modalH}><Text style={s.modalT}>Legenda Gerada</Text><TouchableOpacity testID="close-detail" onPress={() => setShowDetail(false)}><Ionicons name="close" size={24} color={COLORS.textMuted} /></TouchableOpacity></View>
          {detailSub && (<>
            <View style={s.detailMeta}>
              <Text style={s.metaText}>{detailSub.duration}s · {detailSub.style} · {detailSub.segments?.length} segmentos</Text>
            </View>
            <ScrollView style={{ maxHeight: 250, marginBottom: 16 }}>
              {detailSub.segments?.map((seg: any) => (
                <View key={seg.index} style={s.segRow}>
                  <Text style={s.segTime}>{seg.start_srt?.slice(3, 8)}</Text>
                  <Text style={s.segText}>{seg.text}</Text>
                </View>
              ))}
            </ScrollView>
            <TouchableOpacity testID="copy-srt" style={[s.copyBtn, copied && s.copyBtnDone]} onPress={() => handleCopySrt(detailSub.srt)}>
              <Ionicons name={copied ? 'checkmark' : 'clipboard-outline'} size={18} color={copied ? COLORS.white : COLORS.primary} />
              <Text style={[s.copyBtnText, copied && { color: COLORS.white }]}>{copied ? 'Copiado!' : 'Copiar SRT'}</Text>
            </TouchableOpacity>
          </>)}
        </View></View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  title: { fontSize: 24, fontFamily: 'Poppins_700Bold', color: COLORS.textMain, letterSpacing: -0.5 },
  sub: { fontSize: 13, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted, marginTop: 2 },
  createBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  howCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 20, gap: 10, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 4, elevation: 1, borderWidth: 1, borderColor: COLORS.border },
  howTitle: { fontSize: 14, fontFamily: 'Poppins_700Bold', color: COLORS.textMain, marginBottom: 4 },
  howRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  howStep: { width: 22, height: 22, borderRadius: 6, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  howStepText: { fontSize: 11, fontFamily: 'Poppins_700Bold', color: COLORS.primaryDark },
  howText: { fontSize: 13, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted },
  section: { fontSize: 16, fontFamily: 'Poppins_700Bold', color: COLORS.textMain, marginBottom: 12 },
  empty: { backgroundColor: COLORS.white, borderRadius: 16, padding: 32, alignItems: 'center', gap: 10 },
  emptyText: { fontSize: 14, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted },
  subCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.white, borderRadius: 14, padding: 14, marginBottom: 8, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 4, elevation: 1, borderWidth: 1, borderColor: COLORS.border },
  subIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  subTitle: { fontSize: 13, fontFamily: 'Poppins_600SemiBold', color: COLORS.textMain },
  subMeta: { fontSize: 11, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted, marginTop: 2 },
  modalOv: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalC: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40, maxHeight: '90%' },
  modalH: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalT: { fontSize: 20, fontFamily: 'Poppins_700Bold', color: COLORS.textMain },
  label: { fontSize: 13, fontFamily: 'Poppins_600SemiBold', color: COLORS.textMuted, marginBottom: 6 },
  textArea: { backgroundColor: COLORS.background, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, padding: 14, color: COLORS.textMain, fontSize: 14, fontFamily: 'Poppins_400Regular', marginBottom: 16, minHeight: 120, textAlignVertical: 'top' },
  input: { backgroundColor: COLORS.background, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, padding: 14, color: COLORS.textMain, fontSize: 16, fontFamily: 'Poppins_700Bold', marginBottom: 16 },
  styleChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, marginRight: 8 },
  styleChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  styleText: { fontSize: 12, fontFamily: 'Poppins_600SemiBold', color: COLORS.textMuted },
  genBtn: { backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  genBtnText: { fontSize: 16, fontFamily: 'Poppins_700Bold', color: COLORS.white },
  detailMeta: { flexDirection: 'row', marginBottom: 12 },
  metaText: { fontSize: 12, fontFamily: 'Poppins_500Medium', color: COLORS.textMuted, backgroundColor: COLORS.background, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  segRow: { flexDirection: 'row', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  segTime: { fontSize: 11, fontFamily: 'Poppins_600SemiBold', color: COLORS.primary, width: 40 },
  segText: { fontSize: 13, fontFamily: 'Poppins_400Regular', color: COLORS.textMain, flex: 1, lineHeight: 18 },
  copyBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: COLORS.primaryLight, borderRadius: 14, paddingVertical: 16 },
  copyBtnDone: { backgroundColor: COLORS.primary },
  copyBtnText: { fontSize: 15, fontFamily: 'Poppins_700Bold', color: COLORS.primary },
});
