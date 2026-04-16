import { View, StyleSheet } from 'react-native';
import { Tabs } from 'expo-router';
import { COLORS } from '../../src/constants/theme';
import SidebarDrawer from '../../src/components/SidebarDrawer';

export default function TabsLayout() {
  return (
    <View style={styles.row}>
      <SidebarDrawer />
      <View style={styles.content}>
        <Tabs screenOptions={{
          headerShown: false,
          tabBarStyle: { display: 'none' },
        }}>
          <Tabs.Screen name="dashboard" />
          <Tabs.Screen name="scripts" />
          <Tabs.Screen name="legendas" />
          <Tabs.Screen name="calendar" />
          <Tabs.Screen name="metrics" />
          <Tabs.Screen name="profile" />
        </Tabs>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', backgroundColor: COLORS.background },
  content: { flex: 1 },
});
