import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, RefreshControl, Modal, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { COLORS, STATUS_COLORS, STATUS_LABELS, PILLARS, FESTIVE_DATES } from '../../src/constants/theme';

const MONTHS = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const WDAYS = ['D','S','T','Q','Q','S','S'];

export default function CalendarScreen() {
  const { user } = useAuth();
  const [cur, setCur] = useState(new Date());
  const [items, setItems] = useState<any[]>([]);
  const [counts, setCounts] = useState<Record<string,number>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPillar, setNewPillar] = useState('tecnico');
  const [selDay, setSelDay] = useState('');

  const yr = cur.getFullYear(), mo = cur.getMonth();
  const moStr = `${yr}-${String(mo+1).padStart(2,'0')}`;

  const load = async () => {
    if (!user?.token) return;
    try {
      const [it, ct] = await Promise.all([api.getCalendar(user.token, moStr), api.getDayCounts(user.token, moStr)]);
      setItems(it); setCounts(ct);
    } catch (e) { console.error(e); } finally { setLoading(false); setRefreshing(false); }
  };
  useFocusEffect(useCallback(() => { load(); }, [user?.token, moStr]));

  const days = () => {
    const first = new Date(yr, mo, 1).getDay(), total = new Date(yr, mo+1, 0).getDate();
    const d: (number|null)[] = [];
    for (let i=0; i<first; i++) d.push(null);
    for (let i=1; i<=total; i++) d.push(i);
    return d;
  };

  const getItems = (day: number) => {
    const ds = `${yr}-${String(mo+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    return items.filter(i => i.date === ds);
  };

  const todayStr = (() => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`; })();
  const isWeekend = (day: number) => { const d = new Date(yr, mo, day); return d.getDay() === 0 || d.getDay() === 6; };
  const isPast = (day: number) => {
    const ds = `${yr}-${String(mo+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    return ds < todayStr;
  };
  const getFestive = (day: number) => {
    const key = `${String(mo+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    return FESTIVE_DATES[key];
  };

  const handleDayPress = (day: number) => {
    if (isPast(day)) return;
    const ds = `${yr}-${String(mo+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    const cnt = counts[ds] || 0;
    if (cnt >= 3) Alert.alert('Atenção', `Este dia já tem ${cnt} roteiros agendados!`);
    setSelDay(ds); setShowAdd(true);
  };

  const handleAdd = async () => {
    if (!newTitle || !user?.token) return;
    try { await api.createCalendarItem({ title: newTitle, date: selDay, pillar: newPillar, status: 'planejado' }, user.token); setShowAdd(false); setNewTitle(''); load(); }
    catch (e: any) { Alert.alert('Erro', e.message); }
  };

  const advance = async (id: string, status: string) => {
    if (!user?.token) return;
    const sts = ['planejado','gravado','editado','publicado'];
    const idx = sts.indexOf(status);
    if (idx < 3) { try { await api.updateCalendarItem(id, { status: sts[idx+1] }, user.token); load(); } catch {} }
  };

  const del = async (id: string) => {
    if (!user?.token) return;
    Alert.alert('Excluir', 'Remover este item?', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Excluir', style: 'destructive', onPress: async () => { try { await api.deleteCalendarItem(id, user.token!); load(); } catch {} } }]);
  };

  return (
    <SafeAreaView style={s.container}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.primary} />} contentContainerStyle={s.scroll}>
        <Text style={s.title}>Agenda</Text>
        <View style={s.legend}>{Object.entries(STATUS_LABELS).map(([k,l]) => <View key={k} style={s.legItem}><View style={[s.legDot, { backgroundColor: STATUS_COLORS[k] }]} /><Text style={s.legText}>{l}</Text></View>)}</View>

        <View style={s.monthNav}>
          <TouchableOpacity testID="prev-month" onPress={() => setCur(new Date(yr, mo-1, 1))} style={s.navBtn}><Ionicons name="chevron-back" size={20} color={COLORS.textMain} /></TouchableOpacity>
          <Text style={s.monthText}>{MONTHS[mo]} {yr}</Text>
          <TouchableOpacity testID="next-month" onPress={() => setCur(new Date(yr, mo+1, 1))} style={s.navBtn}><Ionicons name="chevron-forward" size={20} color={COLORS.textMain} /></TouchableOpacity>
        </View>

        <View style={s.wdayRow}>{WDAYS.map((d,i) => <Text key={i} style={[s.wdayText, (i===0||i===6) && { color: COLORS.primary }]}>{d}</Text>)}</View>

        <View style={s.grid}>
          {days().map((day, idx) => {
            if (!day) return <View key={`e-${idx}`} style={s.cell} />;
            const di = getItems(day);
            const ds = `${yr}-${String(mo+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
            const isT = ds === todayStr;
            const wk = isWeekend(day);
            const past = isPast(day);
            const fest = getFestive(day);
            return (
              <TouchableOpacity testID={`day-${day}`} key={`d-${day}`} style={[s.cell, wk && s.cellWk, isT && s.cellToday, past && s.cellPast]} onPress={() => handleDayPress(day)} disabled={past}>
                {fest && <Text style={s.festIcon}>{fest.icon}</Text>}
                <Text style={[s.dayNum, isT && s.dayNumToday, past && s.dayNumPast]}>{day}</Text>
                <View style={s.dots}>{di.slice(0,3).map((it,i) => <View key={i} style={[s.evDot, { backgroundColor: STATUS_COLORS[it.status] || COLORS.textLight }]} />)}</View>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={s.section}>Itens do Mês</Text>
        {items.length === 0 ? <View style={s.empty}><Ionicons name="calendar-outline" size={28} color={COLORS.textLight} /><Text style={s.emptyText}>Nenhum item neste mês</Text></View> :
          items.map(it => (
            <View testID={`cal-item-${it._id}`} key={it._id} style={s.itemRow}>
              <View style={[s.itemBar, { backgroundColor: STATUS_COLORS[it.status] }]} />
              <View style={{ flex: 1 }}><Text style={s.itemTitle}>{it.title}</Text><Text style={s.itemDate}>{it.date}{it.time ? ` · ${it.time}` : ''} · {it.pillar}</Text></View>
              {it.status !== 'publicado' && <TouchableOpacity testID={`adv-${it._id}`} style={s.advBtn} onPress={() => advance(it._id, it.status)}><Ionicons name="arrow-forward" size={14} color={COLORS.primary} /></TouchableOpacity>}
              <TouchableOpacity testID={`del-${it._id}`} onPress={() => del(it._id)}><Ionicons name="trash-outline" size={16} color={COLORS.error} /></TouchableOpacity>
            </View>
          ))}
      </ScrollView>

      <Modal visible={showAdd} animationType="slide" transparent>
        <View style={s.modalOv}><View style={s.modalC}>
          <View style={s.modalH}><Text style={s.modalT}>Agendar Conteúdo</Text><TouchableOpacity testID="close-add" onPress={() => setShowAdd(false)}><Ionicons name="close" size={24} color={COLORS.textMuted} /></TouchableOpacity></View>
          <View style={s.dateBadge}><Ionicons name="calendar" size={16} color={COLORS.primary} /><Text style={s.dateBadgeText}>{selDay}</Text></View>
          {(counts[selDay] || 0) >= 3 && <View style={s.alertRow}><Ionicons name="warning" size={14} color={COLORS.calendarRecorded} /><Text style={s.alertText}>Este dia já tem {counts[selDay]} itens agendados</Text></View>}
          <Text style={s.fieldLabel}>Título</Text>
          <TextInput testID="cal-title" style={s.modalInput} placeholder="Ex: Reel sobre agachamento" placeholderTextColor={COLORS.textLight} value={newTitle} onChangeText={setNewTitle} />
          <Text style={s.fieldLabel}>Pilar</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
            {PILLARS.map(p => <TouchableOpacity key={p.key} testID={`sel-p-${p.key}`} style={[s.pChip, newPillar===p.key && { backgroundColor: COLORS.primary, borderColor: COLORS.primary }]} onPress={() => setNewPillar(p.key)}>
              <Text style={[s.pChipText, newPillar===p.key && { color: COLORS.white }]}>{p.emoji} {p.name}</Text>
            </TouchableOpacity>)}
          </ScrollView>
          <TouchableOpacity testID="add-cal-btn" style={s.addBtn} onPress={handleAdd}><Text style={s.addBtnText}>Adicionar</Text></TouchableOpacity>
        </View></View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.textMain, marginBottom: 12 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 },
  legItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legDot: { width: 8, height: 8, borderRadius: 4 },
  legText: { fontSize: 11, color: COLORS.textMuted },
  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.white, borderRadius: 14, padding: 12, marginBottom: 12, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 4, elevation: 1 },
  navBtn: { padding: 6 },
  monthText: { fontSize: 16, fontWeight: '700', color: COLORS.textMain },
  wdayRow: { flexDirection: 'row', marginBottom: 4 },
  wdayText: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 24, backgroundColor: COLORS.white, borderRadius: 14, overflow: 'hidden', shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 4, elevation: 1 },
  cell: { width: '14.28%' as any, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 0.5, borderColor: COLORS.borderLight },
  cellWk: { backgroundColor: COLORS.weekendBg },
  cellToday: { backgroundColor: COLORS.primaryLight },
  cellPast: { opacity: 0.4 },
  festIcon: { fontSize: 10, position: 'absolute', top: 2 },
  dayNum: { fontSize: 13, color: COLORS.textMain, fontWeight: '500' },
  dayNumToday: { color: COLORS.primaryDark, fontWeight: '800' },
  dayNumPast: { color: COLORS.textLight },
  dots: { flexDirection: 'row', gap: 2, marginTop: 2 },
  evDot: { width: 5, height: 5, borderRadius: 3 },
  section: { fontSize: 16, fontWeight: '700', color: COLORS.textMain, marginBottom: 12 },
  empty: { backgroundColor: COLORS.white, borderRadius: 16, padding: 32, alignItems: 'center', gap: 10, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 4, elevation: 1 },
  emptyText: { fontSize: 14, color: COLORS.textMuted },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.white, borderRadius: 14, padding: 14, marginBottom: 8, shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 4, elevation: 1 },
  itemBar: { width: 4, height: 36, borderRadius: 2 },
  itemTitle: { fontSize: 14, fontWeight: '600', color: COLORS.textMain },
  itemDate: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  advBtn: { width: 30, height: 30, borderRadius: 8, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  modalOv: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalC: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalH: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalT: { fontSize: 20, fontWeight: '700', color: COLORS.textMain },
  dateBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.primaryLight, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, alignSelf: 'flex-start', marginBottom: 12 },
  dateBadgeText: { fontSize: 13, fontWeight: '600', color: COLORS.primaryDark },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FEF3C7', padding: 10, borderRadius: 8, marginBottom: 12 },
  alertText: { fontSize: 12, color: '#92400E' },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textMuted, marginBottom: 8 },
  modalInput: { backgroundColor: COLORS.background, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, padding: 14, color: COLORS.textMain, fontSize: 14, marginBottom: 16 },
  pChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border, marginRight: 8 },
  pChipText: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  addBtn: { backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  addBtnText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
});
