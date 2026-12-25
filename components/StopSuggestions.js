// components/StopSuggestions.js
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../constants/theme';

const TITLES = {
  way: () => 'On the way',
  onward: () => 'It may go on to',
  before: (start) => `Does it pass these before ${start}?`,
};

// Stops of the user's other routes on the same road, by name. `groups` as from recommendStops.
export default function StopSuggestions({ groups, start, onAdd }) {
  return groups.map(({ kind, labels, stops }) => (
    <View key={`${kind} ${labels[0]}`} style={styles.box}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{TITLES[kind](start)}</Text>
          <Text style={styles.from}>Same road as {labels.join(', ')}</Text>
        </View>
        <TouchableOpacity style={styles.all} onPress={() => onAdd(stops)} accessibilityRole="button">
          <Text style={styles.allText}>Add all</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.stops}>
        {stops.map((s) => (
          <TouchableOpacity key={s.name} style={styles.stop} onPress={() => onAdd([s])} accessibilityRole="button">
            <Text style={styles.stopText}>+ {s.name}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  ));
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderColor: COLORS.borderInput, borderRadius: 12, padding: 12, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  from: { color: COLORS.textLight, fontSize: 12 },
  all: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  allText: { color: COLORS.accent, fontSize: 14, fontWeight: '700' },
  stops: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stop: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 20, backgroundColor: COLORS.bgInput },
  stopText: { color: COLORS.white, fontSize: 13, fontWeight: '600' },
});
