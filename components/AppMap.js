// components/AppMap.js
import React, { useEffect, useMemo, useState, useRef } from 'react';
import MapView, { Marker } from './Map/maps';
import { StyleSheet, View, Text, ActivityIndicator, TouchableOpacity, ScrollView, useWindowDimensions } from 'react-native';
import { Alert } from '../utils/alert';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../config/firebaseconfig';
import LocationBottomSheet from './Map/Locationbottomsheet';
import LocationListSheet from './Map/LocationListSheet';
import RouteOverlay, { BACOLOD, PlacePin } from './Map/RouteOverlay';
import RouteDetailSheet, { PANEL_WIDTH } from './Map/RouteDetailSheet';
import DraftList from './Map/DraftList';
import { COLORS, WIDE } from '../constants/theme';
import { QUICK } from '../context/CommuteContext';
import Icon from './Icon';
import { CATEGORIES, categoryOf, placeIcon } from '../constants/ganap';
import ModeSwitch from './ModeSwitch';
import { useRoutes } from '../context/RouteContext';
import { boardingPoint, distanceKm, linePoints, nearestFirst, walkingRange } from '../utils/routes';
import { publicPlaces } from '../utils/sharing';
import { usePublicSpots } from '../utils/usePublic';
import useWalking from '../utils/useWalking';
import useMyLocation from '../utils/useMyLocation';
import AddToCommute from './AddToCommute';
import NearbySheet, { RANGES } from './Map/NearbySheet';
import PlaceSheet from './Map/PlaceSheet';
import WalkSheet from './Map/WalkSheet';
import WalkingSheet from './Map/WalkingSheet';
import { useWalks } from '../context/WalkContext';
import { planWalk, placeAt, spotsOnWalk, walkLength, walkPlaces } from '../utils/walks';

function PinMarker({ item, onPress }) {
  const [ready, setReady] = useState(false);

  return (
    <Marker
      coordinate={item.coordinate}
      onPress={onPress}
      tracksViewChanges={!ready}
    >
      <View style={{ width: 30, height: 30, borderRadius: 30, backgroundColor: categoryOf(item.type).color, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={placeIcon(item.type)} size={18} color="#fff" />
      </View>
    </Marker>
  );
}

// Horizontal filter button bar
function FilterBar({ activeFilter, onSelect }) {
  return (
    <View style={filterStyles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={filterStyles.row}
      >
        {CATEGORIES.map(({ key, label, icon, color }) => {
          const active = activeFilter === key;
          return (
            <TouchableOpacity
              key={key}
              style={[filterStyles.btn, active && { backgroundColor: color, borderColor: color }]}
              onPress={() => onSelect(active ? null : key)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Icon name={icon} size={16} color={active ? '#fff' : COLORS.textLight} />
              <Text style={[filterStyles.label, active && filterStyles.labelActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const isNew = (route) => Date.now() - Date.parse(route.createdAt) < 10000;

export default function AppMap({ navigation }) {
  const [locations, setLocations]               = useState([]);
  const [loading, setLoading]                   = useState(true);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [activeFilter, setActiveFilter]         = useState(null);   // null = show all
  const [listSheetOpen, setListSheetOpen]       = useState(false);
  const mapRef = useRef(null);
  const mapHeight = useRef(0);
  const wide = useWindowDimensions().width >= WIDE;
  const { routes, places, routesError, drafts } = useRoutes();
  const [draftsOpen, setDraftsOpen] = useState(false);
  const [nearbyOpen, setNearbyOpen] = useState(false);
  const [nearbyRange, setNearbyRange] = useState(null);
  const [adding, setAdding] = useState(null); // the spot being added to a commute
  const { here, status: locationStatus, retry: retryLocation } = useMyLocation();
  const found = !!here;
  const locating = locationStatus === 'finding';
  const goToMe = useRef(false); // the locate button was tapped before the position was known
  const [mode, setMode] = useState('commute'); // 'commute', 'walking' or 'ganap'
  const [selectedRouteId, setSelectedRouteId] = useState(null);
  const [showPublic, setShowPublic] = useState(false);
  // Read around the user when it is turned on, and not again for every step they take
  const [publicNear, setPublicNear] = useState(null);
  const { spots: publicSpots, status: publicStatus } = usePublicSpots(showPublic ? publicNear : null);
  const shared = useMemo(() => publicPlaces(publicSpots), [publicSpots]);
  const togglePublic = () => { setPublicNear(here ?? BACOLOD); setShowPublic(!showPublic); };
  const allPlaces = [...places, ...shared];
  const selectedRoute = allPlaces.flatMap((p) => p.rides).find((r) => r.id === selectedRouteId) ?? null;
  const [selectedPlaceId, setSelectedPlaceId] = useState(null);
  const selectedPlace = allPlaces.find((p) => p.id === selectedPlaceId) ?? null;
  const { walks, walksError } = useWalks();
  const walking = mode === 'walking';
  const trip = useWalking(here);
  const onWalk = walking ? trip.trip?.walk : null; // the walk the user is on now
  const walkFrom = useMemo(() => walkPlaces(walks, places), [walks, places]);
  const [walkPlaceId, setWalkPlaceId] = useState(null);
  const [walkId, setWalkId] = useState(null); // a saved walk
  const [goalId, setGoalId] = useState(null); // or the place to walk to
  const walkPlace = walkFrom.find((p) => p.id === walkPlaceId) ?? null;
  // Every walk the user can choose from there, with the one they saved if there is one
  const goals = useMemo(() => (!walkPlace ? [] : walkFrom.filter((p) => p !== walkPlace).map((place) => {
    const walk = walkPlace.walks.find((w) => placeAt(walkFrom, w.end) === place) ?? planWalk(walkPlace, place, places);
    return { place, walk, km: walkLength(walk) };
  }).sort((a, b) => a.km - b.km)), [walkPlace, walkFrom, places]);
  const selectedWalk = onWalk ?? walkPlace?.walks.find((w) => w.id === walkId) ?? goals.find((g) => g.place.id === goalId)?.walk ?? null;
  const walkSpots = useMemo(() => (selectedWalk ? spotsOnWalk(selectedWalk, walkFrom) : []), [selectedWalk, walkFrom]);
  // Commute and Walking work the same: what was saved, and the places on the map to begin from
  const saved = walking ? walks : routes;
  const begins = walking ? walkFrom : places;
  const selected = walking ? onWalk ?? walkPlace : selectedRoute ?? selectedPlace;
  const browsing = mode !== 'ganap' && !selected;
  const showNearby = browsing && nearbyOpen && begins.length > 0;
  // The list and the pins show the same distance. Once the list is closed, that is only so for a
  // distance the user picked, and the My spots button then names it.
  const spots = nearestFirst(begins, here, (p) => p);
  const range = here && (nearbyRange ?? (nearbyOpen ? walkingRange(spots[0]?.distance, here.accuracy, RANGES.map((r) => r.km)) : null));
  const nearby = range ? spots.filter((x) => x.distance <= range) : spots;
  const rangeName = range && range !== Infinity ? RANGES.find((r) => r.km === range).label : null;
  const panelOpen = (mode !== 'ganap' && !!selected) || showNearby;

  const switchMode = (next) => {
    setMode(next);
    setSelectedPlaceId(null);
    setSelectedRouteId(null);
    setWalkPlaceId(null);
    setWalkId(null);
    setGoalId(null);
    setSelectedLocation(null);
    setActiveFilter(null);
    setListSheetOpen(false);
  };

  // Back to the walk after a restart, and to its review on arrival
  useEffect(() => { if (trip.trip) switchMode('walking'); }, [!!trip.trip, trip.trip?.arrived]);

  const showPoints = (points, edgePadding) => {
    if (points.length === 1) {
      // Fitting a single point would zoom all the way in. Centre a little south of the pin, or
      // west on wide windows, so the sheet or panel doesn't hide it.
      mapRef.current?.animateToRegion(
        { latitude: points[0].latitude - 0.004, longitude: points[0].longitude - (wide ? 0.004 : 0), latitudeDelta: 0.015, longitudeDelta: 0.015 }, 600
      );
    } else if (points.length) {
      mapRef.current?.fitToCoordinates(
        points.map(({ latitude, longitude }) => ({ latitude, longitude })), { edgePadding, animated: true }
      );
    }
  };

  // Open the map where the user is, with their nearest spot if it's close by. Without a location,
  // show their spots. After a spot is added, show that one too.
  const showAround = (listOpen) => {
    if (!browsing) return;
    const added = saved.find(isNew);
    const near = here && spots[0];
    const points = here
      ? [here, ...(near?.distance < 5 ? [near.item] : []), ...(added ? [boardingPoint(added)] : [])]
      : begins;
    showPoints(points, wide
      ? { top: 130, right: 60, bottom: 160, left: (listOpen ? PANEL_WIDTH : 0) + 60 }
      : { top: 130, right: 60, bottom: listOpen ? mapHeight.current * 0.44 + 20 : 190, left: 60 });
  };
  useEffect(() => {
    showAround(nearbyOpen);
    // A spot that was just added must not be missing because of the chosen distance
    if (saved.some(isNew)) setNearbyRange(Infinity);
  }, [mode, saved.length, found]);

  const openWalkPlace = (id) => { setWalkPlaceId(id); setWalkId(null); setGoalId(null); };
  const open = (place) => (walking ? openWalkPlace : setSelectedPlaceId)(place.id);
  const addNew = () => navigation.navigate(walking ? 'WalkForm' : 'RouteForm');

  // The list covers part of the map, so move what it would hide.
  const openNearby = () => { setNearbyOpen(true); showAround(true); };

  // Centre the selected place
  useEffect(() => {
    if (selectedPlace && !selectedRoute) showPoints([selectedPlace]);
    if (walkPlace && !selectedWalk) showPoints([walkPlace]);
  }, [selectedPlace?.id, !selectedRoute, walkPlace?.id, !selectedWalk]);

  // Show the whole selected line beside or above the details sheet
  useEffect(() => {
    const line = walking ? selectedWalk : selectedRoute;
    if (!line) return;
    showPoints(linePoints(line), wide
      ? { top: 130, right: 60, bottom: 60, left: PANEL_WIDTH + 60 }
      : { top: 130, right: 50, bottom: mapHeight.current * (walking ? 0.44 : 0.58) + 20, left: 50 });
  }, [selectedRoute, selectedWalk, wide]);

  // These places are spread over Negros, so zoom out to them when that section opens
  useEffect(() => {
    if (mode !== 'ganap' || !locations.length) return;
    mapRef.current?.fitToCoordinates(
      locations.map((l) => l.coordinate),
      { edgePadding: { top: 120, right: 60, bottom: 150, left: 60 }, animated: true }
    );
  }, [mode, locations]);

  useEffect(() => {
    const fetchLocations = async () => {
      try {
        const snapshot = await getDocs(collection(db, 'locations'));
        const data = snapshot.docs
          .map((doc) => {
            const d   = doc.data();
            const raw = d.coordinates;
            const lat = raw?.latitude  ?? null;
            const lng = raw?.longitude ?? null;
            if (lat === null || lng === null) return null;
            return {
              id:            doc.id,
              name:          d.name,
              latitude:      lat,
              longitude:     lng,
              coordinate:    { latitude: lat, longitude: lng },
              type:          Array.isArray(d.Type) ? d.Type[0] : d.Type,
              locationLabel: d.locationLabel  || null,
              difficulty:    d.difficulty     || null,
              elevation:     d.elevation      || null,
              distance:      d.distance       || null,
              description:   d.description    || null,
              about:         d.about          || d.description || null,
              highlights:    d.highlights     || [],
              requirements:  d.requirements   || [],
              tips:          d.tips           || [],
              seasons:       d.seasons        || [],
              reviews:       d.reviews        || [],
              imageUrl:      d.imageUrl       || null,
              rating:        d.rating         ?? 0,
            };
          })
          .filter(Boolean);

        setLocations(data);

      } catch (error) {
        console.error('Error fetching locations:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchLocations();
  }, []);

  const showMe = () => mapRef.current?.animateToRegion(
    { latitude: here.latitude, longitude: here.longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 }, 600
  );

  const handleLocateMe = () => {
    if (here) { showMe(); return; }
    goToMe.current = true;
    retryLocation();
  };

  useEffect(() => {
    if (!goToMe.current || locating) return;
    goToMe.current = false;
    if (here) showMe();
    else Alert.alert('Location is off', 'Allow location for this app in your browser or phone settings, then try again.');
  }, [locationStatus]);

  // What the user should know about the map right now
  const notices = [
    routesError ? 'Your spots could not be loaded.'
      : !begins.length && (walking ? 'No spots yet. Add one under Commute, or add a walk here.' : 'No spots yet. Add the first place you ride from.'),
    mode === 'commute' && publicStatus === 'error' && 'Public spots could not be loaded.',
    mode === 'commute' && publicStatus === 'ready' && !shared.length && 'No public spots near you yet.',
    walking && walksError && 'Your walks could not be loaded.',
    locating && 'Finding your location… Tap Allow if you are asked.',
    locationStatus === 'off' && `Location is off, so the map shows ${begins.length ? 'your spots' : 'Bacolod'}, not where you are.`,
    rangeName && !nearbyOpen && !nearby.length && `No spots ${rangeName.toLowerCase()}. Tap "${rangeName}" to choose another distance.`,
    here?.accuracy > 500 && `Your blue dot is an estimate and may be off by ${(here.accuracy / 1000).toFixed(1)} km.`,
  ].filter(Boolean);

  // Called when user taps "View Location" in the list sheet
  const handleViewLocation = (item) => {
    setListSheetOpen(false);
    // Fly map to the marker
    mapRef.current?.animateToRegion(
      {
        latitude:      item.latitude,
        longitude:     item.longitude,
        latitudeDelta:  0.05,
        longitudeDelta: 0.05,
      },
      600
    );
    // Open the location bottom sheet after the animation settles
    setTimeout(() => setSelectedLocation(item), 650);
  };

  const handleFilterSelect = (key) => {
    setActiveFilter(key);
    // Open list sheet when a filter is selected, close when deselected
    setListSheetOpen(key !== null);
  };

  const handleMoreDetails = (location) => {
    console.log('More details:', location.name);
  };

  // Markers visible on map (filtered by active type)
  const visibleLocations = activeFilter
    ? locations.filter((l) => categoryOf(l.type).key === activeFilter)
    : locations;

  return (
    <View style={styles.container} onLayout={(e) => { mapHeight.current = e.nativeEvent.layout.height || mapHeight.current; }}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        zoomEnabled={true}
        zoomTapEnabled={true}
        zoomControlEnabled={true}
        showsUserLocation={found}
        initialRegion={BACOLOD}
        showsUserLocationButton={false} 
  showsMyLocationButton={false}
      >
        {mode !== 'ganap' && !selectedRoute && !selectedWalk && nearby.map(({ item: p }) => (
          <PlacePin key={p.id} place={p} onPress={() => open(p)} />
        ))}
        {mode === 'commute' && !selectedRoute && shared.filter((p) => !range || distanceKm(here, p) <= range).map((p) => (
          <PlacePin key={p.id} place={p} onPress={() => open(p)} />
        ))}
        {selectedWalk && <RouteOverlay key={`${selectedWalk.start.name} ${selectedWalk.id ?? selectedWalk.end.name}`} route={selectedWalk} spots={walkSpots} walk />}
        {mode === 'commute' && selectedRoute && <RouteOverlay key={selectedRoute.id} route={selectedRoute} />}

        {mode === 'ganap' && visibleLocations.map((item) => (
          <PinMarker key={item.id} item={item} onPress={() => setSelectedLocation(item)} />
        ))}
      </MapView>

      <ModeSwitch value={mode} onChange={switchMode} style={[styles.modeBar, wide && panelOpen && styles.modeBarBesidePanel]} />

      {mode === 'commute' && browsing && (
        <TouchableOpacity
          style={[styles.publicBtn, wide && panelOpen && styles.modeBarBesidePanel, showPublic && { backgroundColor: COLORS.accent }]}
          onPress={togglePublic}
          accessibilityRole="button"
          accessibilityState={{ selected: showPublic }}
        >
          <Icon name="account-group-outline" size={18} color={showPublic ? COLORS.black : COLORS.white} />
          <Text style={[styles.smallBtnText, showPublic && { color: COLORS.black }]}>Public spots</Text>
        </TouchableOpacity>
      )}

      {/* Filter button bar */}
      {mode === 'ganap' && <FilterBar activeFilter={activeFilter} onSelect={handleFilterSelect} />}
      {mode === 'ganap' && loading && <ActivityIndicator style={styles.loading} size="large" color="#0A2416" />}

      {browsing && notices.length > 0 && (
        <View style={[styles.notice, mode === 'commute' && { top: 128 }, wide && panelOpen && styles.noticeBesidePanel]} pointerEvents="none">
          {notices.map((text) => <Text key={text} style={styles.noticeText}>{text}</Text>)}
        </View>
      )}

      {/* Locate Me button */}
      <TouchableOpacity
        style={[styles.roundBtn, styles.locateBtn, locating && { opacity: 0.6 }]}
        onPress={handleLocateMe}
        accessibilityLabel="Show where I am"
        activeOpacity={0.8}
        disabled={locating}
      >
        {locating ? (
          <ActivityIndicator size="small" color={COLORS.white} />
        ) : (
          <Icon name="crosshairs-gps" size={22} color={COLORS.white} />
        )}
      </TouchableOpacity>

      {browsing && (wide || !showNearby) && (
        <View style={[styles.bottomBar, !wide && { left: 48 }, wide && showNearby && { left: PANEL_WIDTH }]} pointerEvents="box-none">
          {!walking && drafts.length > 0 && (
            <TouchableOpacity style={styles.smallBtn} onPress={() => setDraftsOpen(true)} accessibilityRole="button">
              <Icon name="file-edit-outline" size={18} color={COLORS.white} />
              <Text style={styles.smallBtnText}>Drafts ({drafts.length})</Text>
            </TouchableOpacity>
          )}
          {!showNearby && (
            <View style={styles.bottomRow}>
              {begins.length > 0 && (
                <TouchableOpacity style={styles.smallBtn} onPress={openNearby} accessibilityRole="button" accessibilityLabel={rangeName ? `My spots, ${rangeName.toLowerCase()}` : 'My spots'}>
                  <Icon name="format-list-bulleted" size={18} color={COLORS.white} />
                  <Text style={styles.smallBtnText}>{rangeName ?? 'My spots'}</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={[styles.smallBtn, styles.addSpotBtn]} onPress={addNew} accessibilityRole="button">
                <Icon name="plus" size={18} color={COLORS.black} />
                <Text style={[styles.smallBtnText, { color: COLORS.black }]}>{walking ? 'Add a walk' : 'Add a spot'}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
      <DraftList
        visible={draftsOpen}
        onClose={() => setDraftsOpen(false)}
        onOpen={(draftId) => { setDraftsOpen(false); navigation.navigate('RouteForm', { draftId }); }}
      />

      {showNearby && (
        <NearbySheet
          walking={walking}
          spots={spots}
          shown={nearby}
          here={here}
          range={range}
          onRange={setNearbyRange}
          onClose={() => setNearbyOpen(false)}
          onOpen={open}
          onNewSpot={addNew}
          draftCount={walking ? 0 : drafts.length}
          onDrafts={() => setDraftsOpen(true)}
        />
      )}

      {/* List bottom sheet — shown when a filter is active */}
      <LocationListSheet
        visible={listSheetOpen}
        items={activeFilter ? visibleLocations : []}
        activeFilter={activeFilter}
        onClose={() => { setListSheetOpen(false); setActiveFilter(null); }}
        onViewLocation={handleViewLocation}
      />

      {/* Location detail bottom sheet */}
      <LocationBottomSheet
        location={selectedLocation}
        onClose={() => setSelectedLocation(null)}
        onMoreDetails={handleMoreDetails}
        navigation={navigation}
      />

      {selectedPlace && !selectedRoute && (
        <PlaceSheet
          place={selectedPlace}
          onClose={() => setSelectedPlaceId(null)}
          onOpen={(r) => setSelectedRouteId(r.id)}
          onAdd={setAdding}
          onNewLabel={() => navigation.navigate('RouteForm', { placeId: selectedPlace.id })}
        />
      )}

      {onWalk && <WalkingSheet trip={trip.trip} here={here} onArrive={trip.arrive} onStop={trip.stop} />}

      {walkPlace && !onWalk && (
        <WalkSheet
          place={walkPlace}
          walk={selectedWalk}
          goals={goals}
          spots={walkSpots}
          onClose={() => openWalkPlace(selectedWalk ? walkPlaceId : null)}
          onOpen={setWalkId}
          onGoal={setGoalId}
          onStart={trip.start}
          onDeleted={() => openWalkPlace(null)}
          onEdit={(params) => navigation.navigate('WalkForm', params)}
        />
      )}

      {selectedRoute && (
        <RouteDetailSheet
          route={selectedRoute}
          onClose={() => setSelectedRouteId(null)}
          onEdit={(routeId) => navigation.navigate('RouteForm', { routeId })}
          onAdd={() => setAdding(selectedRoute)}
        />
      )}

      {adding && (
        <AddToCommute
          route={adding}
          onClose={() => setAdding(null)}
          onAdded={(commuteId) => { setAdding(null); navigation.navigate(commuteId === QUICK ? 'Quick' : 'Commute', { commuteId }); }}
        />
      )}
    </View>
  );
}

const filterStyles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 76,
    left: 0,
    right: 0,
  },
  row: {
    paddingHorizontal: 16,
    gap: 8,
    flexDirection: 'row',
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0A2416',
    borderWidth: 1.5,
    borderColor: '#1e4d2b',
    borderRadius: 24,
    paddingVertical: 8,
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  label: {
    color: '#aaa',
    fontSize: 13,
    fontWeight: '600',
  },
  labelActive: {
    color: '#fff',
  },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: { position: 'absolute', top: '45%', alignSelf: 'center' },
  modeBar: { position: 'absolute', top: 16 },
  modeBarBesidePanel: { alignSelf: 'auto', right: 16 },
  publicBtn: { position: 'absolute', top: 76, alignSelf: 'center', flexDirection: 'row', gap: 6, minHeight: 44, alignItems: 'center', backgroundColor: COLORS.bar, borderRadius: 22, paddingHorizontal: 14 },
  notice: {
    position: 'absolute', top: 80, alignSelf: 'center', maxWidth: '85%',
    backgroundColor: '#0A2416', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14,
  },
  noticeBesidePanel: { alignSelf: 'auto', right: 16, maxWidth: 340 },
  noticeText: { color: '#fff', fontSize: 13, textAlign: 'center' },
  bottomBar: { position: 'absolute', bottom: 24, left: 0, right: 0, alignItems: 'center', gap: 10 },
  bottomRow: { flexDirection: 'row', gap: 8 },
  smallBtn: { flexDirection: 'row', gap: 6, minHeight: 46, alignItems: 'center', backgroundColor: COLORS.bar, borderRadius: 23, paddingHorizontal: 16 },
  smallBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  addSpotBtn: { backgroundColor: COLORS.accent },
  roundBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.bar },
  locateBtn: { position: 'absolute', right: 14, bottom: 88 },
});
