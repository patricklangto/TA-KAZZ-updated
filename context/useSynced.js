// context/useSynced.js
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onSnapshot } from 'firebase/firestore';
import { useAuth } from './AuthContext';

const PREFIX = 'offlineCopy:';

// Follows Firestore data and keeps a copy on the device, so it can still be read without internet.
// `synced` is false until the server has answered: until then `data` is the copy.
export default function useSynced(name, makeRef, read, empty) {
  const { user, loading } = useAuth();
  const [state, setState] = useState({ data: empty, synced: false, error: false });

  useEffect(() => {
    setState({ data: empty, synced: false, error: false });
    if (!user) {
      // Signed out: don't leave this person's places on a shared device
      if (!loading) {
        AsyncStorage.getAllKeys()
          .then((keys) => AsyncStorage.multiRemove(keys.filter((k) => k.startsWith(PREFIX) && k.endsWith(`:${name}`))))
          .catch((e) => console.error(`Error clearing ${name}:`, e));
      }
      return;
    }

    const key = `${PREFIX}${user.uid}:${name}`;
    let current = true;
    let synced = false;
    AsyncStorage.getItem(key)
      .then((copy) => { if (copy && current && !synced) setState((s) => ({ ...s, data: JSON.parse(copy) })); })
      .catch((e) => console.error(`Error reading saved ${name}:`, e));

    const unsubscribe = onSnapshot(
      makeRef(user.uid),
      { includeMetadataChanges: true },
      (snapshot) => {
        // Without internet Firestore first reports nothing at all, which must not replace the copy
        if (!synced && snapshot.metadata.fromCache) return;
        synced = true;
        const data = read(snapshot);
        setState({ data, synced: true, error: false });
        AsyncStorage.setItem(key, JSON.stringify(data)).catch((e) => console.error(`Error keeping ${name}:`, e));
      },
      (error) => {
        console.error(`Firestore listener error (${name}):`, error);
        setState((s) => ({ ...s, error: true }));
      }
    );
    return () => { current = false; unsubscribe(); };
  }, [user, loading]);

  return state;
}
