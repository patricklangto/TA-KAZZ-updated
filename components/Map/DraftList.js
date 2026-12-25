// components/Map/DraftList.js
import React from 'react';
import { FlatList, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Alert } from '../../utils/alert';
import { COLORS } from '../../constants/theme';
import { useRoutes } from '../../context/RouteContext';

const titleOf = (draft) => draft.route.title.trim() || 'Untitled spot';

const savedOn = (draft) => new Date(draft.savedAt)
  .toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export default function DraftList({ visible, onClose, onOpen }) {
  const { drafts, deleteDraft } = useRoutes();

  const confirmDelete = (draft) => Alert.alert('Delete draft', `Delete the draft "${titleOf(draft)}"?`, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Delete',
      style: 'destructive',
      onPress: () => deleteDraft(draft.id).catch((e) => {
        console.error('Error deleting draft:', e);
        Alert.alert('Not deleted', 'Please try again.');
      }),
    },
  ]);

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.heading}>Drafts</Text>
            <TouchableOpacity style={styles.icon} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close drafts">
              <Text style={styles.iconText}>✕</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.hint}>Kept on this device only, until you save the spot.</Text>
          <FlatList
            data={drafts}
            keyExtractor={(d) => d.id}
            ListEmptyComponent={<Text style={styles.hint}>No drafts left.</Text>}
            renderItem={({ item }) => (
              <View style={styles.row}>
                <TouchableOpacity style={styles.draft} onPress={() => onOpen(item.id)} accessibilityRole="button">
                  <Text style={styles.title} numberOfLines={1}>{titleOf(item)}</Text>
                  <Text style={styles.hint}>Saved {savedOn(item)}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.icon}
                  onPress={() => confirmDelete(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete draft ${titleOf(item)}`}
                >
                  <Text style={styles.iconText}>🗑️</Text>
                </TouchableOpacity>
              </View>
            )}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 },
  card: {
    width: '100%', maxWidth: 420, maxHeight: '70%', alignSelf: 'center',
    backgroundColor: COLORS.bgDeep, borderRadius: 16, padding: 16,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  heading: { flex: 1, color: COLORS.white, fontSize: 17, fontWeight: '700' },
  hint: { color: COLORS.textMuted, fontSize: 12 },
  draft: { flex: 1, minHeight: 56, justifyContent: 'center' },
  title: { color: COLORS.white, fontSize: 15, fontWeight: '600' },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  iconText: { color: COLORS.textLight, fontSize: 16 },
});
