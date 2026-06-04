// context/SaveContext.js
import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { db } from '../config/firebaseconfig';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { useAuth } from './AuthContext';

const SaveContext = createContext(null);

export function SaveProvider({ children }) {
  const { user } = useAuth();
  const [savedDestinations, setSavedDestinations] = useState([]);
  const [loadingSaved, setLoadingSaved] = useState(true);

  // ── Real-time listener: sync Firestore → local state ──────────────────
  useEffect(() => {
    if (!user) {
      // Not logged in — clear state and stop loading
      setSavedDestinations([]);
      setLoadingSaved(false);
      return;
    }

    setLoadingSaved(true);

    const savedRef = collection(db, 'users', user.uid, 'saved');
    const unsubscribe = onSnapshot(
      savedRef,
      (snapshot) => {
        const destinations = snapshot.docs.map((d) => ({
          ...d.data(),
          id: d.id,
        }));
        setSavedDestinations(destinations);
        setLoadingSaved(false);
      },
      (error) => {
        console.error('SaveContext: Firestore listener error:', error);
        setLoadingSaved(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // ── Helpers ────────────────────────────────────────────────────────────
  const isSaved = useCallback(
    (id) => savedDestinations.some((d) => d.id === id),
    [savedDestinations]
  );

  // ── Toggle save/unsave ─────────────────────────────────────────────────
  const toggleSave = useCallback(async (location) => {
    if (!user) return;

    const docRef = doc(db, 'users', user.uid, 'saved', location.id);
    const alreadySaved = savedDestinations.some((d) => d.id === location.id);

    if (alreadySaved) {
      // Remove
      await deleteDoc(docRef).catch((e) =>
        console.error('SaveContext: error removing saved destination:', e)
      );
    } else {
      // Add
      const payload = {
        id:         location.id,
        name:       location.name,
        location:   location.locationLabel || '',
        masl:       location.elevation     || '',
        difficulty: location.difficulty    || '',
        type:       location.type          || '',
        imageUrl:   location.imageUrl      || null,
        raw:        location,
        savedAt:    serverTimestamp(),
      };
      await setDoc(docRef, payload).catch((e) =>
        console.error('SaveContext: error saving destination:', e)
      );
    }
  }, [user, savedDestinations]);

  // ── Remove by ID ───────────────────────────────────────────────────────
  const removeSaved = useCallback(async (id) => {
    if (!user) return;

    const docRef = doc(db, 'users', user.uid, 'saved', id);
    await deleteDoc(docRef).catch((e) =>
      console.error('SaveContext: error removing saved destination:', e)
    );
  }, [user]);

  return (
    <SaveContext.Provider
      value={{ savedDestinations, loadingSaved, isSaved, toggleSave, removeSaved }}
    >
      {children}
    </SaveContext.Provider>
  );
}

export function useSave() {
  const ctx = useContext(SaveContext);
  if (!ctx) throw new Error('useSave must be used inside <SaveProvider>');
  return ctx;
}