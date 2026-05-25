import React from 'react';
import { View, StyleSheet } from 'react-native';

export default function AppMap() {
  return (
    <View style={styles.container}>
      <iframe
        title="Web Map"
        width="100%"
        height="100%"
        style={{ border: 0 }}
        src="https://maps.google.com/maps?q=Bacolod%20City&t=&z=13&ie=UTF8&iwloc=&output=embed"
        allowFullScreen
      />
    </View>
  );
}
const styles = StyleSheet.create({ container: { flex: 1 } });