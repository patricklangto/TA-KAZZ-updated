// components/AddToCommute.js
import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Alert } from '../utils/alert';
import { COLORS } from '../constants/theme';
import { useCommutes } from '../context/CommuteContext';
import { saveProblem } from '../utils/routes';

// Adds a spot to the quick commute or a saved one. The drop-off starts as the spot's end and is
// changed in the commute.
export default function AddToCommute({ route, onClose, onAdded }) {
  const { quick, commutes, startQuick, createCommute, addRide } = useCommutes();
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);

  const ride = { routeId: route.id, dropId: null };

  const add = async (work) => {
    setBusy(true);
    try {
      onAdded(await work());
    } catch (e) {
      console.error('Error adding to commute:', e);
      Alert.alert('Not added', saveProblem(e));
      setBusy(false);
    }
  };

  const addTo = (id) => add(async () => { await addRide(id, ride); return id; });

  const create = () => {
    if (!title.trim()) { Alert.alert('Almost there', 'Give it a title, like where you are going.'); return; }
    add(() => createCommute(title.trim(), ride));
  };

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.heading} numberOfLines={1}>Add {route.title}</Text>
            <TouchableOpacity style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cancel">
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.section}>Quick commute</Text>
          <Text style={styles.label}>For a trip you're making now.</Text>
          <View style={styles.pair}>
            {quick && (
              <TouchableOpacity style={[styles.create, { flex: 1 }]} onPress={() => addTo(quick.id)} disabled={busy} accessibilityRole="button">
                <Text style={styles.createText}>Add as next ride</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[quick ? styles.outline : styles.create, { flex: 1 }]}
              onPress={() => add(() => startQuick(ride))}
              disabled={busy}
              accessibilityRole="button"
            >
              <Text style={quick ? styles.outlineText : styles.createText}>{quick ? 'Start a new one' : 'Start now'}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.section}>Save in Planner</Text>
          <Text style={styles.label}>To look up again whenever you go there.</Text>
          {commutes.length > 0 && (
            <>
              <Text style={styles.label}>Add as the next ride of</Text>
              <ScrollView style={styles.list}>
                {commutes.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    style={styles.option}
                    disabled={busy}
                    onPress={() => addTo(c.id)}
                    accessibilityRole="button"
                  >
                    <Text style={styles.optionText}>{c.title}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          )}
          {commutes.length > 0 && <Text style={styles.label}>Or save a new one</Text>}
          <TextInput
            style={styles.input}
            placeholder="e.g. Classmate's house"
            placeholderTextColor={COLORS.textMuted}
            value={title}
            onChangeText={setTitle}
          />
          <TouchableOpacity style={styles.outline} onPress={create} disabled={busy} accessibilityRole="button">
            <Text style={styles.outlineText}>{busy ? 'Saving…' : 'Save commute'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 420, maxHeight: '80%', alignSelf: 'center', backgroundColor: COLORS.bgDeep, borderRadius: 16, padding: 16, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center' },
  heading: { flex: 1, color: COLORS.white, fontSize: 17, fontWeight: '700' },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: COLORS.textLight, fontSize: 17 },
  section: { color: COLORS.white, fontSize: 15, fontWeight: '700', marginTop: 8 },
  pair: { flexDirection: 'row', gap: 8 },
  outline: { minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: COLORS.accent },
  outlineText: { color: COLORS.accent, fontSize: 14, fontWeight: '700' },
  label: { color: COLORS.textLight, fontSize: 13 },
  list: { flexGrow: 0, maxHeight: 200 },
  option: { minHeight: 46, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 10, backgroundColor: COLORS.bgInput, marginBottom: 6 },
  optionText: { color: COLORS.white, fontSize: 15 },
  input: {
    color: COLORS.white, backgroundColor: COLORS.bgInput, borderWidth: 1, borderColor: COLORS.borderInput,
    borderRadius: 10, paddingHorizontal: 12, minHeight: 46, fontSize: 14,
  },
  create: { minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: COLORS.accent },
  createText: { color: COLORS.black, fontSize: 14, fontWeight: '700' },
});
