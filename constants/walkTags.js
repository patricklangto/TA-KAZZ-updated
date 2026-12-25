// constants/walkTags.js
// What a walking route is like. A tag that isn't set is unknown, never the better of the two.
export const WALK_TAGS = [
  { key: 'light', name: 'light', options: [
    { value: 'dark', label: 'Dark', icon: 'weather-night' }, { value: 'bright', label: 'Bright', icon: 'lightbulb-on-outline' },
  ] },
  { key: 'sidewalk', name: 'sidewalk', options: [
    { value: 'no', label: 'No sidewalk', icon: 'road-variant' }, { value: 'yes', label: 'Has sidewalk', icon: 'walk' },
  ] },
  { key: 'surface', name: 'road surface', options: [
    { value: 'rough', label: 'Not cemented', icon: 'terrain' }, { value: 'cemented', label: 'Cemented', icon: 'road' },
  ] },
  { key: 'flood', name: 'flooding', options: [
    { value: 'yes', label: 'Flood-prone', icon: 'home-flood' }, { value: 'no', label: 'Not flood-prone', icon: 'water-off-outline' },
  ] },
];

// The options the user has set, and the names of the tags they haven't.
export const tagsOf = (walk) => ({
  set: WALK_TAGS.map((t) => t.options.find((o) => o.value === walk.tags?.[t.key])).filter(Boolean),
  unknown: WALK_TAGS.filter((t) => !t.options.some((o) => o.value === walk.tags?.[t.key])).map((t) => t.name),
});
