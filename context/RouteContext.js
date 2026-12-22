// context/RouteContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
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
    <RouteContext.Provider value={{ routes, routesError, saveRoute, setDrop, deleteRoute, getPhoto }}>
      {children}
    </RouteContext.Provider>
  );
}

export function useRoutes() {
  const ctx = useContext(RouteContext);
  if (!ctx) throw new Error('useRoutes must be used inside <RouteProvider>');
  return ctx;
}
