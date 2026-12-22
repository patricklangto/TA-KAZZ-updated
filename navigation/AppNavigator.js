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
import Save from '../screens/Tabbar/Save';
import RouteForm from '../screens/RouteFormScreen';
const Stack = createStackNavigator();

// ── Unauthenticated screens (Landing → Login → SignUp) ──
function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Landing" component={LandingScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
    </Stack.Navigator>
  );
}

// ── Authenticated screens ──
function AppStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Profile" component={Profile}/>
      <Stack.Screen name="Edit" component={Edit}/>
      <Stack.Screen name='Plan' component={Planner}/>
      <Stack.Screen name='Save' component={Save}/>
      <Stack.Screen name='RouteForm' component={RouteForm}/>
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