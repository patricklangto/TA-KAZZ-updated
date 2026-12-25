// constants/ganap.js
// What there is to do, on the map's Ganap side. `types` are the older values of a place's `Type` in
// the database. A place can also have a category's own label as its `Type`.
export const CATEGORIES = [
  { key: 'hiking', label: 'Hiking', icon: 'hiking', color: '#4CAF82', types: ['mountain'] },
  { key: 'nature', label: 'Nature trip', icon: 'leaf', color: '#8BC34A', types: ['falls', 'farm'] },
  { key: 'camping', label: 'Camping', icon: 'tent', color: '#FF9800', types: ['campsite'] },
  { key: 'swimming', label: 'Swimming', icon: 'swim', color: '#2196F3', types: [] },
  { key: 'food', label: 'Food trip', icon: 'silverware-fork-knife', color: '#E0567A', types: [] },
  { key: 'hobby', label: 'Hobby Shops', icon: 'puzzle-outline', color: '#A07BE0', types: [] },
];

const OTHER = { key: 'other', label: 'Other', icon: 'map-marker-outline', color: '#FF3B30', types: [] };
const TYPE_ICONS = { mountain: 'image-filter-hdr', falls: 'waterfall', farm: 'sprout' };

const norm = (type) => (type ?? '').trim().toLowerCase();

export const categoryOf = (type) =>
  CATEGORIES.find((c) => c.types.includes(norm(type)) || c.label.toLowerCase() === norm(type)) ?? OTHER;

export const placeIcon = (type) => TYPE_ICONS[norm(type)] ?? categoryOf(type).icon;
