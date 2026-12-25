import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { followStep } from './routes';

const KEY = 'quickFollow';
const STEADY_MS = 3000; // a single wrong position is replaced by a better one before this

// Which step of the quick commute the user is at. `trip` tells one quick commute from another and
// `rides` = [{ id, route }]. Kept on the device, so it survives another tab or a restart.
// Returns { n, go, small, setSmall }.
export default function useFollow(trip, rides, here) {
  const [saved, setSaved] = useState(null); // { trip, small, id, off, armed }, null until read

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((text) => setSaved(JSON.parse(text) ?? {}))
      .catch((e) => { console.warn('Could not read the current ride:', e); setSaved({}); });
  }, []);
  useEffect(() => {
    if (saved?.trip) AsyncStorage.setItem(KEY, JSON.stringify(saved)).catch((e) => console.warn('Could not keep the current ride:', e));
  }, [saved]);

  const change = (patch) => setSaved((s) => ({ ...(s?.trip === trip ? s : {}), ...patch, trip }));
  const go = (n, armed = false) => change({ id: rides[n >> 1].id, off: n % 2 === 1, armed });

  // The ride is kept by id, so removing another one doesn't change it.
  const mine = saved?.trip === trip ? saved : {};
  const at = rides.findIndex((r) => r.id === mine.id);
  const step = at < 0 ? { n: 0, armed: false } : { n: at * 2 + (mine.off ? 1 : 0), armed: !!mine.armed };

  const next = followStep(step, rides.map((r) => r.route), here);
  const moved = !!saved && (next.n !== step.n || next.armed !== step.armed);
  useEffect(() => {
    if (!moved) return;
    const timer = setTimeout(() => go(next.n, next.armed), STEADY_MS);
    return () => clearTimeout(timer);
  }, [moved, step.n, next.n, next.armed, rides[next.n >> 1]?.id]);

  return { n: step.n, go, small: !!mine.small, setSmall: (small) => change({ small }) };
}
