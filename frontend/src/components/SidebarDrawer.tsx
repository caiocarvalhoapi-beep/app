import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions, PanResponder } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useSegments } from 'expo-router';
import { COLORS, NAV_ITEMS } from '../constants/theme';

const SCREEN_W = Dimensions.get('window').width;
const EXPANDED_W = 220;
const COLLAPSED_W = 62;
const SMALL_SCREEN = SCREEN_W < 380;

export default function SidebarDrawer() {
  const router = useRouter();
  const segments = useSegments();
  const [expanded, setExpanded] = useState(!SMALL_SCREEN);
  const widthAnim = useRef(new Animated.Value(SMALL_SCREEN ? COLLAPSED_W : EXPANDED_W)).current;

  const activeTab = segments[1] || 'dashboard';

  useEffect(() => {
    AsyncStorage.getItem('sidebar_expanded').then(val => {
      if (val !== null) {
        const isExp = val === 'true';
        setExpanded(isExp);
        widthAnim.setValue(isExp ? EXPANDED_W : COLLAPSED_W);
      }
    });
  }, []);

  const toggle = (toExpanded: boolean) => {
    setExpanded(toExpanded);
    AsyncStorage.setItem('sidebar_expanded', String(toExpanded));
    Animated.timing(widthAnim, {
      toValue: toExpanded ? EXPANDED_W : COLLAPSED_W,
      duration: 250,
      useNativeDriver: false,
    }).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dx) > 12 && Math.abs(gs.dx) > Math.abs(gs.dy),
      onPanResponderRelease: (_, gs) => {
        if (gs.dx > 25) toggle(true);
        else if (gs.dx < -25) toggle(false);
      },
    })
  ).current;

  return (
    <Animated.View style={[styles.sidebar, { width: widthAnim }]} {...panResponder.panHandlers}>
      <TouchableOpacity testID="sidebar-toggle" style={styles.toggleBtn} onPress={() => toggle(!expanded)}>
        <Ionicons name={expanded ? 'menu' : 'arrow-forward'} size={20} color={COLORS.textMuted} />
      </TouchableOpacity>

      <View style={styles.navList}>
        {NAV_ITEMS.map(item => {
          const isActive = activeTab === item.key;
          return (
            <TouchableOpacity
              testID={`nav-${item.key}`}
              key={item.key}
              style={[styles.navItem, isActive && styles.navItemActive]}
              onPress={() => router.replace(`/(tabs)/${item.key}` as any)}
              activeOpacity={0.7}
            >
              {isActive && <View style={styles.activeBar} />}
              <Ionicons
                name={(isActive ? item.iconActive : item.icon) as any}
                size={22}
                color={isActive ? COLORS.primary : COLORS.textLight}
              />
              {expanded && (
                <Text style={[styles.navLabel, isActive && styles.navLabelActive]} numberOfLines={1}>
                  {item.label}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.footer}>
        <Ionicons name="flash" size={14} color={COLORS.primary} />
        {expanded && <Text style={styles.footerText}>KREATOR v2.0</Text>}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    backgroundColor: COLORS.white,
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  toggleBtn: { alignItems: 'center', justifyContent: 'center', height: 40, marginBottom: 4 },
  navList: { flex: 1, gap: 2 },
  navItem: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 12,
    paddingHorizontal: 16, borderRadius: 10, marginHorizontal: 6, gap: 12,
  },
  navItemActive: { backgroundColor: COLORS.primaryLight },
  activeBar: {
    position: 'absolute', left: 0, top: 8, bottom: 8,
    width: 4, borderRadius: 2, backgroundColor: COLORS.primary,
  },
  navLabel: { fontSize: 14, fontFamily: 'Poppins_500Medium', color: COLORS.textMuted },
  navLabelActive: { fontFamily: 'Poppins_700Bold', color: COLORS.primary },
  footer: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 10, borderTopWidth: 1, borderTopColor: COLORS.borderLight, marginHorizontal: 8,
  },
  footerText: { fontSize: 9, fontFamily: 'Poppins_500Medium', color: COLORS.textLight, letterSpacing: 1 },
});
