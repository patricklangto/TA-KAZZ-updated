// components/Map/RouteOverlay.js
import React from 'react';
import { Marker, Polyline } from './maps';
import { WALK_COLOR } from '../../constants/theme';
import { destination, hasPin, linePoints } from '../../utils/routes';

export const BACOLOD = { latitude: 10.6765, longitude: 122.9509, latitudeDelta: 0.06, longitudeDelta: 0.06 };

const coord = ({ latitude, longitude }) => ({ latitude, longitude });

// One plain pin where the user can ride from. Purple = shared by another user.
export const PlacePin = ({ place, onPress }) => (
  <Marker coordinate={coord(place)} pinColor={place.isPublic ? 'purple' : 'green'} accessibilityLabel={place.name} onPress={onPress} />
);

// A ride: start (green), end (red), passing spots (orange), their names, and straight lines between them.
// `walk` = a walking route: dashed, and points without a name only shape the line. `spots` = the places
// passed during it, which may be beside the line.
export default function RouteOverlay({ route, walk, spots, onPress }) {
  const line = linePoints(route).map(coord);
  const end = destination(route);
  const before = (route.before ?? []).filter(hasPin); // only in the form, a ride begins where the user boards
  const pin = (p, color, key) => (
    <Marker key={key} coordinate={coord(p)} pinColor={color} title={p.name} onPress={onPress} />
  );
  return (
    <>
      {line.length > 1 && <Polyline coordinates={line} strokeColor={walk ? WALK_COLOR : '#f0a500'} strokeWidth={5} lineDashPattern={walk ? [4, 10] : undefined} />}
      {before.length > 0 && <Polyline coordinates={[...before, route.start].filter(hasPin).map(coord)} strokeColor="#f0a500" strokeWidth={5} />}
      {before.map((p) => pin(p, 'orange', p.id))}
      {hasPin(route.start) && pin(route.start, 'green', 'start')}
      {(spots ?? route.passing).filter((p) => hasPin(p) && p !== end && (!walk || p.name)).map((p) => pin(p, 'orange', p.id))}
      {hasPin(end) && pin(end, 'red', `end-${end.id ?? ''}`)}
    </>
  );
}
