// context/PlannerContext.js
import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { db } from '../config/firebaseconfig';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { useAuth } from './AuthContext';

const PlannerContext = createContext(null);

export function PlannerProvider({ children }) {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [loadingTrips, setLoadingTrips] = useState(true);

  // ── Real-time listener: sync Firestore → local state ──────────────────
  useEffect(() => {
    if (!user) {
      setTrips([]);
      setLoadingTrips(false);
      return;
    }

    setLoadingTrips(true);

    const tripsRef = collection(db, 'users', user.uid, 'trips');
    const unsubscribe = onSnapshot(
      tripsRef,
      (snapshot) => {
        const loaded = snapshot.docs
          .map((d) => ({ ...d.data(), id: d.id }))
          // Sort newest first (createdAt desc)
          .sort((a, b) => {
            const aTime = a.createdAt ?? '';
            const bTime = b.createdAt ?? '';
            return bTime.localeCompare(aTime);
          });
        setTrips(loaded);
        setLoadingTrips(false);
      },
      (error) => {
        console.error('PlannerContext: Firestore listener error:', error);
        setLoadingTrips(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // ── Helper: write full trip doc to Firestore ───────────────────────────
  const _saveTrip = useCallback(async (trip) => {
    if (!user) return;
    const docRef = doc(db, 'users', user.uid, 'trips', trip.id);
    await setDoc(docRef, trip, { merge: true }).catch((e) =>
      console.error('PlannerContext: error saving trip:', e)
    );
  }, [user]);

  // ── Helper: patch specific fields on a trip doc ────────────────────────
  const _patchTrip = useCallback(async (tripId, changes) => {
    if (!user) return;
    const docRef = doc(db, 'users', user.uid, 'trips', tripId);
    await updateDoc(docRef, changes).catch((e) =>
      console.error('PlannerContext: error patching trip:', e)
    );
  }, [user]);

  // ── CREATE ─────────────────────────────────────────────────────────────
  const createTrip = useCallback(async (location) => {
    if (!user) return null;

    const newTrip = {
      id:            Date.now().toString(),
      destination:   location.name,
      locationLabel: location.locationLabel || '',
      difficulty:    location.difficulty    || '',
      elevation:     location.elevation     || '',
      distance:      location.distance      || '',
      type:          location.type          || '',
      imageUrl:      location.imageUrl      || null,
      raw:           location,
      date:          null,
      duration:      '',
      checklist:     (location.tips || []).map((tip, i) => ({
        id:      i + 1,
        text:    tip,
        checked: false,
      })),
      timeline:  [],
      notes:     '',
      status:    'upcoming',
      createdAt: new Date().toISOString(),
    };

    await _saveTrip(newTrip);
    return newTrip.id;
  }, [user, _saveTrip]);

  // ── UPDATE — merge arbitrary changes into a trip ───────────────────────
  const updateTrip = useCallback(async (id, changes) => {
    // Optimistic local update
    setTrips((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...changes } : t))
    );
    await _patchTrip(id, changes);
  }, [_patchTrip]);

  // ── CHECKLIST ──────────────────────────────────────────────────────────
  const toggleChecklistItem = useCallback(async (tripId, itemId) => {
    setTrips((prev) => {
      const updated = prev.map((t) => {
        if (t.id !== tripId) return t;
        return {
          ...t,
          checklist: t.checklist.map((c) =>
            c.id === itemId ? { ...c, checked: !c.checked } : c
          ),
        };
      });
      const trip = updated.find((t) => t.id === tripId);
      if (trip) _patchTrip(tripId, { checklist: trip.checklist });
      return updated;
    });
  }, [_patchTrip]);

  const addChecklistItem = useCallback(async (tripId, text) => {
    setTrips((prev) => {
      const updated = prev.map((t) => {
        if (t.id !== tripId) return t;
        return {
          ...t,
          checklist: [...t.checklist, { id: Date.now(), text, checked: false }],
        };
      });
      const trip = updated.find((t) => t.id === tripId);
      if (trip) _patchTrip(tripId, { checklist: trip.checklist });
      return updated;
    });
  }, [_patchTrip]);

  const removeChecklistItem = useCallback(async (tripId, itemId) => {
    setTrips((prev) => {
      const updated = prev.map((t) => {
        if (t.id !== tripId) return t;
        return {
          ...t,
          checklist: t.checklist.filter((c) => c.id !== itemId),
        };
      });
      const trip = updated.find((t) => t.id === tripId);
      if (trip) _patchTrip(tripId, { checklist: trip.checklist });
      return updated;
    });
  }, [_patchTrip]);

  // ── TIMELINE ───────────────────────────────────────────────────────────
  const addTimelineItem = useCallback(async (tripId, time, event) => {
    setTrips((prev) => {
      const updated = prev.map((t) => {
        if (t.id !== tripId) return t;
        const newTimeline = [
          ...t.timeline,
          { id: Date.now(), time, event },
        ].sort((a, b) => a.time.localeCompare(b.time));
        return { ...t, timeline: newTimeline };
      });
      const trip = updated.find((t) => t.id === tripId);
      if (trip) _patchTrip(tripId, { timeline: trip.timeline });
      return updated;
    });
  }, [_patchTrip]);

  const removeTimelineItem = useCallback(async (tripId, itemId) => {
    setTrips((prev) => {
      const updated = prev.map((t) => {
        if (t.id !== tripId) return t;
        return {
          ...t,
          timeline: t.timeline.filter((i) => i.id !== itemId),
        };
      });
      const trip = updated.find((t) => t.id === tripId);
      if (trip) _patchTrip(tripId, { timeline: trip.timeline });
      return updated;
    });
  }, [_patchTrip]);

  // ── STATUS ─────────────────────────────────────────────────────────────
  const markCompleted = useCallback(async (tripId) => {
    if (!user) return;

    // 1. Find the trip before updating state
    const trip = trips.find((t) => t.id === tripId);

    // 2. Optimistic local update
    setTrips((prev) =>
      prev.map((t) => (t.id === tripId ? { ...t, status: 'completed' } : t))
    );

    // 3. Update trip status in Firestore
    await _patchTrip(tripId, { status: 'completed' });

    // 4. Write to visited subcollection
    if (trip) {
      const visitedRef = doc(db, 'users', user.uid, 'visited', tripId);
      await setDoc(visitedRef, {
        id:            tripId,
        name:          trip.destination,
        locationLabel: trip.locationLabel || '',
        difficulty:    trip.difficulty    || '',
        elevation:     trip.elevation     || '',
        distance:      trip.distance      || '',
        type:          trip.type          || '',
        imageUrl:      trip.imageUrl      || null,
        raw:           trip.raw           || null,
        completedAt:   serverTimestamp(),
      }).catch((e) =>
        console.error('PlannerContext: error writing visited destination:', e)
      );
    }
  }, [user, trips, _patchTrip]);

  // ── DELETE ─────────────────────────────────────────────────────────────
  const deleteTrip = useCallback(async (tripId) => {
    if (!user) return;
    setTrips((prev) => prev.filter((t) => t.id !== tripId));
    const docRef = doc(db, 'users', user.uid, 'trips', tripId);
    await deleteDoc(docRef).catch((e) =>
      console.error('PlannerContext: error deleting trip:', e)
    );
  }, [user]);

  const upcomingTrips  = trips.filter((t) => t.status === 'upcoming');
  const completedTrips = trips.filter((t) => t.status === 'completed');

  return (
    <PlannerContext.Provider
      value={{
        trips,
        upcomingTrips,
        completedTrips,
        loadingTrips,
        createTrip,
        updateTrip,
        toggleChecklistItem,
        addChecklistItem,
        removeChecklistItem,
        addTimelineItem,
        removeTimelineItem,
        markCompleted,
        deleteTrip,
      }}
    >
      {children}
    </PlannerContext.Provider>
  );
}

export function usePlanner() {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error('usePlanner must be used inside <PlannerProvider>');
  return ctx;
}