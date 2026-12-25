// components/Map/RouteDetailSheet.js
import React, { useEffect, useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Alert } from '../../utils/alert';
import { useRoutes } from '../../context/RouteContext';
import { COLORS, WIDE } from '../../constants/theme';
import { COMMUTERS, destination, fareFor, priceRange, transportsOf } from '../../utils/routes';

export const PANEL_WIDTH = 380;

// Covers the lower part of the map only, so the start-to-end line stays visible above it. On wide
// windows it is a panel on the left.
export default function RouteDetailSheet({ route, onClose, onEdit }) {
  const { setDrop, deleteRoute, getPhoto } = useRoutes();
  const wide = useWindowDimensions().width >= WIDE;
  const [photo, setPhoto] = useState(null);
  const [fullPhoto, setFullPhoto] = useState(false);

  useEffect(() => {
    let current = true;
    setPhoto(null);
    if (route.photoAt) {
      getPhoto(route.id)
        .then((data) => { if (current && data) setPhoto({ uri: `data:image/jpeg;base64,${data}` }); })
        .catch((e) => console.error('Error loading photo:', e));
    }
    return () => { current = false; };
  }, [route.id, route.photoAt]);

  const failed = (what) => (e) => {
    console.error(what, e);
    Alert.alert(what, 'Check your connection and try again.');
  };

  const confirmDelete = () => Alert.alert('Delete spot', `Delete "${route.title}"?`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => deleteRoute(route.id).then(onClose, failed('Not deleted')) },
  ]);

  const end = destination(route);
  const transports = transportsOf(route);
  const stops = [...route.passing, ...(route.end ? [{ ...route.end, id: null }] : [])];

  return (
    <View style={[styles.sheet, wide && styles.panel]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{route.title}</Text>
          <Text style={styles.label}>{route.label}</Text>
        </View>
        <TouchableOpacity style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close">
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.text}>{transports.join(', ')}  ·  {priceRange(route)}</Text>
        <Text style={styles.text}>🟢 {route.start?.name ?? 'No start set'}</Text>
        <Text style={styles.text}>🔴 {end?.name ?? 'No end set'}</Text>

        {photo && (
          <TouchableOpacity onPress={() => setFullPhoto(true)} accessibilityRole="button" accessibilityLabel="Show the whole photo">
            <Image source={photo} style={styles.photo} />
          </TouchableOpacity>
        )}

        <Text style={styles.heading}>Fare{end ? ` to ${end.name}` : ''}</Text>
        <View style={styles.tableRow}>
          <Text style={[styles.cell, styles.cellHead]} />
          {transports.map((t) => <Text key={t} style={[styles.cell, styles.cellHead]}>{t}</Text>)}
        </View>
        {COMMUTERS.map((c) => (
          <View key={c} style={styles.tableRow}>
            <Text style={[styles.cell, styles.cellHead]}>{c}</Text>
            {transports.map((t) => {
              const fare = fareFor(route, t, c);
              return <Text key={t} style={styles.cell}>{fare == null ? '?' : `₱${fare}`}</Text>;
            })}
          </View>
        ))}

        {route.passing.length > 0 && (
          <>
            <Text style={styles.heading}>Passing spots</Text>
            <Text style={styles.hint}>Tap a name to get off there.</Text>
            {stops.map((p) => {
              const chosen = (end?.id ?? null) === p.id;
              return (
                <TouchableOpacity
                  key={p.id ?? 'end'}
                  style={[styles.stop, chosen && styles.stopChosen]}
                  onPress={() => setDrop(route.id, chosen ? null : p.id).catch(failed('End not changed'))}
                  accessibilityRole="button"
                  accessibilityState={{ selected: chosen }}
                >
                  <Text style={styles.stopText}>{p.name}</Text>
                  {chosen && <Text style={styles.stopTag}>End</Text>}
                </TouchableOpacity>
              );
            })}
          </>
        )}

        <View style={styles.actions}>
          <TouchableOpacity style={styles.delete} onPress={confirmDelete}>
            <Text style={styles.deleteText}>Delete</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.edit} onPress={onEdit}>
            <Text style={styles.editText}>Edit spot and fares</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <Modal visible={fullPhoto} transparent animationType="fade" onRequestClose={() => setFullPhoto(false)}>
        <TouchableOpacity style={styles.full} activeOpacity={1} onPress={() => setFullPhoto(false)} accessibilityLabel="Close photo">
          <Image source={photo} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0, height: '58%', backgroundColor: COLORS.bgDeep,
    borderTopLeftRadius: 20, borderTopRightRadius: 20, elevation: 12,
  },
  panel: { right: 'auto', top: 0, height: 'auto', width: PANEL_WIDTH, borderTopLeftRadius: 0 },
  header: { flexDirection: 'row', paddingLeft: 18, paddingTop: 14 },
  title: { color: COLORS.white, fontSize: 19, fontWeight: '700' },
  label: { color: COLORS.accent, fontSize: 14, fontWeight: '600', marginTop: 2 },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: COLORS.textLight, fontSize: 17 },
  body: { padding: 18, paddingTop: 8, paddingBottom: 28, gap: 6 },
  text: { color: COLORS.white, fontSize: 14 },
  hint: { color: COLORS.textMuted, fontSize: 12 },
  photo: { width: '100%', height: 130, borderRadius: 12, marginTop: 6 },
  heading: { color: COLORS.white, fontSize: 15, fontWeight: '700', marginTop: 14 },
  tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: COLORS.bgInput },
  cell: { flex: 1, color: COLORS.white, fontSize: 14, paddingVertical: 8 },
  cellHead: { color: COLORS.textLight, fontWeight: '600' },
  stop: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: 12, borderRadius: 10, backgroundColor: COLORS.bgInput },
  stopChosen: { borderWidth: 1, borderColor: COLORS.accent },
  stopText: { flex: 1, color: COLORS.white, fontSize: 14 },
  stopTag: { color: COLORS.accent, fontSize: 12, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  delete: { minHeight: 46, justifyContent: 'center', paddingHorizontal: 18 },
  deleteText: { color: '#ff8a7a', fontSize: 14, fontWeight: '600' },
  edit: { flex: 1, minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: COLORS.accent },
  editText: { color: COLORS.black, fontSize: 14, fontWeight: '700' },
  full: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)' },
});
