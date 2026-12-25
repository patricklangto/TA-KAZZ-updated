import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '../context/AuthContext';

import HomeScreen from '../screens/HomeScreen';
import LoginScreen from '../screens/LoginScreen';
import LandingScreen from '../screens/LandingScreen';
import SignUpScreen from '../screens/SignUpScreen';


import Profile from '../screens/Profile';
import Edit from '../screens/EditProfileScreen';
import Planner from '../screens/Tabbar/Planner';
import Commute from '../screens/CommuteScreen';
import { QUICK } from '../context/CommuteContext';
import RouteForm from '../screens/RouteFormScreen';
import WalkForm from '../screens/WalkFormScreen';
const Stack = createStackNavigator();

// cardStyle: on web, screens otherwise grow past the window instead of scrolling inside it,
// which pushes top bars and the map out of view.
const SCREEN_OPTIONS = { headerShown: false, cardStyle: { flex: 1 } };

// ── Unauthenticated screens (Landing → Login → SignUp) ──
function AuthStack() {
  return (
    <Stack.Navigator screenOptions={SCREEN_OPTIONS}>
      <Stack.Screen name="Landing" component={LandingScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
    </Stack.Navigator>
  );
}

// ── Authenticated screens ──
function AppStack() {
  return (
    <Stack.Navigator screenOptions={SCREEN_OPTIONS}>
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Profile" component={Profile}/>
      <Stack.Screen name="Edit" component={Edit}/>
      {/* Tabs switch without sliding */}
      <Stack.Screen name='Quick' component={Commute} initialParams={{ commuteId: QUICK }} options={{ animationEnabled: false }}/>
      <Stack.Screen name='Plan' component={Planner} options={{ animationEnabled: false }}/>
      <Stack.Screen name='Commute' component={Commute}/>
      <Stack.Screen name='RouteForm' component={RouteForm}/>
      <Stack.Screen name='WalkForm' component={WalkForm}/>
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#0d2b1e' }}>
        <ActivityIndicator size="large" color="#f0a500" />
      </View>
    );
  }

  // Swap entire stack based on auth state
  return user ? <AppStack /> : <AuthStack />;
}