import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import Toast from 'react-native-toast-message';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { getMemberDues, initiateDuePayment, verifyPayment } from '../../api/payments.api';

export default function PaymentsScreen() {
  const [dues, setDues] = useState({ pending: [], overdue: [], paid: [], totalOwed: 0 });
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('dues');
  const [paying, setPaying] = useState(null);

  const loadDues = async () => {
    try {
      const res = await getMemberDues();
      setDues(res.data.data || { pending: [], overdue: [], paid: [], totalOwed: 0 });
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { loadDues(); }, []);

  const handlePay = async (due) => {
    setPaying(due.id);
    try {
      const res = await initiateDuePayment(due.id);
      const { payment, razorpayOrder } = res.data.data;

      // Mock payment flow for development
      Alert.alert(
        'Mock Payment',
        `Simulating payment of ₹${due.amount} for ${due.title}\nOrder: ${razorpayOrder.id}`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Pay Now (Mock)',
            onPress: async () => {
              try {
                await verifyPayment({
                  paymentId: payment.id,
                  razorpay_order_id: razorpayOrder.id,
                  razorpay_payment_id: `mock_pay_${Date.now()}`,
                  razorpay_signature: 'mock_sig',
                });
                Toast.show({ type: 'success', text1: 'Payment successful!', text2: `₹${due.amount} paid` });
                loadDues();
              } catch (e) {
                Toast.show({ type: 'error', text1: 'Payment failed' });
              }
            },
          },
        ]
      );
    } catch (e) {
      Toast.show({ type: 'error', text1: 'Failed to initiate payment', text2: e.response?.data?.message });
    } finally { setPaying(null); }
  };

  if (loading) return <LoadingSpinner />;

  const allDues = [...(dues.overdue || []), ...(dues.pending || []), ...(dues.paid || [])];

  return (
    <View style={styles.container}>
      <View style={styles.summary}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>₹{dues.totalOwed || 0}</Text>
          <Text style={styles.summaryLabel}>Outstanding</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{(dues.pending?.length || 0) + (dues.overdue?.length || 0)}</Text>
          <Text style={styles.summaryLabel}>Due</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: colors.success }]}>{dues.paid?.length || 0}</Text>
          <Text style={styles.summaryLabel}>Paid</Text>
        </View>
      </View>

      <FlatList
        data={allDues}
        keyExtractor={d => d.id}
        ListEmptyComponent={<EmptyState icon="💰" title="No dues" message="You're all clear!" />}
        renderItem={({ item }) => (
          <View style={styles.dueCard}>
            <View style={styles.dueInfo}>
              <Text style={styles.dueTitle}>{item.title}</Text>
              <Text style={styles.dueMeta}>Due: {new Date(item.due_date).toLocaleDateString()}</Text>
            </View>
            <View style={styles.dueRight}>
              <Text style={styles.dueAmount}>₹{item.amount}</Text>
              <Badge label={item.status} status={item.status} />
              {['pending', 'overdue'].includes(item.status) && (
                <TouchableOpacity style={styles.payBtn} onPress={() => handlePay(item)}>
                  <Text style={styles.payBtnText}>{paying === item.id ? '...' : 'Pay'}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  summary: { flexDirection: 'row', backgroundColor: colors.primary, padding: spacing.lg },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryValue: { fontSize: typography.sizes.xl, fontWeight: typography.weights.extrabold, color: colors.textLight },
  summaryLabel: { fontSize: typography.sizes.xs, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  list: { padding: spacing.base },
  dueCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 10, padding: spacing.base, marginBottom: spacing.sm, elevation: 1 },
  dueInfo: { flex: 1 },
  dueTitle: { fontSize: typography.sizes.base, fontWeight: typography.weights.semibold, color: colors.text },
  dueMeta: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginTop: 2 },
  dueRight: { alignItems: 'flex-end', gap: spacing.xs },
  dueAmount: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.text },
  payBtn: { backgroundColor: colors.secondary, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: 6, marginTop: spacing.xs },
  payBtnText: { color: colors.textLight, fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold },
});
