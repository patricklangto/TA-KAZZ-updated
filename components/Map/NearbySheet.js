// components/Map/NearbySheet.js
import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { COLORS, WIDE } from '../../constants/theme';
import Icon from '../Icon';
import VehicleTags from '../VehicleTags';
import WalkTags from '../WalkTags';
import { formatDistance, priceRange } from '../../utils/routes';

const MAX_RIDES = 3;
export const RANGES = [
  { km: 0.5, label: 'Within 500 m' },
  { km: 1, label: 'Within 1 km' },
  { km: Infinity, label: 'All' },
];

// A place to walk from and where to.
function WalkPlaceCard({ place, distance, onOpen }) {
  return (
    <TouchableOpacity style={styles.card} onPress={onOpen} accessibilityRole="button">
      <Text style={styles.name} numberOfLines={1}>{place.name}</Text>
      {distance != null && <Text style={styles.meta}>{formatDistance(distance)}</Text>}
      {place.walks.map((w) => (
        <View key={w.id} style={styles.ride}>
          <Text style={styles.label} numberOfLines={1}>To {w.end.name}</Text>
          <WalkTags walk={w} />
        </View>
      ))}
    </TouchableOpacity>
  );
}

// A place and the rides that stop there.
function PlaceCard({ place, distance, onOpen }) {
  const { rides } = place;
  return (
    <TouchableOpacity style={styles.card} onPress={onOpen} accessibilityRole="button">
      <Text style={styles.name} numberOfLines={1}>{place.name}</Text>
      {distance != null && <Text style={styles.meta}>{formatDistance(distance)}</Text>}
      {rides.slice(0, MAX_RIDES).map((r) => (
        <View key={r.id} style={styles.ride}>
          <Text style={styles.label} numberOfLines={1}>{r.label}</Text>
          <View style={styles.tags}>
            <VehicleTags route={r} />
            <Text style={styles.meta}>{[priceRange(r), r.end && `until ${r.end.name}`].filter(Boolean).join('  ·  ')}</Text>
          </View>
        </View>
      ))}
      {rides.length > MAX_RIDES && <Text style={[styles.meta, { marginTop: 8 }]}>+ {rides.length - MAX_RIDES} more</Text>}
    </TouchableOpacity>
  );
}

// The places the user can ride from, nearest first. `spots` = all of them and `shown` = those within
// `range`, as [{ item, distance }]. `here` is null until the location is known.
// `walking`: they are the places to walk from.
export default function NearbySheet({ walking, spots, shown, here, range, onRange, onClose, onOpen, onNewSpot, draftCount, onDrafts }) {
  const wide = useWindowDimensions().width >= WIDE;
  const Card = walking ? WalkPlaceCard : PlaceCard;
  return (
    <View style={[styles.sheet, wide && styles.panel]}>
      <View style={styles.header}>
        <Text style={styles.title}>{walking ? (here ? 'Walks near you' : 'Your walks') : here ? 'Spots near you' : 'Your spots'}</Text>
        <TouchableOpacity style={styles.btn} onPress={onNewSpot} accessibilityRole="button">
          <Text style={styles.newText}>{walking ? '+ Add a walk' : '+ Add a spot'}</Text>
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
      {!!here && (
        <View style={styles.ranges}>
          {RANGES.map(({ km, label }) => {
            const active = km === range;
            return (
              <TouchableOpacity
                key={label}
                style={[styles.range, active && styles.rangeActive]}
                onPress={() => onRange(km)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.rangeText, active && { color: COLORS.black }]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
      {here?.accuracy > 500 && <Text style={styles.hint}>Your position is an estimate, so these distances may be wrong.</Text>}
      <FlatList
        data={shown}
        ListEmptyComponent={spots.length > 0 && (
          <Text style={styles.empty}>{walking ? 'No walks' : 'No spots'} this close. The nearest is {spots[0].item.name}, {formatDistance(spots[0].distance)}.</Text>
        )}
        keyExtractor={(x) => x.item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Card
            place={item.item}
            distance={item.distance}
            onOpen={() => onOpen(item.item)}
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
  ranges: { flexDirection: 'row', gap: 6, paddingHorizontal: 14, paddingBottom: 8 },
  range: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 20, backgroundColor: COLORS.bgInput },
  rangeActive: { backgroundColor: COLORS.accent },
  rangeText: { color: COLORS.textLight, fontSize: 13, fontWeight: '600' },
  empty: { color: COLORS.textLight, fontSize: 14, paddingHorizontal: 4, paddingTop: 4 },
  card: { backgroundColor: COLORS.bgInput, borderRadius: 12, padding: 12, marginBottom: 8 },
  name: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  meta: { color: COLORS.textLight, fontSize: 12, marginTop: 1 },
  ride: { marginTop: 8, gap: 3 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  label: { color: COLORS.accent, fontSize: 13, fontWeight: '600' },
  list: { paddingHorizontal: 14, paddingBottom: 20 },
});
