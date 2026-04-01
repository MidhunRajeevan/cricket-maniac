import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import Toast from 'react-native-toast-message';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Button from '../../components/common/Button';
import { verifyOTP, sendOTP } from '../../api/auth.api';
import { setAuth } from '../../store/authStore';

export default function OTPScreen({ navigation, route }) {
  const { phone } = route.params;
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) { clearInterval(timer); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleVerify = async () => {
    if (otp.length !== 6) {
      Toast.show({ type: 'error', text1: 'Invalid OTP', text2: 'Please enter the 6-digit OTP' });
      return;
    }
    setLoading(true);
    try {
      const res = await verifyOTP(phone, otp);
      if (res.data.data?.verified) {
        Toast.show({ type: 'success', text1: 'Phone verified!' });
        navigation.navigate('Register', { phone });
      }
    } catch (err) {
      Toast.show({ type: 'error', text1: 'Verification failed', text2: err.response?.data?.message || 'Invalid OTP' });
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      await sendOTP(phone);
      setOtp('');
      setCountdown(60);
      Toast.show({ type: 'success', text1: 'OTP resent!' });
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to resend OTP' });
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.content}>
        <Text style={styles.emoji}>📱</Text>
        <Text style={styles.title}>Enter OTP</Text>
        <Text style={styles.subtitle}>OTP sent to <Text style={styles.phone}>{phone}</Text></Text>

        <TextInput
          ref={inputRef}
          style={styles.otpInput}
          value={otp}
          onChangeText={setOtp}
          keyboardType="number-pad"
          maxLength={6}
          placeholder="• • • • • •"
          placeholderTextColor={colors.border}
          textAlign="center"
        />

        <Button title="Verify OTP" onPress={handleVerify} loading={loading} style={styles.button} />

        {countdown > 0 ? (
          <Text style={styles.countdown}>Resend OTP in <Text style={styles.countdownNum}>{countdown}s</Text></Text>
        ) : (
          <TouchableOpacity onPress={handleResend}>
            <Text style={styles.resend}>Resend OTP</Text>
          </TouchableOpacity>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, padding: spacing.lg, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 56, marginBottom: spacing.md },
  title: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.bold, color: colors.text, marginBottom: spacing.xs },
  subtitle: { fontSize: typography.sizes.md, color: colors.textSecondary, marginBottom: spacing.xl },
  phone: { color: colors.primary, fontWeight: typography.weights.semibold },
  otpInput: { fontSize: typography.sizes.xxxl, fontWeight: typography.weights.bold, letterSpacing: 12, borderBottomWidth: 2, borderColor: colors.primary, paddingVertical: spacing.md, width: '80%', color: colors.text, marginBottom: spacing.xl },
  button: { width: '100%' },
  countdown: { marginTop: spacing.lg, fontSize: typography.sizes.md, color: colors.textSecondary },
  countdownNum: { color: colors.primary, fontWeight: typography.weights.bold },
  resend: { marginTop: spacing.lg, fontSize: typography.sizes.md, color: colors.primary, fontWeight: typography.weights.semibold },
});
