// components/Map/maps.web.js
// react-native-maps doesn't support web, so this provides the parts of it the app uses, on top of
// Leaflet and OpenStreetMap: no API key or billing. Only the props the app passes are supported.
import React, { createContext, useContext, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { View } from 'react-native';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import watchLocation from '../../utils/watchLocation';

// Fine for light, personal use: https://operations.osmfoundation.org/policies/tiles/
// A busy public site should set EXPO_PUBLIC_MAP_TILE_URL to a tile provider of its own.
const TILE_URL = process.env.EXPO_PUBLIC_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const MapContext = createContext(null);
const latLng = (c) => [c.latitude, c.longitude];

const regionBounds = (r) => [
  [r.latitude - r.latitudeDelta / 2, r.longitude - r.longitudeDelta / 2],
  [r.latitude + r.latitudeDelta / 2, r.longitude + r.longitudeDelta / 2],
];

// Keeps the latest handler reachable from a listener that is attached once.
function useLatest(value) {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}

export default React.forwardRef(function MapView({ style, initialRegion, onPress, showsUserLocation, children }, ref) {
  const box = useRef(null);
  const mapRef = useRef(null);
  const pending = useRef(null);
  const [map, setMap] = useState(null);
  const press = useLatest(onPress);

  // A screen behind another one has no size, so moves wait until the map is visible.
  const move = (bounds, options) => {
    const run = () => {
      const m = mapRef.current;
      if (m._animatingZoom) m.once('zoomend', run); // Leaflet ignores a move made during a zoom
      else m.fitBounds(bounds, options);
    };
    if (mapRef.current?.getSize().x) run();
    else pending.current = run;
  };

  useEffect(() => {
    const m = L.map(box.current, { zoomControl: false, attributionControl: false });
    mapRef.current = m;
    L.tileLayer(TILE_URL, { maxZoom: 19, attribution: ATTRIBUTION }).addTo(m);
    // Top right, because the details sheet covers the bottom of the map.
    L.control.attribution({ position: 'topright', prefix: false }).addTo(m);
    L.control.zoom({ position: 'bottomleft' }).addTo(m);
    m.setView([initialRegion.latitude, initialRegion.longitude], 13);
    move(regionBounds(initialRegion), { animate: false }); // an animation would undo a move made right after
    m.on('click', (e) => press.current?.({
      nativeEvent: { coordinate: { latitude: e.latlng.lat, longitude: e.latlng.wrap().lng } },
    }));

    const observer = new ResizeObserver(() => {
      m.invalidateSize();
      if (!m.getSize().x) return;
      pending.current?.();
      pending.current = null;
    });
    observer.observe(box.current);
    setMap(m);
    return () => {
      observer.disconnect();
      mapRef.current = null;
      m._animatingZoom = false; // or Leaflet's zoom timer runs after the map is gone, and throws
      m.remove();
    };
  }, []);

  useImperativeHandle(ref, () => ({
    animateToRegion: (region) => move(regionBounds(region)),
    fitToCoordinates: (coordinates, { edgePadding: p }) => move(coordinates.map(latLng), {
      paddingTopLeft: [p.left, p.top], paddingBottomRight: [p.right, p.bottom], maxZoom: 17,
    }),
  }), []);

  return (
    <View ref={box} style={style}>
      {map && (
        <MapContext.Provider value={map}>
          {children}
          {showsUserLocation && <UserDot />}
        </MapContext.Provider>
      )}
    </View>
  );
});

// The user's position, following them as they move.
function UserDot() {
  const map = useContext(MapContext);
  useEffect(() => {
    let dot = null;
    const hide = () => { dot?.remove(); dot = null; };
    const stop = watchLocation((position) => {
      dot ??= L.circleMarker(latLng(position), {
        radius: 8, color: '#fff', weight: 3, fillColor: '#2196F3', fillOpacity: 1, interactive: false, className: 'user-dot',
      }).addTo(map);
      dot.setLatLng(latLng(position));
    }, hide);
    return () => { stop(); hide(); };
  }, [map]);
  return null;
}

// Uses the children as the marker, or a coloured pin when there are none.
export function Marker({ coordinate, pinColor = 'red', title, accessibilityLabel, onPress, anchor = { x: 0.5, y: 1 }, children }) {
  const map = useContext(MapContext);
  const [marker, setMarker] = useState(null);
  const press = useLatest(onPress);
  const pressable = !!onPress;

  useEffect(() => {
    const m = L.marker(latLng(coordinate), {
      icon: L.divIcon({ className: '', iconSize: [0, 0] }),
      interactive: pressable,
      keyboard: pressable,
      title: title ?? '',
    }).addTo(map);
    const label = accessibilityLabel ?? title;
    if (label) m.getElement().setAttribute('aria-label', label);
    m.on('click', () => press.current?.());
    setMarker(m);
    return () => { m.remove(); };
  }, [map, pressable, title, accessibilityLabel]);

  useEffect(() => { marker?.setLatLng(latLng(coordinate)); }, [marker, coordinate.latitude, coordinate.longitude]);

  return marker && createPortal(
    <div style={{ position: 'absolute', transform: `translate(${-anchor.x * 100}%, ${-anchor.y * 100}%)` }}>
      {children ?? (
        <svg width="30" height="40" viewBox="0 0 30 40" style={{ display: 'block' }}>
          <path d="M15 39C15 39 28 24 28 14A13 13 0 0 0 2 14C2 24 15 39 15 39Z" fill={pinColor} stroke="#fff" strokeWidth="2" />
          <circle cx="15" cy="14" r="5" fill="#fff" />
        </svg>
      )}
    </div>,
    marker.getElement()
  );
}

export function Polyline({ coordinates, strokeColor, strokeWidth, lineDashPattern }) {
  const map = useContext(MapContext);
  const line = useRef(null);

  useEffect(() => {
    line.current = L.polyline([], { interactive: false }).addTo(map);
    return () => { line.current.remove(); };
  }, [map]);

  useEffect(() => {
    line.current.setLatLngs(coordinates.map(latLng)).setStyle({ color: strokeColor, weight: strokeWidth, dashArray: lineDashPattern ?? null });
  }, [map, coordinates, strokeColor, strokeWidth]);

  return null;
}
