// screens/WalkFormScreen.js
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '../utils/alert';
import Icon from '../components/Icon';
import { SmallBtn, StopRow, formStyles as styles } from '../components/FormParts';
import RoutePickerMap from '../components/Map/RoutePickerMap';
import { useWalks } from '../context/WalkContext';
import { WALK_TAGS } from '../constants/walkTags';
import { COLORS, WIDE } from '../constants/theme';
import { saveProblem } from '../utils/routes';
import { validateWalk } from '../utils/walks';

const EMPTY = { start: null, end: null, passing: [], tags: {} };
const NO_PIN = { name: '', latitude: null, longitude: null };

export default function WalkFormScreen({ navigation, route: { params } }) {
  const { walks, saveWalk } = useWalks();
  const [walk, setWalk] = useState(() => walks.find((w) => w.id === params?.walkId) ?? params?.plan ?? EMPTY);
  const [target, setTarget] = useState(null); // 'start', 'end' or the id of a point on the way: what a map tap places
  const [saving, setSaving] = useState(false);
  const wide = useWindowDimensions().width >= WIDE;

  const updateStop = (key, changes) => setWalk((w) => (key === 'start' || key === 'end'
    ? { ...w, [key]: { ...NO_PIN, ...w[key], ...changes } }
    : { ...w, passing: w.passing.map((p) => (p.id === key ? { ...p, ...changes } : p)) }));

  const pick = ({ latitude, longitude }) => {
    if (!target) return;
    updateStop(target, { latitude, longitude });
    setTarget(null);
  };

  const addPoint = () => {
    const id = `s${Date.now()}`;
    setWalk((w) => ({ ...w, passing: [...w.passing, { id, ...NO_PIN }] }));
    setTarget(id);
  };
  const removePoint = (id) => {
    if (target === id) setTarget(null);
    setWalk((w) => ({ ...w, passing: w.passing.filter((p) => p.id !== id) }));
  };
  const moveUp = (i) => setWalk((w) => {
    const passing = [...w.passing];
    [passing[i - 1], passing[i]] = [passing[i], passing[i - 1]];
    return { ...w, passing };
  });

  // Tapping the chosen one again clears it, back to unknown
  const setTag = (key, value) => setWalk((w) => ({ ...w, tags: { ...w.tags, [key]: w.tags[key] === value ? null : value } }));

  const save = async () => {
    const problem = validateWalk(walk);
    if (problem) { Alert.alert('Almost there', problem); return; }
    const clean = (s) => ({ ...s, name: s.name.trim() });
    setSaving(true);
    try {
      await saveWalk({ ...walk, start: clean(walk.start), end: clean(walk.end), passing: walk.passing.map(clean) });
      navigation.goBack();
    } catch (e) {
      console.error('Error saving walk:', e);
      Alert.alert('Not saved', `Your walk could not be saved. ${saveProblem(e)}`);
      setSaving(false);
    }
  };

  const targetName = target === 'start' || target === 'end' ? `the ${target}` : 'the point on the way';

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.topBtn} accessibilityRole="button" accessibilityLabel="Back">
          <Icon name="arrow-left" size={24} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>{walk.id ? 'Edit walk' : 'Add a walk'}</Text>
      </View>

      <View style={[{ flex: 1 }, wide && { flexDirection: 'row-reverse' }]}>
        <View style={wide ? styles.mapWide : styles.map}>
          <RoutePickerMap route={{ ...walk, dropId: null }} onPick={pick} />
          {target && (
            <View style={styles.banner} pointerEvents="none">
              <Text style={styles.bannerText}>Tap the map to place {targetName}</Text>
            </View>
          )}
        </View>

        <KeyboardAvoidingView style={wide ? styles.formWide : { flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <Text style={styles.heading}>From and to</Text>
            {[['start', 'e.g. City Heights'], ['end', 'e.g. 711 City High']].map(([key, example]) => (
              <StopRow
                key={key}
                label={example}
                stop={walk[key]}
                active={target === key}
                onName={(name) => updateStop(key, { name })}
                onPin={() => setTarget(target === key ? null : key)}
              />
            ))}

            <Text style={styles.heading}>On the way</Text>
            <Text style={styles.hint}>Pin the turns, so the line follows the streets. Names are optional.</Text>
            {walk.passing.map((p, i) => (
              <StopRow
                key={p.id}
                label="Name (optional)"
                stop={p}
                active={target === p.id}
                onName={(name) => updateStop(p.id, { name })}
                onPin={() => setTarget(target === p.id ? null : p.id)}
              >
                {i > 0 && <SmallBtn icon="arrow-up" label="Move up" onPress={() => moveUp(i)} />}
                <SmallBtn icon="close" label="Remove point" onPress={() => removePoint(p.id)} />
              </StopRow>
            ))}
            <TouchableOpacity style={styles.addBtn} onPress={addPoint} accessibilityRole="button">
              <Text style={styles.addText}>+ point on the way</Text>
            </TouchableOpacity>

            <Text style={styles.heading}>What the road is like</Text>
            <Text style={styles.hint}>Leave out what you don't know. Tap a tag again to clear it.</Text>
            {WALK_TAGS.map(({ key, options }) => (
              <View key={key} style={styles.row}>
                {options.map(({ value, label, icon }) => {
                  const active = walk.tags[key] === value;
                  const color = active ? COLORS.black : COLORS.textLight;
                  return (
                    <TouchableOpacity
                      key={value}
                      style={[tagStyles.tag, active && tagStyles.active]}
                      onPress={() => setTag(key, value)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                    >
                      <Icon name={icon} size={18} color={color} />
                      <Text style={[tagStyles.text, { color }]}>{label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}

            <TouchableOpacity style={styles.save} onPress={save} disabled={saving} accessibilityRole="button">
              <Text style={styles.saveText}>{saving ? 'Saving…' : 'Save'}</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}

const tagStyles = StyleSheet.create({
  tag: { flex: 1, minHeight: 44, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: COLORS.bgInput },
  active: { backgroundColor: COLORS.accent },
  text: { fontSize: 13, fontWeight: '600' },
});
