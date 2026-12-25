import { useEffect, useState } from 'react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from '../config/firebaseconfig';
import { useAuth } from '../context/AuthContext';
import { cellsAround, soundReviews, walkCells } from './sharing';

// ponytail: at most this many are read, in no particular order. Needs a ranking once an area has more.
const MOST = 200;

// Reads other users' shared documents once. `cells`: which part of the map, null for nothing.
// Returns { items, status }, with status null, 'loading', 'ready' or 'error'.
function useShared(name, field, operator, cells) {
  const { user } = useAuth();
  const [state, setState] = useState({ items: [], status: null });
  const key = cells?.join(' ');

  useEffect(() => {
    if (!key || !user) { setState({ items: [], status: null }); return; }
    let current = true;
    setState({ items: [], status: 'loading' });
    getDocs(query(collection(db, name), where(field, operator, cells), limit(MOST)))
      .then((snapshot) => {
        const items = snapshot.docs.map((d) => ({ ...d.data(), id: d.id })).filter((d) => d.by !== user.uid);
        if (current) setState({ items, status: 'ready' });
      })
      .catch((e) => {
        console.warn(`Could not read ${name}:`, e);
        if (current) setState({ items: [], status: 'error' });
      });
    return () => { current = false; };
  }, [key, user]);

  return state;
}

// Reviews of walks on the same roads as `walk`
export function usePublicReviews(walk) {
  const { items, status } = useShared('walkReviews', 'cells', 'array-contains-any', walk && walkCells(walk));
  return { reviews: soundReviews(items), status };
}

// Public spots within about 5 km of a point, null for none
export function usePublicSpots(near) {
  const { items, status } = useShared('publicSpots', 'cell', 'in', near && cellsAround(near));
  return { spots: items, status };
}
