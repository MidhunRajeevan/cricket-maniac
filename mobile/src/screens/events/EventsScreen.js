import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { getAllEvents } from '../../api/events.api';

export default function EventsScreen({ navigation }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await getAllEvents();
      setEvents(res.data.data?.events || []);
    } catch {} finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <FlatList
      data={events}
      keyExtractor={e => e.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      ListEmptyComponent={<EmptyState icon="🎉" title="No events" message="Events will be announced soon" />}
      renderItem={({ item }) => (
        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('EventDetail', { eventId: item.id })}>
          <View style={styles.cardTop}>
            <View style={styles.eventType}>
              <Text style={styles.eventTypeText}>{item.event_type?.replace(/_/g, ' ')}</Text>
            </View>
            <Badge label={item.status} status={item.status} />
          </View>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.meta}>📅 {new Date(item.scheduled_at).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</Text>
          {item.venue && <Text style={styles.meta}>📍 {item.venue}</Text>}
          <View style={styles.footer}>
            <Text style={styles.rsvp}>👥 {item.going_count || 0} going</Text>
            {item.is_paid && <Text style={styles.paid}>🎫 ₹{item.ticket_price}</Text>}
          </View>
        </TouchableOpacity>
      )}
      contentContainerStyle={styles.list}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.base, backgroundColor: colors.background },
  card: { backgroundColor: colors.surface, borderRadius: 12, padding: spacing.base, marginBottom: spacing.md, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  eventType: { backgroundColor: '#E8F5E9', paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: 10 },
  eventTypeText: { fontSize: typography.sizes.xs, color: colors.primary, textTransform: 'capitalize', fontWeight: typography.weights.medium },
  title: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.text, marginBottom: spacing.xs },
  meta: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: 2 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  rsvp: { fontSize: typography.sizes.sm, color: colors.primaryLight },
  paid: { fontSize: typography.sizes.sm, color: colors.secondary, fontWeight: typography.weights.semibold },
});
