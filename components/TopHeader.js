// components/TopHeader.js
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import Icon from './Icon';

export default function TopHeader({ userProfile, onProfilePress }) {
  const initials = userProfile?.displayName
    ? userProfile.displayName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : null;

  const avatarUri = userProfile?.photoURL;

  return (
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
            Hi, {userProfile?.displayName?.split(' ')[0] || 'Hiker'}
          </Text>

          <TouchableOpacity
            style={styles.avatarButton}
            onPress={onProfilePress}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Profile"
          >
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatarFallback}>
                {initials ? <Text style={styles.avatarInitials}>{initials}</Text> : <Icon name="account" color="#fff" />}
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0A2416',
    paddingVertical: 8,
    paddingHorizontal: 16,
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
    width: 32,
    height: 32,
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
  },
  avatarFallback: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#2E7D52',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitials: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});