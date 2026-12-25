// components/CommuteList.js
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../constants/theme';
import TotalFare from './TotalFare';
import { useCommutes } from '../context/CommuteContext';
import { useRoutes } from '../context/RouteContext';
import { commuteRoutes, destination } from '../utils/routes';

// The commutes in the Planner.
export default function CommuteList({ navigation }) {
  const { commutes } = useCommutes();
  const { places } = useRoutes();

  if (!commutes.length) {
    return (
      <View style={styles.empty}>
        <Text style={styles.title}>No saved commutes yet</Text>
        <Text style={styles.emptyText}>On the map, tap "+ Commute" on a spot and save how you get to a place.</Text>
        <TouchableOpacity style={styles.open} onPress={() => navigation.navigate('Home')} accessibilityRole="button">
          <Text style={styles.openText}>Open the Map</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return commutes.map((c) => ({ ...c, routes: commuteRoutes(c.rides, places) })).map((c) => (
    <TouchableOpacity key={c.id} style={styles.card} onPress={() => navigation.navigate('Commute', { commuteId: c.id })} accessibilityRole="button">
      <Text style={styles.title}>{c.title}</Text>
      {c.rides.map((ride, i) => {
        const route = c.routes[i];
        return (
          <Text key={ride.id} style={styles.ride} numberOfLines={1}>
            {i + 1}. {route?.walk ? `Walk to ${ride.walk.name}` : route ? `${route.title} to ${destination(route)?.name ?? 'no drop-off set'}` : 'Deleted spot'}
          </Text>
        );
      })}
      <TotalFare routes={c.routes} />
    </TouchableOpacity>
  ));
}

const styles = StyleSheet.create({
  card: { backgroundColor: COLORS.bgInput, borderRadius: 14, padding: 16, marginBottom: 12, gap: 6 },
  title: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  ride: { color: COLORS.textLight, fontSize: 13 },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 10 },
  emptyText: { color: COLORS.textLight, fontSize: 13, textAlign: 'center' },
  open: { minHeight: 46, justifyContent: 'center', borderRadius: 12, paddingHorizontal: 24, backgroundColor: COLORS.accent },
  openText: { color: COLORS.black, fontSize: 14, fontWeight: '700' },
});
