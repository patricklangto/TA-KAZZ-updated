// components/SavedPlaces.js
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Alert } from '../utils/alert';
import { COLORS } from '../constants/theme';
import { useSave } from '../context/SaveContext';
import { usePlanner } from '../context/PlannerContext';
import Icon from './Icon';
import { placeIcon } from '../constants/ganap';

// The bookmarked Ganap places, in the Planner.
export default function SavedPlaces() {
  const { savedDestinations, removeSaved } = useSave();
  const { createTrip } = usePlanner();

  const confirmRemove = ({ id, name }) => Alert.alert('Remove saved place', `Remove ${name} from your saved places?`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: () => removeSaved(id) },
  ]);

  if (!savedDestinations.length) {
    return <Text style={styles.meta}>Bookmark a place under Ganap on the map to keep it here.</Text>;
  }

  return savedDestinations.map((item) => (
    <View key={item.id} style={styles.card}>
      <Icon name={placeIcon(item.type)} size={22} />
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.meta}>{[item.location, item.masl, item.difficulty].filter(Boolean).join('  ·  ')}</Text>
      </View>
      <TouchableOpacity style={styles.btn} onPress={() => createTrip(item.raw)} accessibilityRole="button">
        <Text style={styles.plan}>Plan trip</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.btn} onPress={() => confirmRemove(item)} accessibilityRole="button" accessibilityLabel={`Remove ${item.name}`}>
        <Icon name="trash-can-outline" />
      </TouchableOpacity>
    </View>
  ));
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.bgInput, borderRadius: 14, paddingLeft: 14, paddingRight: 4, paddingVertical: 8, marginBottom: 8 },
  name: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  meta: { color: COLORS.textLight, fontSize: 12 },
  btn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  plan: { color: COLORS.accent, fontSize: 13, fontWeight: '700' },
});
