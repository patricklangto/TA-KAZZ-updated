// components/AppMap.js
import React, { useEffect, useState, useRef } from 'react';
import MapView, { Marker, Callout } from 'react-native-maps';
import { StyleSheet, View, Text, ActivityIndicator } from 'react-native';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../config/firebaseconfig';
import LocationBottomSheet from './Map/Locationbottomsheet';

const TYPE_PIN_COLOR = {
  mountain: '#4CAF82',
  falls:    '#2196F3',
  campsite: '#FF9800',
  farm:     '#8BC34A',
  default:  '#FF3B30',
};

export default function AppMap({ navigation }) {
  const [locations, setLocations]               = useState([]);
  const [loading, setLoading]                   = useState(true);
  const [selectedLocation, setSelectedLocation] = useState(null);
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

  const handleMoreDetails = (location) => {
    // navigation?.navigate('LocationDetail', { location });
    console.log('More details:', location.name);
  };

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
        style={styles.map}
        initialRegion={{
          latitude:      10.4119,
          longitude:     123.0922,
          latitudeDelta:  1.2,
          longitudeDelta: 1.2,
        }}
      >
        {locations.map((loc) => {
          const typeKey  = loc.type?.toLowerCase();
          const pinColor = TYPE_PIN_COLOR[typeKey] || TYPE_PIN_COLOR.default;

          return (
            <Marker
              key={loc.id}
              coordinate={{ latitude: loc.latitude, longitude: loc.longitude }}
              pinColor={pinColor}
              onPress={() => setSelectedLocation(loc)}
            >
              {/*
                Callout shows a name label bubble above the default pin.
                tooltip={true} renders it as a plain floating label (no white box)
                on iOS. On Android it shows a small white card — both look clean.
              */}
              <Callout tooltip={false}>
                <View style={styles.callout}>
                  <Text style={styles.calloutName}>{loc.name}</Text>
                  <Text style={styles.calloutType}>{loc.type}</Text>
                </View>
              </Callout>
            </Marker>
          );
        })}
      </MapView>

      <LocationBottomSheet
        location={selectedLocation}
        onClose={() => setSelectedLocation(null)}
        onMoreDetails={handleMoreDetails}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map:       { ...StyleSheet.absoluteFillObject },
  loadingContainer: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#0A2416', gap: 12,
  },
  loadingText: { color: '#4CAF82', fontSize: 14, fontWeight: '500' },

  // Label bubble that appears when you tap the pin
  callout: {
    backgroundColor: '#0A2416',
    borderRadius:    8,
    borderWidth:     1,
    borderColor:     '#4CAF82',
    paddingHorizontal: 10,
    paddingVertical:    6,
    alignItems:      'center',
    minWidth:        100,
  },
  calloutName: {
    color:      '#FFFFFF',
    fontSize:   13,
    fontWeight: '700',
  },
  calloutType: {
    color:      '#4CAF82',
    fontSize:   10,
    fontWeight: '500',
    marginTop:   2,
    textTransform: 'capitalize',
  },
});