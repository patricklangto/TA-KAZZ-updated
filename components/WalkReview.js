import React from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../constants/theme';
import { WALK_TAGS } from '../constants/walkTags';
import { formStyles as styles } from './FormParts';
import Icon from './Icon';
import PublicSwitch from './PublicSwitch';

// The user's review of a walk: its tags, a note, and whether others may see it.
// `onChange` gets what changed: { tags }, { note } or { public }.
export default function WalkReview({ walk, onChange }) {
  // Tapping the chosen one again clears it, back to unknown
  const setTag = (key, value) => onChange({ tags: { ...walk.tags, [key]: walk.tags[key] === value ? null : value } });
  return (
    <>
      <Text style={styles.heading}>What the road is like</Text>
      <Text style={styles.hint}>Leave out what you don't know. Tap a tag again to clear it.</Text>
      {WALK_TAGS.map(({ key, options }) => (
        <View key={key} style={styles.row}>
          {options.map(({ value, label, icon }) => {
            const active = walk.tags[key] === value;
            const color = active ? COLORS.black : COLORS.textLight;
            return (
              <TouchableOpacity
                key={value}
                style={[tagStyles.tag, active && tagStyles.active]}
                onPress={() => setTag(key, value)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Icon name={icon} size={18} color={color} />
                <Text style={[tagStyles.text, { color }]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
      <TextInput
        style={[styles.input, tagStyles.note]}
        placeholder="Your review (optional)"
        placeholderTextColor={COLORS.textMuted}
        value={walk.note ?? ''}
        onChangeText={(note) => onChange({ note })}
        maxLength={300}
        multiline
      />
      <PublicSwitch
        label="Share this review"
        hint="Other users will see your tags, your review and the pins of this walk, but not your name. Leave it off if an end of the walk is your home."
        value={walk.public}
        onChange={(on) => onChange({ public: on })}
      />
    </>
  );
}

const tagStyles = StyleSheet.create({
  tag: { flex: 1, minHeight: 44, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: COLORS.bgInput },
  active: { backgroundColor: COLORS.accent },
  text: { fontSize: 13, fontWeight: '600' },
  note: { minHeight: 64, paddingVertical: 10, textAlignVertical: 'top' },
});
