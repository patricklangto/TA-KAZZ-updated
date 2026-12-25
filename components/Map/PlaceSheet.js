// components/Map/PlaceSheet.js
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { COLORS, WIDE } from '../../constants/theme';
import Icon from '../Icon';
import SpotCard from '../SpotCard';

// Every ride that can be taken from one place.
export default function PlaceSheet({ place, onClose, onOpen, onAdd }) {
  const wide = useWindowDimensions().width >= WIDE;
  const card = (route) => (
    <SpotCard key={route.id} route={route} atPlace onPress={() => onOpen(route)} onAdd={() => onAdd(route)} />
  );
  return (
    <View style={[styles.sheet, wide && styles.panel]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{place.name}</Text>
          <Text style={styles.hint}>Rides you can take from here</Text>
        </View>
        <TouchableOpacity style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close place">
          <Icon name="close" />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.list}>
        {place.rides.map(card)}
        {place.older.length > 0 && <Text style={styles.older}>Older versions of these rides</Text>}
        {place.older.map(card)}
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
  header: { flexDirection: 'row', paddingLeft: 18, paddingTop: 14, paddingBottom: 10 },
  title: { color: COLORS.white, fontSize: 19, fontWeight: '700' },
  hint: { color: COLORS.textMuted, fontSize: 13, marginTop: 2 },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  list: { paddingHorizontal: 14, paddingBottom: 20 },
  older: { color: COLORS.textMuted, fontSize: 13, marginTop: 8, marginBottom: 8, marginLeft: 4 },
});
