import 'dotenv/config';

export default {
  owner: "leuterio",
  name: "Ta-Kazz",
  slug: "ta-kazz",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/takazz-icon.png",
  userInterfaceStyle: "light",
  newArchEnabled: true,
  splash: {
    image: "./assets/takazz-icon.png",
    resizeMode: "contain",
    backgroundColor: "#0A2416"
  },
  ios: {
    supportsTablet: true
  },
  android: {
    adaptiveIcon: {
      foregroundImage: "./assets/takazz-icon.png",
      backgroundColor: "#0A2416"
    },
    package: "com.takazz.app",
    edgeToEdgeEnabled: true,
    // Add this config block right here!
    config: {
      googleMaps: {
        apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY
      }
    }
  },
  web: {
    favicon: "./assets/favicon.png"
  },
  plugins: [
    "expo-font",
    [
      "expo-location",
      {
        locationWhenInUsePermission: "Allow the app to access your location."
      }
    ],
    [
      "expo-image-picker",
      {
        photosPermission: "Allow the app to open your photos so you can add a landmark picture.",
        cameraPermission: false,
        microphonePermission: false
      }
    ],
    "@react-native-community/datetimepicker"
  ],
  extra: {
    firebaseApiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    firebaseAuthDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    firebaseProjectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    firebaseStorageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    firebaseMessagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    firebaseAppId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    eas: {
      projectId: "0f596780-6d78-45ae-995c-6a531e4af6a9"
    }
  }
};