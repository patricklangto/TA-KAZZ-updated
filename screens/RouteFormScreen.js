// screens/RouteFormScreen.js
import React, { useMemo, useState } from 'react';
import {
  Image, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View,
  useWindowDimensions,
} from 'react-native';
import { Alert } from '../utils/alert';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import Icon from '../components/Icon';
import Dropdown from '../components/Dropdown';
import { SmallBtn, StopRow, formStyles as styles } from '../components/FormParts';
import PublicSwitch from '../components/PublicSwitch';
import StopSuggestions from '../components/StopSuggestions';
import RoutePickerMap from '../components/Map/RoutePickerMap';
import { useRoutes } from '../context/RouteContext';
import { COLORS, WIDE } from '../constants/theme';
import { addStops, recommendStops } from '../utils/recommend';
import {
  COMMUTERS, TRANSPORTS, faresOf, cleanLabel, hasPin, labelsOf, makeLabel, matchLabel, parseAmount,
  saveProblem, validateRoute,
} from '../utils/routes';

const NEW_LABEL = '＋ Create a new Route Label';
const MAX_PHOTO_CHARS = 900000; // a Firestore document holds at most 1 MiB

const EMPTY = { title: '', label: '', before: [], start: null, end: null, passing: [], dropId: null, fares: {}, photoAt: null };

// Changes the stops before the start and the passing ones the same way.
const mapStops = (r, change) => ({ before: change(r.before ?? []), passing: change(r.passing) });

let lastId = 0;
const newStopId = () => `s${Date.now()}-${lastId++}`;

// Fares are edited as text.
function initialFares(route) {
  const rows = faresOf(route);
  return rows.length
    ? rows.map((f) => ({ ...f, amount: f.amount == null ? '' : String(f.amount) }))
    : [{ transport: 'Jeep', commuter: 'Regular', amount: '' }];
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
  const [target, setTarget] = useState(null); // 'start', 'end' or a stop's id: what a map tap places
  const [renamed, setRenamed] = useState(draft?.renamed ?? null); // the new name of an existing label, while editing it
  const [newLabel, setNewLabel] = useState(draft?.newLabel ?? null); // [from, to] while creating a label
  const [photo, setPhoto] = useState(draft?.photo ?? null); // base64 of a newly picked photo
  const wide = useWindowDimensions().width >= WIDE;
  const [saving, setSaving] = useState(false);

  const suggestions = useMemo(() => recommendStops(route, places), [route, places]);
  const before = route.before ?? [];

  // key: 'start', 'end' or a stop's id
  const updateStop = (key, changes) => setRoute((r) => (key === 'start' || key === 'end'
    ? { ...r, [key]: { name: '', latitude: null, longitude: null, ...r[key], ...changes } }
    : { ...r, ...mapStops(r, (list) => list.map((p) => (p.id === key ? { ...p, ...changes } : p))) }));

  const pick = ({ latitude, longitude }) => {
    if (!target) return;
    updateStop(target, { latitude, longitude });
    setTarget(null);
  };

  const addStop = () => {
    const id = newStopId();
    setRoute((r) => ({ ...r, passing: [...r.passing, { id, name: '', latitude: null, longitude: null }] }));
    setTarget(id);
  };

  const removeStop = (id) => {
    if (target === id) setTarget(null);
    setRoute((r) => ({ ...r, ...mapStops(r, (list) => list.filter((p) => p.id !== id)) }));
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
      label: newLabel ? matchLabel(makeLabel(...newLabel), labelsOf(routes))
        : renamed != null ? matchLabel(cleanLabel(renamed), labelsOf(routes).filter((l) => l !== route.label))
          : route.label,
      start: cleanStop(route.start),
      end: cleanStop(route.end),
      ...mapStops(route, (list) => list.map((p) => cleanStop(p) ?? p)),
      fares: { ...route.fares, end: fares.map((f) => ({ ...f, amount: parseAmount(f.amount) })) },
    };
    const problem = validateRoute(next);
    if (problem) {
      Alert.alert('Almost there', problem);
      return;
    }
    setSaving(true);
    try {
      await saveRoute(next, photo, renamed != null ? route.label : null);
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
      await saveDraft({ id: draft?.id, route, fares, newLabel, renamed, photo });
      navigation.goBack();
    } catch (e) {
      console.error('Error saving draft:', e);
      Alert.alert('Draft not saved', 'There may be no space left on this device. Delete an old draft and try again.');
    }
  };

  const targetName = target === 'start' || target === 'end' ? `the ${target}` : 'the stop';
  const heading = place ? `Add another route at ${place.name}` : route.id ? 'Edit route' : 'Add a spot';

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.topBtn} accessibilityRole="button" accessibilityLabel="Back">
          <Icon name="arrow-left" size={24} />
        </TouchableOpacity>
        <Text style={styles.topTitle} numberOfLines={1}>{heading}</Text>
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
          {/* Another route belongs to the spot it is added at, which has its title already */}
          {!place && (
            <>
              <Text style={styles.heading}>Spot title</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. City Height Shell"
                placeholderTextColor={COLORS.textMuted}
                value={route.title}
                onChangeText={(title) => setRoute((r) => ({ ...r, title }))}
              />
            </>
          )}

          <Text style={styles.heading}>Route Label</Text>
          <Text style={styles.hint}>The sign on the side of the bus or jeep.</Text>
          <Dropdown
            value={newLabel ? NEW_LABEL : route.label}
            placeholder="Choose a Route Label"
            options={[...labelsOf(routes), NEW_LABEL]}
            onSelect={(v) => {
              if (v === NEW_LABEL) { setNewLabel(newLabel ?? ['', '']); setRenamed(null); return; }
              setNewLabel(null);
              setRenamed(null);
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

          {!!route.id && !newLabel && (renamed == null ? (
            <TouchableOpacity style={styles.addBtn} onPress={() => setRenamed(route.label)} accessibilityRole="button">
              <Text style={styles.addText}>Rename this Route Label</Text>
            </TouchableOpacity>
          ) : (
            <>
              <TextInput
                style={styles.input}
                placeholder="e.g. Handumanan - Libertad"
                placeholderTextColor={COLORS.textMuted}
                accessibilityLabel="New name of the Route Label"
                value={renamed}
                onChangeText={setRenamed}
              />
              <Text style={styles.hint}>Every spot with this label gets the new name.</Text>
            </>
          ))}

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

          {suggestions.length > 0 && (
            <>
              <Text style={styles.heading}>Stops from your other routes</Text>
              <Text style={styles.hint}>Add the ones this ride really passes. Each becomes a spot you can take it from.</Text>
              <StopSuggestions
                groups={suggestions}
                start={route.start?.name || 'the start'}
                onAdd={(stops) => setRoute((r) => addStops(r, stops, newStopId))}
              />
            </>
          )}

          {before.length > 0 && (
            <>
              <Text style={styles.heading}>Before {route.start?.name || 'the start'}</Text>
              <Text style={styles.hint}>Where it comes from, in riding order.</Text>
              {before.map((p) => (
                <StopRow
                  key={p.id}
                  label="Name"
                  stop={p}
                  active={target === p.id}
                  onName={(name) => updateStop(p.id, { name })}
                  onPin={() => setTarget(target === p.id ? null : p.id)}
                >
                  <SmallBtn icon="close" label={`Remove ${p.name}`} onPress={() => removeStop(p.id)} />
                </StopRow>
              ))}
            </>
          )}

          <Text style={styles.heading}>Passing spots</Text>
          <Text style={styles.hint}>In riding order, with the names the driver or conductor calls out. Each one also becomes a spot you can ride from.</Text>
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

          <PublicSwitch
            label="Make this spot and route public"
            hint="Other users will see its title, stops, pins and fares, and can vote if it is reliable. Your name and photo stay private. Leave it off if a pin shows where you live."
            value={route.public}
            onChange={(on) => setRoute((r) => ({ ...r, public: on }))}
          />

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
