// components/WalkPicker.js
import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Alert } from '../utils/alert';
import { COLORS } from '../constants/theme';
import Icon from './Icon';
import RoutePickerMap from './Map/RoutePickerMap';
import { formatDistance, nearestFirst } from '../utils/routes';

// Where a walk goes to: one of the user's spots, or any place they pin and name.
// `from` is where it begins, null when that isn't known.
export default function WalkPicker({ from, near, places, onPick, onClose }) {
  const [name, setName] = useState('');
  const [pin, setPin] = useState(null);

  const spots = nearestFirst(places, near, (p) => p).filter((x) => !from || x.distance > 0.05); // not where it begins

  const save = () => {
    if (!pin) { Alert.alert('Almost there', 'Tap the map where you walk to.'); return; }
    if (!name.trim()) { Alert.alert('Almost there', 'Name the place you walk to.'); return; }
    onPick({ name: name.trim(), latitude: pin.latitude, longitude: pin.longitude });
  };

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.title}>Walk to</Text>
            <TouchableOpacity style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close walk">
              <Icon name="close" />
            </TouchableOpacity>
          </View>
          <Text style={styles.label}>Tap the map where you walk to, then name it.</Text>
          <View style={styles.map}>
            <RoutePickerMap route={{ start: from, end: pin && { ...pin, name }, passing: [], dropId: null }} onPick={setPin} />
          </View>
          <View style={styles.row}>
            <TextInput
              style={styles.input}
              placeholder="e.g. Classmate's house"
              placeholderTextColor={COLORS.textMuted}
              value={name}
              onChangeText={setName}
            />
            <TouchableOpacity style={styles.add} onPress={save} accessibilityRole="button">
              <Text style={styles.addText}>Add walk</Text>
            </TouchableOpacity>
          </View>
          {spots.length > 0 && <Text style={styles.label}>Or walk to one of your spots</Text>}
          <ScrollView style={styles.list}>
            {spots.map(({ item: p, distance }) => (
              <TouchableOpacity
                key={p.id}
                style={styles.option}
                onPress={() => onPick({ name: p.name, latitude: p.latitude, longitude: p.longitude })}
                accessibilityRole="button"
              >
                <Text style={styles.optionText} numberOfLines={1}>{p.name}</Text>
                {distance != null && <Text style={styles.label}>{formatDistance(distance)}</Text>}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 460, maxHeight: '90%', alignSelf: 'center', backgroundColor: COLORS.bgDeep, borderRadius: 16, padding: 14, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, color: COLORS.white, fontSize: 17, fontWeight: '700' },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  label: { color: COLORS.textLight, fontSize: 13 },
  map: { height: 240, borderRadius: 12, overflow: 'hidden', backgroundColor: COLORS.bgInput },
  input: {
    flex: 1, minWidth: 0, color: COLORS.white, backgroundColor: COLORS.bgInput, borderWidth: 1, borderColor: COLORS.borderInput,
    borderRadius: 10, paddingHorizontal: 12, minHeight: 46, fontSize: 14,
  },
  add: { minHeight: 46, justifyContent: 'center', borderRadius: 12, paddingHorizontal: 16, backgroundColor: COLORS.accent },
  addText: { color: COLORS.black, fontSize: 14, fontWeight: '700' },
  list: { flexGrow: 0, flexShrink: 1 },
  option: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderRadius: 10, backgroundColor: COLORS.bgInput, marginBottom: 6 },
  optionText: { flex: 1, color: COLORS.white, fontSize: 15 },
});
