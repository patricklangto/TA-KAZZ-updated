// components/FareTable.js
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../constants/theme';
import { COMMUTERS, fareFor, transportsOf } from '../utils/routes';

// Fares to the route's chosen end, by commuter and transport type. "?" = not known yet.
export default function FareTable({ route }) {
  const transports = transportsOf(route);
  return (
    <View>
      <View style={styles.row}>
        <Text style={[styles.cell, styles.head]} />
        {transports.map((t) => <Text key={t} style={[styles.cell, styles.head]}>{t}</Text>)}
      </View>
      {COMMUTERS.map((c) => (
        <View key={c} style={styles.row}>
          <Text style={[styles.cell, styles.head]}>{c}</Text>
          {transports.map((t) => {
            const fare = fareFor(route, t, c);
            return <Text key={t} style={styles.cell}>{fare == null ? '?' : `₱${fare}`}</Text>;
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: COLORS.bgInput },
  cell: { flex: 1, color: COLORS.white, fontSize: 14, paddingVertical: 8 },
  head: { color: COLORS.textLight, fontWeight: '600' },
});
