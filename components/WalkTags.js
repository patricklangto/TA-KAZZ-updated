// components/WalkTags.js
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../constants/theme';
import { tagsOf } from '../constants/walkTags';
import Icon from './Icon';

export function TagRow({ tags }) {
  return (
    <View style={styles.row}>
      {tags.map(({ label, icon }) => (
        <View key={label} style={styles.tag}>
          <Icon name={icon} size={14} color={COLORS.white} />
          <Text style={styles.text}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

// What is known about a walking route, and what isn't yet.
export default function WalkTags({ walk }) {
  const { set, unknown } = tagsOf(walk);
  return (
    <View style={{ gap: 4 }}>
      {set.length > 0 && <TagRow tags={set} />}
      {unknown.length > 0 && <Text style={styles.unknown}>Not known: {unknown.join(', ')}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: COLORS.borderInput },
  text: { color: COLORS.white, fontSize: 12, fontWeight: '600' },
  unknown: { color: COLORS.textLight, fontSize: 12 },
});
