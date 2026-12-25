// components/Map/LocationBottomSheet.js
import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableOpacity,
  Image, Animated, Dimensions, TouchableWithoutFeedback,
  ScrollView, Clipboard,
} from 'react-native';
import Icon, { placeIcon } from '../Icon';
import { useSave } from '../../context/SaveContext';
import { usePlanner } from '../../context/PlannerContext';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const PLACEHOLDER = 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=600&q=80';

// ── Type config ────────────────────────────────────────────────────────
const TYPE_CONFIG = {
  mountain: { color: '#4CAF82', bg: '#1a3d2a' },
  falls:    { color: '#2196F3', bg: '#0d2535' },
  campsite: { color: '#FF9800', bg: '#2e1e05' },
  farm:     { color: '#8BC34A', bg: '#1e2e0d' },
  default:  { color: '#4CAF82', bg: '#1a3d2a' },
};

// ── Difficulty config ──────────────────────────────────────────────────
const DIFF_CONFIG = {
  easy:     { label: 'Easy',     color: '#4CAF74', bg: 'rgba(76,175,116,.15)' },
  moderate: { label: 'Moderate', color: '#E8A030', bg: 'rgba(232,160,48,.15)' },
  hard:     { label: 'Hard',     color: '#E05C30', bg: 'rgba(224,92,48,.15)'  },
  extreme:  { label: 'Extreme',  color: '#9B2335', bg: 'rgba(155,35,53,.15)'  },
};

// ── Season row ─────────────────────────────────────────────────────────
function SeasonGrid({ seasons }) {
  const defaults = [
    { label: 'Dec–Feb', emoji: '❄️', best: false },
    { label: 'Mar–May', emoji: '☀️', best: false },
    { label: 'Jun–Aug', emoji: '🌧', best: false },
    { label: 'Sep–Nov', emoji: '🌦', best: false },
  ];
  const data = seasons?.length ? seasons : defaults;
  return (
    <View style={ss.seasonGrid}>
      {data.map((s) => (
        <View key={s.label} style={[ss.seasonCell, s.best && ss.seasonBest]}>
          <Text style={ss.seasonEmoji}>{s.emoji}</Text>
          <Text style={[ss.seasonLabel, s.best && ss.seasonLabelBest]}>{s.label}</Text>
          {s.best && <Text style={ss.seasonTag}>Best</Text>}
        </View>
      ))}
    </View>
  );
}

// ── Section header ─────────────────────────────────────────────────────
function SectionTitle({ title }) {
  return (
    <View style={ss.sectionRow}>
      <Text style={ss.sectionTitle}>{title}</Text>
      <View style={ss.sectionLine} />
    </View>
  );
}

// ── Reviews placeholder ────────────────────────────────────────────────
function ReviewsSection({ reviews }) {
  if (!reviews?.length) {
    return (
      <View style={ss.emptyReviews}>
        <Text style={ss.emptyReviewsText}>No reviews yet. Be the first to share your experience!</Text>
      </View>
    );
  }
  return (
    <View style={ss.reviewsList}>
      {reviews.map((r, i) => (
        <View key={i} style={ss.reviewCard}>
          <View style={ss.reviewHeader}>
            <View style={ss.reviewAvatar}>
              <Text style={ss.reviewAvatarText}>{r.name?.[0] ?? '?'}</Text>
            </View>
            <View>
              <Text style={ss.reviewName}>{r.name}</Text>
              <Text style={ss.reviewDate}>{r.date}</Text>
            </View>
            <Text style={ss.reviewStars}>{'★'.repeat(r.rating ?? 0)}</Text>
          </View>
          <Text style={ss.reviewText}>{r.comment}</Text>
        </View>
      ))}
    </View>
  );
}

// ── Bookmark button ────────────────────────────────────────────────────
function BookmarkButton({ location }) {
  const { isSaved, toggleSave } = useSave();
  const saved = isSaved(location.id);

  // Bounce animation on press
  const scale = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.spring(scale, { toValue: 1.35, useNativeDriver: true, bounciness: 12 }),
      Animated.spring(scale, { toValue: 1,    useNativeDriver: true, bounciness: 6  }),
    ]).start();
    toggleSave(location);
  };

  return (
    <Animated.View style={[ss.bookmarkBtn, { transform: [{ scale }] }]}>
      <TouchableOpacity onPress={handlePress} activeOpacity={0.8} style={ss.bookmarkInner} accessibilityRole="button" accessibilityLabel={saved ? 'Remove from saved places' : 'Save this place'}>
        <Icon name={saved ? 'bookmark' : 'bookmark-outline'} color={saved ? '#f0a500' : '#fff'} />
      </TouchableOpacity>
    </Animated.View>
  );
}

// ── Main component ─────────────────────────────────────────────────────
export default function LocationBottomSheet({ location, onClose, navigation }) {
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const scrollRef  = useRef(null);
  const [copied, setCopied] = useState(false);
  const { createTrip } = usePlanner();

  const type   = location?.type?.toLowerCase();
  const config = TYPE_CONFIG[type] || TYPE_CONFIG.default;
  const diff   = DIFF_CONFIG[location?.difficulty?.toLowerCase()] || null;

  // Slide up when location is set
  useEffect(() => {
    if (location) {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 4,
      }).start();
    }
  }, [location]);

  const handleClose = () => {
    Animated.timing(slideAnim, {
      toValue: SCREEN_HEIGHT,
      duration: 250,
      useNativeDriver: true,
    }).start(() => onClose());
  };

  const handleCopyCoords = () => {
    const coords = `${location.latitude?.toFixed(4)}, ${location.longitude?.toFixed(4)}`;
    Clipboard.setString(coords);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

const handlePlanTrip = async () => {
  const tripId = await createTrip(location);
  navigation.navigate('Plan', { tripId });
  Animated.timing(slideAnim, {
    toValue: SCREEN_HEIGHT,
    duration: 250,
    useNativeDriver: true,
  }).start(() => onClose());
};

  if (!location) return null;

  const requirements = location.requirements ?? [];
  const tips         = location.tips         ?? [];
  const seasons      = location.seasons      ?? [];
  const reviews      = location.reviews      ?? [];
  const about        = location.about        ?? location.description ?? '';
  const highlights   = location.highlights   ?? [];

  return (
    <Modal transparent animationType="none" visible={!!location} onRequestClose={handleClose}>
      {/* Backdrop */}
      <TouchableWithoutFeedback onPress={handleClose}>
        <View style={ss.backdrop} />
      </TouchableWithoutFeedback>

      {/* Sheet */}
      <Animated.View style={[ss.sheet, { transform: [{ translateY: slideAnim }] }]}>

        {/* Drag handle */}
        <View style={ss.handle} />

        {/* ── Image ── */}
        <View style={ss.imageWrapper}>
          <Image
            source={{ uri: location.imageUrl || PLACEHOLDER }}
            style={ss.image}
            resizeMode="cover"
          />
          {/* Type badge */}
          <View style={[ss.badge, { backgroundColor: config.bg, borderColor: config.color }]}>
            <Icon name={placeIcon(type)} size={14} color={config.color} />
            <Text style={[ss.badgeText, { color: config.color }]}>
              {type?.charAt(0).toUpperCase() + type?.slice(1)}
            </Text>
          </View>

          {/* ── Bookmark button (top-left of image) ── */}
          <BookmarkButton location={location} />

          {/* Close */}
          <TouchableOpacity style={ss.closeBtn} onPress={handleClose} accessibilityRole="button" accessibilityLabel="Close">
            <Icon name="close" color="#fff" />
          </TouchableOpacity>
        </View>

        {/* ── Scrollable body ── */}
        <ScrollView
          ref={scrollRef}
          style={ss.scroll}
          contentContainerStyle={ss.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Name + save label */}
          <View style={ss.nameRow}>
            <Text style={ss.name}>{location.name}</Text>
            <SavedLabel locationId={location.id} />
          </View>

          {/* Location line */}
          {location.locationLabel ? (
            <Text style={ss.locationLine}>{location.locationLabel}</Text>
          ) : null}

          {/* Stats row: difficulty · elevation · distance */}
          <View style={ss.statsRow}>
            {diff ? (
              <View style={[ss.statPill, { backgroundColor: diff.bg }]}>
                <Text style={[ss.statPillText, { color: diff.color }]}>{diff.label} Difficulty</Text>
              </View>
            ) : null}
            {location.elevation ? (
              <View style={ss.statPill}>
                <Text style={ss.statPillText}>{location.elevation}</Text>
              </View>
            ) : null}
            {location.distance ? (
              <View style={ss.statPill}>
                <Text style={ss.statPillText}>{location.distance}</Text>
              </View>
            ) : null}
          </View>

          {/* ── Coordinates ── */}
          <SectionTitle title="COORDINATES" />
          <View style={ss.coordsRow}>
            <Text style={ss.coordsText}>
              {location.latitude?.toFixed(6)}, {location.longitude?.toFixed(6)}
            </Text>
            <TouchableOpacity
              style={[ss.copyBtn, copied && ss.copyBtnDone]}
              onPress={handleCopyCoords}
            >
              <Text style={ss.copyBtnText}>{copied ? 'Copied' : 'Copy'}</Text>
            </TouchableOpacity>
          </View>

          {/* ── Requirements ── */}
          {requirements.length > 0 && (
            <>
              <SectionTitle title="REQUIREMENTS" />
              <View style={ss.reqList}>
                {requirements.map((r, i) => (
                  <View key={i} style={ss.reqItem}>
                    <Text style={ss.reqIcon}>{r.icon}</Text>
                    <Text style={ss.reqText}>{r.text}</Text>
                  </View>
                ))}
              </View>
            </>
          )}

          {/* ── What to bring ── */}
          {tips.length > 0 && (
            <>
              <SectionTitle title="WHAT TO BRING" />
              <View style={ss.chipWrap}>
                {tips.map((tip, i) => (
                  <View key={i} style={ss.chip}>
                    <Text style={ss.chipText}>{tip}</Text>
                  </View>
                ))}
              </View>
            </>
          )}

          {/* ── Best Season ── */}
          <SectionTitle title="BEST SEASON" />
          <SeasonGrid seasons={seasons} />

          {/* ── Reviews ── */}
          <SectionTitle title="REVIEWS" />
          <ReviewsSection reviews={reviews} />

          {/* ── About ── */}
          {about ? (
            <>
              <SectionTitle title="ABOUT" />
              {highlights.length > 0 && (
                <View style={ss.highlightRow}>
                  {highlights.map((h, i) => (
                    <View key={i} style={ss.highlightChip}>
                      <Text style={ss.highlightIcon}>{h.icon}</Text>
                      <Text style={ss.highlightText}>{h.label}</Text>
                    </View>
                  ))}
                </View>
              )}
              <Text style={ss.aboutText}>{about}</Text>
            </>
          ) : null}

          {/* ── Plan a Trip ── */}
          <View style={ss.planRow}>
            <TouchableOpacity
              style={ss.planBtn}
              onPress={handlePlanTrip}
              activeOpacity={0.85}
            >
              <Text style={ss.planBtnText}>Plan a Trip Here</Text>
            </TouchableOpacity>
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

// Small inline label shown next to the name when saved
function SavedLabel({ locationId }) {
  const { isSaved } = useSave();
  if (!isSaved(locationId)) return null;
  return (
    <View style={ss.savedBadge}>
      <Text style={ss.savedBadgeText}>Saved</Text>
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────
const ss = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    maxWidth: 560,
    marginHorizontal: 'auto',
    backgroundColor: '#0A2416',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: SCREEN_HEIGHT * 0.88,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 24,
  },
  handle: {
    width: 40, height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignSelf: 'center',
    marginTop: 10, marginBottom: 2,
  },

  // Image
  imageWrapper: { width: '100%', height: 190, position: 'relative' },
  image: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute', bottom: 10, left: 14,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 20, borderWidth: 1,
  },
  badgeText: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },

  // Bookmark
  bookmarkBtn: {
    position: 'absolute', top: 10, left: 12,
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center', alignItems: 'center',
  },
  bookmarkInner: {
    width: 36, height: 36, borderRadius: 18,
    justifyContent: 'center', alignItems: 'center',
  },

  closeBtn: {
    position: 'absolute', top: 10, right: 12,
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center', alignItems: 'center',
  },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 18, paddingTop: 14 },

  // Name + location
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' },
  name: { color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: 0.2 },
  savedBadge: {
    backgroundColor: 'rgba(240,165,0,0.15)',
    borderWidth: 1, borderColor: '#f0a500',
    borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2,
  },
  savedBadgeText: { color: '#f0a500', fontSize: 10, fontWeight: '700' },
  locationLine: { color: '#7a9e6a', fontSize: 13, fontWeight: '500', marginBottom: 10 },

  // Stats row
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16 },
  statPill: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 20, borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  statPillText: { color: 'rgba(255,255,255,0.75)', fontSize: 12, fontWeight: '600' },

  // Section header
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18, marginBottom: 10 },
  sectionTitle: { color: '#7a9e6a', fontSize: 10, fontWeight: '700', letterSpacing: 1.2 },
  sectionLine: { flex: 1, height: 1, backgroundColor: 'rgba(181,169,142,0.12)' },

  // Coordinates
  coordsRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
  },
  coordsText: { color: 'rgba(255,255,255,0.6)', fontSize: 13, fontFamily: 'monospace' },
  copyBtn: {
    backgroundColor: 'rgba(76,175,130,0.15)',
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 8, borderWidth: 1, borderColor: '#4CAF82',
  },
  copyBtnDone: { backgroundColor: 'rgba(76,175,130,0.3)' },
  copyBtnText: { color: '#4CAF82', fontSize: 12, fontWeight: '700' },

  // Requirements
  reqList: { gap: 2 },
  reqItem: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    paddingVertical: 8, borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  reqIcon: { fontSize: 16, width: 24, textAlign: 'center' },
  reqText: { flex: 1, color: 'rgba(255,255,255,0.75)', fontSize: 13, lineHeight: 19 },

  // Tips chips
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  chipText: { color: 'rgba(255,255,255,0.7)', fontSize: 12 },

  // Seasons
  seasonGrid: { flexDirection: 'row', gap: 6 },
  seasonCell: {
    flex: 1, alignItems: 'center', paddingVertical: 10,
    borderRadius: 10, borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(255,255,255,0.03)',
    gap: 3,
  },
  seasonBest: {
    borderColor: '#4CAF82',
    backgroundColor: 'rgba(76,175,130,0.1)',
  },
  seasonEmoji: { fontSize: 18 },
  seasonLabel: { color: 'rgba(255,255,255,0.45)', fontSize: 9, fontWeight: '600', textAlign: 'center' },
  seasonLabelBest: { color: '#fff' },
  seasonTag: {
    color: '#4CAF82', fontSize: 8, fontWeight: '800',
    textTransform: 'uppercase', letterSpacing: 0.5,
  },

  // Reviews
  emptyReviews: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 10, padding: 16, alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  emptyReviewsText: { color: 'rgba(255,255,255,0.3)', fontSize: 12, textAlign: 'center' },
  reviewsList: { gap: 10 },
  reviewCard: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    gap: 6,
  },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  reviewAvatar: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#2E7D52', justifyContent: 'center', alignItems: 'center',
  },
  reviewAvatarText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  reviewName: { color: '#fff', fontSize: 13, fontWeight: '700' },
  reviewDate: { color: 'rgba(255,255,255,0.35)', fontSize: 11 },
  reviewStars: { marginLeft: 'auto', color: '#FFD700', fontSize: 12 },
  reviewText: { color: 'rgba(255,255,255,0.65)', fontSize: 13, lineHeight: 18 },

  // About
  highlightRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  highlightChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(76,175,130,0.1)',
    paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1, borderColor: 'rgba(76,175,130,0.3)',
  },
  highlightIcon: { fontSize: 14 },
  highlightText: { color: '#4CAF82', fontSize: 11, fontWeight: '600' },
  aboutText: { color: 'rgba(255,255,255,0.65)', fontSize: 13, lineHeight: 20 },

  // Plan Trip button
  planRow: { marginTop: 24 },
  planBtn: {
    backgroundColor: '#f0a500',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  planBtnText: {
    color: '#0a1f14',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});