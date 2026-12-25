// screens/Profile.js
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
 ScrollView, StatusBar, } from 'react-native';
import { Alert } from '../utils/alert';
import { CONTENT } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useSave } from '../context/SaveContext';
import { usePlanner } from '../context/PlannerContext';
import { useVisited } from '../context/VisitedContext';
import { SafeAreaView } from 'react-native-safe-area-context';
// ── Colour tokens ─────────────────────────────────────────────────────────────
const DARK    = '#0a1f14';
const DARK2   = '#1a4530';
const DARK3   = '#276640';
const GREEN   = '#4CAF82';
const GREENLT = '#a0c4b0';
const ACCENT  = '#f0a500';
const WHITE   = '#ffffff';
const DARKEST = '#0A2416';

// ── Helpers ───────────────────────────────────────────────────────────────────
function getInitials(name = '') {
  return name.trim().split(' ').filter(Boolean).slice(0, 2)
    .map((w) => w[0].toUpperCase()).join('');
}

function formatJoined(timestamp) {
  if (!timestamp) return '';
  const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
  return 'Member since ' + date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

// ── Type emoji map ────────────────────────────────────────────────────────────
const TYPE_EMOJI = {
  mountain: '🏔️',
  falls:    '💧',
  campsite: '⛺',
  farm:     '🌾',
  default:  '📍',
};

// ── Empty-state ───────────────────────────────────────────────────────────────
function EmptySection({ label }) {
  const ICONS = { visited: '🗺️', saved: '🔖', planned: '📋' };
  return (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyIcon}>{ICONS[label] ?? '📂'}</Text>
      <Text style={styles.emptyTitle}>No {label} destinations yet</Text>
      <Text style={styles.emptySubtitle}>
        {label === 'visited'
          ? 'Complete a planned trip to see it here.'
          : label === 'saved'
          ? 'Bookmark destinations to find them here.'
          : 'Add destinations to your trip planner.'}
      </Text>
    </View>
  );
}

// ── Destination card ──────────────────────────────────────────────────────────
function DestinationCard({ item, badge }) {
  const typeKey = item.type?.toLowerCase();
  const emoji   = TYPE_EMOJI[typeKey] || TYPE_EMOJI.default;

  return (
    <View style={styles.destCard}>
      <View style={styles.destCardHeader}>
        <Text style={styles.destCardEmoji}>{emoji}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.destCardName}>{item.name || item.destination}</Text>
          {(item.locationLabel || item.location) ? (
            <Text style={styles.destCardLocation}>
              📍 {item.locationLabel || item.location}
            </Text>
          ) : null}
        </View>
        {badge ? (
          <View style={[styles.destBadge, { backgroundColor: badge.bg, borderColor: badge.border }]}>
            <Text style={[styles.destBadgeText, { color: badge.color }]}>{badge.label}</Text>
          </View>
        ) : null}
      </View>
      {(item.difficulty || item.elevation) ? (
        <Text style={styles.destCardMeta}>
          {item.elevation  ? `🏔️ ${item.elevation}`   : ''}
          {item.elevation && item.difficulty ? '  ·  ' : ''}
          {item.difficulty ? `🎯 ${item.difficulty}` : ''}
        </Text>
      ) : null}
    </View>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function Profile({ navigation }) {
  const { user, userProfile, handleSignOut } = useAuth();
  const { savedDestinations }    = useSave();
  const { trips }                = usePlanner();
  const { visitedDestinations }  = useVisited();
  const [activeSection, setActiveSection] = useState('visited');

  const displayName = userProfile?.displayName || user?.email?.split('@')[0] || 'Explorer';
  const email       = userProfile?.email       || user?.email || '';
  const bio         = userProfile?.bio         || '';
  const initials    = getInitials(displayName);
  const joinedText  = formatJoined(userProfile?.createdAt);

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out', style: 'destructive',
        onPress: async () => {
          try { await handleSignOut(); }
          catch { Alert.alert('Error', 'Failed to log out. Please try again.'); }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={DARKEST} />

      {/* ── TOP BAR ── */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.navigate('Home')} activeOpacity={0.75}>
          <Text style={styles.backArrow}>←</Text>
          <Text style={styles.backLabel}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Profile</Text>
        <TouchableOpacity
          style={styles.editBtn}
          activeOpacity={0.75}
          onPress={() => navigation.navigate('Edit')}
        >
          <Text style={styles.editBtnText}>Edit</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* ── HERO CARD ── */}
        <View style={styles.heroCard}>
          <View style={styles.avatarRing}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          </View>

          <Text style={styles.userName}>{displayName}</Text>
          <Text style={styles.userEmail}>{email}</Text>

          {/* BIO */}
          {bio ? (
            <Text style={styles.bio}>{bio}</Text>
          ) : (
            <TouchableOpacity onPress={() => navigation.navigate('Edit')} activeOpacity={0.75}>
              <Text style={styles.bioEmpty}>+ Add a bio</Text>
            </TouchableOpacity>
          )}

          {joinedText ? (
            <View style={styles.metaRow}>
              <Text style={styles.metaItem}>🗓 {joinedText}</Text>
            </View>
          ) : null}
        </View>

        {/* ── STATS ROW ── */}
        <View style={styles.statsRow}>
          {[
            { value: visitedDestinations.length, label: 'Visited' },
            { value: savedDestinations.length,   label: 'Saved'   },
            { value: trips.length,               label: 'Planned' },
          ].map((s, i, arr) => (
            <View key={s.label} style={[styles.statBlock, i < arr.length - 1 && styles.statBlockBorder]}>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* ── SECTION TABS ── */}
        <View style={styles.sectionTabs}>
          {['visited', 'saved', 'planned'].map((key) => (
            <TouchableOpacity
              key={key}
              style={[styles.sectionTab, activeSection === key && styles.sectionTabActive]}
              onPress={() => setActiveSection(key)}
              activeOpacity={0.75}
            >
              <Text style={[styles.sectionTabText, activeSection === key && styles.sectionTabTextActive]}>
                {key.charAt(0).toUpperCase() + key.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── SECTION CONTENT ── */}
        <View style={styles.sectionContent}>
          {activeSection === 'visited' && (
            visitedDestinations.length > 0
              ? visitedDestinations.map((item) => (
                  <DestinationCard
                    key={item.id}
                    item={item}
                    badge={{ label: '✓ Visited', color: '#4CAF82', bg: 'rgba(76,175,130,0.12)', border: 'rgba(76,175,130,0.3)' }}
                  />
                ))
              : <EmptySection label="visited" />
          )}
          {activeSection === 'saved' && (
            savedDestinations.length > 0
              ? savedDestinations.map((item) => (
                  <DestinationCard
                    key={item.id}
                    item={item}
                    badge={{ label: '🔖 Saved', color: '#f0a500', bg: 'rgba(240,165,0,0.10)', border: 'rgba(240,165,0,0.3)' }}
                  />
                ))
              : <EmptySection label="saved" />
          )}
          {activeSection === 'planned' && (
            trips.length > 0
              ? trips.map((item) => (
                  <DestinationCard
                    key={item.id}
                    item={{ ...item, name: item.destination }}
                    badge={
                      item.status === 'completed'
                        ? { label: '✓ Done',     color: '#4CAF82', bg: 'rgba(76,175,130,0.12)',  border: 'rgba(76,175,130,0.3)'  }
                        : { label: '📋 Upcoming', color: '#f0a500', bg: 'rgba(240,165,0,0.10)',   border: 'rgba(240,165,0,0.3)'   }
                    }
                  />
                ))
              : <EmptySection label="planned" />
          )}
        </View>

        {/* ── ACCOUNT SETTINGS ── */}
        <View style={styles.settingsSection}>
          <Text style={styles.settingsSectionTitle}>Account</Text>
          {[
            { icon: '📧', label: 'Email',              value: email },
            { icon: '🔒', label: 'Privacy & Security', value: '' },
            { icon: '🔔', label: 'Notifications',      value: '' },
            { icon: '📤', label: 'Share Profile',      value: '' },
          ].map((item) => (
            <TouchableOpacity key={item.label} style={styles.settingsRow} activeOpacity={0.75}>
              <Text style={styles.settingsIcon}>{item.icon}</Text>
              <Text style={styles.settingsLabel}>{item.label}</Text>
              {item.value
                ? <Text style={styles.settingsValue} numberOfLines={1}>{item.value}</Text>
                : <Text style={styles.settingsChevron}>›</Text>}
            </TouchableOpacity>
          ))}
        </View>

        {/* ── LOG OUT ── */}
        <TouchableOpacity style={styles.logoutBtn} activeOpacity={0.8} onPress={handleLogout}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: DARKEST },

  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: DARKEST,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  backBtn:   { flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 56 },
  backArrow: { color: GREEN, fontSize: 20, fontWeight: '600', lineHeight: 22 },
  backLabel: { color: GREEN, fontSize: 14, fontWeight: '600' },
  topBarTitle: { color: WHITE, fontSize: 16, fontWeight: '700', letterSpacing: 0.4 },
  editBtn:   { minWidth: 56, alignItems: 'flex-end' },
  editBtnText: { color: ACCENT, fontSize: 14, fontWeight: '700' },

  scroll: { flex: 1, backgroundColor: DARK },
  scrollContent: { ...CONTENT, paddingBottom: 24 },

  heroCard: {
    backgroundColor: DARK2, marginHorizontal: 16, marginTop: 20,
    borderRadius: 16, padding: 24, alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(76,175,130,0.15)',
  },
  avatarRing: {
    width: 84, height: 84, borderRadius: 42, borderWidth: 2, borderColor: GREEN,
    alignItems: 'center', justifyContent: 'center', marginBottom: 14, padding: 3,
  },
  avatar: {
    width: 72, height: 72, borderRadius: 36, backgroundColor: DARK3,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: GREEN, fontSize: 26, fontWeight: '800', letterSpacing: 1 },
  userName:   { color: WHITE, fontSize: 20, fontWeight: '800', marginBottom: 3 },
  userEmail:  { color: GREENLT, fontSize: 12, marginBottom: 10 },

  bio: {
    color: GREENLT, fontSize: 12, lineHeight: 18,
    textAlign: 'center', marginBottom: 10, paddingHorizontal: 8,
  },
  bioEmpty: {
    color: 'rgba(76,175,130,0.5)', fontSize: 12,
    fontWeight: '600', marginBottom: 10,
  },

  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaItem: { color: GREENLT, fontSize: 11, fontWeight: '500' },

  statsRow: {
    flexDirection: 'row', marginHorizontal: 16, marginTop: 12,
    backgroundColor: DARK2, borderRadius: 12,
    borderWidth: 1, borderColor: 'rgba(76,175,130,0.10)', overflow: 'hidden',
  },
  statBlock:       { flex: 1, alignItems: 'center', paddingVertical: 16 },
  statBlockBorder: { borderRightWidth: 1, borderRightColor: 'rgba(255,255,255,0.07)' },
  statValue:       { color: ACCENT, fontSize: 22, fontWeight: '800', lineHeight: 26 },
  statLabel:       { color: GREEN, fontSize: 10, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', marginTop: 2 },

  sectionTabs: {
    flexDirection: 'row', marginHorizontal: 16, marginTop: 20,
    backgroundColor: DARK2, borderRadius: 10, padding: 4,
  },
  sectionTab:           { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  sectionTabActive:     { backgroundColor: 'rgba(76,175,130,0.20)' },
  sectionTabText:       { color: 'rgba(255,255,255,0.40)', fontSize: 12, fontWeight: '600' },
  sectionTabTextActive: { color: GREEN, fontWeight: '700' },

  sectionContent: { marginHorizontal: 16, marginTop: 12 },

  emptyBox: {
    alignItems: 'center', paddingVertical: 36, paddingHorizontal: 24,
    backgroundColor: DARK2, borderRadius: 14,
    borderWidth: 1, borderColor: 'rgba(76,175,130,0.08)', borderStyle: 'dashed',
  },
  emptyIcon:     { fontSize: 32, marginBottom: 10 },
  emptyTitle:    { color: WHITE, fontSize: 14, fontWeight: '700', marginBottom: 6, textAlign: 'center' },
  emptySubtitle: { color: GREENLT, fontSize: 11, lineHeight: 17, textAlign: 'center' },

  // Destination cards
  destCard: {
    backgroundColor: DARK2, borderRadius: 12, padding: 14, marginBottom: 10,
    borderWidth: 1, borderColor: 'rgba(76,175,130,0.12)',
  },
  destCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  destCardEmoji:  { fontSize: 22 },
  destCardName:   { color: WHITE, fontSize: 14, fontWeight: '700' },
  destCardLocation: { color: GREENLT, fontSize: 11, marginTop: 2 },
  destCardMeta: {
    color: GREEN, fontSize: 11, fontWeight: '500',
    marginTop: 8, marginLeft: 4,
  },
  destBadge: {
    paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 8, borderWidth: 1,
  },
  destBadgeText: { fontSize: 10, fontWeight: '700' },

  settingsSection: { marginHorizontal: 16, marginTop: 24 },
  settingsSectionTitle: {
    color: 'rgba(255,255,255,0.35)', fontSize: 10, fontWeight: '700',
    letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 8, marginLeft: 4,
  },
  settingsRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: DARK2,
    borderRadius: 10, paddingHorizontal: 14, paddingVertical: 14, marginBottom: 8,
    borderWidth: 1, borderColor: 'rgba(76,175,130,0.08)',
  },
  settingsIcon:    { fontSize: 16, marginRight: 12, width: 24, textAlign: 'center' },
  settingsLabel:   { flex: 1, color: WHITE, fontSize: 14, fontWeight: '500' },
  settingsValue:   { color: GREENLT, fontSize: 11, maxWidth: 160, textAlign: 'right' },
  settingsChevron: { color: 'rgba(255,255,255,0.25)', fontSize: 20, lineHeight: 22 },

  logoutBtn: {
    marginHorizontal: 16, marginTop: 12, borderRadius: 10,
    paddingVertical: 14, alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(240,50,50,0.30)',
    backgroundColor: 'rgba(240,50,50,0.08)',
  },
  logoutText: { color: '#FF6B6B', fontSize: 14, fontWeight: '700', letterSpacing: 0.3 },
});