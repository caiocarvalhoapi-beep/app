import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert, Modal, TextInput, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useAuth } from '../src/context/AuthContext';
import { api } from '../src/services/api';
import { COLORS, STATUS_COLORS, STATUS_LABELS } from '../src/constants/theme';

const CHECKS = [
  { key: 'iluminacao', label: 'Iluminação', icon: 'sunny' },
  { key: 'audio', label: 'Áudio/Microfone', icon: 'mic' },
  { key: 'enquadramento', label: 'Enquadramento', icon: 'crop' },
  { key: 'lente', label: 'Lente/Câmera', icon: 'camera' },
  { key: 'cenario', label: 'Cenário/Fundo', icon: 'image' },
];
const STATUSES = ['planejado', 'gravado', 'editado', 'publicado'];
const WDAYS = ['D','S','T','Q','Q','S','S'];

export default function ScriptDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const [script, setScript] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pendingStatus, setPendingStatus] = useState('');
  const [curMonth, setCurMonth] = useState(new Date());
  const [selDate, setSelDate] = useState('');
  const [selTime, setSelTime] = useState('18:00');
  const [bestTimes, setBestTimes] = useState<string[]>([]);
  const [calCounts, setCalCounts] = useState<Record<string,number>>({});
  const [showMetrics, setShowMetrics] = useState(false);
  const [metViews, setMetViews] = useState('');
  const [metLikes, setMetLikes] = useState('');
  const [metComments, setMetComments] = useState('');
  const [metSaves, setMetSaves] = useState('');
  const [metDms, setMetDms] = useState('');
  const [metSales, setMetSales] = useState('');
  const [showDelete, setShowDelete] = useState(false);
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [checklistComplete, setChecklistComplete] = useState(false);
  const checkAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => { loadScript(); }, [id]);

  const loadScript = async () => {
    if (!user?.token || !id) return;
    try { setScript(await api.getScript(id, user.token)); } catch (e: any) { Alert.alert('Erro', e.message); router.back(); }
    finally { setLoading(false); }
  };

  // Check if all checklist items done
  useEffect(() => {
    if (!script?.checklist) return;
    const done = Object.values(script.checklist).filter(Boolean).length;
    if (done === CHECKS.length && !checklistComplete) {
      setChecklistComplete(true);
      Animated.sequence([
        Animated.timing(checkAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(checkAnim, { toValue: 0.9, duration: 150, useNativeDriver: true }),
        Animated.timing(checkAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
      ]).start();
    } else if (done < CHECKS.length) {
      setChecklistComplete(false);
      checkAnim.setValue(0);
    }
  }, [script?.checklist]);

  const handleCopy = async () => {
    if (!script?.content) return;
    await Clipboard.setStringAsync(script.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegenerate = async () => {
    if (!user?.token || !script) return;
    setRegenerating(true);
    try {
      const r = await api.generateScript({ pillar: script.pillar, topic: '', sales_mode: script.sales_mode }, user.token);
      router.replace({ pathname: '/script-detail', params: { id: r._id } });
    } catch (e: any) { Alert.alert('Erro', e.message); }
    finally { setRegenerating(false); }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!user?.token || !id) return;
    const curIdx = STATUSES.indexOf(script.status);
    const newIdx = STATUSES.indexOf(newStatus);
    if ((newStatus === 'gravado' || newStatus === 'editado') && newIdx > curIdx) {
      setPendingStatus(newStatus);
      const moStr = `${curMonth.getFullYear()}-${String(curMonth.getMonth()+1).padStart(2,'0')}`;
      try { setCalCounts(await api.getDayCounts(user.token, moStr)); } catch {}
      setShowDatePicker(true);
      return;
    }
    if (newStatus === 'publicado' && newIdx > curIdx) {
      setPendingStatus(newStatus);
      setShowMetrics(true);
      return;
    }
    try {
      await api.updateScriptStatus(id, { status: newStatus }, user.token);
      setScript((p: any) => ({ ...p, status: newStatus }));
    } catch (e: any) { Alert.alert('Erro', e.message); }
  };

  const confirmSchedule = async () => {
    if (!selDate || !user?.token || !id) return;
    try {
      await api.updateScriptStatus(id, { status: pendingStatus, scheduled_date: selDate, scheduled_time: selTime }, user.token);
      setScript((p: any) => ({ ...p, status: pendingStatus, scheduled_date: selDate, scheduled_time: selTime }));
      setShowDatePicker(false); setPendingStatus('');
    } catch (e: any) { Alert.alert('Erro', e.message); }
  };

  const confirmPublish = async () => {
    if (!user?.token || !id) return;
    try {
      await api.updateScriptStatus(id, { status: 'publicado' }, user.token);
      await api.createMetric({
        script_id: id, views: parseInt(metViews) || 0, likes: parseInt(metLikes) || 0,
        comments: parseInt(metComments) || 0, saves: parseInt(metSaves) || 0,
        dms: parseInt(metDms) || 0, sales: parseInt(metSales) || 0
      }, user.token);
      setScript((p: any) => ({ ...p, status: 'publicado' }));
      setShowMetrics(false);
    } catch (e: any) { Alert.alert('Erro', e.message); }
  };

  const handleChecklist = async (key: string) => {
    if (!user?.token || !id || !script) return;
    const nc = { ...script.checklist, [key]: !script.checklist[key] };
    try { await api.updateChecklist(id, nc, user.token); setScript((p: any) => ({ ...p, checklist: nc })); }
    catch (e: any) { Alert.alert('Erro', e.message); }
  };

  const confirmDelete = async () => {
    if (!user?.token || !id) return;
    try { await api.deleteScript(id, user.token); setShowDelete(false); router.back(); }
    catch (e: any) { Alert.alert('Erro', e.message); }
  };

  const handleReschedule = async () => {
    setPendingStatus(script.status);
    const moStr = `${curMonth.getFullYear()}-${String(curMonth.getMonth()+1).padStart(2,'0')}`;
    try { setCalCounts(await api.getDayCounts(user?.token || '', moStr)); } catch {}
    setShowDatePicker(true);
  };

  const loadBestTime = async (date: string) => {
    if (!user?.token) return;
    try { const r = await api.getBestTime(user.token, date); setBestTimes(r.all_times || []); setSelTime(r.suggested_time || '18:00'); }
    catch { setBestTimes(['06:00','12:00','18:00','20:00']); }
  };

  const onPickDay = (day: number) => {
    const yr = curMonth.getFullYear(), mo = curMonth.getMonth();
    const ds = `${yr}-${String(mo+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
    if (ds < todayStr) return;
    setSelDate(ds); loadBestTime(ds);
  };

  const calDays = () => {
    const yr = curMonth.getFullYear(), mo = curMonth.getMonth();
    const first = new Date(yr, mo, 1).getDay(), total = new Date(yr, mo+1, 0).getDate();
    const d: (number|null)[] = [];
    for (let i=0; i<first; i++) d.push(null);
    for (let i=1; i<=total; i++) d.push(i);
    return d;
  };

  if (loading) return (<SafeAreaView style={s.container}><View style={s.centered}><ActivityIndicator size="large" color={COLORS.primary} /></View></SafeAreaView>);
  if (!script) return null;

  const done = Object.values(script.checklist || {}).filter(Boolean).length;
  const allDone = done === CHECKS.length;

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <TouchableOpacity testID="back-btn" onPress={() => router.back()} style={s.backBtn}><Ionicons name="arrow-back" size={20} color={COLORS.textMain} /></TouchableOpacity>
        <Text style={s.headerTitle}>{script.pillar_name}</Text>
        <TouchableOpacity testID="delete-btn" onPress={() => setShowDelete(true)}><Ionicons name="trash-outline" size={20} color={COLORS.error} /></TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.metaRow}>
          <View style={[s.statusBadge, { backgroundColor: (STATUS_COLORS[script.status] || COLORS.textLight) + '15' }]}>
            <View style={[s.statusDot, { backgroundColor: STATUS_COLORS[script.status] }]} />
            <Text style={[s.statusText, { color: STATUS_COLORS[script.status] }]}>{STATUS_LABELS[script.status]}</Text>
          </View>
          {script.sales_mode && <View style={s.salesBadge}><Text style={s.salesBadgeText}>💰 Venda</Text></View>}
        </View>

        <Text style={s.topicText}>{script.topic}</Text>

        {script.scheduled_date && (
          <View style={s.schedCard}>
            <Text style={s.schedInfo}>📅 Agendado para {script.scheduled_date.slice(8)}/{script.scheduled_date.slice(5,7)}{script.scheduled_time ? ` às ${script.scheduled_time}` : ''}</Text>
            <TouchableOpacity testID="reschedule-btn" style={s.reschedBtn} onPress={handleReschedule}><Text style={s.reschedText}>Alterar data</Text></TouchableOpacity>
          </View>
        )}

        <Text style={s.section}>Status</Text>
        <View style={s.statusRow}>{STATUSES.map((st, idx) => {
          const active = STATUSES.indexOf(script.status) >= idx;
          const current = script.status === st;
          return (
            <TouchableOpacity testID={`status-${st}`} key={st} style={[s.statusStep, active && s.statusStepActive, current && s.statusStepCurrent]} onPress={() => handleStatusChange(st)}>
              <Ionicons name={current ? 'checkmark-circle' : active ? 'ellipse' : 'ellipse-outline'} size={14} color={current ? COLORS.white : active ? COLORS.primary : COLORS.textLight} />
              <Text style={[s.statusStepText, active && s.statusStepTextActive, current && { color: COLORS.white }]}>{STATUS_LABELS[st]}</Text>
            </TouchableOpacity>
          );
        })}</View>

        {/* CHECKLIST */}
        <Text style={s.section}>Checklist ({done}/{CHECKS.length})</Text>
        <View style={s.checkCard}>
          {CHECKS.map(c => {
            const ck = script.checklist?.[c.key] || false;
            return (
              <TouchableOpacity testID={`check-${c.key}`} key={c.key} style={s.checkRow} onPress={() => handleChecklist(c.key)}>
                <Ionicons name={ck ? 'checkbox' : 'square-outline'} size={22} color={ck ? COLORS.primary : COLORS.textLight} />
                <Ionicons name={c.icon as any} size={16} color={ck ? COLORS.primary : COLORS.textLight} />
                <Text style={[s.checkText, ck && s.checkTextDone]}>{c.label}</Text>
              </TouchableOpacity>
            );
          })}
          {/* CHECKLIST COMPLETE ANIMATION */}
          {allDone && (
            <Animated.View testID="checklist-complete" style={[s.checkComplete, { opacity: checkAnim, transform: [{ scale: checkAnim }] }]}>
              <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
              <Text style={s.checkCompleteText}>Pronto para gravar!</Text>
            </Animated.View>
          )}
        </View>

        {/* ROTEIRO CONTENT */}
        <Text style={s.section}>Roteiro</Text>
        <View style={s.contentCard}>
          <Text style={s.contentText}>{script.content}</Text>
          {/* ACTION BUTTONS */}
          <View style={s.actionRow}>
            <TouchableOpacity testID="copy-script-btn" style={[s.actionBtn, copied && s.actionBtnDone]} onPress={handleCopy}>
              <Ionicons name={copied ? 'checkmark' : 'clipboard-outline'} size={18} color={copied ? COLORS.white : COLORS.primary} />
              <Text style={[s.actionBtnText, copied && s.actionBtnTextDone]}>{copied ? 'Copiado!' : 'Copiar'}</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="teleprompter-btn" style={[s.actionBtn, s.actionBtnSecondary]} onPress={() => router.push({ pathname: '/teleprompter', params: { id } })}>
              <Ionicons name="easel-outline" size={18} color={COLORS.primary} />
              <Text style={s.actionBtnText}>Teleprompter</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="regenerate-btn" style={[s.actionBtn, s.actionBtnSecondary, regenerating && { opacity: 0.6 }]} onPress={handleRegenerate} disabled={regenerating}>
              {regenerating ? <ActivityIndicator size="small" color={COLORS.primary} /> : <Ionicons name="refresh" size={18} color={COLORS.primary} />}
              <Text style={s.actionBtnText}>{regenerating ? 'Gerando...' : 'Novo'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* DATE PICKER MODAL */}
      <Modal visible={showDatePicker} animationType="slide" transparent>
        <View style={s.modalOv}><View style={s.modalC}>
          <View style={s.modalH}><Text style={s.modalT}>Escolha a data</Text><TouchableOpacity onPress={() => setShowDatePicker(false)}><Ionicons name="close" size={24} color={COLORS.textMuted} /></TouchableOpacity></View>
          <View style={s.monthNav}>
            <TouchableOpacity onPress={() => setCurMonth(new Date(curMonth.getFullYear(), curMonth.getMonth()-1, 1))}><Ionicons name="chevron-back" size={20} color={COLORS.textMain} /></TouchableOpacity>
            <Text style={s.monthText}>{['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][curMonth.getMonth()]} {curMonth.getFullYear()}</Text>
            <TouchableOpacity onPress={() => setCurMonth(new Date(curMonth.getFullYear(), curMonth.getMonth()+1, 1))}><Ionicons name="chevron-forward" size={20} color={COLORS.textMain} /></TouchableOpacity>
          </View>
          <View style={s.wdayRow}>{WDAYS.map((d,i) => <Text key={i} style={[s.wdayText, (i===0||i===6) && { color: COLORS.primary }]}>{d}</Text>)}</View>
          <View style={s.calGrid}>{calDays().map((day, idx) => {
            if (!day) return <View key={`e-${idx}`} style={s.calCell} />;
            const yr = curMonth.getFullYear(), mo = curMonth.getMonth();
            const ds = `${yr}-${String(mo+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
            const today = new Date(); const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
            const past = ds < todayStr; const sel = ds === selDate;
            const wk = new Date(yr, mo, day).getDay() === 0 || new Date(yr, mo, day).getDay() === 6;
            const cnt = calCounts[ds] || 0;
            return (
              <TouchableOpacity key={`d-${day}`} style={[s.calCell, wk && { backgroundColor: COLORS.weekendBg }, sel && { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary, borderWidth: 1.5 }, past && { opacity: 0.3 }]} onPress={() => onPickDay(day)} disabled={past}>
                <Text style={[s.calDayNum, sel && { color: COLORS.primaryDark, fontWeight: '800' }, past && { color: COLORS.textLight }]}>{day}</Text>
                {cnt > 0 && <View style={s.calCntBadge}><Text style={s.calCntText}>{cnt}</Text></View>}
              </TouchableOpacity>
            );
          })}</View>
          {selDate ? (<>
            <Text style={[s.fieldLabel, { marginTop: 16 }]}>Melhor horário</Text>
            <View style={s.timeRow}>{(bestTimes.length > 0 ? bestTimes : ['06:00','12:00','18:00','20:00']).map(t => (
              <TouchableOpacity key={t} style={[s.timeChip, selTime === t && s.timeChipSel]} onPress={() => setSelTime(t)}>
                <Text style={[s.timeChipText, selTime === t && { color: COLORS.white }]}>{t}</Text>
              </TouchableOpacity>
            ))}</View>
            {(calCounts[selDate] || 0) >= 3 && <View style={s.alertRow}><Ionicons name="warning" size={14} color="#92400E" /><Text style={s.alertText}>Este dia já tem {calCounts[selDate]} roteiros!</Text></View>}
            <TouchableOpacity testID="confirm-schedule" style={s.confirmBtn} onPress={confirmSchedule}><Text style={s.confirmBtnText}>Agendar para {selDate.slice(8)}/{selDate.slice(5,7)} às {selTime}</Text></TouchableOpacity>
          </>) : <Text style={s.pickHint}>Toque em um dia para selecionar</Text>}
        </View></View>
      </Modal>

      {/* METRICS CHECK-IN MODAL */}
      <Modal visible={showMetrics} animationType="slide" transparent>
        <View style={s.modalOv}><View style={s.modalC}>
          <View style={s.modalH}><Text style={s.modalT}>Check-in de Métricas</Text><TouchableOpacity onPress={() => setShowMetrics(false)}><Ionicons name="close" size={24} color={COLORS.textMuted} /></TouchableOpacity></View>
          <Text style={s.metHint}>Registre os resultados deste conteúdo</Text>
          <View style={s.metGrid}>
            {[{ l: 'Views', v: metViews, sv: setMetViews, ic: 'eye' }, { l: 'Curtidas', v: metLikes, sv: setMetLikes, ic: 'heart' }, { l: 'Comentários', v: metComments, sv: setMetComments, ic: 'chatbubble' }, { l: 'Salvos', v: metSaves, sv: setMetSaves, ic: 'bookmark' }, { l: 'DMs', v: metDms, sv: setMetDms, ic: 'mail' }, { l: 'Vendas', v: metSales, sv: setMetSales, ic: 'cash' }].map(m => (
              <View key={m.l} style={s.metField}><Ionicons name={m.ic as any} size={14} color={COLORS.primary} /><Text style={s.metLabel}>{m.l}</Text><TextInput testID={`met-${m.l}`} style={s.metInput} value={m.v} onChangeText={m.sv} keyboardType="numeric" placeholder="0" placeholderTextColor={COLORS.textLight} /></View>
            ))}
          </View>
          <TouchableOpacity testID="confirm-publish" style={s.confirmBtn} onPress={confirmPublish}><Text style={s.confirmBtnText}>Publicar e Salvar Métricas</Text></TouchableOpacity>
        </View></View>
      </Modal>

      {/* DELETE CONFIRMATION MODAL */}
      <Modal visible={showDelete} animationType="fade" transparent>
        <View style={s.deleteOv}><View style={s.deleteCard}>
          <View style={s.deleteIcon}><Ionicons name="trash" size={28} color={COLORS.error} /></View>
          <Text style={s.deleteTitle}>Excluir Roteiro?</Text>
          <Text style={s.deleteDesc}>Esta ação não pode ser desfeita. O roteiro e itens de calendário vinculados serão removidos.</Text>
          <View style={s.deleteActions}>
            <TouchableOpacity testID="cancel-delete" style={s.cancelDeleteBtn} onPress={() => setShowDelete(false)}><Text style={s.cancelDeleteBtnText}>Cancelar</Text></TouchableOpacity>
            <TouchableOpacity testID="confirm-delete" style={s.deleteConfirmBtn} onPress={confirmDelete}><Text style={s.deleteConfirmBtnText}>Excluir</Text></TouchableOpacity>
          </View>
        </View></View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 16, fontFamily: 'Poppins_700Bold', color: COLORS.textMain },
  scroll: { padding: 20, paddingBottom: 60 },
  metaRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 12, fontFamily: 'Poppins_700Bold' },
  salesBadge: { backgroundColor: COLORS.primaryLight, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  salesBadgeText: { fontSize: 12, fontFamily: 'Poppins_700Bold', color: COLORS.primaryDark },
  topicText: { fontSize: 22, fontFamily: 'Poppins_700Bold', color: COLORS.textMain, marginBottom: 16, letterSpacing: -0.3 },
  schedCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.primaryLight, borderRadius: 12, padding: 14, marginBottom: 16 },
  schedInfo: { fontSize: 14, fontFamily: 'Poppins_600SemiBold', color: COLORS.primaryDark, flex: 1 },
  reschedBtn: { backgroundColor: COLORS.white, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  reschedText: { fontSize: 12, fontFamily: 'Poppins_600SemiBold', color: COLORS.primary },
  section: { fontSize: 14, fontFamily: 'Poppins_700Bold', color: COLORS.textMuted, marginBottom: 10, marginTop: 4 },
  statusRow: { flexDirection: 'row', gap: 6, marginBottom: 20 },
  statusStep: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 10, borderRadius: 10, backgroundColor: COLORS.white, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 3, elevation: 1 },
  statusStepActive: { backgroundColor: COLORS.primaryLight },
  statusStepCurrent: { backgroundColor: COLORS.primary },
  statusStepText: { fontSize: 10, fontFamily: 'Poppins_600SemiBold', color: COLORS.textLight },
  statusStepTextActive: { color: COLORS.primaryDark },
  checkCard: { backgroundColor: COLORS.white, borderRadius: 16, overflow: 'hidden', marginBottom: 20, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  checkText: { fontSize: 14, fontFamily: 'Poppins_500Medium', color: COLORS.textMain },
  checkTextDone: { color: COLORS.textLight, textDecorationLine: 'line-through' },
  checkComplete: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, backgroundColor: COLORS.primaryLight },
  checkCompleteText: { fontSize: 14, fontFamily: 'Poppins_700Bold', color: COLORS.primaryDark },
  contentCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 20, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2 },
  contentText: { fontSize: 14, fontFamily: 'Poppins_400Regular', color: COLORS.textSecondary, lineHeight: 22 },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 20, borderTopWidth: 1, borderTopColor: COLORS.borderLight, paddingTop: 16 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 12, backgroundColor: COLORS.primaryLight },
  actionBtnDone: { backgroundColor: COLORS.primary },
  actionBtnSecondary: { backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border },
  actionBtnText: { fontSize: 13, fontFamily: 'Poppins_600SemiBold', color: COLORS.primary },
  actionBtnTextDone: { color: COLORS.white },
  modalOv: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalC: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40, maxHeight: '90%' },
  modalH: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalT: { fontSize: 20, fontFamily: 'Poppins_700Bold', color: COLORS.textMain },
  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  monthText: { fontSize: 15, fontFamily: 'Poppins_700Bold', color: COLORS.textMain },
  wdayRow: { flexDirection: 'row', marginBottom: 4 },
  wdayText: { flex: 1, textAlign: 'center', fontSize: 12, fontFamily: 'Poppins_600SemiBold', color: COLORS.textMuted },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  calCell: { width: '14.28%' as any, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  calDayNum: { fontSize: 14, fontFamily: 'Poppins_500Medium', color: COLORS.textMain },
  calCntBadge: { position: 'absolute', bottom: 2, backgroundColor: COLORS.calendarPlanned, borderRadius: 4, paddingHorizontal: 3, minWidth: 14, alignItems: 'center' },
  calCntText: { fontSize: 8, fontFamily: 'Poppins_700Bold', color: COLORS.white },
  fieldLabel: { fontSize: 13, fontFamily: 'Poppins_600SemiBold', color: COLORS.textMuted, marginBottom: 8 },
  timeRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  timeChip: { flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  timeChipSel: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  timeChipText: { fontSize: 13, fontFamily: 'Poppins_700Bold', color: COLORS.textMuted },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FEF3C7', padding: 10, borderRadius: 8, marginBottom: 12 },
  alertText: { fontSize: 12, fontFamily: 'Poppins_500Medium', color: '#92400E' },
  confirmBtn: { backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 4 },
  confirmBtnText: { fontSize: 15, fontFamily: 'Poppins_700Bold', color: COLORS.white },
  pickHint: { textAlign: 'center', color: COLORS.textLight, fontSize: 13, fontFamily: 'Poppins_400Regular', marginTop: 12 },
  metHint: { fontSize: 13, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted, marginBottom: 16 },
  metGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  metField: { width: '47%' as any, flexGrow: 1, gap: 4 },
  metLabel: { fontSize: 12, fontFamily: 'Poppins_600SemiBold', color: COLORS.textMuted },
  metInput: { backgroundColor: COLORS.background, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border, padding: 10, color: COLORS.textMain, fontSize: 16, fontFamily: 'Poppins_700Bold', textAlign: 'center' },
  deleteOv: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 32 },
  deleteCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 28, alignItems: 'center', width: '100%' },
  deleteIcon: { width: 56, height: 56, borderRadius: 16, backgroundColor: COLORS.errorLight, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  deleteTitle: { fontSize: 18, fontFamily: 'Poppins_700Bold', color: COLORS.textMain, marginBottom: 8 },
  deleteDesc: { fontSize: 14, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted, textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  deleteActions: { flexDirection: 'row', gap: 12, width: '100%' },
  cancelDeleteBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: COLORS.background, alignItems: 'center' },
  cancelDeleteBtnText: { fontSize: 15, fontFamily: 'Poppins_600SemiBold', color: COLORS.textMuted },
  deleteConfirmBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: COLORS.error, alignItems: 'center' },
  deleteConfirmBtnText: { fontSize: 15, fontFamily: 'Poppins_700Bold', color: COLORS.white },
});
