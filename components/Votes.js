import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { collection, deleteDoc, doc, getCountFromServer, getDoc, query, setDoc, where } from 'firebase/firestore';
import { db } from '../config/firebaseconfig';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../constants/theme';
import { saveProblem } from '../utils/routes';
import { Alert } from '../utils/alert';
import Icon from './Icon';

const CHOICES = [
  { reliable: true, label: 'Reliable', icon: 'thumb-up-outline' },
  { reliable: false, label: 'Not reliable', icon: 'thumb-down-outline' },
];

// Whether people find a public spot's information right, one vote each. `own`: the user's own spot, which
// they can't vote on.
export default function Votes({ id, own }) {
  const { user } = useAuth();
  const [votes, setVotes] = useState(null); // { counts: [reliable, not reliable], mine }, null until read
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const all = collection(db, 'publicSpots', id, 'votes');
  const myVote = doc(all, user.uid);

  const load = async () => {
    const [counts, mine] = await Promise.all([
      Promise.all(CHOICES.map(async ({ reliable }) => (await getCountFromServer(query(all, where('reliable', '==', reliable)))).data().count)),
      own ? null : getDoc(myVote).then((d) => d.data()?.reliable ?? null),
    ]);
    return { counts, mine };
  };

  useEffect(() => {
    let current = true;
    setVotes(null);
    setFailed(false);
    load().then((v) => { if (current) setVotes(v); }, (e) => { console.warn('Could not read the votes:', e); if (current) setFailed(true); });
    return () => { current = false; };
  }, [id]);

  // Tapping the same one again takes the vote back
  const vote = async (reliable) => {
    setSaving(true);
    try {
      await (votes.mine === reliable ? deleteDoc(myVote) : setDoc(myVote, { reliable }));
      setVotes(await load());
    } catch (e) {
      console.error('Error voting:', e);
      Alert.alert('Vote not saved', saveProblem(e));
    }
    setSaving(false);
  };

  if (failed) return <Text style={styles.text}>The votes could not be loaded.</Text>;
  if (!votes) return <Text style={styles.text}>Loading votes…</Text>;
  if (own) return <Text style={styles.text}>Public  ·  {votes.counts[0]} reliable, {votes.counts[1]} not reliable</Text>;
  return (
    <View style={styles.row}>
      {CHOICES.map(({ reliable, label, icon }, i) => {
        const active = votes.mine === reliable;
        const color = active ? COLORS.black : COLORS.white;
        return (
          <TouchableOpacity
            key={label}
            style={[styles.btn, active && styles.active]}
            onPress={() => vote(reliable)}
            disabled={saving}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Icon name={icon} size={18} color={color} />
            <Text style={[styles.label, { color }]}>{label} ({votes.counts[i]})</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, marginTop: 6 },
  btn: { flex: 1, minHeight: 46, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: COLORS.bgInput },
  active: { backgroundColor: COLORS.accent },
  label: { fontSize: 13, fontWeight: '700' },
  text: { color: COLORS.textLight, fontSize: 12 },
});
