// screens/CommuteScreen.js
import React, { useState } from 'react';
import { FlatList, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '../utils/alert';
import { COLORS, WIDE } from '../constants/theme';
import Dropdown from '../components/Dropdown';
import FareTable from '../components/FareTable';
import TotalFare from '../components/TotalFare';
import SpotCard from '../components/SpotCard';
import CommuteMap from '../components/Map/CommuteMap';
import { useCommutes } from '../context/CommuteContext';
import { useRoutes } from '../context/RouteContext';
import { destination, nearestFirst, rideRoute, saveProblem, transportsOf } from '../utils/routes';

const failed = (what) => (e) => {
  console.error(what, e);
  Alert.alert(what, saveProblem(e));
};

function Ride({ number, route, onDrop, onEdit, onRemove }) {
  if (!route) {
    return (
      <View style={styles.card}>
        <Text style={styles.text}>{number}. This spot was deleted.</Text>
        <TouchableOpacity style={styles.link} onPress={onRemove}><Text style={styles.remove}>Remove</Text></TouchableOpacity>
      </View>
    );
  }
  const stops = [...route.passing, ...(route.end ? [{ ...route.end, id: null }] : [])];
  return (
    <View style={styles.card}>
      <Text style={styles.take}>{number}. Take the {transportsOf(route).join(' or ')}</Text>
      <Text style={styles.sign}>{route.label}</Text>
      <Text style={styles.small}>Wait at</Text>
      <Text style={styles.text}>{route.title}{route.start?.name && route.start.name !== route.title ? ` (${route.start.name})` : ''}</Text>
      <Text style={styles.small}>Get off at</Text>
      {stops.length > 0 ? (
        <Dropdown
          value={destination(route)?.name}
          placeholder="Drop-off"
          options={[...new Set(stops.map((p) => p.name))]}
          onSelect={(name) => onDrop(stops.find((p) => p.name === name).id)}
        />
      ) : <Text style={styles.text}>No end set. Edit the spot to add one.</Text>}
      <FareTable route={route} />
      <View style={styles.actions}>
        <TouchableOpacity style={styles.link} onPress={onEdit}><Text style={styles.edit}>Edit spot and fares</Text></TouchableOpacity>
        <TouchableOpacity style={styles.link} onPress={onRemove}><Text style={styles.remove}>Remove ride</Text></TouchableOpacity>
      </View>
    </View>
  );
}

export default function CommuteScreen({ navigation, route: { params } }) {
  const { quick, commutes, addRide, removeRide, setRideDrop, deleteCommute } = useCommutes();
  const { routes } = useRoutes();
  const [picking, setPicking] = useState(false);
  const wide = useWindowDimensions().width >= WIDE;

  const commute = [quick, ...commutes].find((c) => c?.id === params.commuteId);
  if (!commute) return <SafeAreaView style={styles.screen} />;

  const rides = commute.rides.map((ride) => ({ ride, route: rideRoute(ride, routes) }));
  const found = rides.filter((r) => r.route).map((r) => r.route);
  const last = found.length ? destination(found[found.length - 1]) : null;

  const confirmDelete = () => Alert.alert('Delete commute', `Delete "${commute.title}"? Your spots stay.`, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Delete',
      style: 'destructive',
      onPress: () => deleteCommute(commute.id).then(() => navigation.goBack(), failed('Not deleted')),
    },
  ]);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.link} onPress={() => navigation.goBack()}><Text style={styles.back}>← Back</Text></TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>{commute.title}</Text>
        <TouchableOpacity style={styles.link} onPress={confirmDelete}><Text style={styles.remove}>Delete</Text></TouchableOpacity>
      </View>

      <View style={[{ flex: 1 }, wide && { flexDirection: 'row-reverse' }]}>
        <View style={wide ? { flex: 1 } : styles.map}>
          <CommuteMap rides={found} />
        </View>
        <ScrollView style={wide ? styles.listWide : { flex: 1 }} contentContainerStyle={styles.body}>
          {rides.map(({ ride, route }, i) => (
            <Ride
              key={ride.id}
              number={i + 1}
              route={route}
              onDrop={(dropId) => setRideDrop(commute.id, ride.id, dropId).catch(failed('Drop-off not changed'))}
              onEdit={() => navigation.navigate('RouteForm', { routeId: ride.routeId, dropId: ride.dropId })}
              onRemove={() => removeRide(commute.id, ride.id).catch(failed('Not removed'))}
            />
          ))}
          {rides.length > 0 && <View style={styles.card}><TotalFare routes={rides.map((r) => r.route)} /></View>}
          <TouchableOpacity style={styles.next} onPress={() => setPicking(true)} accessibilityRole="button">
            <Text style={styles.nextText}>{rides.length ? '+ Add the next ride' : '+ Add a ride'}</Text>
          </TouchableOpacity>
          <Text style={styles.small}>This list also opens without internet. The map needs internet to show streets.</Text>
        </ScrollView>
      </View>

      <Modal transparent visible={picking} animationType="fade" onRequestClose={() => setPicking(false)}>
        <View style={styles.overlay}>
          <View style={styles.picker}>
            <View style={styles.pickerHead}>
              <Text style={styles.title}>Choose a spot</Text>
              <TouchableOpacity style={styles.link} onPress={() => setPicking(false)} accessibilityRole="button" accessibilityLabel="Close spots">
                <Text style={styles.back}>✕</Text>
              </TouchableOpacity>
            </View>
            {last && <Text style={styles.small}>Nearest to {last.name} first.</Text>}
            <FlatList
              data={nearestFirst(routes, last)}
              keyExtractor={(x) => x.route.id}
              renderItem={({ item }) => (
                <SpotCard
                  route={item.route}
                  distance={item.distance}
                  onPress={() => {
                    setPicking(false);
                    addRide(commute.id, { routeId: item.route.id, dropId: null }).catch(failed('Not added'));
                  }}
                />
              )}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bgDeep },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16 },
  title: { flex: 1, color: COLORS.white, fontSize: 17, fontWeight: '700' },
  link: { minHeight: 48, justifyContent: 'center' },
  back: { color: COLORS.textLight, fontSize: 15 },
  remove: { color: '#ff8a7a', fontSize: 14, fontWeight: '600' },
  edit: { color: COLORS.accent, fontSize: 14, fontWeight: '600' },
  map: { height: '36%', overflow: 'hidden', backgroundColor: COLORS.bgInput },
  listWide: { flexGrow: 0, flexShrink: 0, width: 420 },
  body: { padding: 14, paddingBottom: 40, gap: 12 },
  card: { backgroundColor: COLORS.bgDeep, borderWidth: 1, borderColor: COLORS.borderInput, borderRadius: 14, padding: 14, gap: 4 },
  take: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  sign: { color: COLORS.accent, fontSize: 17, fontWeight: '700' },
  small: { color: COLORS.textMuted, fontSize: 12, marginTop: 4 },
  text: { color: COLORS.white, fontSize: 15 },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
  next: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: COLORS.accent },
  nextText: { color: COLORS.black, fontSize: 15, fontWeight: '700' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  picker: { width: '100%', maxWidth: 460, maxHeight: '80%', alignSelf: 'center', backgroundColor: COLORS.bgDeep, borderRadius: 16, padding: 14, gap: 6 },
  pickerHead: { flexDirection: 'row', alignItems: 'center' },
});
