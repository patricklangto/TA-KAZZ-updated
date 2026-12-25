// components/FormParts.js
// What the spot form and the walk form have in common.
import React from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../constants/theme';
import { hasPin } from '../utils/routes';
import Icon from './Icon';

export function StopRow({ label, stop, active, onName, onPin, children }) {
  return (
    <View style={formStyles.row}>
      <TextInput
        style={[formStyles.input, { flex: 1 }]}
        placeholder={label}
        placeholderTextColor={COLORS.textMuted}
        value={stop?.name ?? ''}
        onChangeText={onName}
      />
      <TouchableOpacity style={[formStyles.pinBtn, active && formStyles.pinBtnActive]} onPress={onPin}>
        <Text style={[formStyles.pinText, active && { color: COLORS.black }]}>
          {active ? 'Tap map' : hasPin(stop) ? 'Move pin' : 'Set pin'}
        </Text>
      </TouchableOpacity>
      {children}
    </View>
  );
}

export function SmallBtn({ icon, label, onPress }) {
  return (
    <TouchableOpacity style={formStyles.smallBtn} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <Icon name={icon} />
    </TouchableOpacity>
  );
}

export const formStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bgDeep },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 14 },
  topBtn: { minHeight: 48, justifyContent: 'center' },
  topTitle: { flex: 1, color: COLORS.white, fontSize: 17, fontWeight: '700' },
  save: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: COLORS.accent, marginTop: 16 },
  saveText: { color: COLORS.black, fontSize: 15, fontWeight: '700' },
  draft: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: COLORS.accent },
  map: { height: '34%', overflow: 'hidden', backgroundColor: COLORS.bgInput },
  mapWide: { flex: 1, overflow: 'hidden', backgroundColor: COLORS.bgInput },
  formWide: { width: 440 },
  banner: { position: 'absolute', top: 10, alignSelf: 'center', backgroundColor: COLORS.accent, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 7 },
  bannerText: { color: COLORS.black, fontWeight: '700', fontSize: 13 },
  body: { padding: 16, paddingBottom: 48, gap: 8 },
  heading: { color: COLORS.white, fontSize: 15, fontWeight: '700', marginTop: 12 },
  hint: { color: COLORS.textMuted, fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  input: {
    color: COLORS.white, backgroundColor: COLORS.bgInput, borderWidth: 1, borderColor: COLORS.borderInput,
    borderRadius: 10, paddingHorizontal: 12, minHeight: 46, fontSize: 14, minWidth: 0,
  },
  pinBtn: { minHeight: 46, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: COLORS.accent },
  pinBtnActive: { backgroundColor: COLORS.accent },
  pinText: { color: COLORS.accent, fontSize: 12, fontWeight: '700' },
  smallBtn: { width: 34, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  addBtn: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  addText: { color: COLORS.accent, fontSize: 14, fontWeight: '700' },
  photo: { width: '100%', height: 160, borderRadius: 10 },
});
