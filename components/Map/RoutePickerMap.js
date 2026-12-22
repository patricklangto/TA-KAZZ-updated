// components/Map/RoutePickerMap.js
import React, { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import MapView from 'react-native-maps';
import * as Location from 'expo-location';
import RouteOverlay, { BACOLOD } from './RouteOverlay';
import { linePoints } from '../../utils/routes';

// Map used in the spot form: a tap reports the coordinates.
export default function RoutePickerMap({ route, onPick }) {
  const mapRef = useRef(null);
  const firstPin = useRef(linePoints(route)[0]).current;

  // A new spot opens where the user is, if they allow location.
  useEffect(() => {
    if (firstPin) return;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const { coords } = await Location.getCurrentPositionAsync();
      mapRef.current?.animateToRegion(
        { latitude: coords.latitude, longitude: coords.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 600
      );
    })().catch((e) => console.warn('Could not get location:', e));
  }, []);

  return (
    <MapView
      ref={mapRef}
      style={StyleSheet.absoluteFill}
      initialRegion={firstPin
        ? { latitude: firstPin.latitude, longitude: firstPin.longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 }
        : BACOLOD}
      showsUserLocation
      onPress={(e) => onPick(e.nativeEvent.coordinate)}
    >
      <RouteOverlay route={route} showStops />
    </MapView>
  );
}
