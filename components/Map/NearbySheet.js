// components/Map/NearbySheet.js
import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { COLORS, WIDE } from '../../constants/theme';
import SpotCard from '../SpotCard';
import { nearestFirst } from '../../utils/routes';

// The user's saved spots, nearest first. `here` is null until the location is known.
export default function NearbySheet({ routes, here, onClose, onOpen, onAdd, onNewSpot, quick, onQuick, draftCount, onDrafts }) {
  const wide = useWindowDimensions().width >= WIDE;
  return (
    <View style={[styles.sheet, wide && styles.panel]}>
      <View style={styles.header}>
        <Text style={styles.title}>{here ? 'Spots near you' : 'Your spots'}</Text>
        <TouchableOpacity style={styles.btn} onPress={onNewSpot} accessibilityRole="button">
          <Text style={styles.newText}>+ Add a spot</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btn} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close list">
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>
      </View>
      {quick && (
        <TouchableOpacity style={styles.quick} onPress={onQuick} accessibilityRole="button">
          <Text style={styles.quickText}>Continue your quick commute →</Text>
        </TouchableOpacity>
      )}
      {/* On phones the list covers the map's own Drafts button */}
      {!wide && draftCount > 0 && (
        <TouchableOpacity style={styles.drafts} onPress={onDrafts} accessibilityRole="button">
          <Text style={styles.newText}>Drafts ({draftCount})</Text>
        </TouchableOpacity>
      )}
      {!here && <Text style={styles.hint}>Allow location to see the nearest first.</Text>}
      <FlatList
        data={nearestFirst(routes, here)}
        keyExtractor={(x) => x.route.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <SpotCard
            route={item.route}
            distance={item.distance}
            onPress={() => onOpen(item.route)}
            onAdd={() => onAdd(item.route)}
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
  closeText: { color: COLORS.textLight, fontSize: 17 },
  quick: { minHeight: 44, justifyContent: 'center', borderRadius: 12, backgroundColor: COLORS.accent, marginHorizontal: 14, marginBottom: 8, paddingHorizontal: 14 },
  quickText: { color: COLORS.black, fontSize: 14, fontWeight: '700' },
  drafts: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 18 },
  hint: { color: COLORS.textMuted, fontSize: 12, paddingHorizontal: 18, paddingBottom: 6 },
  list: { paddingHorizontal: 14, paddingBottom: 20 },
});
