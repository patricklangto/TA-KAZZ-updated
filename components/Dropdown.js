// components/Dropdown.js
import React, { useState } from 'react';
import { FlatList, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../constants/theme';

export default function Dropdown({ value, options, placeholder, onSelect, style }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <TouchableOpacity
        style={[styles.field, style]}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${placeholder}: ${value || 'not set'}`}
      >
        <Text style={[styles.value, !value && styles.placeholder]} numberOfLines={1}>{value || placeholder}</Text>
        <Text style={styles.arrow}>▾</Text>
      </TouchableOpacity>
      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setOpen(false)}>
          <View style={styles.card}>
            <FlatList
              data={options}
              keyExtractor={(o) => o}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.option} onPress={() => { setOpen(false); onSelect(item); }}>
                  <Text style={[styles.optionText, item === value && styles.optionActive]}>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.bgInput, borderWidth: 1,
    borderColor: COLORS.borderInput, borderRadius: 10, paddingHorizontal: 12, minHeight: 46,
  },
  value: { flex: 1, color: COLORS.white, fontSize: 14 },
  placeholder: { color: COLORS.textMuted },
  arrow: { color: COLORS.textLight, marginLeft: 6 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 32 },
  card: { backgroundColor: COLORS.bgDeep, borderRadius: 14, maxHeight: '70%', paddingVertical: 6, width: '100%', maxWidth: 420, alignSelf: 'center' },
  option: { paddingHorizontal: 18, paddingVertical: 14 },
  optionText: { color: COLORS.white, fontSize: 15 },
  optionActive: { color: COLORS.accent, fontWeight: '700' },
});
