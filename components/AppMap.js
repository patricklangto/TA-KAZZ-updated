// components/AppMap.js
import React, { useEffect, useState, useRef } from 'react';
import MapView, { Marker } from 'react-native-maps';
import { StyleSheet, View, Text, ActivityIndicator, Image, TouchableOpacity, ScrollView } from 'react-native';
import * as Location from 'expo-location';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../config/firebaseconfig';
import LocationBottomSheet from './Map/Locationbottomsheet';
import LocationListSheet from './Map/LocationListSheet';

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

        if (data.length > 0) {
          setTimeout(() => {
            mapRef.current?.fitToCoordinates(
              data.map((l) => ({ latitude: l.latitude, longitude: l.longitude })),
              { edgePadding: { top: 80, right: 60, bottom: 150, left: 60 }, animated: true }
            );
          }, 600);
        }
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

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4CAF82" />
        <Text style={styles.loadingText}>Loading map…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        zoomEnabled={true}
        zoomTapEnabled={true}
        zoomControlEnabled={true}
        showsUserLocation={true}
        initialRegion={{
          latitude:      10.4119,
          longitude:     123.0922,
          latitudeDelta:  1.2,
          longitudeDelta: 1.2,
        }}
        showsUserLocationButton={false} 
  showsMyLocationButton={false}
      >
        {visibleLocations.map((item) => {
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

      {/* Filter button bar */}
      <FilterBar activeFilter={activeFilter} onSelect={handleFilterSelect} />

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
            <Text style={styles.locateBtnText}>Locate Me</Text>
          </>
        )}
      </TouchableOpacity>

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
    top: 16,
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
  loadingContainer: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#0A2416', gap: 12,
  },
  loadingText: { color: '#4CAF82', fontSize: 14, fontWeight: '500' },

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
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4CAF82',
  },
});