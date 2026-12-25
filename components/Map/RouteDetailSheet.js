// components/Map/RouteDetailSheet.js
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Alert } from '../../utils/alert';
import FareTable from '../FareTable';
import Icon from '../Icon';
import VehicleTags from '../VehicleTags';
import Votes from '../Votes';
import { useAuth } from '../../context/AuthContext';
import { useRoutes } from '../../context/RouteContext';
import { COLORS, WIDE } from '../../constants/theme';
import { saveProblem } from '../../utils/routes';
import { rideText } from '../../utils/shareText';
import { publicId } from '../../utils/sharing';
import shareText from '../../utils/share';

export const PANEL_WIDTH = 380;

const lastStop = (spot) => spot.end?.name ?? spot.passing.at(-1)?.name;

// One Route Label from one place. Covers the lower part of the map only, so the line stays visible
// above it. On wide windows it is a panel on the left. A route with a `publicId` is another user's: it can
// be voted on, but not changed.
export default function RouteDetailSheet({ route, onClose, onEdit, onAdd }) {
  const { user } = useAuth();
  const { deleteRoute } = useRoutes();
  const wide = useWindowDimensions().width >= WIDE;

  const failed = (what) => (e) => {
    console.error(what, e);
    Alert.alert(what, saveProblem(e));
  };

  const confirmDelete = (spot) => Alert.alert(
    'Delete spot', `Delete "${spot.title}" (${spot.label})${spot.passing.length ? ' and its passing spots' : ''}?`,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteRoute(spot.id).then(onClose, failed('Not deleted')) },
    ]
  );

  return (
    <View style={[styles.sheet, wide && styles.panel]}>
      <View style={styles.header}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={styles.title}>{route.label}</Text>
          <VehicleTags route={route} />
        </View>
        <TouchableOpacity style={styles.close} onPress={() => shareText(rideText(route))} accessibilityRole="button" accessibilityLabel="Share ride">
          <Icon name="share-variant-outline" color={COLORS.accent} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close">
          <Icon name="close" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.heading}>Fare from {route.title}</Text>
        <Text style={styles.hint}>The same wherever you get off.</Text>
        <FareTable route={route} />

        <Text style={styles.heading}>Passes</Text>
        {[...route.passing, ...(route.end ? [route.end] : [])].map((p) => (
          <View key={p.id} style={styles.stop}>
            <Icon name="map-marker" size={18} color={p === route.end ? '#ff5a4d' : COLORS.accent} />
            <Text style={styles.text}>{p.name}</Text>
            {p === route.end && <Text style={styles.hint}>Last stop {route.publicId ? 'known' : 'you added'}</Text>}
          </View>
        ))}
        {!route.end && <Text style={styles.hint}>No stops after this one yet.</Text>}

        {route.publicId ? (
          <>
            <Text style={styles.heading}>Is this information reliable?</Text>
            <Text style={styles.hint}>Another user shared this. Vote if you know this ride. Tap your vote again to take it back.</Text>
            <Votes id={route.publicId} />
          </>
        ) : (
          <>
            <TouchableOpacity style={styles.edit} onPress={() => onEdit(route.spotId)} accessibilityRole="button">
              <Icon name="pencil-outline" color={COLORS.accent} />
              <Text style={styles.editText}>Edit route</Text>
            </TouchableOpacity>
            {route.end && (
              <TouchableOpacity style={styles.add} onPress={onAdd} accessibilityRole="button">
                <Text style={styles.addText}>+ Add to a commute</Text>
              </TouchableOpacity>
            )}

            <Text style={styles.heading}>Saved spots on this route</Text>
            <Text style={styles.hint}>Add stops to one, or add a spot with the same Route Label further along, and the route gets longer.</Text>
            {route.spots.map((spot) => (
              <View key={spot.id} style={styles.spot}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.text}>{spot.title}{lastStop(spot) ? ` until ${lastStop(spot)}` : ''}</Text>
                  {spot.public && <Votes id={publicId(user.uid, spot.id)} own />}
                </View>
                <TouchableOpacity style={styles.icon} onPress={() => onEdit(spot.id)} accessibilityRole="button" accessibilityLabel={`Edit ${spot.title}`}>
                  <Icon name="pencil-outline" color={COLORS.accent} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.icon} onPress={() => confirmDelete(spot)} accessibilityRole="button" accessibilityLabel={`Delete ${spot.title}`}>
                  <Icon name="trash-can-outline" />
                </TouchableOpacity>
              </View>
            ))}
          </>
        )}
      </ScrollView>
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
  title: { color: COLORS.accent, fontSize: 18, fontWeight: '700' },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 18, paddingTop: 0, paddingBottom: 28, gap: 4 },
  text: { color: COLORS.white, fontSize: 14 },
  hint: { color: COLORS.textMuted, fontSize: 12 },
  heading: { color: COLORS.white, fontSize: 15, fontWeight: '700', marginTop: 14 },
  stop: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.bgInput },
  spot: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  add: { minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: COLORS.accent, marginTop: 8 },
  edit: { minHeight: 46, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: COLORS.accent, marginTop: 14 },
  editText: { color: COLORS.accent, fontSize: 14, fontWeight: '700' },
  addText: { color: COLORS.black, fontSize: 14, fontWeight: '700' },
});
