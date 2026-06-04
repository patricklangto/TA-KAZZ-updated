// components/TopHeader.js
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  SafeAreaView,
} from 'react-native';
import { COLORS } from '../constants/theme';

export default function TopHeader({ userProfile, onProfilePress }) {
  const initials = userProfile?.displayName
    ? userProfile.displayName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : '?';

  const avatarUri = userProfile?.photoURL;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* App brand / title */}
        <View style={styles.brandRow}>
                <Image 
        source={require('../assets/takazz-icon.png')} 
        style={styles.brandIcon} 
      />
          <Text style={styles.brandName}>Ta-Kazz</Text>
        </View>

        {/* Greeting + profile */}
        <View style={styles.rightRow}>
          <Text style={styles.greeting}>
            Hi, {userProfile?.displayName?.split(' ')[0] || 'Hiker'} 👋
          </Text>

          <TouchableOpacity
            style={styles.avatarButton}
            onPress={onProfilePress}
            activeOpacity={0.8}
          >
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarInitials}>{initials}</Text>
              </View>
            )}
            {/* Online indicator dot */}
            <View style={styles.onlineDot} />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#0A2416',
  },
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0A2416',
    paddingVertical: 12,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },

  // Left: brand
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandIcon: {
    width: 40,  // Adjust size as needed
    height: 40,
    marginRight: 8,
  },
  brandName: {
    color: '#A8D5B5',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  // Right: greeting + avatar
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  greeting: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 13,
    fontWeight: '500',
  },

  // Avatar circle
  avatarButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    position: 'relative',
  },
  avatarImage: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: '#4CAF82',
  },
  avatarFallback: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#2E7D52',
    borderWidth: 2,
    borderColor: '#4CAF82',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitials: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4CAF82',
    borderWidth: 2,
    borderColor: '#0A2416',
  },
});