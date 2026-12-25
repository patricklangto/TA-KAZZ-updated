// screens/CommuteScreen.js
import React, { useState } from 'react';
import { FlatList, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '../utils/alert';
import { COLORS, WALK_COLOR, WIDE, rideColor } from '../constants/theme';
import BottomTabBar from '../components/Bottomtabbar';
import Icon from '../components/Icon';
import Dropdown from '../components/Dropdown';
import FareTable from '../components/FareTable';
import TotalFare from '../components/TotalFare';
import RideNow from '../components/RideNow';
import SpotCard from '../components/SpotCard';
import WalkPicker from '../components/WalkPicker';
import CommuteMap from '../components/Map/CommuteMap';
import { QUICK, useCommutes } from '../context/CommuteContext';
import { useRoutes } from '../context/RouteContext';
import useFollow from '../utils/useFollow';
import useMyLocation from '../utils/useMyLocation';
import { commuteRoutes, destination, distanceKm, formatDistance, nearestFirst, ROUGH_M, saveProblem, toRide, transportsOf } from '../utils/routes';

const failed = (what) => (e) => {
  console.error(what, e);
  Alert.alert(what, saveProblem(e));
};

// The part between two rides that is close enough to offer as a walk
const MIN_WALK_KM = 0.05;
const MAX_WALK_KM = 2;

function Walk({ number, route, onRemove }) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Icon name="walk" size={24} color={COLORS.white} />
        <Text style={[styles.take, { flex: 1 }]}>{number}. Walk to {route.end.name}</Text>
      </View>
      {route.start && (
        <Text style={styles.small}>From {route.start.name}, {formatDistance(distanceKm(route.start, route.end))}. No fare.</Text>
      )}
      <TouchableOpacity style={styles.link} onPress={onRemove}><Text style={styles.remove}>Remove walk</Text></TouchableOpacity>
    </View>
  );
}

function Ride({ number, color, route, onDrop, onEdit, onRemove }) {
  if (!route) {
    return (
      <View style={styles.card}>
        <Text style={styles.text}>{number}. This spot was deleted.</Text>
        <TouchableOpacity style={styles.link} onPress={onRemove}><Text style={styles.remove}>Remove</Text></TouchableOpacity>
      </View>
    );
  }
  const stops = [...route.passing, ...(route.end ? [route.end] : [])];
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={[styles.line, { backgroundColor: color }]} />
        <Text style={styles.take}>{number}. Take the {transportsOf(route).join(' or ')}</Text>
      </View>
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
  const { quick, commutes, startQuick, addRide, removeRide, setRideDrop, deleteCommute } = useCommutes();
  const { places } = useRoutes();
  const [picking, setPicking] = useState(false);
  const [walking, setWalking] = useState(false); // choosing where a walk goes to
  const { here, status } = useMyLocation();
  const wide = useWindowDimensions().width >= WIDE;

  // The Quick tab is also open before there is a quick commute.
  const isQuick = params.commuteId === QUICK;
  const commute = isQuick
    ? quick ?? { id: QUICK, title: 'Quick commute', rides: [] }
    : commutes.find((c) => c.id === params.commuteId);
  const saved = commute?.rides ?? [];
  const rides = commuteRoutes(saved, places).map((route, i) => ({
    id: saved[i].id, ride: saved[i], route, color: route?.walk ? WALK_COLOR : rideColor(i),
  }));
  const found = rides.filter((r) => r.route);
  const { n, go, small, setSmall } = useFollow(commute?.createdAt, isQuick ? found : [], here);
  if (!commute) return <SafeAreaView style={styles.screen} />;

  const last = found.length ? destination(found[found.length - 1].route) : null;
  // Minimized, the map has the ride of now. When it's time to get off, also the next one.
  const minimized = isQuick && small && found.length > 0;
  const shown = minimized ? found.slice(n >> 1, (n >> 1) + 1 + (n % 2)) : found;
  const add = (ride, index) => (isQuick && !quick ? startQuick(ride) : addRide(commute.id, ride, index));
  const addWalk = ({ name, latitude, longitude }, index) => {
    setWalking(false);
    add({ walk: { name, latitude, longitude } }, index).catch(failed('Not added'));
  };

  // How far the user has to walk to ride `i`, or null when there is nothing to offer: it's the same
  // stop, too far, or already a walk. Before the first ride it isn't known, so 0.
  const walkTo = (i) => {
    const { route } = rides[i];
    if (!route || route.walk) return null;
    if (i === 0) return 0;
    const before = rides[i - 1].route;
    const from = before && !before.walk && destination(before);
    const km = from ? distanceKm(from, route.start) : 0;
    return km > MIN_WALK_KM && km < MAX_WALK_KM ? km : null;
  };

  const confirmDelete = () => Alert.alert('Delete commute', `Delete "${commute.title}"? Your spots stay.`, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Delete',
      style: 'destructive',
      onPress: () => deleteCommute(commute.id).then(() => { if (!isQuick) navigation.goBack(); }, failed('Not deleted')),
    },
  ]);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.topBar}>
        {!isQuick && (
          <TouchableOpacity style={styles.link} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Back">
            <Icon name="arrow-left" size={24} />
          </TouchableOpacity>
        )}
        <Text style={styles.title} numberOfLines={1}>{commute.title}</Text>
        {(!isQuick || quick) && (
          <TouchableOpacity style={styles.link} onPress={confirmDelete} accessibilityRole="button" accessibilityLabel="Delete commute">
            <Icon name="trash-can-outline" size={22} />
          </TouchableOpacity>
        )}
      </View>

      <View style={[{ flex: 1 }, wide && !minimized && { flexDirection: 'row-reverse' }]}>
        <View style={wide || minimized ? { flex: 1 } : styles.map}>
          {/* The key makes the map fit its rides again in its new size */}
          <CommuteMap key={minimized ? 'now' : 'all'} rides={shown} />
        </View>
        {minimized ? (
          <RideNow rides={found} n={n} go={go} unsure={status === 'off' || here?.accuracy > ROUGH_M} onDetails={() => setSmall(false)} />
        ) : (
          <ScrollView style={wide ? styles.listWide : { flex: 1 }} contentContainerStyle={styles.body}>
            {isQuick && found.length > 0 && (
              <TouchableOpacity style={styles.minimize} onPress={() => setSmall(true)} accessibilityRole="button">
                <Text style={styles.edit}>Minimize details</Text>
                <Icon name="chevron-down" size={24} color={COLORS.accent} />
              </TouchableOpacity>
            )}
            {isQuick && !rides.length && <Text style={styles.text}>For a trip you're making now. Add the first jeep or bus you'll ride.</Text>}
            {rides.map(({ ride, route, color }, i) => (
              <React.Fragment key={ride.id}>
                {walkTo(i) != null && (
                  <TouchableOpacity
                    style={styles.walkLink}
                    onPress={() => addWalk({ ...route.start, name: route.title }, i)}
                    accessibilityRole="button"
                  >
                    <Icon name="walk" color={COLORS.accent} />
                    <Text style={styles.edit}>+ Walk to {route.title}{i ? `, ${formatDistance(walkTo(i))}` : ''}</Text>
                  </TouchableOpacity>
                )}
                {route?.walk ? (
                  <Walk number={i + 1} route={route} onRemove={() => removeRide(commute.id, ride.id).catch(failed('Not removed'))} />
                ) : (
                  <Ride
                    number={i + 1}
                    color={color}
                    route={route}
                    onDrop={(dropId) => setRideDrop(commute.id, ride.id, dropId).catch(failed('Drop-off not changed'))}
                    onEdit={() => navigation.navigate('RouteForm', { routeId: route.spotId })}
                    onRemove={() => removeRide(commute.id, ride.id).catch(failed('Not removed'))}
                  />
                )}
              </React.Fragment>
            ))}
            {rides.some((r) => !r.route?.walk) && <View style={styles.card}><TotalFare routes={rides.map((r) => r.route)} /></View>}
            <TouchableOpacity style={styles.next} onPress={() => setPicking(true)} accessibilityRole="button">
              <Text style={styles.nextText}>{rides.length ? '+ Add the next ride' : '+ Add a ride'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.walkBtn} onPress={() => setWalking(true)} accessibilityRole="button">
              <Icon name="walk" color={COLORS.accent} />
              <Text style={styles.edit}>Add a walk</Text>
            </TouchableOpacity>
            <Text style={styles.small}>This list also opens without internet. The map needs internet to show streets.</Text>
          </ScrollView>
        )}
      </View>

      {isQuick && <BottomTabBar active="Quick" navigation={navigation} />}

      {walking && <WalkPicker from={last} near={last ?? here} places={places} onPick={(place) => addWalk(place)} onClose={() => setWalking(false)} />}

      <Modal transparent visible={picking} animationType="fade" onRequestClose={() => setPicking(false)}>
        <View style={styles.overlay}>
          <View style={styles.picker}>
            <View style={styles.pickerHead}>
              <Text style={styles.title}>Choose a spot</Text>
              <TouchableOpacity style={styles.link} onPress={() => setPicking(false)} accessibilityRole="button" accessibilityLabel="Close spots">
                <Icon name="close" />
              </TouchableOpacity>
            </View>
            {(last || here) && <Text style={styles.small}>Nearest to {last ? last.name : 'you'} first.</Text>}
            <FlatList
              data={nearestFirst(places.flatMap((p) => p.rides).filter((r) => r.end), last ?? here)}
              ListEmptyComponent={<Text style={styles.text}>No spots yet. Add one on the map first.</Text>}
              keyExtractor={(x) => x.item.id}
              renderItem={({ item }) => (
                <SpotCard
                  route={item.item}
                  distance={item.distance}
                  onPress={() => {
                    setPicking(false);
                    add(toRide(item.item)).catch(failed('Not added'));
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
  topBar: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16 },
  title: { flex: 1, color: COLORS.white, fontSize: 17, fontWeight: '700' },
  link: { minWidth: 44, minHeight: 48, justifyContent: 'center' },
  remove: { color: '#ff8a7a', fontSize: 14, fontWeight: '600' },
  edit: { color: COLORS.accent, fontSize: 14, fontWeight: '600' },
  map: { height: '36%', overflow: 'hidden', backgroundColor: COLORS.bgInput },
  listWide: { flexGrow: 0, flexShrink: 0, width: 420 },
  minimize: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  body: { padding: 14, paddingBottom: 40, gap: 12 },
  card: { backgroundColor: COLORS.bgDeep, borderWidth: 1, borderColor: COLORS.borderInput, borderRadius: 14, padding: 14, gap: 4 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  line: { width: 24, height: 5, borderRadius: 3 },
  take: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  sign: { color: COLORS.accent, fontSize: 17, fontWeight: '700' },
  small: { color: COLORS.textMuted, fontSize: 12, marginTop: 4 },
  text: { color: COLORS.white, fontSize: 15 },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
  next: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: COLORS.accent },
  walkBtn: { minHeight: 48, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: COLORS.accent },
  walkLink: { minHeight: 44, flexDirection: 'row', gap: 6, alignItems: 'center' },
  nextText: { color: COLORS.black, fontSize: 15, fontWeight: '700' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  picker: { width: '100%', maxWidth: 460, maxHeight: '80%', alignSelf: 'center', backgroundColor: COLORS.bgDeep, borderRadius: 16, padding: 14, gap: 6 },
  pickerHead: { flexDirection: 'row', alignItems: 'center' },
});
