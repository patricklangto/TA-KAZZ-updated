// Asks the browser directly: expo-location's web version may answer with an old, cached position.
// The whole page shares one watch, because a browser tells a second one nothing until the user moves.
const listeners = new Set();
let watchId = null;
let last = null;

const stop = () => {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = null;
  last = null;
};

export default function watchLocation(onPosition, onOff) {
  if (!navigator.geolocation) { onOff(); return () => {}; }
  const listener = { onPosition, onOff };
  listeners.add(listener);
  if (last) onPosition(last);
  if (watchId === null) {
    watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        last = { latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy };
        listeners.forEach((l) => l.onPosition(last));
      },
      (e) => {
        console.warn('Could not get location:', e.message);
        stop(); // so that trying again asks the browser again
        listeners.forEach((l) => l.onOff());
      },
      { enableHighAccuracy: true, maximumAge: 0 }
    );
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) stop();
  };
}
