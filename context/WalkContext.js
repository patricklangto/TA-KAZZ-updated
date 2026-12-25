// context/WalkContext.js
import React, { createContext, useContext } from 'react';
import { db } from '../config/firebaseconfig';
import { deleteField, doc, writeBatch } from 'firebase/firestore';
import { useAuth } from './AuthContext';
import useSynced from './useSynced';
import { WALK_TAGS } from '../constants/walkTags';
import { publicId, publicReview } from '../utils/sharing';

const WalkContext = createContext(null);

// The user's walking routes, in the `walks` map of their own document like the commutes.
// See utils/walks.js for their shape. A walk the user shares also has a copy in `walkReviews`.
export function WalkProvider({ children }) {
  const { user } = useAuth();
  const { data, synced, error } = useSynced('walks', (uid) => doc(db, 'users', uid), (snapshot) => snapshot.data()?.walks ?? {}, {});
  const walks = Object.values(data)
    .map((w) => ({ ...w, updatedAt: w.updatedAt ?? w.createdAt })) // saved by an earlier version
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Throws on failure, so the screen can tell the user. `shared` = its copy for others, or null.
  const write = async (id, value, shared) => {
    if (!synced) throw new Error('offline');
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', user.uid), { walks: { [id]: value } }, { merge: true });
    const copy = doc(db, 'walkReviews', publicId(user.uid, id));
    if (shared) batch.set(copy, shared);
    else if (data[id]?.public) batch.delete(copy);
    await batch.commit();
  };

  const saveWalk = ({ id = `w${Date.now()}`, start, end, passing, tags, note, public: isPublic, createdAt }) => {
    const now = new Date().toISOString();
    const walk = {
      id, start, end, passing,
      // A merge keeps what is left out, so a tag that was cleared is written as null
      tags: Object.fromEntries(WALK_TAGS.map(({ key }) => [key, tags[key] ?? null])),
      note: note?.trim() ?? '',
      public: !!isPublic,
      createdAt: createdAt ?? now,
      updatedAt: now,
    };
    return write(id, walk, isPublic ? publicReview(walk, user.uid) : null);
  };
  const deleteWalk = (id) => write(id, deleteField(), null);

  return <WalkContext.Provider value={{ walks, walksError: error, saveWalk, deleteWalk }}>{children}</WalkContext.Provider>;
}

export function useWalks() {
  const ctx = useContext(WalkContext);
  if (!ctx) throw new Error('useWalks must be used inside <WalkProvider>');
  return ctx;
}
