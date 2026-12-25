// components/Map/WalkSheet.js
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Alert } from '../../utils/alert';
import Icon from '../Icon';
import WalkTags from '../WalkTags';
import { useWalks } from '../../context/WalkContext';
import { COLORS, WIDE } from '../../constants/theme';
import { formatKm, saveProblem } from '../../utils/routes';
import { walkLength, walkName } from '../../utils/walks';
import { walkText } from '../../utils/shareText';
import shareText from '../../utils/share';

// A place to walk from. With one walk, or once one is chosen, it shows that walk.
export default function WalkSheet({ place, walk, onClose, onOpen, onEdit, onDeleted }) {
  const { deleteWalk } = useWalks();
  const wide = useWindowDimensions().width >= WIDE;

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
            <TouchableOpacity style={styles.icon} onPress={() => shareText(walkText(walk))} accessibilityRole="button" accessibilityLabel="Share walk">
              <Icon name="share-variant-outline" color={COLORS.accent} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.icon} onPress={() => onEdit(walk.id)} accessibilityRole="button" accessibilityLabel="Edit walk">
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
            <WalkTags walk={walk} />
            {walk.passing.some((p) => p.name) && (
              <Text style={styles.text}>Pass {walk.passing.map((p) => p.name).filter(Boolean).join(', ')}</Text>
            )}
          </>
        ) : (
          <>
            <Text style={styles.text}>Where you can walk from here</Text>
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
  name: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
});
