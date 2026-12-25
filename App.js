
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import AppNavigator from './navigation/AppNavigator';
import { AuthProvider } from './context/AuthContext';
import { SaveProvider } from './context/SaveContext';
import { PlannerProvider } from './context/PlannerContext';
import { CommuteProvider } from './context/CommuteContext';
import { RouteProvider } from './context/RouteContext';
import { VisitedProvider } from './context/VisitedContext';
export default function App() {
  return (
    <AuthProvider>
      <SaveProvider>
        <PlannerProvider>
        <VisitedProvider>
            <RouteProvider>
            <CommuteProvider>
            <NavigationContainer>
            <AppNavigator />
            </NavigationContainer>
            </CommuteProvider>
            </RouteProvider>
        </VisitedProvider>
        </PlannerProvider>
      </SaveProvider>
    </AuthProvider>
  );
}