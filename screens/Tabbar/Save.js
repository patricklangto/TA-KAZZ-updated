// screens/Save.js
import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, StatusBar, } from 'react-native';
import { Alert } from '../../utils/alert';
import { CONTENT } from '../../constants/theme';
import { useSave } from '../../context/SaveContext';
import { usePlanner } from '../../context/PlannerContext';
import { SafeAreaView } from 'react-native-safe-area-context';
// ── Colour tokens ────────────────────────────────────────────────────────────
const DARK    = '#0a1f14';
const DARK2   = '#1a4530';
const GREEN   = '#4CAF82';
const GREENLT = '#a0c4b0';
const ACCENT  = '#f0a500';
const WHITE   = '#ffffff';
const DARKEST = '#0A2416';

// Map location type → emoji
const TYPE_EMOJI = {
  mountain: '🏔️',
  falls:    '💧',
  campsite: '⛺',
  farm:     '🌾',
  default:  '📍',
};

export default function SaveTab({ navigation }) {
  const { savedDestinations, removeSaved } = useSave();
  const { createTrip } = usePlanner();

  const handleRemove = (id, name) => {
    Alert.alert(
      'Remove Destination',
      `Remove ${name} from your bucket list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => removeSaved(id) },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={DARKEST} />

      {/* ── TOP BAR ── */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate('Home')}>
          <Text style={styles.backArrow}>←</Text>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Saved Trails</Text>
        <View style={{ width: 56 }} />
      </View>

      {/* ── CONTENT ── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {savedDestinations.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>
              My Bucket List ({savedDestinations.length})
            </Text>

            {savedDestinations.map((item) => {
              const typeKey = item.type?.toLowerCase();
              const emoji   = TYPE_EMOJI[typeKey] || TYPE_EMOJI.default;

              return (
                <View key={item.id} style={styles.card}>
                  <View style={styles.cardHeader}>
                    <Text style={styles.cardEmoji}>{emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardName}>{item.name}</Text>
                      {item.location ? (
                        <Text style={styles.cardLocation}>📍 {item.location}</Text>
                      ) : null}
                    </View>
                  </View>

                  <Text style={styles.cardMeta}>
                    {item.masl       ? `🏔️ ${item.masl}` : ''}
                    {item.masl && item.difficulty ? '  ·  ' : ''}
                    {item.difficulty ? `🎯 ${item.difficulty}` : ''}
                  </Text>

                  <View style={styles.cardActions}>
                    <TouchableOpacity
                      style={styles.removeBtn}
                      onPress={() => handleRemove(item.id, item.name)}
                    >
                      <Text style={styles.removeBtnText}>Remove</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.planBtn}
                      onPress={async () => {
                        const tripId = await createTrip(item.raw);
                        navigation.navigate('Plan', { tripId });
                      }}
                    >
                      <Text style={styles.planBtnText}>Plan Trip →</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </>
        ) : (
          /* ── EMPTY STATE ── */
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🥾</Text>
            <Text style={styles.emptyTitle}>Your list is empty</Text>
            <Text style={styles.emptySubtitle}>
              You haven't saved any destinations yet. Open the map, tap a pin, and
              hit the bookmark button to add it here!
            </Text>
            <TouchableOpacity
              style={styles.exploreBtn}
              onPress={() => navigation.navigate('Home')}
            >
              <Text style={styles.exploreBtnText}>Explore the Map</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: DARKEST },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: DARKEST,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  backButton: { flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 56 },
  backArrow:  { color: GREEN, fontSize: 20, fontWeight: '600', lineHeight: 22 },
  backText:   { color: GREEN, fontSize: 14, fontWeight: '600' },
  topBarTitle: { color: WHITE, fontSize: 16, fontWeight: '700', letterSpacing: 0.4 },

  scroll: { flex: 1, backgroundColor: DARK },
  scrollContent: { ...CONTENT, paddingHorizontal: 16, paddingBottom: 24, flexGrow: 1 },
  sectionTitle: {
    color: 'rgba(255,255,255,0.35)', fontSize: 11, fontWeight: '700',
    letterSpacing: 1.2, textTransform: 'uppercase',
    marginTop: 24, marginBottom: 12, marginLeft: 4,
  },

  // Trail Cards
  card: {
    backgroundColor: DARK2, borderRadius: 14, padding: 16,
    marginBottom: 12, borderWidth: 1, borderColor: 'rgba(76,175,130,0.12)',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardEmoji:  { fontSize: 24 },
  cardName:   { color: WHITE, fontSize: 15, fontWeight: '700' },
  cardLocation: { color: GREENLT, fontSize: 12, marginTop: 2 },
  cardMeta: {
    color: GREEN, fontSize: 11, fontWeight: '500',
    marginTop: 10, marginBottom: 14, marginLeft: 4,
  },

  cardActions: {
    flexDirection: 'row', justifyContent: 'flex-end', gap: 10,
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)', paddingTop: 12,
  },
  removeBtn: { paddingVertical: 6, paddingHorizontal: 12, justifyContent: 'center' },
  removeBtnText: { color: '#FF6B6B', fontSize: 12, fontWeight: '600' },
  planBtn: {
    backgroundColor: 'rgba(76,175,130,0.15)', paddingVertical: 6, paddingHorizontal: 14,
    borderRadius: 8, borderWidth: 1, borderColor: GREEN, justifyContent: 'center',
  },
  planBtnText: { color: GREEN, fontSize: 12, fontWeight: '700' },

  // Empty State
  emptyContainer: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    marginTop: 60, paddingHorizontal: 24,
  },
  emptyIcon:     { fontSize: 48, marginBottom: 16 },
  emptyTitle:    { color: WHITE, fontSize: 18, fontWeight: '700', marginBottom: 8 },
  emptySubtitle: { color: GREENLT, fontSize: 13, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  exploreBtn: {
    backgroundColor: GREEN, paddingVertical: 12,
    paddingHorizontal: 24, borderRadius: 8,
  },
  exploreBtnText: { color: DARK, fontSize: 14, fontWeight: '700' },
});