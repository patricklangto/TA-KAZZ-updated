import React from 'react';
import { Switch, Text, View } from 'react-native';
import { COLORS } from '../constants/theme';
import { formStyles as styles } from './FormParts';

// Off until the user turns it on. `hint` says what others will see.
export default function PublicSwitch({ label, hint, value, onChange }) {
  return (
    <>
      <View style={[styles.row, { marginTop: 12 }]}>
        <Text style={[styles.heading, { flex: 1, marginTop: 0 }]}>{label}</Text>
        <Switch
          value={!!value}
          onValueChange={onChange}
          accessibilityLabel={label}
          trackColor={{ false: COLORS.borderInput, true: COLORS.accent }}
          thumbColor={COLORS.white}
          activeThumbColor={COLORS.white}
        />
      </View>
      <Text style={styles.hint}>{hint}</Text>
    </>
  );
}
