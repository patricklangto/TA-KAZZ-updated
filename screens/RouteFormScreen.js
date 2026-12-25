// screens/RouteFormScreen.js
import React, { useState } from 'react';
import {
  Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
  useWindowDimensions,
} from 'react-native';
import { Alert } from '../utils/alert';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import Icon from '../components/Icon';
import Dropdown from '../components/Dropdown';
import RoutePickerMap from '../components/Map/RoutePickerMap';
import { useRoutes } from '../context/RouteContext';
import { COLORS, WIDE } from '../constants/theme';
import {
  COMMUTERS, TRANSPORTS, faresOf, hasPin, labelsOf, makeLabel, matchLabel, parseAmount,
  saveProblem, validateRoute,
} from '../utils/routes';

const NEW_LABEL = '＋ Create a new Route Label';
const MAX_PHOTO_CHARS = 900000; // a Firestore document holds at most 1 MiB

const EMPTY = { title: '', label: '', start: null, end: null, passing: [], dropId: null, fares: {}, photoAt: null };

// Fares are edited as text.
function initialFares(route) {
  const rows = faresOf(route);
  return rows.length
    ? rows.map((f) => ({ ...f, amount: f.amount == null ? '' : String(f.amount) }))
    : [{ transport: 'Jeep', commuter: 'Regular', amount: '' }];
}

function StopRow({ label, stop, active, onName, onPin, children }) {
  return (
    <View style={styles.row}>
      <TextInput
        style={[styles.input, { flex: 1 }]}
        placeholder={label}
        placeholderTextColor={COLORS.textMuted}
        value={stop?.name ?? ''}
        onChangeText={onName}
      />
      <TouchableOpacity style={[styles.pinBtn, active && styles.pinBtnActive]} onPress={onPin}>
        <Text style={[styles.pinText, active && { color: COLORS.black }]}>
          {active ? 'Tap map' : hasPin(stop) ? 'Move pin' : 'Set pin'}
        </Text>
      </TouchableOpacity>
      {children}
    </View>
  );
}

function SmallBtn({ icon, label, onPress }) {
  return (
    <TouchableOpacity style={styles.smallBtn} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <Icon name={icon} />
    </TouchableOpacity>
  );
}

export default function RouteFormScreen({ navigation, route: { params } }) {
  const { routes, places, saveRoute, drafts, saveDraft, deleteDraft } = useRoutes();
  const [draft] = useState(() => drafts.find((d) => d.id === params?.draftId));
  // Adding another Route Label at a place that is already on the map
  const [place] = useState(() => places.find((p) => p.id === params?.placeId));
  const [route, setRoute] = useState(() => {
    if (draft) return draft.route;
    if (place) {
      const { name, latitude, longitude } = place;
      return { ...EMPTY, title: name, start: { name, latitude, longitude } };
    }
    return routes.find((r) => r.id === params?.routeId) ?? EMPTY;
  });
  const [fares, setFares] = useState(() => draft?.fares ?? initialFares(route));
  const [target, setTarget] = useState(null); // 'start', 'end' or a passing spot id: what a map tap places
  const [newLabel, setNewLabel] = useState(draft?.newLabel ?? null); // [from, to] while creating a label
  const [photo, setPhoto] = useState(draft?.photo ?? null); // base64 of a newly picked photo
  const wide = useWindowDimensions().width >= WIDE;
  const [saving, setSaving] = useState(false);

  // key: 'start', 'end' or a passing spot id
  const updateStop = (key, changes) => setRoute((r) => (key === 'start' || key === 'end'
    ? { ...r, [key]: { name: '', latitude: null, longitude: null, ...r[key], ...changes } }
    : { ...r, passing: r.passing.map((p) => (p.id === key ? { ...p, ...changes } : p)) }));

  const pick = ({ latitude, longitude }) => {
    if (!target) return;
    updateStop(target, { latitude, longitude });
    setTarget(null);
  };

  const addStop = () => {
    const id = `s${Date.now()}`;
    setRoute((r) => ({ ...r, passing: [...r.passing, { id, name: '', latitude: null, longitude: null }] }));
    setTarget(id);
  };

  const removeStop = (id) => {
    if (target === id) setTarget(null);
    setRoute((r) => ({ ...r, passing: r.passing.filter((p) => p.id !== id) }));
  };

  // Different labels often share the road, so their stops can be copied and then trimmed.
  const copyStops = (label) => {
    const from = place.rides.find((r) => r.label === label);
    const now = Date.now();
    const passing = [...from.passing, from.end]
      .map(({ name, latitude, longitude }, i) => ({ id: `s${now + i}`, name, latitude, longitude }));
    setRoute((r) => ({ ...r, passing }));
  };

  const moveUp = (i) => setRoute((r) => {
    const passing = [...r.passing];
    [passing[i - 1], passing[i]] = [passing[i], passing[i - 1]];
    return { ...r, passing };
  });

  const setFare = (i, changes) => setFares((rows) => rows.map((f, j) => (j === i ? { ...f, ...changes } : f)));

  // Next pair of transport and commuter that has no row yet.
  const addFare = () => setFares((rows) => {
    const transports = [...new Set([...rows.map((f) => f.transport), ...TRANSPORTS])];
    const free = transports.flatMap((transport) => COMMUTERS.map((commuter) => ({ transport, commuter })))
      .find((c) => !rows.some((f) => f.transport === c.transport && f.commuter === c.commuter));
    return free ? [...rows, { ...free, amount: '' }] : rows;
  });

  const pickPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });
      if (result.canceled) return;
      const image = await ImageManipulator.manipulate(result.assets[0].uri).resize({ width: 1000 }).renderAsync();
      const { base64 } = await image.saveAsync({ base64: true, compress: 0.6, format: SaveFormat.JPEG });
      if (base64.length > MAX_PHOTO_CHARS) {
        Alert.alert('Photo too large', 'Please choose another photo.');
        return;
      }
      setPhoto(base64);
    } catch (e) {
      console.error('Photo error:', e);
      Alert.alert('Photo not added', 'That photo could not be opened. Please try another one.');
    }
  };

  const save = async () => {
    const cleanStop = (s) => (hasPin(s) || s?.name.trim() ? { ...s, name: s.name.trim() } : null);
    const next = {
      ...route,
      title: route.title.trim(),
      label: newLabel ? matchLabel(makeLabel(...newLabel), labelsOf(routes)) : route.label,
      start: cleanStop(route.start),
      end: cleanStop(route.end),
      passing: route.passing.map(cleanStop).map((p, i) => p ?? route.passing[i]),
      fares: { ...route.fares, end: fares.map((f) => ({ ...f, amount: parseAmount(f.amount) })) },
    };
    const problem = validateRoute(next);
    if (problem) {
      Alert.alert('Almost there', problem);
      return;
    }
    setSaving(true);
    try {
      await saveRoute(next, photo);
      if (draft) await deleteDraft(draft.id).catch((e) => console.error('Error removing draft:', e));
      navigation.goBack();
    } catch (e) {
      console.error('Error saving route:', e);
      Alert.alert('Not saved', `Your spot could not be saved. ${saveProblem(e)}`);
      setSaving(false);
    }
  };

  // Keeps everything as typed, without checking it
  const keepDraft = async () => {
    try {
      await saveDraft({ id: draft?.id, route, fares, newLabel, photo });
      navigation.goBack();
    } catch (e) {
      console.error('Error saving draft:', e);
      Alert.alert('Draft not saved', 'There may be no space left on this device. Delete an old draft and try again.');
    }
  };

  const targetName = target === 'start' || target === 'end' ? `the ${target}` : 'the passing spot';

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.topBtn} accessibilityRole="button" accessibilityLabel="Back">
          <Icon name="arrow-left" size={24} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>{route.id ? 'Edit spot' : 'Add a spot'}</Text>
      </View>

      <View style={[{ flex: 1 }, wide && { flexDirection: 'row-reverse' }]}>
      <View style={wide ? styles.mapWide : styles.map}>
        <RoutePickerMap route={{ ...route, dropId: null }} onPick={pick} />
        {target && (
          <View style={styles.banner} pointerEvents="none">
            <Text style={styles.bannerText}>Tap the map to place {targetName}</Text>
          </View>
        )}
      </View>

      <KeyboardAvoidingView style={wide ? styles.formWide : { flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Text style={styles.heading}>Spot title</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. City Height Shell"
            placeholderTextColor={COLORS.textMuted}
            value={route.title}
            onChangeText={(title) => setRoute((r) => ({ ...r, title }))}
          />

          <Text style={styles.heading}>Route Label</Text>
          <Text style={styles.hint}>The sign on the side of the bus or jeep.</Text>
          <Dropdown
            value={newLabel ? NEW_LABEL : route.label}
            placeholder="Choose a Route Label"
            options={[...labelsOf(routes), NEW_LABEL]}
            onSelect={(v) => {
              if (v === NEW_LABEL) { setNewLabel(newLabel ?? ['', '']); return; }
              setNewLabel(null);
              setRoute((r) => ({ ...r, label: v }));
            }}
          />
          {newLabel && (
            <View style={styles.row}>
              {['Mansilingan', 'Central Market'].map((example, i) => (
                <TextInput
                  key={example}
                  style={[styles.input, { flex: 1 }]}
                  placeholder={`e.g. ${example}`}
                  placeholderTextColor={COLORS.textMuted}
                  value={newLabel[i]}
                  onChangeText={(t) => setNewLabel((l) => l.map((x, j) => (j === i ? t : x)))}
                />
              ))}
            </View>
          )}

          <Text style={styles.heading}>Start and end</Text>
          <Text style={styles.hint}>Pin where you ride, and the farthest stop you know. You can add farther ones later.</Text>
          {['start', 'end'].map((key) => (
            <StopRow
              key={key}
              label={key === 'start' ? 'Start name' : 'End name'}
              stop={route[key]}
              active={target === key}
              onName={(name) => updateStop(key, { name })}
              onPin={() => setTarget(target === key ? null : key)}
            >
              {route[key] && (
                <SmallBtn icon="close" label={`Clear ${key}`} onPress={() => {
                  setRoute((r) => ({ ...r, [key]: null }));
                  if (target === key) setTarget(null);
                }} />
              )}
            </StopRow>
          ))}

          <Text style={styles.heading}>Passing spots</Text>
          <Text style={styles.hint}>In riding order, with the names the driver or conductor calls out. Each one also becomes a spot you can ride from.</Text>
          {place?.rides.some((r) => r.end) && (
            <Dropdown
              placeholder="Copy the stops of another label here"
              options={[...new Set(place.rides.filter((r) => r.end).map((r) => r.label))]}
              onSelect={copyStops}
            />
          )}
          {route.passing.map((p, i) => (
            <StopRow
              key={p.id}
              label="e.g. BPI Libertad"
              stop={p}
              active={target === p.id}
              onName={(name) => updateStop(p.id, { name })}
              onPin={() => setTarget(target === p.id ? null : p.id)}
            >
              {i > 0 && <SmallBtn icon="arrow-up" label="Move up" onPress={() => moveUp(i)} />}
              <SmallBtn icon="close" label="Remove passing spot" onPress={() => removeStop(p.id)} />
            </StopRow>
          ))}
          <TouchableOpacity style={styles.addBtn} onPress={addStop}>
            <Text style={styles.addText}>+ passing spot</Text>
          </TouchableOpacity>

          <Text style={styles.heading}>Fare</Text>
          <Text style={styles.hint}>The same for every passing spot. Leave the amount empty if you don't know it.</Text>
          {fares.map((f, i) => (
            <View key={i} style={styles.row}>
              <Dropdown style={{ flex: 1 }} placeholder="Transport" value={f.transport} options={TRANSPORTS}
                onSelect={(transport) => setFare(i, { transport })} />
              <Dropdown style={{ flex: 1.2 }} placeholder="Commuter" value={f.commuter} options={COMMUTERS}
                onSelect={(commuter) => setFare(i, { commuter })} />
              <TextInput
                style={[styles.input, { flex: 0.8 }]}
                placeholder="₱?"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="decimal-pad"
                value={f.amount}
                onChangeText={(amount) => setFare(i, { amount })}
              />
              {fares.length > 1 && (
                <SmallBtn icon="close" label="Remove fare" onPress={() => setFares((rows) => rows.filter((_, j) => j !== i))} />
              )}
            </View>
          ))}
          {fares.length < TRANSPORTS.length * COMMUTERS.length && (
            <TouchableOpacity style={styles.addBtn} onPress={addFare}>
              <Text style={styles.addText}>+ fare</Text>
            </TouchableOpacity>
          )}

          <Text style={styles.heading}>Landmark photo</Text>
          {photo && <Image source={{ uri: `data:image/jpeg;base64,${photo}` }} style={styles.photo} />}
          <TouchableOpacity style={styles.addBtn} onPress={pickPhoto}>
            <Text style={styles.addText}>{photo || route.photoAt ? 'Change photo' : '+ photo'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.save} onPress={save} disabled={saving} accessibilityRole="button">
            <Text style={styles.saveText}>{saving ? 'Saving…' : 'Save'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.draft} onPress={keepDraft} disabled={saving} accessibilityRole="button">
            <Text style={styles.addText}>Save draft</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bgDeep },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 14 },
  topBtn: { minHeight: 48, justifyContent: 'center' },
  topTitle: { flex: 1, color: COLORS.white, fontSize: 17, fontWeight: '700' },
  save: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: COLORS.accent, marginTop: 16 },
  saveText: { color: COLORS.black, fontSize: 15, fontWeight: '700' },
  draft: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: COLORS.accent },
  map: { height: '34%', overflow: 'hidden', backgroundColor: COLORS.bgInput },
  mapWide: { flex: 1, overflow: 'hidden', backgroundColor: COLORS.bgInput },
  formWide: { width: 440 },
  banner: { position: 'absolute', top: 10, alignSelf: 'center', backgroundColor: COLORS.accent, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 7 },
  bannerText: { color: COLORS.black, fontWeight: '700', fontSize: 13 },
  body: { padding: 16, paddingBottom: 48, gap: 8 },
  heading: { color: COLORS.white, fontSize: 15, fontWeight: '700', marginTop: 12 },
  hint: { color: COLORS.textMuted, fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  input: {
    color: COLORS.white, backgroundColor: COLORS.bgInput, borderWidth: 1, borderColor: COLORS.borderInput,
    borderRadius: 10, paddingHorizontal: 12, minHeight: 46, fontSize: 14, minWidth: 0,
  },
  pinBtn: { minHeight: 46, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: COLORS.accent },
  pinBtnActive: { backgroundColor: COLORS.accent },
  pinText: { color: COLORS.accent, fontSize: 12, fontWeight: '700' },
  smallBtn: { width: 34, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  addBtn: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  addText: { color: COLORS.accent, fontSize: 14, fontWeight: '700' },
  photo: { width: '100%', height: 160, borderRadius: 10 },
});
