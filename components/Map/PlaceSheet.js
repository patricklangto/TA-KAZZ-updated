// components/Map/PlaceSheet.js
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { COLORS, WIDE } from '../../constants/theme';
import Icon from '../Icon';
import SpotCard from '../SpotCard';
import SpotPhoto from '../SpotPhoto';

// A spot: its picture and every Route Label that can be taken from it. The spot itself has no start
// or end, those belong to each ride.
// `place.isPublic`: another user shared it, so it can only be looked at.
export default function PlaceSheet({ place, onClose, onOpen, onAdd, onNewLabel }) {
  const wide = useWindowDimensions().width >= WIDE;
  const photoOf = place.spots.find((s) => s.id === place.photoId);
  return (
    <View style={[styles.sheet, wide && styles.panel]}>
      <View style={styles.header}>
        <Text style={styles.title}>{place.name}</Text>
        <TouchableOpacity style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close spot">
          <Icon name="close" />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {place.isPublic && <Text style={styles.hint}>Shared by other users</Text>}
        {photoOf && <SpotPhoto spot={photoOf} />}
        <Text style={styles.hint}>What you can ride from here</Text>
        {place.rides.map((r) => (
          <SpotCard key={r.id} route={r} atPlace onPress={() => onOpen(r)} onAdd={place.isPublic ? null : () => onAdd(r)} />
        ))}
        {!place.isPublic && (
          <TouchableOpacity style={styles.another} onPress={onNewLabel} accessibilityRole="button">
            <Text style={styles.anotherText}>+ Add another route here</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0, height: '58%', backgroundColor: COLORS.bgDeep,
    borderTopLeftRadius: 20, borderTopRightRadius: 20, elevation: 12,
  },
  panel: { right: 'auto', top: 0, height: 'auto', width: 380, borderTopLeftRadius: 0 },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 18, paddingTop: 6 },
  title: { flex: 1, color: COLORS.white, fontSize: 19, fontWeight: '700' },
  hint: { color: COLORS.textLight, fontSize: 13, marginVertical: 10, marginLeft: 4 },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: 14, paddingBottom: 20 },
  another: { minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: COLORS.accent },
  anotherText: { color: COLORS.accent, fontSize: 14, fontWeight: '700' },
});
