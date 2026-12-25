// components/Map/CommuteMap.js
import React, { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker, Polyline } from './maps';
import { BACOLOD } from './RouteOverlay';
import { rideColor } from '../../constants/theme';
import useMyLocation from '../../utils/useMyLocation';
import { distanceKm, linePoints } from '../../utils/routes';

const TRANSFER_KM = 0.1; // closer than this, getting off and on again is one pin

// Only the part of each ride that the user takes, from getting on to getting off, each in its own
// color. `rides` = [{ route, color }]. The user's position updates live.
export default function CommuteMap({ rides }) {
  const mapRef = useRef(null);
  const { here } = useMyLocation();
  const lines = rides.map(({ route, color }) => ({ id: route.rideId, color, stops: linePoints(route) }));
  const points = lines.flatMap((l) => l.stops).map(({ latitude, longitude }) => ({ latitude, longitude }));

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
      {lines.map(({ id, color, stops }, i) => {
        const on = stops[0];
        const off = stops.at(-1);
        const next = lines[i + 1]?.stops[0];
        return (
          <React.Fragment key={id}>
            {stops.length > 1 && <Polyline coordinates={stops.map(({ latitude, longitude }) => ({ latitude, longitude }))} strokeColor={color} strokeWidth={5} />}
            <Marker coordinate={on} pinColor={i ? color : 'green'} title={on.name} />
            {!next && stops.length > 1 && <Marker coordinate={off} pinColor="red" title={off.name} />}
            {next && distanceKm(off, next) > TRANSFER_KM && <Marker coordinate={off} pinColor={color} title={off.name} />}
          </React.Fragment>
        );
      })}
    </MapView>
  );
}
