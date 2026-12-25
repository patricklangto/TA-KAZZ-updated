// context/RouteContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../config/firebaseconfig';
import { collection, doc, getDoc, onSnapshot, updateDoc, writeBatch } from 'firebase/firestore';
import { useAuth } from './AuthContext';

const RouteContext = createContext(null);

// The user's own commute routes, private to them: users/{uid}/routes.
// Photos sit in users/{uid}/routePhotos so the route list stays light. They are small JPEGs kept
// in Firestore because Firebase Storage needs the paid plan.
export function RouteProvider({ children }) {
  const { user } = useAuth();
  const [routes, setRoutes] = useState([]);
  const [routesError, setRoutesError] = useState(false);
  const [drafts, setDrafts] = useState([]);

  useEffect(() => {
    setRoutes([]);
    setRoutesError(false);
    if (!user) return;
    return onSnapshot(
      collection(db, 'users', user.uid, 'routes'),
      (snapshot) => setRoutes(snapshot.docs.map((d) => ({ ...d.data(), id: d.id }))),
      (error) => {
        console.error('RouteContext: Firestore listener error:', error);
        setRoutesError(true);
      }
    );
  }, [user]);

  // Drafts of unfinished spots stay on this phone or browser, one entry each, so they work offline
  // and need no database rules: { id, route, fares, newLabel, photo, savedAt }.
  const draftPrefix = `spotDraft:${user?.uid}:`;
  const byNewest = (list) => [...list].sort((a, b) => b.savedAt.localeCompare(a.savedAt));

  useEffect(() => {
    setDrafts([]);
    if (!user) return;
    let current = true;
    (async () => {
      const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(draftPrefix));
      const entries = await AsyncStorage.multiGet(keys);
      if (current) setDrafts(byNewest(entries.map(([, value]) => JSON.parse(value))));
    })().catch((e) => console.error('RouteContext: error loading drafts:', e));
    return () => { current = false; };
  }, [user]);

  // Throws when the device has no room left
  const saveDraft = async (content) => {
    const draft = { ...content, id: content.id ?? `d${Date.now()}`, savedAt: new Date().toISOString() };
    await AsyncStorage.setItem(draftPrefix + draft.id, JSON.stringify(draft));
    setDrafts((list) => byNewest([draft, ...list.filter((d) => d.id !== draft.id)]));
  };

  const deleteDraft = async (id) => {
    await AsyncStorage.removeItem(draftPrefix + id);
    setDrafts((list) => list.filter((d) => d.id !== id));
  };

  const routeRef = (id) => doc(db, 'users', user.uid, 'routes', id);
  const photoRef = (id) => doc(db, 'users', user.uid, 'routePhotos', id);

  // These throw on failure, so the screen can tell the user.
  const saveRoute = async ({ id, ...route }, newPhoto) => {
    const batch = writeBatch(db);
    const now = new Date().toISOString();
    const routeId = id ?? doc(collection(db, 'users', user.uid, 'routes')).id;
    batch.set(routeRef(routeId), {
      ...route,
      photoAt: newPhoto ? now : route.photoAt ?? null,
      createdAt: route.createdAt ?? now,
      updatedAt: now,
    });
    if (newPhoto) batch.set(photoRef(routeId), { data: newPhoto });
    await batch.commit();
  };

  const setDrop = (id, dropId) => updateDoc(routeRef(id), { dropId });

  const deleteRoute = async (id) => {
    const batch = writeBatch(db);
    batch.delete(routeRef(id));
    batch.delete(photoRef(id));
    await batch.commit();
  };

  const getPhoto = async (id) => (await getDoc(photoRef(id))).data()?.data ?? null;

  return (
    <RouteContext.Provider value={{
      routes, routesError, saveRoute, setDrop, deleteRoute, getPhoto, drafts, saveDraft, deleteDraft,
    }}>
      {children}
    </RouteContext.Provider>
  );
}

export function useRoutes() {
  const ctx = useContext(RouteContext);
  if (!ctx) throw new Error('useRoutes must be used inside <RouteProvider>');
  return ctx;
}
