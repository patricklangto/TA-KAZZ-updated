// components/SpotCard.js
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../constants/theme';
import { formatDistance, priceRange } from '../utils/routes';
import VehicleTags from './VehicleTags';

// One ride in a list. `distance` is in km, null when unknown. `atPlace`: the list is about one place,
// so its name is left out.
export default function SpotCard({ route, distance, atPlace, onPress, onAdd }) {
  return (
    <View style={styles.card}>
      <TouchableOpacity style={styles.info} onPress={onPress} accessibilityRole="button">
        {!atPlace && <Text style={styles.title} numberOfLines={1}>{route.title}</Text>}
        <Text style={styles.label}>{route.label}</Text>
        <View style={styles.row}>
          <VehicleTags route={route} />
          <Text style={styles.meta}>{[priceRange(route), distance != null && formatDistance(distance)].filter(Boolean).join('  ·  ')}</Text>
        </View>
        {route.passing.length > 0 && (
          <Text style={styles.passing}>Passes {route.passing.map((p) => p.name).join(', ')}</Text>
        )}
        <Text style={styles.until}>{route.end ? `Until ${route.end.name}` : 'No stops after this one yet'}</Text>
      </TouchableOpacity>
      {onAdd && route.end && (
        <TouchableOpacity style={styles.add} onPress={onAdd} accessibilityRole="button" accessibilityLabel={`Add ${route.label} to a commute`}>
          <Text style={styles.addText}>+ Commute</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.bgInput, borderRadius: 12, padding: 12, marginBottom: 8 },
  info: { flex: 1, minHeight: 44, gap: 4 },
  title: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  label: { color: COLORS.accent, fontSize: 14, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  meta: { color: COLORS.textLight, fontSize: 12 },
  passing: { color: COLORS.textLight, fontSize: 12 },
  until: { color: COLORS.white, fontSize: 13 },
  add: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: COLORS.accent },
  addText: { color: COLORS.accent, fontSize: 13, fontWeight: '700' },
});
