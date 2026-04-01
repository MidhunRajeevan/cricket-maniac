import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { isLoggedIn } from '../../store/authStore';

export default function SplashScreen({ navigation }) {
  const fadeAnim = new Animated.Value(0);
  const scaleAnim = new Animated.Value(0.8);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 6, useNativeDriver: true }),
    ]).start();

    setTimeout(async () => {
      const loggedIn = await isLoggedIn();
      if (loggedIn) {
        navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Main' }] });
      } else {
        navigation.replace('Login');
      }
    }, 2200);
  }, []);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.logoContainer, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <View style={styles.logoBall}>
          <Text style={styles.logoEmoji}>🏏</Text>
        </View>
        <Text style={styles.appName}>Cricket Maniac</Text>
        <Text style={styles.tagline}>Your Club. Your Game.</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  logoContainer: { alignItems: 'center' },
  logoBall: { width: 100, height: 100, borderRadius: 50, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  logoEmoji: { fontSize: 52 },
  appName: { fontSize: typography.sizes.display, fontWeight: typography.weights.extrabold, color: colors.textLight, letterSpacing: 1 },
  tagline: { fontSize: typography.sizes.base, color: 'rgba(255,255,255,0.75)', marginTop: 8, letterSpacing: 0.5 },
});
