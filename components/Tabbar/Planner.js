import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

const Planner = ({navigation}) => {
  return (
    <View style={styles.container}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate('Home')}>
            <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
      <Text style={styles.text}>This is PlannerTab</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  text: {
    fontSize: 18,
    color: '#000',
  },
    backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 8, // Enlarges tap target zone for mobile screens
  },
  backText: {
    color: '#000000',//COLORS.accent, // #000000
    fontSize: 34,
    fontWeight: '600',
  },
});

export default Planner;
