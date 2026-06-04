// screens/HomeScreen.js
import React, { useState, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import AppMap from '../components/AppMap';
import TopHeader from '../components/TopHeader';
import BottomTabBar from '../components/Bottomtabbar';
import { SafeAreaView } from 'react-native-safe-area-context';
export default function HomeScreen({ navigation }) {
  const { userProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('Map');

// ensure that Map tab is highlighted everytime going back to Home
    useFocusEffect(
    useCallback(() => {
      setActiveTab('Map');
    }, [])
  );
  const handleProfilePress = () => {
    navigation.navigate('Profile');
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab !== 'Map') {
      navigation.navigate(tab); // 'Plan' or 'Save'
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0A2416' }} edges={['top', 'bottom']}>
    <View style={styles.container}>

      {/* Fixed header at top — respects safe area internally */}
      <TopHeader
        userProfile={userProfile}
        onProfilePress={handleProfilePress}
      />

      {/* Map fills all remaining space between header and tab bar */}
      <View style={styles.mapContainer}>
        <AppMap  navigation={navigation} />
      </View>

      {/* Fixed tab bar at bottom — respects safe area internally */}
      <BottomTabBar
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />

    </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    backgroundColor: '#0A2416',
  },
  mapContainer: {
    flex: 1, // takes all space between header and tab bar
  },
});