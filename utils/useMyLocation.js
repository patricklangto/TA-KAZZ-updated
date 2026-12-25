import { useEffect, useState } from 'react';
import watchLocation from './watchLocation';

// The user's live position: { here, status, retry }. `here` is null until it is found.
// status: 'finding', 'found' or 'off' (not allowed or not available).
export default function useMyLocation() {
  const [here, setHere] = useState(null);
  const [status, setStatus] = useState('finding');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setStatus('finding');
    return watchLocation(
      (position) => { setHere(position); setStatus('found'); },
      () => { setHere(null); setStatus('off'); }
    );
  }, [attempt]);

  return { here, status, retry: () => setAttempt((n) => n + 1) };
}
