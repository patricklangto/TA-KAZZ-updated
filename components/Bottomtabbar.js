// components/BottomTabBar.js
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../constants/theme';
import Icon from './Icon';

// Keys must match the route names in AppNavigator exactly
const TABS = [
  { key: 'Home',  label: 'Map',     icon: 'map-outline' },
  { key: 'Quick', label: 'Quick',   icon: 'bus' },
  { key: 'Plan',  label: 'Planner', icon: 'clipboard-text-outline' },
];

export default function BottomTabBar({ active, navigation }) {
  return (
    <View style={styles.container}>
      {TABS.map((tab) => {
        const color = tab.key === active ? COLORS.accent : COLORS.textMuted;
        return (
          <TouchableOpacity
            key={tab.key}
            style={styles.tab}
            onPress={() => navigation.navigate(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab.key === active }}
          >
            <Icon name={tab.icon} size={24} color={color} />
            <Text style={[styles.label, { color }]}>{tab.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', backgroundColor: COLORS.bar, borderTopWidth: 1, borderTopColor: COLORS.line },
  tab: { flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { fontSize: 11, fontWeight: '600' },
});
