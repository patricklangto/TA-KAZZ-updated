import { useEffect, useState } from 'react';
import * as Location from 'expo-location';

// Where the user is when the screen opens, or null if they don't allow it or it can't be found.
export default function useMyLocation() {
  const [here, setHere] = useState(null);
  useEffect(() => {
    let current = true;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const { coords } = await Location.getCurrentPositionAsync();
      if (current) setHere({ latitude: coords.latitude, longitude: coords.longitude });
    })().catch((e) => console.warn('Could not get location:', e));
    return () => { current = false; };
  }, []);
  return here;
}
