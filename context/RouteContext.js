// context/RouteContext.js
import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../config/firebaseconfig';
import { collection, doc, getDoc, writeBatch } from 'firebase/firestore';
import { useAuth } from './AuthContext';
import useSynced from './useSynced';
import { buildNetwork } from '../utils/routes';
import { publicId, publicSpot } from '../utils/sharing';

const RouteContext = createContext(null);

// The user's own commute routes, private to them: users/{uid}/routes. A spot they make public also has a
// copy without its photo in `publicSpots`.
// Photos sit in users/{uid}/routePhotos so the route list stays light. They are small JPEGs kept
// in Firestore because Firebase Storage needs the paid plan.
export function RouteProvider({ children }) {
  const { user } = useAuth();
  const [drafts, setDrafts] = useState([]);

  // dropId: only a commute's ride has its own drop-off. Spots saved by an earlier version may hold one.
  const { data: routes, error: routesError } = useSynced(
    'routes',
    (uid) => collection(db, 'users', uid, 'routes'),
    (snapshot) => snapshot.docs.map((d) => ({ ...d.data(), id: d.id, dropId: null })),
    []
  );

  const places = useMemo(() => buildNetwork(routes), [routes]);

  // Drafts of unfinished spots stay on this phone or browser, one entry each, so they work offline
  // and need no database rules: { id, route, fares, newLabel, renamed, photo, savedAt }.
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
  const publicRef = (id) => doc(db, 'publicSpots', publicId(user.uid, id));
  const isPublic = (id) => !!routes.find((r) => r.id === id)?.public;

  // These throw on failure, so the screen can tell the user.
  // `oldLabel`: the label was renamed, so its other spots follow. Commutes refer to spots by id and
  // aren't affected.
  const saveRoute = async ({ id, ...route }, newPhoto, oldLabel) => {
    const batch = writeBatch(db);
    const now = new Date().toISOString();
    const routeId = id ?? doc(collection(db, 'users', user.uid, 'routes')).id;
    const saved = {
      ...route,
      public: !!route.public,
      dropId: null,
      photoAt: newPhoto ? now : route.photoAt ?? null,
      createdAt: route.createdAt ?? now,
      updatedAt: now,
    };
    batch.set(routeRef(routeId), saved);
    if (saved.public) batch.set(publicRef(routeId), publicSpot(saved, user.uid));
    else if (isPublic(routeId)) batch.delete(publicRef(routeId));
    if (newPhoto) batch.set(photoRef(routeId), { data: newPhoto });
    if (oldLabel) {
      routes.filter((r) => r.label === oldLabel && r.id !== id)
        .forEach((r) => {
          batch.update(routeRef(r.id), { label: route.label, updatedAt: now });
          if (r.public) batch.update(publicRef(r.id), { label: route.label, updatedAt: now });
        });
    }
    await batch.commit();
  };

  const deleteRoute = async (id) => {
    const batch = writeBatch(db);
    batch.delete(routeRef(id));
    batch.delete(photoRef(id));
    if (isPublic(id)) batch.delete(publicRef(id));
    await batch.commit();
  };

  const getPhoto = async (id) => (await getDoc(photoRef(id))).data()?.data ?? null;

  return (
    <RouteContext.Provider value={{
      routes, places, routesError, saveRoute, deleteRoute, getPhoto, drafts, saveDraft, deleteDraft,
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
