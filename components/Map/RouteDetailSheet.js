// components/Map/RouteDetailSheet.js
import React, { useEffect, useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Alert } from '../../utils/alert';
import FareTable from '../FareTable';
import Icon from '../Icon';
import { useRoutes } from '../../context/RouteContext';
import { COLORS, WIDE } from '../../constants/theme';
import { destination, priceRange, saveProblem, transportsOf } from '../../utils/routes';

export const PANEL_WIDTH = 380;

// Covers the lower part of the map only, so the start-to-end line stays visible above it. On wide
// windows it is a panel on the left.
export default function RouteDetailSheet({ route, onClose, onEdit, onAdd }) {
  const { deleteRoute, getPhoto } = useRoutes();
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
    Alert.alert(what, saveProblem(e));
  };

  const confirmDelete = () => Alert.alert('Delete spot', `Delete "${route.title}"${route.passing.length ? ' and its passing spots' : ''}?`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => deleteRoute(route.id).then(onClose, failed('Not deleted')) },
  ]);

  const end = destination(route);
  const transports = transportsOf(route);

  return (
    <View style={[styles.sheet, wide && styles.panel]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{route.title}</Text>
          <Text style={styles.label}>{route.label}</Text>
        </View>
        <TouchableOpacity style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close">
          <Icon name="close" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.text}>{transports.join(', ')}  ·  {priceRange(route)}</Text>
        <View style={styles.stopRow}><Icon name="map-marker" color="#3fae5a" /><Text style={styles.text}>{route.start?.name ?? 'No start set'}</Text></View>
        <View style={styles.stopRow}><Icon name="map-marker" color="#ff5a4d" /><Text style={styles.text}>{end?.name ?? 'No end set'}</Text></View>

        {route.parentId && (
          <Text style={styles.hint}>Passing spot of {route.parentTitle}. Editing opens that spot.</Text>
        )}

        {photo && (
          <TouchableOpacity onPress={() => setFullPhoto(true)} accessibilityRole="button" accessibilityLabel="Show the whole photo">
            <Image source={photo} style={styles.photo} />
          </TouchableOpacity>
        )}

        <Text style={styles.heading}>Fare{end ? ` to ${end.name}` : ''}</Text>
        <FareTable route={route} />

        {route.passing.length > 0 && (
          <>
            <Text style={styles.heading}>Passing spots</Text>
            {route.passing.map((p) => <Text key={p.id} style={styles.stop}>{p.name}</Text>)}
          </>
        )}

        <TouchableOpacity style={styles.add} onPress={onAdd} accessibilityRole="button">
          <Text style={styles.editText}>+ Add to a commute</Text>
        </TouchableOpacity>
        <View style={styles.actions}>
          {!route.parentId && (
            <TouchableOpacity style={styles.delete} onPress={confirmDelete}>
              <Text style={styles.deleteText}>Delete</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.edit} onPress={onEdit}>
            <Text style={styles.editOnlyText}>Edit spot and fares</Text>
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
  body: { padding: 18, paddingTop: 8, paddingBottom: 28, gap: 6 },
  text: { color: COLORS.white, fontSize: 14 },
  hint: { color: COLORS.textMuted, fontSize: 12 },
  stopRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  photo: { width: '100%', height: 130, borderRadius: 12, marginTop: 6 },
  heading: { color: COLORS.white, fontSize: 15, fontWeight: '700', marginTop: 14 },
  stop: { color: COLORS.white, fontSize: 14, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.bgInput },
  add: { minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: COLORS.accent, marginTop: 18 },
  actions: { flexDirection: 'row', gap: 10 },
  delete: { minHeight: 46, justifyContent: 'center', paddingHorizontal: 18 },
  deleteText: { color: '#ff8a7a', fontSize: 14, fontWeight: '600' },
  edit: { flex: 1, minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: COLORS.accent },
  editOnlyText: { color: COLORS.accent, fontSize: 14, fontWeight: '700' },
  editText: { color: COLORS.black, fontSize: 14, fontWeight: '700' },
  full: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)' },
});
