import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import { COLORS } from '../../constants/theme';

// 1. Destructured navigation from props here
const SaveTab = ({ navigation }) => {
  return (
    <SafeAreaView style={styles.container}>
      
      {/* Header Container keeps the back button at the top of the screen */}
      <View style={styles.header}>
        {/* 2. Explicitly routing to 'Home' as specified in your Appnavigation setup */}
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate('Home')}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
      </View>

      {/* Body Content Container centers the profile elements */}
      <View style={styles.content}>
        <Text style={styles.text}>This is SaveTab</Text>
      </View>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  }, 
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    width: '100%',
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 30, // Enlarges tap target zone for mobile screens
  },
  backText: {
    color: '#000000',//COLORS.accent, // #000000
    fontSize: 34,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -40, // Offsets the header height slightly for perfect vertical symmetry
  },
  text: {
    fontSize: 18,
    color: '#000',
    fontWeight: '500',
  },
  
});

export default SaveTab;