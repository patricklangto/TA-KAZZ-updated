import * as Location from 'expo-location';

// Calls onPosition({ latitude, longitude, accuracy }) as the user moves, or onOff when their
// location can't be used. Returns a function that stops it. The web version is watchLocation.web.js.
export default function watchLocation(onPosition, onOff) {
  let stopped = false;
  let subscription = null;
  (async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (stopped) return;
    if (status !== 'granted') { onOff(); return; }
    subscription = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, distanceInterval: 20 },
      ({ coords }) => {
        if (!stopped) onPosition({ latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy });
      }
    );
    if (stopped) subscription.remove();
  })().catch((e) => {
    console.warn('Could not get location:', e);
    if (!stopped) onOff();
  });
  return () => { stopped = true; subscription?.remove(); };
}
