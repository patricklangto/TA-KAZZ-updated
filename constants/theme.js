// constants/theme.js
// From this window width, tablets and desktops get side-by-side layouts.
export const WIDE = 768;
// Keeps lists and forms readable on wide windows. Phones are narrower, so nothing changes there.
export const CONTENT = { width: '100%', maxWidth: 720, alignSelf: 'center' };

export const COLORS = {
  bgDeep: '#0d2b1e',     // Main bg
  bgInput: '#1a4530',    // Input fields container bg
  borderInput: '#276640',// Input field borders
  textMuted: '#7aaa90',  // Subtitles, labels, and secondary links
  textLight: '#a0c4b0',  // Placeholder / Input text
  bar: '#0A2416',        // Top and bottom bars, map buttons
  line: 'rgba(255,255,255,0.08)', // Thin dividers
  accent: '#f0a500',     // UI Amber/Orange Accent (Btn & highlights)
  white: '#ffffff',
  black: '#000000',
};

// The rides of a commute, on the map and in its list. No green, red or blue: those are the start, the
// end and the user.
export const WALK_COLOR = '#64748b';
export const rideColor = (i) => ['#f0a500', '#a855f7', '#06b6d4', '#ec4899'][i % 4];
