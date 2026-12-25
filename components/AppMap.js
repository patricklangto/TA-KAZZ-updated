// components/AppMap.js
import React, { useEffect, useState, useRef } from 'react';
import MapView, { Marker } from './Map/maps';
import { StyleSheet, View, Text, ActivityIndicator, Image, TouchableOpacity, ScrollView, useWindowDimensions } from 'react-native';
import * as Location from 'expo-location';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../config/firebaseconfig';
import LocationBottomSheet from './Map/Locationbottomsheet';
import LocationListSheet from './Map/LocationListSheet';
import RouteOverlay, { BACOLOD } from './Map/RouteOverlay';
import RouteDetailSheet, { PANEL_WIDTH } from './Map/RouteDetailSheet';
import DraftList from './Map/DraftList';
import { WIDE } from '../constants/theme';
import { useCommutes } from '../context/CommuteContext';
import { useRoutes } from '../context/RouteContext';
import { boardingPoint, linePoints } from '../utils/routes';
import useMyLocation from '../utils/useMyLocation';
import AddToCommute from './AddToCommute';
import NearbySheet from './Map/NearbySheet';

const TYPE_CONFIG = {
  mountain: { bg: '#4CAF82', image: require('../assets/custommarkerimage/mountain.png'), label: 'Mountain', emoji: '🏔️' },
  falls:    { bg: '#2196F3', image: require('../assets/custommarkerimage/waterfall.png'), label: 'Waterfall', emoji: '💧' },
  campsite: { bg: '#FF9800', image: require('../assets/custommarkerimage/campsite.png'), label: 'Campsite',  emoji: '⛺' },
  farm:     { bg: '#8BC34A', image: require('../assets/custommarkerimage/farm.png'),     label: 'Farm',      emoji: '🌾' },
  default:  { bg: '#FF3B30', image: require('../assets/custommarkerimage/mountain.png'), label: 'Other',     emoji: '📍' },
};

const FILTER_KEYS = ['mountain', 'falls', 'campsite', 'farm'];

function PinMarker({ item, config, onPress }) {
  const [ready, setReady] = useState(false);

  return (
    <Marker
      coordinate={item.coordinate}
      onPress={onPress}
      tracksViewChanges={!ready}
    >
      <View style={{ width: 30, height: 30, borderRadius: 30, backgroundColor: config.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Image source={config.image} style={{ width: 18, height: 20, tintColor: '#fff' }} />
      </View>
    </Marker>
  );
}

// Custom user location pin
function UserLocationMarker({ coordinate }) {
  const [ready, setReady] = useState(false);

  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={!ready}
    >
      <View style={userPinStyles.wrapper} onLayout={() => setReady(true)}>
        <View style={userPinStyles.pulse} />
        <View style={userPinStyles.dot} />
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
        {FILTER_KEYS.map((key) => {
          const cfg    = TYPE_CONFIG[key];
          const active = activeFilter === key;
          return (
            <TouchableOpacity
              key={key}
              style={[filterStyles.btn, active && { backgroundColor: cfg.bg, borderColor: cfg.bg }]}
              onPress={() => onSelect(active ? null : key)}
              activeOpacity={0.8}
            >
              <Text style={filterStyles.emoji}>{cfg.emoji}</Text>
              <Text style={[filterStyles.label, active && filterStyles.labelActive]}>
                {cfg.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

export default function AppMap({ navigation }) {
  const [locations, setLocations]               = useState([]);
  const [loading, setLoading]                   = useState(true);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [userLocation, setUserLocation]         = useState(null);
  const [locating, setLocating]                 = useState(false);
  const [activeFilter, setActiveFilter]         = useState(null);   // null = show all
  const [listSheetOpen, setListSheetOpen]       = useState(false);
  const mapRef = useRef(null);
  const mapHeight = useRef(0);
  const wide = useWindowDimensions().width >= WIDE;
  const { routes, routesError, drafts } = useRoutes();
  const [draftsOpen, setDraftsOpen] = useState(false);
  const [nearbyOpen, setNearbyOpen] = useState(true); // the list opens with the app
  const [adding, setAdding] = useState(null); // the spot being added to a commute
  const here = useMyLocation();
  const { quick } = useCommutes();
  const openQuick = () => navigation.navigate('Commute', { commuteId: quick.id });
  const [mode, setMode] = useState('commute'); // 'commute' or 'hiking'
  const [selectedRouteId, setSelectedRouteId] = useState(null);
  const selectedRoute = routes.find((r) => r.id === selectedRouteId) ?? null;
  const showNearby = mode === 'commute' && nearbyOpen && !selectedRoute && routes.length > 0;
  const panelOpen = !!selectedRoute || showNearby;

  const switchMode = (next) => {
    setMode(next);
    setSelectedRouteId(null);
    setSelectedLocation(null);
    setActiveFilter(null);
    setListSheetOpen(false);
  };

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

  // Show every spot when they load and after one is added or deleted
  useEffect(() => {
    if (mode !== 'commute' || selectedRoute) return;
    showPoints(routes.map(boardingPoint), wide
      ? { top: 130, right: 60, bottom: 160, left: (nearbyOpen ? PANEL_WIDTH : 0) + 60 }
      : { top: 130, right: 60, bottom: nearbyOpen ? mapHeight.current * 0.44 + 20 : 190, left: 60 });
  }, [mode, routes.length]);

  // Show the whole selected line beside or above the details sheet
  useEffect(() => {
    if (!selectedRoute) return;
    showPoints(linePoints(selectedRoute), wide
      ? { top: 130, right: 60, bottom: 60, left: PANEL_WIDTH + 60 }
      : { top: 130, right: 50, bottom: mapHeight.current * 0.58 + 20, left: 50 });
  }, [selectedRoute, wide]);

  // Hiking places are spread over Negros, so zoom out to them when that section opens
  useEffect(() => {
    if (mode !== 'hiking' || !locations.length) return;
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

  const handleLocateMe = async () => {
    try {
      setLocating(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.warn('Location permission denied');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const coord = {
        latitude:  pos.coords.latitude,
        longitude: pos.coords.longitude,
      };
      setUserLocation(coord);
      mapRef.current?.animateToRegion(
        { ...coord, latitudeDelta: 0.05, longitudeDelta: 0.05 },
        600
      );
    } catch (err) {
      console.error('Error getting location:', err);
    } finally {
      setLocating(false);
    }
  };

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
    ? locations.filter((l) => {
        const k = l.type?.toLowerCase();
        return (TYPE_CONFIG[k] ? k : 'default') === activeFilter;
      })
    : locations;

  // Items shown in the list sheet
  const listItems = activeFilter
    ? locations.filter((l) => {
        const k = l.type?.toLowerCase();
        return (TYPE_CONFIG[k] ? k : 'default') === activeFilter;
      })
    : [];

  return (
    <View style={styles.container} onLayout={(e) => { mapHeight.current = e.nativeEvent.layout.height || mapHeight.current; }}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        zoomEnabled={true}
        zoomTapEnabled={true}
        zoomControlEnabled={true}
        showsUserLocation={true}
        initialRegion={BACOLOD}
        showsUserLocationButton={false} 
  showsMyLocationButton={false}
      >
        {mode === 'commute' && routes.map((r) => (
          <RouteOverlay
            key={r.id}
            route={r}
            open={r.id === selectedRouteId}
            onPress={() => setSelectedRouteId(r.id)}
          />
        ))}

        {mode === 'hiking' && visibleLocations.map((item) => {
          const typeKey     = item?.type?.toLowerCase();
          const resolvedKey = TYPE_CONFIG[typeKey] ? typeKey : 'default';
          const config      = TYPE_CONFIG[resolvedKey];
          return (
            <PinMarker
              key={item.id}
              item={item}
              config={config}
              onPress={() => setSelectedLocation(item)}
            />
          );
        })}

        {userLocation && <UserLocationMarker coordinate={userLocation} />}
      </MapView>

      {/* Commute | Hiking */}
      <View style={[styles.modeBar, wide && panelOpen && styles.modeBarBesidePanel]}>
        {[['commute', '🚌 Commute'], ['hiking', '🥾 Hiking']].map(([key, label]) => (
          <TouchableOpacity
            key={key}
            style={[styles.modeBtn, mode === key && styles.modeBtnActive]}
            onPress={() => switchMode(key)}
            accessibilityRole="button"
            accessibilityState={{ selected: mode === key }}
          >
            <Text style={[styles.modeText, mode === key && styles.modeTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Filter button bar */}
      {mode === 'hiking' && <FilterBar activeFilter={activeFilter} onSelect={handleFilterSelect} />}
      {mode === 'hiking' && loading && <ActivityIndicator style={styles.loading} size="large" color="#0A2416" />}

      {mode === 'commute' && (routesError || routes.length === 0) && (
        <View style={styles.notice} pointerEvents="none">
          <Text style={styles.noticeText}>
            {routesError ? 'Your spots could not be loaded.' : 'No spots yet. Add the first place you ride from.'}
          </Text>
        </View>
      )}

      {/* Locate Me button */}
      <TouchableOpacity
        style={[styles.locateBtn, locating && styles.locateBtnDisabled]}
        onPress={handleLocateMe}
        activeOpacity={0.8}
        disabled={locating}
      >
        {locating ? (
          <ActivityIndicator size="small" color="#4CAF82" />
        ) : (
          <>
            <View style={styles.crosshairOuter}>
              <View style={styles.crosshairH} />
              <View style={styles.crosshairV} />
              <View style={styles.crosshairDot} />
            </View>
          </>
        )}
      </TouchableOpacity>

      {mode === 'commute' && !selectedRoute && (wide || !showNearby) && (
        <View style={[styles.bottomBar, wide && showNearby && { left: PANEL_WIDTH }]} pointerEvents="box-none">
          <View style={styles.bottomRow} pointerEvents="box-none">
            {routes.length > 0 && !showNearby && (
              <TouchableOpacity style={styles.smallBtn} onPress={() => setNearbyOpen(true)} accessibilityRole="button">
                <Text style={styles.smallBtnText}>Near you</Text>
              </TouchableOpacity>
            )}
            {quick && !showNearby && (
              <TouchableOpacity style={styles.smallBtn} onPress={openQuick} accessibilityRole="button">
                <Text style={styles.smallBtnText}>Quick commute</Text>
              </TouchableOpacity>
            )}
            {drafts.length > 0 && (
              <TouchableOpacity style={styles.smallBtn} onPress={() => setDraftsOpen(true)} accessibilityRole="button">
                <Text style={styles.smallBtnText}>Drafts ({drafts.length})</Text>
              </TouchableOpacity>
            )}
          </View>
          {!showNearby && (
            <TouchableOpacity style={styles.addSpotBtn} onPress={() => navigation.navigate('RouteForm')} accessibilityRole="button">
              <Text style={styles.addSpotText}>+ Add a spot</Text>
            </TouchableOpacity>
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
          routes={routes}
          here={here}
          onClose={() => setNearbyOpen(false)}
          onOpen={(r) => setSelectedRouteId(r.id)}
          onAdd={setAdding}
          onNewSpot={() => navigation.navigate('RouteForm')}
          quick={quick}
          onQuick={openQuick}
          draftCount={drafts.length}
          onDrafts={() => setDraftsOpen(true)}
        />
      )}

      {/* List bottom sheet — shown when a filter is active */}
      <LocationListSheet
        visible={listSheetOpen}
        items={listItems}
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

      {selectedRoute && (
        <RouteDetailSheet
          route={selectedRoute}
          onClose={() => setSelectedRouteId(null)}
          onEdit={() => navigation.navigate('RouteForm', { routeId: selectedRoute.id })}
          onAdd={() => setAdding(selectedRoute)}
        />
      )}

      {adding && (
        <AddToCommute
          route={adding}
          onClose={() => setAdding(null)}
          onAdded={(commuteId) => { setAdding(null); navigation.navigate('Commute', { commuteId }); }}
        />
      )}
    </View>
  );
}

const userPinStyles = StyleSheet.create({
  wrapper: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulse: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(33, 150, 243, 0.2)',
    borderWidth: 1.5,
    borderColor: 'rgba(33, 150, 243, 0.4)',
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#2196F3',
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
});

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
  emoji: {
    fontSize: 14,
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
  modeBar: {
    position: 'absolute', top: 20, alignSelf: 'center', flexDirection: 'row',
    backgroundColor: '#0A2416', borderRadius: 24, padding: 4, elevation: 4,
  },
  modeBarBesidePanel: { alignSelf: 'auto', right: 16 },
  modeBtn: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 20 },
  modeBtnActive: { backgroundColor: '#f0a500' },
  modeText: { color: '#a0c4b0', fontSize: 14, fontWeight: '600' },
  modeTextActive: { color: '#000' },
  notice: {
    position: 'absolute', top: 80, alignSelf: 'center', maxWidth: '85%',
    backgroundColor: '#0A2416', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14,
  },
  noticeText: { color: '#fff', fontSize: 13, textAlign: 'center' },
  bottomBar: { position: 'absolute', bottom: 24, left: 0, right: 0, alignItems: 'center', gap: 10 },
  bottomRow: { flexDirection: 'row', gap: 8 },
  smallBtn: { minHeight: 44, justifyContent: 'center', backgroundColor: '#0A2416', borderRadius: 22, paddingHorizontal: 18, elevation: 5 },
  smallBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  addSpotBtn: {
    minHeight: 48, justifyContent: 'center', backgroundColor: '#f0a500', borderRadius: 24, paddingHorizontal: 24, elevation: 5,
  },
  addSpotText: { color: '#000', fontSize: 15, fontWeight: '700' },

  locateBtn: {
    position: 'absolute',
    bottom: 110,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0A2416',
    borderRadius: 24,
    paddingVertical: 10,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 5,
    minWidth: 48,
    minHeight: 44,
    justifyContent: 'center',
  },
  locateBtnDisabled: { opacity: 0.6 },
  locateBtnText: {
    color: '#4CAF82',
    fontSize: 13,
    fontWeight: '600',
  },
  crosshairOuter: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crosshairH: {
    position: 'absolute',
    width: 18,
    height: 2,
    borderRadius: 1,
    backgroundColor: '#4CAF82',
  },
  crosshairV: {
    position: 'absolute',
    width: 2,
    height: 18,
    borderRadius: 1,
    backgroundColor: '#4CAF82',
  },
  crosshairDot: {
    width: 10,
    height: 10,
    borderRadius: 3,
    backgroundColor: '#4CAF82',
  },
});