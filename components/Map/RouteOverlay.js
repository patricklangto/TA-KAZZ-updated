// components/Map/RouteOverlay.js
import React from 'react';
import { Marker, Polyline } from './maps';
import { boardingPoint, destination, hasPin, linePoints } from '../../utils/routes';

export const BACOLOD = { latitude: 10.6765, longitude: 122.9509, latitudeDelta: 0.06, longitudeDelta: 0.06 };

const coord = ({ latitude, longitude }) => ({ latitude, longitude });

// Closed: one plain pin where the user rides from. Open: start (green), end (red), passing spots
// (orange), their names, and straight lines between them.
export default function RouteOverlay({ route, open, onPress }) {
  if (!open) {
    const spot = boardingPoint(route);
    return hasPin(spot) && (
      <Marker coordinate={coord(spot)} pinColor="green" accessibilityLabel={route.title} onPress={onPress} />
    );
  }

  const line = linePoints(route).map(coord);
  const end = destination(route);
  const pin = (p, color, key) => (
    <Marker key={key} coordinate={coord(p)} pinColor={color} title={p.name} onPress={onPress} />
  );
  return (
    <>
      {line.length > 1 && <Polyline coordinates={line} strokeColor="#f0a500" strokeWidth={5} />}
      {hasPin(route.start) && pin(route.start, 'green', 'start')}
      {route.passing.filter((p) => hasPin(p) && p !== end).map((p) => pin(p, 'orange', p.id))}
      {hasPin(end) && pin(end, 'red', `end-${end.id ?? ''}`)}
    </>
  );
}
