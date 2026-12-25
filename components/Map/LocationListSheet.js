// components/Map/LocationListSheet.js
import React, { useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Animated,
  Dimensions,
  PanResponder,
  Image,
} from 'react-native';

const TYPE_CONFIG = {
  mountain: { bg: '#4CAF82', image: require('../../assets/custommarkerimage/mountain.png'), label: 'MOUNTAIN', emoji: '🏔️' },
  falls:    { bg: '#2196F3', image: require('../../assets/custommarkerimage/waterfall.png'), label: 'WATERFALL', emoji: '💧' },
  campsite: { bg: '#FF9800', image: require('../../assets/custommarkerimage/campsite.png'), label: 'CAMPSITE',  emoji: '⛺' },
  farm:     { bg: '#8BC34A', image: require('../../assets/custommarkerimage/farm.png'),     label: 'FARM',      emoji: '🌾' },
  default:  { bg: '#FF3B30', image: require('../../assets/custommarkerimage/mountain.png'), label: 'OTHER',     emoji: '📍' },
};

const SCREEN_HEIGHT = Dimensions.get('window').height;
const SHEET_HEIGHT  = SCREEN_HEIGHT * 0.45;
const COLLAPSED_Y   = SHEET_HEIGHT - 72;   // peeking handle + one card visible
const EXPANDED_Y    = 0;

function LocationCard({ item, onViewLocation }) {
  const typeKey    = item?.type?.toLowerCase();
  const cfg        = TYPE_CONFIG[typeKey] ?? TYPE_CONFIG.default;
  const hasElev    = item.elevation && item.elevation !== '0';
  const hasDiff    = item.difficulty;

  return (
    <View style={cardStyles.card}>
      <View style={cardStyles.header}>
        <View style={[cardStyles.typeDot, { backgroundColor: cfg.bg }]}>
          <Image source={cfg.image} style={cardStyles.typeDotIcon} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={cardStyles.name} numberOfLines={1}>{item.name}</Text>
          <Text style={cardStyles.typeTag}>{cfg.label}</Text>
        </View>
      </View>

      {item.locationLabel ? (
        <Text style={cardStyles.location} numberOfLines={1}>📍 {item.locationLabel}</Text>
      ) : null}

      {(hasElev || hasDiff) ? (
        <Text style={cardStyles.meta}>
          {hasElev ? `${cfg.emoji} ${item.elevation} MASL` : ''}
          {hasElev && hasDiff ? '  ·  ' : ''}
          {hasDiff ? `🎯 ${item.difficulty}` : ''}
        </Text>
      ) : null}

      <TouchableOpacity
        style={cardStyles.viewBtn}
        onPress={() => onViewLocation(item)}
        activeOpacity={0.8}
      >
        <Text style={cardStyles.viewBtnText}>View location →</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function LocationListSheet({ visible, items, activeFilter, onClose, onViewLocation }) {
  const translateY = useRef(new Animated.Value(SHEET_HEIGHT)).current;
  const currentY   = useRef(SHEET_HEIGHT);

  // Sync animated value to a ref so PanResponder can read it
  useEffect(() => {
    const id = translateY.addListener(({ value }) => { currentY.current = value; });
    return () => translateY.removeListener(id);
  }, []);

  // Slide in/out when visible changes
  useEffect(() => {
    Animated.spring(translateY, {
      toValue:  visible ? COLLAPSED_Y : SHEET_HEIGHT,
      useNativeDriver: true,
      bounciness: 4,
    }).start();
  }, [visible]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dy) > 5,
      onPanResponderMove: (_, gs) => {
        const next = currentY.current + gs.dy;
        if (next >= EXPANDED_Y && next <= SHEET_HEIGHT) {
          translateY.setValue(next);
        }
      },
      onPanResponderRelease: (_, gs) => {
        const snap = gs.dy < -40 || currentY.current < SHEET_HEIGHT / 2
          ? EXPANDED_Y
          : gs.dy > 40 || currentY.current > SHEET_HEIGHT * 0.75
          ? SHEET_HEIGHT   // fully dismiss
          : COLLAPSED_Y;

        if (snap === SHEET_HEIGHT) {
          Animated.timing(translateY, {
            toValue: SHEET_HEIGHT, duration: 250, useNativeDriver: true,
          }).start(onClose);
        } else {
          Animated.spring(translateY, {
            toValue: snap, useNativeDriver: true, bounciness: 4,
          }).start();
        }
      },
    })
  ).current;

  if (!visible) return null;

  const cfg      = TYPE_CONFIG[activeFilter] ?? TYPE_CONFIG.default;
  const title    = cfg.label.charAt(0) + cfg.label.slice(1).toLowerCase() + 's';

  return (
    <Animated.View style={[sheetStyles.sheet, { transform: [{ translateY }], height: SHEET_HEIGHT }]}>
      {/* Drag handle */}
      <View {...panResponder.panHandlers} style={sheetStyles.handleArea}>
        <View style={sheetStyles.handle} />
        <View style={sheetStyles.titleRow}>
          <View style={[sheetStyles.titleDot, { backgroundColor: cfg.bg }]}>
            <Image source={cfg.image} style={sheetStyles.titleDotIcon} />
          </View>
          <Text style={sheetStyles.title}>{title}</Text>
          <Text style={sheetStyles.count}>{items.length}</Text>
          <TouchableOpacity onPress={onClose} style={sheetStyles.closeBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={sheetStyles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* List */}
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => (
          <LocationCard item={item} onViewLocation={onViewLocation} />
        )}
        contentContainerStyle={sheetStyles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={sheetStyles.empty}>
            <Text style={sheetStyles.emptyText}>No locations found.</Text>
          </View>
        }
      />
    </Animated.View>
  );
}

const sheetStyles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    maxWidth: 560,
    marginHorizontal: 'auto',
    backgroundColor: '#0D2B1A',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 12,
  },
  handleArea: {
    paddingTop: 10,
    paddingBottom: 8,
    paddingHorizontal: 16,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#2e5c3a',
    alignSelf: 'center',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleDotIcon: {
    width: 15,
    height: 15,
    tintColor: '#fff',
  },
  title: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  count: {
    color: '#4CAF82',
    fontSize: 13,
    fontWeight: '600',
    backgroundColor: '#1a3d25',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  closeBtn: {
    padding: 4,
  },
  closeBtnText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 10,
  },
  empty: {
    paddingTop: 32,
    alignItems: 'center',
  },
  emptyText: {
    color: '#555',
    fontSize: 14,
  },
});

const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: '#112b1a',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e4d2b',
    gap: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  typeDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeDotIcon: {
    width: 16,
    height: 16,
    tintColor: '#fff',
  },
  name: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 19,
  },
  typeTag: {
    color: '#4CAF82',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  location: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
  },
  meta: {
    color: '#aaa',
    fontSize: 12,
    fontWeight: '500',
  },
  viewBtn: {
    marginTop: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#1a3d25',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#2e6b3a',
  },
  viewBtnText: {
    color: '#4CAF82',
    fontSize: 12,
    fontWeight: '700',
  },
});
