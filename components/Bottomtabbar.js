// components/BottomTabBar.js
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';

// Keys must match the route names in AppNavigator exactly
const TABS = [
  { key: 'Map',  label: 'Map',     icon: '🗺️' },
  { key: 'Plan', label: 'Planner', icon: '📋' },
  { key: 'Save', label: 'Saved',   icon: '🔖' },
];

export default function BottomTabBar({ activeTab = 'Map', onTabChange }) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tab, isActive && styles.tabActive]}
              onPress={() => onTabChange?.(tab.key)}
              activeOpacity={0.75}
            >
              {isActive && <View style={styles.activePill} />}
              <Text style={styles.tabIcon}>{tab.icon}</Text>
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#0A2416',
  },
  container: {
    flexDirection: 'row',
    backgroundColor: '#0A2416',
    paddingVertical: 8,
    paddingHorizontal: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },

  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 18,
    position: 'relative',
    gap: 3,
  },
  tabActive: {
    backgroundColor: 'rgba(76, 175, 130, 0.18)',
  },
  activePill: {
    position: 'absolute',
    top: 4,
    width: 28,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#4CAF82',
  },
  tabIcon: {
    fontSize: 20,
    marginTop: 4,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.45)',
    letterSpacing: 0.3,
  },
  tabLabelActive: {
    color: '#4CAF82',
    fontWeight: '700',
  },
});