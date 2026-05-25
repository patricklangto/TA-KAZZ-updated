import React from 'react';
import MapView, { Marker } from 'react-native-maps';
import { StyleSheet, View } from 'react-native';

export default function AppMap() {
  return (
    <View style={styles.container}>
      <MapView 
        style={styles.map}
        initialRegion={{
          latitude: 10.6765, // Example: Bacolod region coordinates
          longitude: 122.9509,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        }}
      >
        <Marker coordinate={{ latitude: 10.6765, longitude: 122.9509 }} title="Trail Start" />
      </MapView>
    </View>
  );
}
const styles = StyleSheet.create({ container: { flex: 1 }, map: { ...StyleSheet.absoluteFillObject } });