// context/WalkContext.js
import React, { createContext, useContext } from 'react';
import { db } from '../config/firebaseconfig';
import { deleteField, doc, setDoc } from 'firebase/firestore';
import { useAuth } from './AuthContext';
import useSynced from './useSynced';
import { WALK_TAGS } from '../constants/walkTags';

const WalkContext = createContext(null);

// The user's walking routes, in the `walks` map of their own document like the commutes.
// See utils/walks.js for their shape.
export function WalkProvider({ children }) {
  const { user } = useAuth();
  const { data, synced, error } = useSynced('walks', (uid) => doc(db, 'users', uid), (snapshot) => snapshot.data()?.walks ?? {}, {});
  const walks = Object.values(data).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Throws on failure, so the screen can tell the user.
  const write = async (id, value) => {
    if (!synced) throw new Error('offline');
    await setDoc(doc(db, 'users', user.uid), { walks: { [id]: value } }, { merge: true });
  };

  const saveWalk = ({ id = `w${Date.now()}`, start, end, passing, tags, createdAt }) => write(id, {
    id, start, end, passing,
    // A merge keeps what is left out, so a tag that was cleared is written as null
    tags: Object.fromEntries(WALK_TAGS.map(({ key }) => [key, tags[key] ?? null])),
    createdAt: createdAt ?? new Date().toISOString(),
  });
  const deleteWalk = (id) => write(id, deleteField());

  return <WalkContext.Provider value={{ walks, walksError: error, saveWalk, deleteWalk }}>{children}</WalkContext.Provider>;
}

export function useWalks() {
  const ctx = useContext(WalkContext);
  if (!ctx) throw new Error('useWalks must be used inside <WalkProvider>');
  return ctx;
}
