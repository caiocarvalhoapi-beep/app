import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { api } from '../src/services/api';
import { COLORS } from '../src/constants/theme';

const { height: SCREEN_H } = Dimensions.get('window');
const SPEEDS = [{ label: 'Lento', ms: 80 }, { label: 'Médio', ms: 50 }, { label: 'Rápido', ms: 30 }];

export default function TeleprompterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const [content, setContent] = useState('');
  const [playing, setPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1);
  const scrollY = useRef(new Animated.Value(0)).current;
  const animRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (id && user?.token) loadContent();
  }, [id]);

  const loadContent = async () => {
    try { const s = await api.getScript(id!, user!.token); setContent(s.content || ''); }
    catch { router.back(); }
  };

  const lineCount = content.split('\n').length;
  const totalHeight = lineCount * 44;

  useEffect(() => {
    if (playing) {
      animRef.current = Animated.timing(scrollY, {
        toValue: -totalHeight, duration: totalHeight * SPEEDS[speedIdx].ms,
        useNativeDriver: true,
      });
      animRef.current.start(() => { setPlaying(false); scrollY.setValue(0); });
    } else {
      animRef.current?.stop();
    }
    return () => { animRef.current?.stop(); };
  }, [playing, speedIdx]);

  const togglePlay = () => {
    if (playing) { setPlaying(false); }
    else { setPlaying(true); }
  };

  const reset = () => { setPlaying(false); scrollY.setValue(0); };

  return (
    <View style={s.container}>
      <StatusBar hidden />
      <View style={s.controls}>
        <TouchableOpacity testID="tele-back" onPress={() => router.back()} style={s.ctrlBtn}><Ionicons name="close" size={24} color="#fff" /></TouchableOpacity>
        <Text style={s.title}>TELEPROMPTER</Text>
        <TouchableOpacity testID="tele-speed" onPress={() => setSpeedIdx((speedIdx + 1) % 3)} style={s.speedBtn}>
          <Text style={s.speedText}>{SPEEDS[speedIdx].label}</Text>
        </TouchableOpacity>
      </View>
      <View style={s.textArea}>
        <Animated.View style={[s.textWrap, { transform: [{ translateY: scrollY }] }]}>
          <View style={{ height: SCREEN_H * 0.4 }} />
          {content.split('\n').map((line, i) => (
            <Text key={i} style={s.promptText}>{line || ' '}</Text>
          ))}
          <View style={{ height: SCREEN_H * 0.6 }} />
        </Animated.View>
        <View style={s.guideLine} />
      </View>
      <View style={s.bottomBar}>
        <TouchableOpacity testID="tele-reset" style={s.bottomBtn} onPress={reset}><Ionicons name="refresh" size={22} color="#fff" /></TouchableOpacity>
        <TouchableOpacity testID="tele-play" style={s.playBtn} onPress={togglePlay}>
          <Ionicons name={playing ? 'pause' : 'play'} size={28} color="#000" />
        </TouchableOpacity>
        <View style={s.bottomBtn} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 12 },
  ctrlBtn: { padding: 8 },
  title: { fontSize: 12, fontFamily: 'Poppins_700Bold', color: '#666', letterSpacing: 2 },
  speedBtn: { backgroundColor: '#222', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  speedText: { fontSize: 12, fontFamily: 'Poppins_600SemiBold', color: COLORS.primary },
  textArea: { flex: 1, overflow: 'hidden' },
  textWrap: { paddingHorizontal: 24 },
  promptText: { fontSize: 28, fontFamily: 'Poppins_600SemiBold', color: '#fff', lineHeight: 44, textAlign: 'center' },
  guideLine: { position: 'absolute', top: '40%', left: 0, right: 0, height: 2, backgroundColor: COLORS.primary + '60' },
  bottomBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingVertical: 20, paddingBottom: 40 },
  bottomBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  playBtn: { width: 64, height: 64, borderRadius: 32, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
});
