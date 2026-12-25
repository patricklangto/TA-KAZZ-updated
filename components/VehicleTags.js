// components/VehicleTags.js
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../constants/theme';
import { transportsOf } from '../utils/routes';
import Icon from './Icon';

const ICONS = { Jeep: 'jeepney', Bus: 'bus' };

// Which vehicles carry a Route Label: Jeep, Bus or both.
export default function VehicleTags({ route }) {
  return (
    <View style={styles.row}>
      {transportsOf(route).map((t) => (
        <View key={t} style={styles.tag}>
          <Icon name={ICONS[t]} size={14} color={COLORS.white} />
          <Text style={styles.text}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: COLORS.borderInput },
  text: { color: COLORS.white, fontSize: 12, fontWeight: '600' },
});
