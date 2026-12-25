// components/TotalFare.js
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../constants/theme';
import { totalFares } from '../utils/routes';

// The whole commute's fare per commuter type. `routes` are its rides, null for a deleted spot.
export default function TotalFare({ routes: all }) {
  const routes = all.filter((r) => !r?.walk); // walking is free
  if (!routes.length) return null;
  const totals = totalFares(routes);
  return (
    <View>
      <Text style={styles.heading}>Total fare</Text>
      <View style={styles.row}>
        {totals.map((t) => (
          <View key={t.commuter} style={styles.cell}>
            <Text style={styles.commuter}>{t.commuter}</Text>
            <Text style={styles.amount}>{t.text}</Text>
          </View>
        ))}
      </View>
      {totals.some((t) => t.missing || t.partly) && (
        <Text style={styles.note}>"?" means a fare isn't filled in yet, so the total may be higher.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 8, marginTop: 4 },
  cell: { flex: 1 },
  commuter: { color: COLORS.textLight, fontSize: 12 },
  amount: { color: COLORS.accent, fontSize: 15, fontWeight: '700' },
  note: { color: COLORS.textMuted, fontSize: 12, marginTop: 4 },
});
