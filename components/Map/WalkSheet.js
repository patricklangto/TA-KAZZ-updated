// components/Map/WalkSheet.js
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Alert } from '../../utils/alert';
import Icon from '../Icon';
import Dropdown from '../Dropdown';
import SpotPhoto from '../SpotPhoto';
import WalkTags from '../WalkTags';
import WalkRatings from '../WalkRatings';
import { useWalks } from '../../context/WalkContext';
import { COLORS, WIDE } from '../../constants/theme';
import { formatKm, saveProblem } from '../../utils/routes';
import { walkLength, walkName } from '../../utils/walks';
import { walkText } from '../../utils/shareText';
import shareText from '../../utils/share';

// A place to walk from: its name, picture and where to walk to. Once that is chosen, it shows the walk,
// which has no id until it is saved. `goals` = [{ place, km }] and `spots` = those passed during the walk.
export default function WalkSheet({ place, walk, goals, spots, onClose, onOpen, onGoal, onStart, onEdit, onDeleted }) {
  const { deleteWalk } = useWalks();
  const wide = useWindowDimensions().width >= WIDE;

  const goalName = ({ place: p, km }) => `${p.name}  ·  ${formatKm(km)}`;

  const confirmDelete = () => Alert.alert('Delete walk', `Delete "${walkName(walk)}"?`, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Delete',
      style: 'destructive',
      onPress: () => deleteWalk(walk.id).then(onDeleted, (e) => {
        console.error('Error deleting walk:', e);
        Alert.alert('Not deleted', saveProblem(e));
      }),
    },
  ]);

  return (
    <View style={[styles.sheet, wide && styles.panel]}>
      <View style={styles.header}>
        <Text style={styles.title}>{walk ? walkName(walk) : place.name}</Text>
        {walk && (
          <>
            <TouchableOpacity style={styles.icon} onPress={() => shareText(walkText(walk, spots))} accessibilityRole="button" accessibilityLabel="Share walk">
              <Icon name="share-variant-outline" color={COLORS.accent} />
            </TouchableOpacity>
          </>
        )}
        {walk?.id && (
          <>
            <TouchableOpacity style={styles.icon} onPress={() => onEdit({ walkId: walk.id })} accessibilityRole="button" accessibilityLabel="Edit walk">
              <Icon name="pencil-outline" color={COLORS.accent} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.icon} onPress={confirmDelete} accessibilityRole="button" accessibilityLabel="Delete walk">
              <Icon name="trash-can-outline" />
            </TouchableOpacity>
          </>
        )}
        <TouchableOpacity style={styles.icon} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close walk">
          <Icon name="close" />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {walk ? (
          <>
            <Text style={styles.text}>About {formatKm(walkLength(walk))}</Text>
            {spots.length > 0 && <Text style={styles.text}>Pass {spots.map((p) => p.name).join(', ')}</Text>}
            <WalkRatings walk={walk} />
            <TouchableOpacity style={[styles.save, { backgroundColor: COLORS.accent }]} onPress={() => onStart(walk)} accessibilityRole="button">
              <Text style={[styles.saveText, { color: COLORS.black }]}>Start this walk</Text>
            </TouchableOpacity>
            {!walk.id && (
              <TouchableOpacity style={styles.save} onPress={() => onEdit({ plan: walk })} accessibilityRole="button">
                <Text style={styles.saveText}>Save without walking</Text>
              </TouchableOpacity>
            )}
          </>
        ) : (
          <>
            {place.photo && <SpotPhoto spot={place.photo} />}
            {goals.length > 0 && (
              <Dropdown
                placeholder="Where do you want to walk to?"
                options={goals.map(goalName)}
                onSelect={(name) => onGoal(goals.find((g) => goalName(g) === name).place.id)}
              />
            )}
            {place.walks.length > 0 && <Text style={styles.text}>Your walks from here</Text>}
            {place.walks.map((w) => (
              <TouchableOpacity key={w.id} style={styles.card} onPress={() => onOpen(w.id)} accessibilityRole="button">
                <Text style={styles.name}>To {w.end.name}</Text>
                <Text style={styles.text}>About {formatKm(walkLength(w))}</Text>
                <WalkTags walk={w} />
              </TouchableOpacity>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0, height: '44%', backgroundColor: COLORS.bgDeep,
    borderTopLeftRadius: 20, borderTopRightRadius: 20, elevation: 12,
  },
  panel: { right: 'auto', top: 0, height: 'auto', width: 380, borderTopLeftRadius: 0 },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 18, paddingTop: 6 },
  title: { flex: 1, color: COLORS.white, fontSize: 18, fontWeight: '700' },
  icon: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: 18, paddingBottom: 20, gap: 10 },
  text: { color: COLORS.textLight, fontSize: 14 },
  card: { backgroundColor: COLORS.bgInput, borderRadius: 12, padding: 12, gap: 4 },
  save: { minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: COLORS.accent },
  saveText: { color: COLORS.accent, fontSize: 14, fontWeight: '700' },
  name: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
});
