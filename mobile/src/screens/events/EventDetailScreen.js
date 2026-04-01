import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  Alert, RefreshControl,
} from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getEventById, rsvpEvent } from '../../api/events.api';

const RSVP_OPTIONS = [
  { key: 'going', label: 'Going', variant: 'primary' },
  { key: 'maybe', label: 'Maybe', variant: 'secondary' },
  { key: 'not_going', label: "Can't Go", variant: 'outline' },
];

export default function EventDetailScreen({ route }) {
  const { eventId } = route.params;
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [rsvpLoading, setRsvpLoading] = useState(false);

  const load = async () => {
    try {
      const res = await getEventById(eventId);
      setEvent(res.data.data?.event || res.data.data);
    } catch {
      Alert.alert('Error', 'Failed to load event details');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleRsvp = async (status) => {
    setRsvpLoading(true);
    try {
      const res = await rsvpEvent(eventId, status);
      const msg = res.data.message || 'RSVP updated';
      Alert.alert('Done', msg);
      load();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update RSVP';
      Alert.alert('Error', msg);
    } finally {
      setRsvpLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!event) return null;

  const isUpcoming = event.status === 'upcoming' || event.status === 'scheduled';
  const isPaid = event.is_paid && event.ticket_price > 0;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.badgeRow}>
          <View style={styles.typePill}>
            <Text style={styles.typeText}>{event.event_type?.replace(/_/g, ' ')}</Text>
          </View>
          <Badge label={event.status} status={event.status} />
        </View>
        <Text style={styles.title}>{event.title}</Text>
        {event.description ? <Text style={styles.description}>{event.description}</Text> : null}
        <Text style={styles.meta}>📅 {new Date(event.scheduled_at).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</Text>
        {event.venue ? <Text style={styles.meta}>📍 {event.venue}</Text> : null}
        {isPaid ? <Text style={styles.ticketPrice}>🎫 ₹{event.ticket_price} per person</Text> : <Text style={styles.free}>✅ Free Event</Text>}
      </View>

      {/* Attendance */}
      <Card style={styles.section}>
        <View style={styles.attendanceRow}>
          <View style={styles.attendanceStat}>
            <Text style={styles.attendanceNum}>{event.going_count || 0}</Text>
            <Text style={styles.attendanceLabel}>Going</Text>
          </View>
          <View style={styles.attendanceDivider} />
          <View style={styles.attendanceStat}>
            <Text style={styles.attendanceNum}>{event.maybe_count || 0}</Text>
            <Text style={styles.attendanceLabel}>Maybe</Text>
          </View>
          <View style={styles.attendanceDivider} />
          <View style={styles.attendanceStat}>
            <Text style={styles.attendanceNum}>{event.max_attendees || '∞'}</Text>
            <Text style={styles.attendanceLabel}>Capacity</Text>
          </View>
        </View>
      </Card>

      {/* Your current RSVP */}
      {event.my_rsvp ? (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Your RSVP</Text>
          <Badge label={event.my_rsvp} status={event.my_rsvp} />
        </Card>
      ) : null}

      {/* RSVP Actions */}
      {isUpcoming && (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>RSVP</Text>
          {isPaid && <Text style={styles.sub}>Selecting "Going" will initiate payment of ₹{event.ticket_price}</Text>}
          <View style={styles.rsvpRow}>
            {RSVP_OPTIONS.map(opt => (
              <Button
                key={opt.key}
                title={opt.label}
                variant={event.my_rsvp === opt.key ? 'primary' : opt.variant}
                onPress={() => handleRsvp(opt.key)}
                loading={rsvpLoading}
                style={styles.rsvpBtn}
              />
            ))}
          </View>
        </Card>
      )}

      {/* Event Info */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Details</Text>
        <InfoRow label="Type" value={event.event_type?.replace(/_/g, ' ')} />
        <InfoRow label="Status" value={event.status} />
        {event.organizer ? <InfoRow label="Organizer" value={event.organizer} /> : null}
        {event.dress_code ? <InfoRow label="Dress Code" value={event.dress_code} /> : null}
        {event.notes ? <InfoRow label="Notes" value={event.notes} /> : null}
      </Card>

      <View style={{ height: spacing.xxl }} />
    </ScrollView>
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
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  typePill: { backgroundColor: '#E8F5E9', paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: 12 },
  typeText: { fontSize: typography.sizes.xs, color: colors.primary, fontWeight: typography.weights.semibold, textTransform: 'capitalize' },
  title: { fontSize: typography.sizes.xl, fontWeight: typography.weights.bold, color: colors.text, marginBottom: spacing.sm },
  description: { fontSize: typography.sizes.md, color: colors.textSecondary, lineHeight: 22, marginBottom: spacing.sm },
  meta: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: 2 },
  ticketPrice: { fontSize: typography.sizes.md, color: colors.secondary, fontWeight: typography.weights.semibold, marginTop: spacing.sm },
  free: { fontSize: typography.sizes.md, color: colors.success, fontWeight: typography.weights.semibold, marginTop: spacing.sm },
  section: { marginHorizontal: spacing.base, marginBottom: spacing.md },
  sectionTitle: { fontSize: typography.sizes.base, fontWeight: typography.weights.bold, color: colors.text, marginBottom: spacing.md },
  attendanceRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  attendanceStat: { alignItems: 'center', flex: 1 },
  attendanceNum: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.extrabold, color: colors.primary },
  attendanceLabel: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: 2 },
  attendanceDivider: { width: 1, height: 40, backgroundColor: colors.divider },
  sub: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginBottom: spacing.md },
  rsvpRow: { flexDirection: 'row', gap: spacing.sm },
  rsvpBtn: { flex: 1 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.divider },
  infoLabel: { fontSize: typography.sizes.sm, color: colors.textSecondary, textTransform: 'capitalize' },
  infoValue: { fontSize: typography.sizes.sm, color: colors.text, fontWeight: typography.weights.medium, textTransform: 'capitalize', flexShrink: 1, textAlign: 'right' },
});
