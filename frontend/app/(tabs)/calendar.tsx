import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, RefreshControl, Modal, TextInput, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { COLORS, STATUS_COLORS, STATUS_LABELS, PILLARS } from '../../src/constants/theme';

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export default function CalendarScreen() {
  const { user } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPillar, setNewPillar] = useState('tecnico');
  const [selectedDay, setSelectedDay] = useState('');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`;

  const loadItems = async () => {
    if (!user?.token) return;
    try {
      const data = await api.getCalendar(user.token, monthStr);
      setItems(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { loadItems(); }, [user?.token, monthStr]));

  const getDaysInMonth = () => {
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const days: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= totalDays; i++) days.push(i);
    return days;
  };

  const getItemsForDay = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return items.filter(i => i.date === dateStr);
  };

  const handlePrevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const handleDayPress = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setSelectedDay(dateStr);
    setShowAdd(true);
  };

  const handleAddItem = async () => {
    if (!newTitle || !user?.token) return;
    try {
      await api.createCalendarItem({
        title: newTitle,
        date: selectedDay,
        pillar: newPillar,
        status: 'planejado',
      }, user.token);
      setShowAdd(false);
      setNewTitle('');
      loadItems();
    } catch (e: any) {
      Alert.alert('Erro', e.message);
    }
  };

  const handleUpdateStatus = async (itemId: string, newStatus: string) => {
    if (!user?.token) return;
    try {
      await api.updateCalendarItem(itemId, { status: newStatus }, user.token);
      loadItems();
    } catch (e: any) {
      Alert.alert('Erro', e.message);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!user?.token) return;
    try {
      await api.deleteCalendarItem(itemId, user.token);
      loadItems();
    } catch (e: any) {
      Alert.alert('Erro', e.message);
    }
  };

  const days = getDaysInMonth();
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadItems(); }} tintColor={COLORS.primary} />}
        contentContainerStyle={styles.scrollContent}
      >
        <Text style={styles.pageTitle}>CALENDÁRIO</Text>

        {/* Legend */}
        <View style={styles.legendRow}>
          {Object.entries(STATUS_LABELS).map(([key, label]) => (
            <View key={key} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: STATUS_COLORS[key] }]} />
              <Text style={styles.legendText}>{label}</Text>
            </View>
          ))}
        </View>

        {/* Month Nav */}
        <View style={styles.monthNav}>
          <TouchableOpacity testID="prev-month" onPress={handlePrevMonth} style={styles.navBtn}>
            <Ionicons name="chevron-back" size={22} color={COLORS.textMain} />
          </TouchableOpacity>
          <Text style={styles.monthText}>
            {MONTHS[month]} {year}
          </Text>
          <TouchableOpacity testID="next-month" onPress={handleNextMonth} style={styles.navBtn}>
            <Ionicons name="chevron-forward" size={22} color={COLORS.textMain} />
          </TouchableOpacity>
        </View>

        {/* Weekday Headers */}
        <View style={styles.weekdayRow}>
          {WEEKDAYS.map(d => (
            <Text key={d} style={styles.weekdayText}>{d}</Text>
          ))}
        </View>

        {/* Calendar Grid */}
        <View style={styles.calendarGrid}>
          {days.map((day, idx) => {
            if (day === null) return <View key={`empty-${idx}`} style={styles.dayCell} />;
            const dayItems = getItemsForDay(day);
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isToday = dateStr === todayStr;
            return (
              <TouchableOpacity
                testID={`day-${day}`}
                key={`day-${day}`}
                style={[styles.dayCell, isToday && styles.dayCellToday]}
                onPress={() => handleDayPress(day)}
              >
                <Text style={[styles.dayNumber, isToday && styles.dayNumberToday]}>{day}</Text>
                <View style={styles.dotsRow}>
                  {dayItems.slice(0, 3).map((item, i) => (
                    <View key={i} style={[styles.eventDot, { backgroundColor: STATUS_COLORS[item.status] || COLORS.textMuted }]} />
                  ))}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Today's Items */}
        <Text style={styles.sectionTitle}>ITENS DO MÊS</Text>
        {items.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="calendar-outline" size={32} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>Nenhum item neste mês</Text>
          </View>
        ) : (
          items.map((item) => (
            <View testID={`calendar-item-${item._id}`} key={item._id} style={styles.itemRow}>
              <View style={[styles.itemStatus, { backgroundColor: STATUS_COLORS[item.status] }]} />
              <View style={styles.itemInfo}>
                <Text style={styles.itemTitle}>{item.title}</Text>
                <Text style={styles.itemDate}>{item.date} · {item.pillar}</Text>
              </View>
              <View style={styles.itemActions}>
                {item.status !== 'publicado' && (
                  <TouchableOpacity
                    testID={`advance-${item._id}`}
                    style={styles.advanceBtn}
                    onPress={() => {
                      const statuses = ['planejado', 'gravado', 'editado', 'publicado'];
                      const idx = statuses.indexOf(item.status);
                      if (idx < 3) handleUpdateStatus(item._id, statuses[idx + 1]);
                    }}
                  >
                    <Ionicons name="arrow-forward" size={16} color={COLORS.primary} />
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  testID={`delete-item-${item._id}`}
                  onPress={() => handleDeleteItem(item._id)}
                >
                  <Ionicons name="trash-outline" size={16} color={COLORS.error} />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Add Item Modal */}
      <Modal visible={showAdd} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>ADICIONAR ITEM</Text>
              <TouchableOpacity testID="close-add-modal" onPress={() => setShowAdd(false)}>
                <Ionicons name="close" size={24} color={COLORS.textMain} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalDate}>{selectedDay}</Text>

            <Text style={styles.fieldLabel}>Título</Text>
            <TextInput
              testID="calendar-title-input"
              style={styles.modalInput}
              placeholder="Ex: Reel sobre agachamento"
              placeholderTextColor={COLORS.textMuted}
              value={newTitle}
              onChangeText={setNewTitle}
            />

            <Text style={styles.fieldLabel}>Pilar</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillarScroll}>
              {PILLARS.map(p => (
                <TouchableOpacity
                  key={p.key}
                  testID={`select-pillar-${p.key}`}
                  style={[styles.pillarChip, newPillar === p.key && styles.pillarChipActive]}
                  onPress={() => setNewPillar(p.key)}
                >
                  <Text style={[styles.pillarChipText, newPillar === p.key && styles.pillarChipTextActive]}>
                    {p.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity
              testID="add-calendar-item-button"
              style={styles.addBtn}
              onPress={handleAddItem}
            >
              <Text style={styles.addBtnText}>ADICIONAR</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 20, paddingBottom: 40 },
  pageTitle: { fontSize: 28, fontWeight: '900', color: COLORS.textMain, letterSpacing: 2, marginBottom: 12 },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 11, color: COLORS.textMuted },
  monthNav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 12, marginBottom: 12,
  },
  navBtn: { padding: 6 },
  monthText: { fontSize: 16, fontWeight: '800', color: COLORS.textMain, letterSpacing: 2, textTransform: 'uppercase' },
  weekdayRow: { flexDirection: 'row', marginBottom: 4 },
  weekdayText: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: COLORS.textMuted, letterSpacing: 1 },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 24 },
  dayCell: {
    width: '14.28%' as any, aspectRatio: 1, alignItems: 'center', justifyContent: 'center',
    borderWidth: 0.5, borderColor: COLORS.border,
  },
  dayCellToday: { backgroundColor: COLORS.primary + '15', borderColor: COLORS.primary },
  dayNumber: { fontSize: 13, color: COLORS.textMain, fontWeight: '600' },
  dayNumberToday: { color: COLORS.primary, fontWeight: '900' },
  dotsRow: { flexDirection: 'row', gap: 3, marginTop: 3 },
  eventDot: { width: 5, height: 5, borderRadius: 3 },
  sectionTitle: { fontSize: 12, fontWeight: '800', color: COLORS.textMuted, letterSpacing: 2, marginBottom: 12 },
  emptyCard: {
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 32, alignItems: 'center', gap: 12,
  },
  emptyText: { fontSize: 14, color: COLORS.textMuted },
  itemRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: COLORS.surface, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 14, marginBottom: 8,
  },
  itemStatus: { width: 4, height: 36, borderRadius: 2 },
  itemInfo: { flex: 1 },
  itemTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textMain },
  itemDate: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  itemActions: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  advanceBtn: {
    width: 32, height: 32, borderRadius: 8, backgroundColor: COLORS.primary + '15',
    alignItems: 'center', justifyContent: 'center',
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: COLORS.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16,
    padding: 24, paddingBottom: 40, borderWidth: 1, borderColor: COLORS.border,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: COLORS.textMain, letterSpacing: 2 },
  modalDate: { fontSize: 14, color: COLORS.primary, fontWeight: '600', marginBottom: 16 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted, letterSpacing: 1, marginBottom: 8 },
  modalInput: {
    backgroundColor: COLORS.background, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border,
    padding: 14, color: COLORS.textMain, fontSize: 14, marginBottom: 16,
  },
  pillarScroll: { marginBottom: 20 },
  pillarChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6, borderWidth: 1, borderColor: COLORS.border,
    marginRight: 8,
  },
  pillarChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  pillarChipText: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  pillarChipTextActive: { color: COLORS.black },
  addBtn: { backgroundColor: COLORS.primary, borderRadius: 8, paddingVertical: 16, alignItems: 'center' },
  addBtnText: { color: COLORS.black, fontSize: 15, fontWeight: '900', letterSpacing: 2 },
});
