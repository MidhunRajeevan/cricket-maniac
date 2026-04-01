import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TextInput, Alert, RefreshControl, KeyboardAvoidingView, Platform,
} from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getCauseById, getCauseSummary, contribute, confirmContribution } from '../../api/charity.api';

export default function CauseDetailScreen({ route }) {
  const { causeId } = route.params;
  const [cause, setCause] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [contributing, setContributing] = useState(false);

  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [anonymous, setAnonymous] = useState(false);

  const load = async () => {
    try {
      const [causeRes, summaryRes] = await Promise.all([
        getCauseById(causeId),
        getCauseSummary(causeId),
      ]);
      setCause(causeRes.data.data?.cause || causeRes.data.data);
      setSummary(summaryRes.data.data);
    } catch {
      Alert.alert('Error', 'Failed to load cause details');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleContribute = async () => {
    const amt = parseFloat(amount);
    if (!amt || amt < 1) {
      Alert.alert('Invalid', 'Enter a valid amount');
      return;
    }
    setContributing(true);
    try {
      const res = await contribute(causeId, amt, note || null, anonymous);
      const data = res.data.data;

      // Mock payment flow (no Razorpay keys in dev)
      if (data.order_id?.startsWith('mock_order_')) {
        await confirmContribution(causeId, {
          contribution_id: data.contribution_id,
          razorpay_order_id: data.order_id,
          razorpay_payment_id: `mock_pay_${Date.now()}`,
          razorpay_signature: 'mock_signature',
        });
        Alert.alert('Thank you!', `Your contribution of ₹${amt} has been recorded.`);
        setAmount('');
        setNote('');
        load();
      } else {
        // Real Razorpay — inform user to use payment gateway
        Alert.alert('Payment Initiated', `Order created: ${data.order_id}. Complete payment in Razorpay.`);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Contribution failed';
      Alert.alert('Error', msg);
    } finally {
      setContributing(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!cause) return null;

  const progress = cause.target_amount
    ? Math.min((parseFloat(cause.collected_amount || 0) / parseFloat(cause.target_amount)) * 100, 100)
    : 0;
  const isActive = cause.status === 'active';
  const contributors = summary?.topContributors || [];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.badgeRow}>
            <Badge label={cause.status} status={cause.status} />
          </View>
          <Text style={styles.title}>{cause.title}</Text>
          {cause.description ? <Text style={styles.description}>{cause.description}</Text> : null}
          {cause.beneficiary_name ? <Text style={styles.beneficiary}>Beneficiary: {cause.beneficiary_name}</Text> : null}
        </View>

        {/* Progress */}
        {cause.target_amount && (
          <Card style={styles.section}>
            <View style={styles.amountRow}>
              <View>
                <Text style={styles.collected}>₹{parseFloat(cause.collected_amount || 0).toLocaleString('en-IN')}</Text>
                <Text style={styles.collectedLabel}>raised</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.target}>₹{parseFloat(cause.target_amount).toLocaleString('en-IN')}</Text>
                <Text style={styles.targetLabel}>goal</Text>
              </View>
            </View>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.progressText}>{progress.toFixed(1)}% funded</Text>
            {contributors.length > 0 && (
              <Text style={styles.sub}>{contributors.length} contributor{contributors.length !== 1 ? 's' : ''}</Text>
            )}
          </Card>
        )}

        {/* Contribute Form */}
        {isActive && (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Contribute</Text>
            <Text style={styles.fieldLabel}>Amount (₹)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              placeholder="e.g. 500"
              placeholderTextColor={colors.textSecondary}
              value={amount}
              onChangeText={setAmount}
            />
            <Text style={styles.fieldLabel}>Note (optional)</Text>
            <TextInput
              style={[styles.input, styles.inputMultiline]}
              placeholder="Add a message..."
              placeholderTextColor={colors.textSecondary}
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={2}
            />
            <Button
              title={anonymous ? 'Contribute Anonymously' : 'Contribute'}
              onPress={handleContribute}
              loading={contributing}
              style={{ marginBottom: spacing.sm }}
            />
            <Button
              title={anonymous ? '✓ Anonymous' : 'Contribute Anonymously'}
              variant="outline"
              onPress={() => setAnonymous(!anonymous)}
            />
          </Card>
        )}

        {/* Recent Contributors */}
        {contributors.length > 0 && (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Contributors</Text>
            {contributors.map((c, i) => (
              <View key={i} style={styles.contributorRow}>
                <Text style={styles.contributorName}>{c.is_anonymous ? 'Anonymous' : c.name}</Text>
                <Text style={styles.contributorAmount}>₹{parseFloat(c.amount).toLocaleString('en-IN')}</Text>
              </View>
            ))}
          </Card>
        )}

        {/* Cause Info */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          {cause.start_date ? <InfoRow label="Start Date" value={new Date(cause.start_date).toLocaleDateString('en-IN')} /> : null}
          {cause.end_date ? <InfoRow label="End Date" value={new Date(cause.end_date).toLocaleDateString('en-IN')} /> : null}
          {cause.contact_person ? <InfoRow label="Contact" value={cause.contact_person} /> : null}
          {cause.contact_phone ? <InfoRow label="Phone" value={cause.contact_phone} /> : null}
        </Card>

        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function InfoRow({ label, value }) {
  if (!value) return null;
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.surface, padding: spacing.base, marginBottom: spacing.md },
  badgeRow: { marginBottom: spacing.sm },
  title: { fontSize: typography.sizes.xl, fontWeight: typography.weights.bold, color: colors.text, marginBottom: spacing.sm },
  description: { fontSize: typography.sizes.md, color: colors.textSecondary, lineHeight: 22, marginBottom: spacing.sm },
  beneficiary: { fontSize: typography.sizes.sm, color: colors.primary, fontWeight: typography.weights.medium },
  section: { marginHorizontal: spacing.base, marginBottom: spacing.md },
  sectionTitle: { fontSize: typography.sizes.base, fontWeight: typography.weights.bold, color: colors.text, marginBottom: spacing.md },
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  collected: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.extrabold, color: colors.primary },
  collectedLabel: { fontSize: typography.sizes.sm, color: colors.textSecondary },
  target: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.textSecondary },
  targetLabel: { fontSize: typography.sizes.sm, color: colors.textSecondary, textAlign: 'right' },
  progressBar: { height: 10, backgroundColor: colors.border, borderRadius: 5, overflow: 'hidden', marginVertical: spacing.sm },
  progressFill: { height: '100%', backgroundColor: colors.primaryLight, borderRadius: 5 },
  progressText: { fontSize: typography.sizes.md, fontWeight: typography.weights.semibold, color: colors.primary },
  sub: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: 2 },
  fieldLabel: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginBottom: spacing.xs, marginTop: spacing.sm },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: spacing.md, fontSize: typography.sizes.md, color: colors.text, backgroundColor: colors.background, marginBottom: spacing.sm },
  inputMultiline: { height: 72, textAlignVertical: 'top' },
  contributorRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider },
  contributorName: { fontSize: typography.sizes.md, color: colors.text, fontWeight: typography.weights.medium },
  contributorAmount: { fontSize: typography.sizes.md, color: colors.primary, fontWeight: typography.weights.bold },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.divider },
  infoLabel: { fontSize: typography.sizes.sm, color: colors.textSecondary },
  infoValue: { fontSize: typography.sizes.sm, color: colors.text, fontWeight: typography.weights.medium },
});
