import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity, TextInput } from 'react-native';
import Toast from 'react-native-toast-message';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { sendOTP, verifyOTP, register } from '../../api/auth.api';

const POSITIONS = ['batter', 'bowler', 'all_rounder', 'wicket_keeper', 'batting_all_rounder', 'bowling_all_rounder'];

// Step 1 — enter phone + send OTP
// Step 2 — enter OTP to verify
// Step 3 — fill name / position / password and submit

export default function RegisterScreen({ navigation, route }) {
  const prefillPhone = route.params?.phone || '';

  const [step, setStep] = useState(prefillPhone ? 3 : 1);
  const [phone, setPhone] = useState(prefillPhone);
  const [otp, setOtp] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [form, setForm] = useState({ name: '', address: '', cricket_position: 'batter', password: '', confirmPassword: '' });

  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [registering, setRegistering] = useState(false);

  const otpRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => () => clearInterval(timerRef.current), []);

  const startCountdown = () => {
    setCountdown(60);
    timerRef.current = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) { clearInterval(timerRef.current); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  const set = (key, val) => setForm(prev => ({ ...prev, [key]: val }));

  // ── Step 1: send OTP ──────────────────────────────────────────────
  const handleSendOTP = async () => {
    if (!phone || phone.length !== 10) {
      Toast.show({ type: 'error', text1: 'Invalid phone', text2: 'Enter a 10-digit number' });
      return;
    }
    setSendingOtp(true);
    try {
      await sendOTP(phone);
      Toast.show({ type: 'success', text1: 'OTP Sent!', text2: 'Check your backend logs for the code' });
      startCountdown();
      setStep(2);
      setTimeout(() => otpRef.current?.focus(), 300);
    } catch (err) {
      Toast.show({ type: 'error', text1: 'Failed to send OTP', text2: err.response?.data?.message || 'Try again' });
    } finally {
      setSendingOtp(false);
    }
  };

  // ── Step 2: verify OTP ────────────────────────────────────────────
  const handleVerifyOTP = async () => {
    if (otp.length !== 6) {
      Toast.show({ type: 'error', text1: 'Invalid OTP', text2: 'Enter the 6-digit code' });
      return;
    }
    setVerifyingOtp(true);
    try {
      const res = await verifyOTP(phone, otp);
      if (res.data.data?.verified) {
        Toast.show({ type: 'success', text1: 'Phone verified!' });
        setStep(3);
      }
    } catch (err) {
      Toast.show({ type: 'error', text1: 'Verification failed', text2: err.response?.data?.message || 'Invalid OTP' });
    } finally {
      setVerifyingOtp(false);
    }
  };

  // ── Step 3: register ──────────────────────────────────────────────
  const handleRegister = async () => {
    if (!form.name || !form.address || !form.password) {
      Toast.show({ type: 'error', text1: 'Missing fields', text2: 'Please fill all required fields' });
      return;
    }
    if (form.password !== form.confirmPassword) {
      Toast.show({ type: 'error', text1: 'Passwords do not match' });
      return;
    }
    if (form.password.length < 6) {
      Toast.show({ type: 'error', text1: 'Password too short', text2: 'Minimum 6 characters' });
      return;
    }
    setRegistering(true);
    try {
      await register({ phone, name: form.name, address: form.address, cricket_position: form.cricket_position, password: form.password });
      Toast.show({ type: 'success', text1: 'Registration submitted!', text2: 'Awaiting admin approval.' });
      setTimeout(() => navigation.replace('Login'), 2500);
    } catch (err) {
      Toast.show({ type: 'error', text1: 'Registration failed', text2: err.response?.data?.message || 'Please try again' });
    } finally {
      setRegistering(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        {/* Progress dots */}
        <View style={styles.steps}>
          {[1, 2, 3].map(s => (
            <View key={s} style={[styles.dot, step >= s && styles.dotActive]} />
          ))}
        </View>

        {/* ── Step 1: Phone ── */}
        {step === 1 && (
          <>
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>Enter your mobile number to get started</Text>
            <Input
              label="Phone Number *"
              placeholder="10-digit mobile number"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              maxLength={10}
            />
            <Button title="Send OTP" onPress={handleSendOTP} loading={sendingOtp} style={styles.button} />
          </>
        )}

        {/* ── Step 2: OTP ── */}
        {step === 2 && (
          <>
            <Text style={styles.title}>Verify Phone</Text>
            <Text style={styles.subtitle}>OTP sent to <Text style={styles.phoneHighlight}>{phone}</Text></Text>
            <Text style={styles.hint}>Check your backend terminal for the OTP code</Text>
            <Text style={styles.label}>Enter OTP</Text>
            <TextInput
              ref={otpRef}
              style={styles.otpInput}
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="• • • • • •"
              placeholderTextColor={colors.border}
              textAlign="center"
            />
            <Button title="Verify OTP" onPress={handleVerifyOTP} loading={verifyingOtp} style={styles.button} />
            <View style={styles.resendRow}>
              {countdown > 0 ? (
                <Text style={styles.countdown}>Resend in <Text style={styles.countdownNum}>{countdown}s</Text></Text>
              ) : (
                <TouchableOpacity onPress={handleSendOTP}>
                  <Text style={styles.resend}>Resend OTP</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => { setStep(1); setOtp(''); }}>
                <Text style={styles.changePhone}>Change number</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* ── Step 3: Details ── */}
        {step === 3 && (
          <>
            <Text style={styles.title}>Your Details</Text>
            <Text style={styles.subtitle}>
              Registering as <Text style={styles.phoneHighlight}>{phone}</Text>
            </Text>

            <Input label="Full Name *" placeholder="Your full name" value={form.name} onChangeText={v => set('name', v)} autoCapitalize="words" />
            <Input label="Address *" placeholder="Your city / area" value={form.address} onChangeText={v => set('address', v)} />

            <Text style={styles.pickerLabel}>Cricket Position *</Text>
            <View style={styles.positionGrid}>
              {POSITIONS.map(pos => (
                <TouchableOpacity
                  key={pos}
                  style={[styles.positionChip, form.cricket_position === pos && styles.positionChipActive]}
                  onPress={() => set('cricket_position', pos)}
                >
                  <Text style={[styles.positionText, form.cricket_position === pos && styles.positionTextActive]}>
                    {pos.replace(/_/g, ' ')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Input label="Password *" placeholder="Min 6 characters" value={form.password} onChangeText={v => set('password', v)} secureTextEntry />
            <Input label="Confirm Password *" placeholder="Repeat password" value={form.confirmPassword} onChangeText={v => set('confirmPassword', v)} secureTextEntry />

            <Button title="Create Account" onPress={handleRegister} loading={registering} style={styles.button} />
          </>
        )}

        <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.link}>
          <Text style={styles.linkText}>Already a member? <Text style={styles.linkBold}>Login</Text></Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingTop: spacing.xl },
  steps: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, marginBottom: spacing.xl },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.border },
  dotActive: { backgroundColor: colors.primary },
  title: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.bold, color: colors.text, marginBottom: spacing.xs },
  subtitle: { fontSize: typography.sizes.md, color: colors.textSecondary, marginBottom: spacing.lg },
  phoneHighlight: { color: colors.primary, fontWeight: typography.weights.semibold },
  hint: { fontSize: typography.sizes.sm, color: colors.warning, backgroundColor: '#FFF8E1', padding: spacing.sm, borderRadius: 8, marginBottom: spacing.md },
  label: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium, color: colors.text, marginBottom: spacing.xs },
  otpInput: {
    fontSize: typography.sizes.xxxl,
    fontWeight: typography.weights.bold,
    letterSpacing: 12,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    color: colors.text,
    marginBottom: spacing.md,
  },
  resendRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  countdown: { fontSize: typography.sizes.sm, color: colors.textSecondary },
  countdownNum: { color: colors.primary, fontWeight: typography.weights.bold },
  resend: { fontSize: typography.sizes.sm, color: colors.primary, fontWeight: typography.weights.semibold },
  changePhone: { fontSize: typography.sizes.sm, color: colors.textSecondary, textDecorationLine: 'underline' },
  pickerLabel: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium, color: colors.text, marginBottom: spacing.sm, marginTop: spacing.xs },
  positionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  positionChip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: 20, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface },
  positionChipActive: { borderColor: colors.primary, backgroundColor: '#E8F5E9' },
  positionText: { fontSize: typography.sizes.sm, color: colors.textSecondary, textTransform: 'capitalize' },
  positionTextActive: { color: colors.primary, fontWeight: typography.weights.semibold },
  button: { marginTop: spacing.sm },
  link: { alignItems: 'center', marginTop: spacing.xl, marginBottom: spacing.xl },
  linkText: { fontSize: typography.sizes.md, color: colors.textSecondary },
  linkBold: { color: colors.primary, fontWeight: typography.weights.semibold },
});
