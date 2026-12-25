// components/Icon.js
import React from 'react';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { COLORS } from '../constants/theme';

const PLACE_ICONS = { mountain: 'image-filter-hdr', falls: 'waterfall', campsite: 'tent', farm: 'sprout' };

export const placeIcon = (type) => PLACE_ICONS[type?.toLowerCase()] ?? 'map-marker-outline';

// One icon set for the whole app. Names: https://icons.expo.fyi (MaterialCommunityIcons).
// Decorative, so the button around it needs its own text or accessibilityLabel.
export default function Icon({ name, size = 20, color = COLORS.textLight, style }) {
  return <MaterialCommunityIcons name={name} size={size} color={color} style={style} aria-hidden />;
}
