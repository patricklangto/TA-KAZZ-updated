// components/Map/WalkingSheet.js
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Alert } from '../../utils/alert';
import WalkReview from '../WalkReview';
import { formStyles } from '../FormParts';
import { useWalks } from '../../context/WalkContext';
import { COLORS, WIDE } from '../../constants/theme';
import { distanceKm, formatKm, linePoints, saveProblem } from '../../utils/routes';
import { alongLine, validateWalk, walkLength } from '../../utils/walks';

const ON_ROUTE_KM = 0.2;

// Along the line while the user is on it, otherwise straight to the end
function kmLeft(walk, here) {
  const { off, along } = alongLine(linePoints(walk), here);
  return off < ON_ROUTE_KM ? walkLength(walk) - along : distanceKm(here, walk.end);
}

// The walk the user is on, and once they are there, their review of it.
export default function WalkingSheet({ trip, here, onArrive, onStop }) {
  const { walks, saveWalk } = useWalks();
  const { walk, arrived } = trip;
  const wide = useWindowDimensions().width >= WIDE;
  const [changes, setChanges] = useState({});
  const [saving, setSaving] = useState(false);
  // The saved walk may have been edited since it was started
  const review = { ...(walks.find((w) => w.id === walk.id) ?? walk), ...changes };

  const save = async () => {
    const problem = validateWalk(review);
    if (problem) { Alert.alert('Almost there', problem); return; }
    setSaving(true);
    try {
      await saveWalk(review);
      onStop();
    } catch (e) {
      console.error('Error saving review:', e);
      Alert.alert('Not saved', `Your review could not be saved. ${saveProblem(e)}`);
      setSaving(false);
    }
  };

  return (
    <View style={[styles.sheet, arrived && { height: '62%' }, wide && styles.panel]}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{arrived ? `You arrived at ${walk.end.name}` : `Walking to ${walk.end.name}`}</Text>
        {arrived ? (
          <>
            <Text style={styles.text}>How was the walk from {walk.start.name}? Your answer helps on your next walk here.</Text>
            <WalkReview walk={review} onChange={(change) => setChanges((c) => ({ ...c, ...change }))} />
            <TouchableOpacity style={formStyles.save} onPress={save} disabled={saving} accessibilityRole="button">
              <Text style={formStyles.saveText}>{saving ? 'Saving…' : 'Save review'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={formStyles.draft} onPress={onStop} disabled={saving} accessibilityRole="button">
              <Text style={formStyles.addText}>Skip</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.text}>{here ? `About ${formatKm(kmLeft(walk, here))} left` : 'Your location is off, so tap the button when you are there.'}</Text>
            <TouchableOpacity style={formStyles.save} onPress={onArrive} accessibilityRole="button">
              <Text style={formStyles.saveText}>I've arrived</Text>
            </TouchableOpacity>
            <TouchableOpacity style={formStyles.draft} onPress={onStop} accessibilityRole="button">
              <Text style={formStyles.addText}>Stop this walk</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '62%', backgroundColor: COLORS.bgDeep,
    borderTopLeftRadius: 20, borderTopRightRadius: 20, elevation: 12,
  },
  panel: { right: 'auto', top: 0, height: 'auto', maxHeight: '100%', width: 380, borderTopLeftRadius: 0 },
  body: { padding: 18, gap: 8 },
  title: { color: COLORS.white, fontSize: 18, fontWeight: '700' },
  text: { color: COLORS.textLight, fontSize: 14 },
});
