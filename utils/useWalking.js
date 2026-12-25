import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';
import { followStep } from './routes';

const STEADY_MS = 3000; // a single wrong position is replaced by a better one before this

// The walk the user is on: { trip: { walk, arrived } or null, start, arrive, stop }. It arrives by itself
// near the end. Kept on the device, so it survives a restart.
export default function useWalking(here) {
  const { user } = useAuth();
  const [trip, setTrip] = useState(null); // `armed`: the user was seen away from the end
  const key = `walking:${user?.uid}`;

  useEffect(() => {
    setTrip(null);
    if (!user) return;
    let current = true;
    AsyncStorage.getItem(key)
      .then((text) => { if (current && text) setTrip((t) => t ?? JSON.parse(text)); })
      .catch((e) => console.warn('Could not read the current walk:', e));
    return () => { current = false; };
  }, [key]);

  const change = (next) => {
    setTrip(next);
    (next ? AsyncStorage.setItem(key, JSON.stringify(next)) : AsyncStorage.removeItem(key))
      .catch((e) => console.warn('Could not keep the current walk:', e));
  };

  const step = { n: 0, armed: !!trip?.armed };
  const next = trip && !trip.arrived ? followStep(step, [{ ...trip.walk, walk: true, dropId: null }], here) : step;
  const moved = next.n !== step.n || next.armed !== step.armed;
  useEffect(() => {
    if (!moved) return;
    const timer = setTimeout(() => change({ ...trip, armed: next.armed, arrived: next.n > 0 }), STEADY_MS);
    return () => clearTimeout(timer);
  }, [moved, next.n, next.armed, trip]);

  return {
    trip,
    start: (walk) => change({ walk }),
    arrive: () => change({ ...trip, arrived: true }),
    stop: () => change(null),
  };
}
