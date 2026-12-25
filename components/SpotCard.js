// components/SpotCard.js
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../constants/theme';
import { formatDistance, priceRange, transportsOf } from '../utils/routes';

// One saved spot in a list. `distance` is in km, null when unknown.
export default function SpotCard({ route, distance, onPress, onAdd }) {
  return (
    <View style={styles.card}>
      <TouchableOpacity style={styles.info} onPress={onPress} accessibilityRole="button">
        <Text style={styles.title} numberOfLines={1}>{route.title}</Text>
        <Text style={styles.label} numberOfLines={1}>{route.label}</Text>
        <Text style={styles.meta}>
          {[distance == null ? null : formatDistance(distance), transportsOf(route).join(', '), priceRange(route)]
            .filter(Boolean).join('  ·  ')}
        </Text>
        {route.parentId && <Text style={styles.parent} numberOfLines={1}>Passing spot of {route.parentTitle}</Text>}
      </TouchableOpacity>
      {onAdd && (
        <TouchableOpacity style={styles.add} onPress={onAdd} accessibilityRole="button" accessibilityLabel={`Add ${route.title} to a commute`}>
          <Text style={styles.addText}>+ Commute</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.bgInput, borderRadius: 12, padding: 12, marginBottom: 8 },
  info: { flex: 1, minHeight: 44 },
  title: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  label: { color: COLORS.accent, fontSize: 13, fontWeight: '600', marginTop: 1 },
  meta: { color: COLORS.textLight, fontSize: 12, marginTop: 3 },
  parent: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
  add: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: COLORS.accent },
  addText: { color: COLORS.accent, fontSize: 13, fontWeight: '700' },
});
