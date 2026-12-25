// Asks the browser directly: expo-location's web version may answer with an old, cached position.
// The whole page shares one watch, because a browser tells a second one nothing until the user moves.
const listeners = new Set();
let watchId = null;
let last = null;
let failed = false; // the last answer was an error

const stop = () => {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = null;
  last = null;
  failed = false;
};

export default function watchLocation(onPosition, onOff) {
  if (!navigator.geolocation) { onOff(); return () => {}; }
  const listener = { onPosition, onOff };
  listeners.add(listener);
  if (last) onPosition(last);
  if (failed) stop(); // trying again asks the browser again
  if (watchId === null) {
    watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        failed = false;
        last = { latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy };
        listeners.forEach((l) => l.onPosition(last));
      },
      (e) => {
        console.warn('Could not get location:', e.message);
        // Without a signal for a moment, the browser keeps watching and answers again by itself.
        last = null;
        failed = true;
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
