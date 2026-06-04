// context/VisitedContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
import { db } from '../config/firebaseconfig';
import { collection, onSnapshot } from 'firebase/firestore';
import { useAuth } from './AuthContext';

const VisitedContext = createContext(null);

export function VisitedProvider({ children }) {
  const { user } = useAuth();
  const [visitedDestinations, setVisitedDestinations] = useState([]);
  const [loadingVisited, setLoadingVisited] = useState(true);

  // ── Real-time listener: sync Firestore → local state ──────────────────
  useEffect(() => {
    if (!user) {
      setVisitedDestinations([]);
      setLoadingVisited(false);
      return;
    }

    setLoadingVisited(true);

    const visitedRef = collection(db, 'users', user.uid, 'visited');
    const unsubscribe = onSnapshot(
      visitedRef,
      (snapshot) => {
        const destinations = snapshot.docs
          .map((d) => ({ ...d.data(), id: d.id }))
          // Sort most recently completed first
          .sort((a, b) => {
            const aTime = a.completedAt?.toMillis?.() ?? 0;
            const bTime = b.completedAt?.toMillis?.() ?? 0;
            return bTime - aTime;
          });
        setVisitedDestinations(destinations);
        setLoadingVisited(false);
      },
      (error) => {
        console.error('VisitedContext: Firestore listener error:', error);
        setLoadingVisited(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  return (
    <VisitedContext.Provider value={{ visitedDestinations, loadingVisited }}>
      {children}
    </VisitedContext.Provider>
  );
}

export function useVisited() {
  const ctx = useContext(VisitedContext);
  if (!ctx) throw new Error('useVisited must be used inside <VisitedProvider>');
  return ctx;
}
