// screens/EditProfileScreen.js
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, StatusBar,
  TextInput, ActivityIndicator,   KeyboardAvoidingView, Platform,
} from 'react-native';
import { Alert } from '../utils/alert';
import { CONTENT } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebaseconfig';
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

export default function EditProfileScreen({ navigation }) {
  const { user, userProfile, handleUpdateUser } = useAuth();

  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [bio, setBio]                 = useState(userProfile?.bio         || '');
  const [saving, setSaving]           = useState(false);

  const isDirty =
    displayName.trim() !== (userProfile?.displayName || '') ||
    bio.trim()         !== (userProfile?.bio         || '');

  const handleSave = async () => {
    if (!displayName.trim()) {
      Alert.alert('Validation', 'Name cannot be empty.');
      return;
    }

    try {
      setSaving(true);

      // Update displayName via AuthContext (handles Firestore + local state refresh)
      await handleUpdateUser({ displayName: displayName.trim() });

      // bio is not part of handleUpdateUser, so write it directly
      await updateDoc(doc(db, 'users', user.uid), {
        bio: bio.trim(),
        updatedAt: serverTimestamp(),
      });

      Alert.alert('Saved', 'Your profile has been updated.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    if (!isDirty) { navigation.goBack(); return; }
    Alert.alert('Discard changes?', 'Your unsaved changes will be lost.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => navigation.goBack() },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={DARKEST} />

      {/* ── TOP BAR ── */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.cancelBtn} onPress={handleDiscard} activeOpacity={0.75}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Edit Profile</Text>
        <TouchableOpacity
          style={[styles.saveBtn, (!isDirty || saving) && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={!isDirty || saving}
          activeOpacity={0.75}
        >
          {saving
            ? <ActivityIndicator size="small" color={DARKEST} />
            : <Text style={styles.saveText}>Save</Text>}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ── AVATAR PREVIEW ── */}
          <View style={styles.avatarSection}>
            <View style={styles.avatarRing}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {displayName.trim()
                    ? displayName.trim().split(' ').filter(Boolean).slice(0, 2)
                        .map((w) => w[0].toUpperCase()).join('')
                    : '?'}
                </Text>
              </View>
            </View>
            <Text style={styles.avatarHint}>Initials update as you type</Text>
          </View>

          {/* ── FORM ── */}
          <View style={styles.formSection}>

            {/* Name */}
            <Text style={styles.fieldLabel}>DISPLAY NAME</Text>
            <TextInput
              style={styles.input}
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Your full name"
              placeholderTextColor="rgba(160,196,176,0.4)"
              autoCapitalize="words"
              maxLength={40}
            />
            <Text style={styles.charCount}>{displayName.length}/40</Text>

            {/* Bio */}
            <Text style={[styles.fieldLabel, { marginTop: 20 }]}>BIO</Text>
            <TextInput
              style={[styles.input, styles.bioInput]}
              value={bio}
              onChangeText={setBio}
              placeholder="Tell other hikers about yourself…"
              placeholderTextColor="rgba(160,196,176,0.4)"
              multiline
              numberOfLines={4}
              maxLength={160}
              textAlignVertical="top"
            />
            <Text style={styles.charCount}>{bio.length}/160</Text>

            {/* Read-only fields note */}
            <View style={styles.readonlyNote}>
              <Text style={styles.readonlyNoteText}>
                🔒  Email and password can be changed in Privacy & Security settings.
              </Text>
            </View>

          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  cancelBtn:  { minWidth: 64 },
  cancelText: { color: GREENLT, fontSize: 14, fontWeight: '500' },
  topBarTitle: { color: WHITE, fontSize: 16, fontWeight: '700', letterSpacing: 0.4 },
  saveBtn: {
    minWidth: 64, alignItems: 'flex-end',
    backgroundColor: ACCENT, borderRadius: 8,
    paddingHorizontal: 14, paddingVertical: 6,
  },
  saveBtnDisabled: { backgroundColor: 'rgba(240,165,0,0.35)' },
  saveText: { color: DARKEST, fontSize: 14, fontWeight: '800' },

  scroll:        { flex: 1, backgroundColor: DARK },
  scrollContent: { ...CONTENT, paddingBottom: 48 },

  avatarSection: {
    alignItems: 'center', paddingTop: 28, paddingBottom: 20,
  },
  avatarRing: {
    width: 84, height: 84, borderRadius: 42, borderWidth: 2, borderColor: GREEN,
    alignItems: 'center', justifyContent: 'center', padding: 3,
  },
  avatar: {
    width: 72, height: 72, borderRadius: 36, backgroundColor: DARK3,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: GREEN, fontSize: 26, fontWeight: '800', letterSpacing: 1 },
  avatarHint: { color: 'rgba(160,196,176,0.45)', fontSize: 11, marginTop: 8 },

  formSection: {
    marginHorizontal: 16,
  },
  fieldLabel: {
    color: 'rgba(255,255,255,0.35)', fontSize: 10, fontWeight: '700',
    letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 8,
  },
  input: {
    backgroundColor: DARK2, borderWidth: 1, borderColor: 'rgba(76,175,130,0.20)',
    borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14, color: WHITE,
  },
  bioInput: {
    minHeight: 96, paddingTop: 12,
  },
  charCount: {
    color: 'rgba(160,196,176,0.35)', fontSize: 10,
    textAlign: 'right', marginTop: 4, marginBottom: 2,
  },

  readonlyNote: {
    marginTop: 28, backgroundColor: 'rgba(76,175,130,0.07)',
    borderRadius: 10, padding: 14,
    borderWidth: 1, borderColor: 'rgba(76,175,130,0.12)',
  },
  readonlyNoteText: {
    color: GREENLT, fontSize: 12, lineHeight: 18,
  },
});
