// components/Map/RoutePickerMap.js
import React, { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import MapView from './maps';
import RouteOverlay, { BACOLOD } from './RouteOverlay';
import useMyLocation from '../../utils/useMyLocation';
import { linePoints } from '../../utils/routes';

// Map used in the spot form: a tap reports the coordinates.
export default function RoutePickerMap({ route, onPick }) {
  const mapRef = useRef(null);
  const firstPin = useRef(linePoints(route)[0]).current;

  const { here } = useMyLocation();
  const found = !!here;

  // A new spot opens where the user is, if they allow location.
  useEffect(() => {
    if (firstPin || !found) return;
    mapRef.current?.animateToRegion(
      { latitude: here.latitude, longitude: here.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 600
    );
  }, [found]);

  return (
    <MapView
      ref={mapRef}
      style={StyleSheet.absoluteFill}
      initialRegion={firstPin
        ? { latitude: firstPin.latitude, longitude: firstPin.longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 }
        : BACOLOD}
      showsUserLocation={found}
      onPress={(e) => onPick(e.nativeEvent.coordinate)}
    >
      <RouteOverlay route={route} open />
    </MapView>
  );
}
