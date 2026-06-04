// screens/LoginScreen.js
import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  TouchableOpacity, 
  StatusBar 
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../constants/theme'; // Adjust path if needed

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { handleSignIn } = useAuth();
  
const handleLogin = async () => {
    try {
      await handleSignIn(email, password);
      // No manual navigation line needed! The app navigator sees the user update
      // and slides open the Home screen automatically.
    } catch (error) {
      alert("Login Failed: " + error.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Matches the dark green status bar background from your design */}
      <StatusBar barStyle="light-content" backgroundColor="#0a1f14" />
      
      <View style={styles.innerContainer}>
        {/* Top Header / Back Button navigation */}
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate('Landing')}>
          <Text style={styles.backText}>← Home</Text>
        </TouchableOpacity>

        {/* Header Titles */}
        <Text style={styles.titleText}>Welcome back</Text>
        <Text style={styles.subtitleText}>Sign in to access your trail guides.</Text>

        {/* Input fields form */}
        <View style={styles.formGroup}>
          <Text style={styles.inputLabel}>EMAIL</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="Enter your email"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.inputLabel}>PASSWORD</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="Enter password"
            placeholderTextColor={COLORS.textMuted}
            secureTextEntry
          />
        </View>

        {/* Core Accent Action Button */}
        <TouchableOpacity style={styles.primaryButton} onPress={handleLogin}>
          <Text style={styles.buttonText}>Log in</Text>
        </TouchableOpacity>

        {/* Bottom Sign-Up Link Toggle */}
        <TouchableOpacity style={styles.signUpContainer}  onPress={() => navigation.navigate('SignUp')}>
          <Text style={styles.signUpText}>
            No account yet? <Text style={styles.signUpHighlight}>Sign up</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgDeep, // Deep canvas background #0d2b1e
  },
  innerContainer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
    maxWidth: 450,
    alignSelf: 'center',
    width: '100%',
  },
  backButton: {
    marginBottom: 28,
    alignSelf: 'flex-start',
  },
  backText: {
    color: COLORS.accent, // #f0a500
    fontSize: 14,
    fontWeight: '600',
  },
  titleText: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.white,
    fontFamily: 'System', // Swap with custom 'Sora' font when installed
    marginBottom: 6,
  },
  subtitleText: {
    fontSize: 14,
    color: COLORS.textMuted, // #7aaa90
    marginBottom: 36,
    lineHeight: 20,
  },
  formGroup: {
    width: '100%',
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: COLORS.textMuted,
    marginBottom: 8,
  },
  input: {
    width: '100%',
    backgroundColor: COLORS.bgInput,    // #1a4530
    borderColor: COLORS.borderInput,    // #276640
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 14,
    color: COLORS.textLight,            // #a0c4b0
    marginBottom: 20,
  },
  primaryButton: {
    width: '100%',
    backgroundColor: COLORS.accent,     // #f0a500
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  buttonText: {
    color: COLORS.black,
    fontSize: 15,
    fontWeight: '700',
  },
  signUpContainer: {
    marginTop: 24,
    alignItems: 'center',
  },
  signUpText: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  signUpHighlight: {
    color: COLORS.accent,
    fontWeight: '600',
  },
  switchbtn:{
    
  }
});