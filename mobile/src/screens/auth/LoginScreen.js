import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import Toast from 'react-native-toast-message';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { login } from '../../api/auth.api';
import { setAuth } from '../../store/authStore';

export default function LoginScreen({ navigation }) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!phone || phone.length !== 10) {
      Toast.show({ type: 'error', text1: 'Invalid phone number', text2: 'Enter a 10-digit number' });
      return;
    }
    if (!password) {
      Toast.show({ type: 'error', text1: 'Password required', text2: 'Enter your password' });
      return;
    }
    setLoading(true);
    try {
      const res = await login(phone, password);
      const { member, accessToken, refreshToken } = res.data.data;
      await setAuth(accessToken, refreshToken, member);
      navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Main' }] });
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed. Check your credentials.';
      Toast.show({ type: 'error', text1: 'Login failed', text2: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.emoji}>🏏</Text>
          <Text style={styles.title}>Cricket Maniac</Text>
          <Text style={styles.subtitle}>Sign in to your club</Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Phone Number"
            placeholder="10-digit mobile number"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            maxLength={10}
          />
          <Input
            label="Password"
            placeholder="Your password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          <Button title="Login" onPress={handleLogin} loading={loading} style={styles.button} />

          <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.link}>
            <Text style={styles.linkText}>New member? <Text style={styles.linkBold}>Register here</Text></Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, padding: spacing.lg },
  header: { alignItems: 'center', paddingVertical: spacing.xxxl },
  emoji: { fontSize: 64, marginBottom: spacing.md },
  title: { fontSize: typography.sizes.xxxl, fontWeight: typography.weights.extrabold, color: colors.primary },
  subtitle: { fontSize: typography.sizes.base, color: colors.textSecondary, marginTop: spacing.xs },
  form: { backgroundColor: colors.surface, borderRadius: 16, padding: spacing.lg, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 4 },
  button: { marginTop: spacing.sm },
  link: { alignItems: 'center', marginTop: spacing.lg },
  linkText: { fontSize: typography.sizes.md, color: colors.textSecondary },
  linkBold: { color: colors.primary, fontWeight: typography.weights.semibold },
});
