import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useWalks } from '../context/WalkContext';
import { COLORS } from '../constants/theme';
import { tagsAlong } from '../utils/walks';
import { usePublicReviews } from '../utils/usePublic';
import WalkTags, { TagRow } from './WalkTags';

const MAX_NOTES = 5;

// "Dark", or "Dark on 40% of the way" when it is only known for that part
const partly = ({ label, share }) => (share >= 0.9 ? label : `${label} on ${Math.round(share * 10) * 10}% of the way`);

// What to know before a walk: the user's own tags, what they said about other walks on the same road,
// and what most other users say.
export default function WalkRatings({ walk }) {
  const { walks } = useWalks();
  const { reviews, status } = usePublicReviews(walk);

  const own = useMemo(() => tagsAlong(walk, walks.filter((w) => w.id !== walk.id).map((w) => ({ ...w, by: 'me' })))
    .filter((t) => !walk.tags[t.key]) // this walk's own tag comes first
    .flatMap((t) => t.options.map((o) => ({ ...o, label: partly(o) }))), [walk, walks]);
  const others = useMemo(() => tagsAlong(walk, reviews)
    .flatMap((t) => t.options.map((o) => ({ ...o, label: `${partly(o)} (${o.agree} of ${t.people})` }))), [walk, reviews]);
  const notes = useMemo(() => reviews.filter((r) => r.note && tagsAlong(walk, [{ ...r, tags: { light: 'dark' } }]).length)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, MAX_NOTES), [walk, reviews]);

  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.heading}>Your tags</Text>
      <WalkTags walk={walk} />
      {walk.id && !!walk.note && <Text style={styles.text}>{walk.note}</Text>}
      {own.length > 0 && (
        <>
          <Text style={styles.heading}>From your other walks on this road</Text>
          <TagRow tags={own} />
        </>
      )}
      <Text style={styles.heading}>What other users say</Text>
      {status === 'loading' && <Text style={styles.text}>Loading…</Text>}
      {status === 'error' && <Text style={styles.text}>Their reviews could not be loaded.</Text>}
      {status === 'ready' && !others.length && !notes.length && <Text style={styles.text}>No shared reviews of this road yet.</Text>}
      {others.length > 0 && <TagRow tags={others} />}
      {notes.map((r) => <Text key={r.id} style={styles.text}>“{r.note}”</Text>)}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { color: COLORS.white, fontSize: 14, fontWeight: '700', marginTop: 6 },
  text: { color: COLORS.textLight, fontSize: 13 },
});
