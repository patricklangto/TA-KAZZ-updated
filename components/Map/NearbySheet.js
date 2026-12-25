// components/Map/NearbySheet.js
import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { COLORS, WIDE } from '../../constants/theme';
import Icon from '../Icon';
import { destination, formatDistance, nearestFirst, priceRange, transportsOf } from '../../utils/routes';

const MAX_RIDES = 3;

// A place and the rides that stop there.
function PlaceCard({ place, distance, onOpen, onAdd }) {
  const { rides } = place;
  return (
    <View style={styles.card}>
      <TouchableOpacity style={{ flex: 1 }} onPress={onOpen} accessibilityRole="button">
        <Text style={styles.name} numberOfLines={1}>{place.name}</Text>
        {distance != null && <Text style={styles.meta}>{formatDistance(distance)}</Text>}
        {rides.slice(0, MAX_RIDES).map((r) => (
          <View key={r.id} style={styles.ride}>
            <Text style={styles.label} numberOfLines={1}>{r.label}</Text>
            <Text style={styles.meta}>
              {[destination(r) && `To ${destination(r).name}`, transportsOf(r).join(', '), priceRange(r)].filter(Boolean).join('  ·  ')}
            </Text>
          </View>
        ))}
        {rides.length > MAX_RIDES && <Text style={styles.meta}>+ {rides.length - MAX_RIDES} more</Text>}
      </TouchableOpacity>
      {rides.length === 1 && (
        <TouchableOpacity style={styles.add} onPress={() => onAdd(rides[0])} accessibilityRole="button" accessibilityLabel={`Add ${place.name} to a commute`}>
          <Text style={styles.newText}>+ Commute</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// The places the user can ride from, nearest first. `here` is null until the location is known.
export default function NearbySheet({ places, here, onClose, onOpen, onAdd, onNewSpot, draftCount, onDrafts }) {
  const wide = useWindowDimensions().width >= WIDE;
  return (
    <View style={[styles.sheet, wide && styles.panel]}>
      <View style={styles.header}>
        <Text style={styles.title}>{here ? 'Spots near you' : 'Your spots'}</Text>
        <TouchableOpacity style={styles.btn} onPress={onNewSpot} accessibilityRole="button">
          <Text style={styles.newText}>+ Add a spot</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btn} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close list">
          <Icon name="close" />
        </TouchableOpacity>
      </View>
      {/* On phones the list covers the map's own Drafts button */}
      {!wide && draftCount > 0 && (
        <TouchableOpacity style={styles.drafts} onPress={onDrafts} accessibilityRole="button">
          <Text style={styles.newText}>Drafts ({draftCount})</Text>
        </TouchableOpacity>
      )}
      {!here && <Text style={styles.hint}>Allow location to see the nearest first.</Text>}
      <FlatList
        data={nearestFirst(places, here, (p) => p)}
        keyExtractor={(x) => x.item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <PlaceCard
            place={item.item}
            distance={item.distance}
            onOpen={() => onOpen(item.item)}
            onAdd={onAdd}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0, height: '44%', backgroundColor: COLORS.bgDeep,
    borderTopLeftRadius: 20, borderTopRightRadius: 20, elevation: 12,
  },
  panel: { right: 'auto', top: 0, height: 'auto', width: 380, borderTopLeftRadius: 0 },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 18, paddingRight: 6, paddingTop: 6 },
  title: { flex: 1, color: COLORS.white, fontSize: 17, fontWeight: '700' },
  btn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  newText: { color: COLORS.accent, fontSize: 14, fontWeight: '700' },
  drafts: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 18 },
  hint: { color: COLORS.textMuted, fontSize: 12, paddingHorizontal: 18, paddingBottom: 6 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.bgInput, borderRadius: 12, padding: 12, marginBottom: 8 },
  name: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  meta: { color: COLORS.textLight, fontSize: 12, marginTop: 1 },
  ride: { marginTop: 6 },
  label: { color: COLORS.accent, fontSize: 13, fontWeight: '600' },
  add: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: COLORS.accent },
  list: { paddingHorizontal: 14, paddingBottom: 20 },
});
