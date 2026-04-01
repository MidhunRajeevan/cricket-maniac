import { Platform } from 'react-native';

// iOS Simulator → localhost, Android Emulator → 10.0.2.2, physical device → LAN IP
const getDefaultApiUrl = () => {
  if (Platform.OS === 'android') return 'http://10.0.2.2:3000';
  return 'http://localhost:3000';
};

export const API_URL = process.env.EXPO_PUBLIC_API_URL || getDefaultApiUrl();
