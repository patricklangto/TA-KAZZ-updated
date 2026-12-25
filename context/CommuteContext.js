// context/CommuteContext.js
import React, { createContext, useContext } from 'react';
import { db } from '../config/firebaseconfig';
import { deleteField, doc, setDoc } from 'firebase/firestore';
import { useAuth } from './AuthContext';
import useSynced from './useSynced';

const CommuteContext = createContext(null);

// The one commute for a trip being made now. Starting another replaces it.
export const QUICK = 'quick';

const newId = () => `c${Date.now()}`;

// The user's saved commutes, plus one quick commute: { id, title, rides: [{ id, routeId, dropId }], createdAt }. A ride points to a
// saved spot and has its own drop-off (null = the spot's real end). A walk is a ride with only
// { id, walk: { name, latitude, longitude } }, where it goes to. They are short lists, so they
// live in the `commutes` map of the user's own document.
export function CommuteProvider({ children }) {
  const { user } = useAuth();
  const { data, synced } = useSynced(
    'commutes', (uid) => doc(db, 'users', uid), (snapshot) => snapshot.data()?.commutes ?? {}, {}
  );
  const quick = data[QUICK] ?? null;
  const commutes = Object.values(data).filter((c) => c.id !== QUICK).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Throws on failure, so the screen can tell the user. Changes made before the server has answered
  // could overwrite newer ones, so they are refused.
  const write = (id, value) => {
    if (!synced) throw new Error('offline');
    return setDoc(doc(db, 'users', user.uid), { commutes: { [id]: value } }, { merge: true });
  };

  const create = async (id, title, ride) => {
    await write(id, { id, title, rides: [{ id: newId(), ...ride }], createdAt: new Date().toISOString() });
    return id;
  };
  const startQuick = (ride) => create(QUICK, 'Quick commute', ride);
  const createCommute = (title, ride) => create(newId(), title, ride);

  const setRides = (id, change) => write(id, { rides: change(data[id].rides) });

  // Goes last, or before the ride at `index`
  const addRide = async (id, ride, index = Infinity) =>
    setRides(id, (rides) => [...rides.slice(0, index), { id: newId(), ...ride }, ...rides.slice(index)]);
  const removeRide = async (id, rideId) => setRides(id, (rides) => rides.filter((r) => r.id !== rideId));
  const setRideDrop = async (id, rideId, dropId) =>
    setRides(id, (rides) => rides.map((r) => (r.id === rideId ? { ...r, dropId } : r)));
  const deleteCommute = async (id) => write(id, deleteField());

  return (
    <CommuteContext.Provider value={{
      quick, commutes, startQuick, createCommute, addRide, removeRide, setRideDrop, deleteCommute,
    }}>
      {children}
    </CommuteContext.Provider>
  );
}

export function useCommutes() {
  const ctx = useContext(CommuteContext);
  if (!ctx) throw new Error('useCommutes must be used inside <CommuteProvider>');
  return ctx;
}
