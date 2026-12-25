// screens/HomeScreen.js
import React from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import AppMap from '../components/AppMap';
import TopHeader from '../components/TopHeader';
import BottomTabBar from '../components/Bottomtabbar';
import { COLORS } from '../constants/theme';

export default function HomeScreen({ navigation }) {
  const { userProfile } = useAuth();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bar }} edges={['top', 'bottom']}>
      <TopHeader userProfile={userProfile} onProfilePress={() => navigation.navigate('Profile')} />
      <View style={{ flex: 1 }}>
        <AppMap navigation={navigation} />
      </View>
      <BottomTabBar active="Home" navigation={navigation} />
    </SafeAreaView>
  );
}
