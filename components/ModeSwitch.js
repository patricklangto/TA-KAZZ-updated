// components/ModeSwitch.js
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../constants/theme';
import Icon from './Icon';

const MODES = [
  { key: 'commute', label: 'Commute', icon: 'bus' },
  { key: 'walking', label: 'Walking', icon: 'walk' },
  { key: 'ganap', label: 'Ganap', icon: 'compass-outline' },
];

// Commute | Walking | Ganap, without the one in `hide`
export default function ModeSwitch({ value, onChange, hide, style }) {
  return (
    <View style={[styles.bar, style]}>
      {MODES.filter((m) => m.key !== hide).map(({ key, label, icon }) => {
        const active = value === key;
        return (
          <TouchableOpacity
            key={key}
            style={[styles.btn, active && styles.btnActive]}
            onPress={() => onChange(key)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Icon name={icon} size={18} color={active ? COLORS.black : COLORS.textLight} />
            <Text style={[styles.text, active && { color: COLORS.black }]}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignSelf: 'center', backgroundColor: COLORS.bar, borderRadius: 24, padding: 4 },
  btn: { flexDirection: 'row', gap: 6, minHeight: 40, alignItems: 'center', paddingHorizontal: 12, borderRadius: 20 },
  btnActive: { backgroundColor: COLORS.accent },
  text: { color: COLORS.textLight, fontSize: 14, fontWeight: '600' },
});
