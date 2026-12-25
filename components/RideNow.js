// components/RideNow.js
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, CONTENT } from '../constants/theme';
import Icon from './Icon';
import { destination, distanceKm, totalFares, transportsOf } from '../utils/routes';

const SAME_STOP_KM = 0.1;

const Fares = ({ route }) => (
  <View style={styles.fares}>
    {totalFares([route]).map((f) => (
      <Text key={f.commuter} style={styles.small}>{f.commuter} <Text style={styles.fare}>{f.text}</Text></Text>
    ))}
  </View>
);

const Take = ({ route, color, before = '' }) => (route.walk ? (
  <View style={styles.row}>
    <Icon name="walk" color={COLORS.white} />
    <Text style={styles.text}>{before}Walk to {route.end.name}</Text>
  </View>
) : (
  <View>
    <View style={styles.row}>
      <View style={[styles.line, { backgroundColor: color }]} />
      <Text style={styles.text}>{before}Take the {transportsOf(route).join(' or ')}</Text>
    </View>
    <Text style={styles.sign}>{route.label}</Text>
  </View>
));

// The minimized commute: only the ride the user is on now, or where to get off and what comes next.
// `n` is the step as in followStep, `rides` = [{ route, color }], without deleted spots.
export default function RideNow({ rides, n, go, unsure, onDetails }) {
  const { route, color } = rides[n >> 1];
  const off = n % 2 === 1;
  const next = rides[(n >> 1) + 1];
  const drop = destination(route);

  const arrow = (icon, label, to) => {
    const disabled = to < 0 || to >= rides.length * 2;
    return (
      <TouchableOpacity
        style={[styles.arrow, disabled && { opacity: 0.3 }]}
        disabled={disabled}
        onPress={() => go(to)}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <Icon name={icon} size={28} color={COLORS.white} />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.card}>
      <TouchableOpacity style={styles.details} onPress={onDetails} accessibilityRole="button" accessibilityLabel="Show commute details">
        <Text style={styles.small}>Step {(n >> 1) + 1} of {rides.length}</Text>
        <Icon name="chevron-up" size={24} />
      </TouchableOpacity>
      <View style={styles.row}>
        {arrow('chevron-left', 'Previous step', n - 1)}
        <View style={styles.body} accessibilityLiveRegion="polite">
          {off ? (
            <>
              <Text style={styles.now}>{route.walk ? 'You walked to' : 'Get off at'}</Text>
              <Text style={styles.stop}>{drop?.name ?? 'your stop'}</Text>
              {next ? (
                <>
                  <Take route={next.route} color={next.color} before="Then: " />
                  {!next.route.walk && !!drop && distanceKm(drop, next.route.start) > SAME_STOP_KM && <Text style={styles.small}>Wait at {next.route.title}</Text>}
                  {!next.route.walk && <Fares route={next.route} />}
                </>
              ) : <Text style={styles.small}>This is your last stop.</Text>}
            </>
          ) : route.walk ? (
            <>
              <Text style={styles.now}>Walk to</Text>
              <Text style={styles.stop}>{drop.name}</Text>
              {next && <Take route={next.route} color={next.color} before="Then: " />}
            </>
          ) : (
            <>
              <Take route={route} color={color} />
              <Text style={styles.small}>Wait at <Text style={styles.text}>{route.title}</Text></Text>
              <Text style={styles.small}>Get off at <Text style={styles.text}>{drop?.name ?? '?'}</Text></Text>
              <Fares route={route} />
            </>
          )}
        </View>
        {arrow('chevron-right', 'Next step', n + 1)}
      </View>
      {unsure && <Text style={[styles.small, { textAlign: 'center', marginTop: 6 }]}>Your exact position isn't known. Use the arrows.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...CONTENT, paddingHorizontal: 6, paddingBottom: 12 },
  details: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  arrow: { width: 44, minHeight: 64, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 4 },
  line: { width: 24, height: 5, borderRadius: 3 },
  now: { color: COLORS.accent, fontSize: 15, fontWeight: '700' },
  stop: { color: COLORS.white, fontSize: 24, fontWeight: '700' },
  sign: { color: COLORS.accent, fontSize: 18, fontWeight: '700' },
  text: { color: COLORS.white, fontSize: 15, fontWeight: '600' },
  small: { color: COLORS.textLight, fontSize: 14 },
  fares: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14 },
  fare: { color: COLORS.accent, fontWeight: '700' },
});
