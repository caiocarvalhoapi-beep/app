import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  onUpgrade: () => void;
  feature?: string;
};

const FREE_FEATURES = ['5 roteiros/mês', '3 pilares (Técnico, Tutorial, Motivacional)', 'Calendário básico', 'Checklist de gravação'];
const PRO_FEATURES = ['Roteiros ilimitados', '7 pilares completos', '3 inspirações IA por pilar', 'Toggle de venda ON/OFF', 'Sugestão de melhor horário', 'Check-in de métricas', 'Calendário inteligente completo', 'Campanhas relâmpago'];

export default function PaywallModal({ visible, onClose, onUpgrade, feature }: Props) {
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={s.overlay}>
        <View style={s.card}>
          <TouchableOpacity testID="close-paywall" style={s.closeBtn} onPress={onClose}>
            <Ionicons name="close" size={22} color={COLORS.textMuted} />
          </TouchableOpacity>
          <View style={s.lockIcon}><Ionicons name="lock-closed" size={28} color={COLORS.primary} /></View>
          <Text style={s.title}>Funcionalidade PRO</Text>
          {feature && <Text style={s.featureText}>{feature}</Text>}

          <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
            <View style={s.planRow}>
              <View style={s.planCard}>
                <Text style={s.planName}>Free</Text>
                <Text style={s.planPrice}>R$ 0</Text>
                {FREE_FEATURES.map((f, i) => (
                  <View key={i} style={s.featureRow}>
                    <Ionicons name="checkmark" size={14} color={COLORS.textLight} />
                    <Text style={s.featureItem}>{f}</Text>
                  </View>
                ))}
              </View>
              <View style={[s.planCard, s.proPlan]}>
                <View style={s.proBadge}><Text style={s.proBadgeText}>POPULAR</Text></View>
                <Text style={[s.planName, { color: COLORS.primary }]}>PRO</Text>
                <Text style={s.planPrice}>R$ 29,90<Text style={s.planPeriod}>/mês</Text></Text>
                {PRO_FEATURES.map((f, i) => (
                  <View key={i} style={s.featureRow}>
                    <Ionicons name="checkmark-circle" size={14} color={COLORS.primary} />
                    <Text style={[s.featureItem, { color: COLORS.textMain }]}>{f}</Text>
                  </View>
                ))}
              </View>
            </View>
          </ScrollView>

          <TouchableOpacity testID="upgrade-btn" style={s.upgradeBtn} onPress={onUpgrade}>
            <Text style={s.upgradeBtnText}>Começar 7 dias grátis</Text>
          </TouchableOpacity>
          <Text style={s.disclaimer}>Cancele quando quiser. Sem compromisso.</Text>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  card: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 36, maxHeight: '85%' },
  closeBtn: { alignSelf: 'flex-end', padding: 4 },
  lockIcon: { width: 56, height: 56, borderRadius: 16, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 12 },
  title: { fontSize: 22, fontFamily: 'Poppins_700Bold', color: COLORS.textMain, textAlign: 'center' },
  featureText: { fontSize: 14, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted, textAlign: 'center', marginTop: 4, marginBottom: 16 },
  scroll: { maxHeight: 300 },
  planRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  planCard: { flex: 1, backgroundColor: COLORS.background, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: COLORS.border },
  proPlan: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight + '30' },
  proBadge: { position: 'absolute', top: -8, right: 10, backgroundColor: COLORS.primary, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  proBadgeText: { fontSize: 9, fontFamily: 'Poppins_700Bold', color: COLORS.white, letterSpacing: 1 },
  planName: { fontSize: 16, fontFamily: 'Poppins_700Bold', color: COLORS.textMain, marginBottom: 4 },
  planPrice: { fontSize: 20, fontFamily: 'Poppins_700Bold', color: COLORS.textMain, marginBottom: 10 },
  planPeriod: { fontSize: 12, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  featureItem: { fontSize: 11, fontFamily: 'Poppins_400Regular', color: COLORS.textMuted, flex: 1 },
  upgradeBtn: { backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 4 },
  upgradeBtnText: { fontSize: 16, fontFamily: 'Poppins_700Bold', color: COLORS.white },
  disclaimer: { fontSize: 11, fontFamily: 'Poppins_400Regular', color: COLORS.textLight, textAlign: 'center', marginTop: 10 },
});
