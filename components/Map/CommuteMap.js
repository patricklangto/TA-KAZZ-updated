// components/Map/CommuteMap.js
import React, { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import MapView from './maps';
import RouteOverlay, { BACOLOD } from './RouteOverlay';
import useMyLocation from '../../utils/useMyLocation';
import { linePoints } from '../../utils/routes';

// Every ride of a commute, with the user's position updating live.
export default function CommuteMap({ rides }) {
  const mapRef = useRef(null);
  const { here } = useMyLocation();
  const points = rides.flatMap(linePoints).map(({ latitude, longitude }) => ({ latitude, longitude }));

  // With no rides yet, show where the user is.
  if (!points.length && here) points.push({ latitude: here.latitude, longitude: here.longitude });
  const target = rides.length ? JSON.stringify(points) : !!here;

  const show = () => {
    if (points.length > 1) {
      mapRef.current?.fitToCoordinates(points, { edgePadding: { top: 60, right: 40, bottom: 30, left: 40 }, animated: true });
    } else if (points.length) {
      mapRef.current?.animateToRegion({ ...points[0], latitudeDelta: 0.015, longitudeDelta: 0.015 }, 600);
    }
  };
  useEffect(show, [target]);

  return (
    <MapView
      ref={mapRef}
      style={StyleSheet.absoluteFill}
      initialRegion={BACOLOD}
      onMapReady={show}
      showsUserLocation={!!here}
    >
      {rides.map((r) => <RouteOverlay key={r.rideId} route={r} open />)}
    </MapView>
  );
}
