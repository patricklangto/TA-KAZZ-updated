// screens/HomeScreen.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';
import AppMap from '../components/AppMap'; // adjust path if needed
import { COLORS } from '../constants/theme';

export default function HomeScreen() {
  const { handleSignOut, userProfile } = useAuth();

  return (
    <View style={styles.container}>
      
      {/* Map takes up most of the screen */}
      <AppMap />

      {/* Overlay UI on top of the map */}
      <View style={styles.overlay}>
        <Text style={styles.greeting}>
          Hello, {userProfile?.displayName || 'Hiker'} 👋
        </Text>
        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    top: 50,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(13, 43, 30, 0.85)', // semi-transparent dark green
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  greeting: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
  },
  signOutButton: {
    backgroundColor: COLORS.accent,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  signOutText: {
    color: COLORS.black,
    fontWeight: '700',
    fontSize: 13,
  },
});