import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { AppScreen, Card, Title, Pill, Button } from './UI';
import { fetchNotifications, markNotificationRead, markAllAlertsRead } from '../services/data';

export default function RoleNotificationsScreen({ roleName, onBack }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [notifications, setNotifications] = useState([]);

  const loadData = async () => {
    try {
      setError(null);
      const res = await fetchNotifications();
      const list = Array.isArray(res) ? res : (Array.isArray(res?.items) ? res.items : []);
      setNotifications(list);
    } catch (e) {
      setError(e.message || 'Unable to load notifications.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleRefresh = () => { setRefreshing(true); loadData(); };

  const handleMarkRead = async (notif) => {
    const id = notif._id || notif.id;
    if (!id) return;
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => ((n._id || n.id) === id ? { ...n, read: true, isRead: true } : n))
      );
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to mark notification as read.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllAlertsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true, isRead: true })));
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to mark all notifications as read.');
    }
  };

  const isUnread = (n) => !n.read && !n.isRead;

  const unreadCount = notifications.filter(isUnread).length;

  if (loading && !refreshing) {
    return (
      <AppScreen>
        {onBack && <Button kind="secondary" title="← Back" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 36, marginBottom: 8 }} />}
        <Title sub={`${roleName || 'Role'} Notifications`}>Notifications</Title>
        <View style={s.centered}>
          <ActivityIndicator size="large" color="#0284c7" />
          <Text style={s.stateText}>Loading notifications...</Text>
        </View>
      </AppScreen>
    );
  }

  if (error && notifications.length === 0) {
    return (
      <AppScreen>
        {onBack && <Button kind="secondary" title="← Back" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 36, marginBottom: 8 }} />}
        <Title sub={`${roleName || 'Role'} Notifications`}>Notifications</Title>
        <View style={s.centered}>
          <Text style={s.errorTitle}>Connection Failed</Text>
          <Text style={s.errorSub}>{error}</Text>
          <Button kind="primary" title="🔄 Retry" onPress={loadData} style={{ marginTop: 12 }} />
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      {onBack && <Button kind="secondary" title="← Back" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 36, marginBottom: 8 }} />}
      <View style={s.headerRow}>
        <Title sub={`${unreadCount} unread`}>Notifications</Title>
        {unreadCount > 0 && (
          <TouchableOpacity style={s.markAllBtn} onPress={handleMarkAllRead}>
            <Text style={s.markAllText}>Mark All Read</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        contentContainerStyle={s.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      >
        {notifications.length === 0 ? (
          <Card style={s.emptyCard}>
            <Text style={s.emptyEmoji}>🔔</Text>
            <Text style={s.emptyTitle}>No Notifications</Text>
            <Text style={s.emptySub}>New alerts and updates will appear here.</Text>
          </Card>
        ) : (
          notifications.map((notif, idx) => {
            const unread = isUnread(notif);
            return (
              <TouchableOpacity
                key={notif._id || notif.id || idx}
                activeOpacity={0.7}
                onPress={() => unread && handleMarkRead(notif)}
              >
                <Card style={[s.notifCard, unread && s.notifCardUnread]}>
                  <View style={s.notifTop}>
                    <View style={s.notifIdentity}>
                      {unread && <View style={s.unreadDot} />}
                      <Text style={[s.notifTitle, unread && s.notifTitleUnread]}>
                        {notif.title || notif.type || 'Notification'}
                      </Text>
                    </View>
                    <Pill tone={unread ? 'blue' : 'gray'}>{unread ? 'New' : 'Read'}</Pill>
                  </View>
                  <Text style={s.notifMsg} numberOfLines={3}>
                    {notif.message || notif.body || notif.description || ''}
                  </Text>
                  {(notif.caseId || notif.sampleId || notif.animalId) && (
                    <View style={s.notifMeta}>
                      {notif.caseId && <Text style={s.metaTag}>Case: {notif.caseId}</Text>}
                      {notif.sampleId && <Text style={s.metaTag}>Sample: {notif.sampleId}</Text>}
                      {notif.animalId && <Text style={s.metaTag}>Animal: {notif.animalId}</Text>}
                    </View>
                  )}
                  <Text style={s.notifDate}>
                    {notif.createdAt ? new Date(notif.createdAt).toLocaleString() : ''}
                  </Text>
                </Card>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  stateText: { fontSize: 13, color: '#64748b', marginTop: 10 },
  errorTitle: { fontSize: 16, fontWeight: '700', color: '#b91c1c' },
  errorSub: { fontSize: 13, color: '#64748b', textAlign: 'center', marginTop: 6 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  markAllBtn: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#0284c7', borderRadius: 8 },
  markAllText: { fontSize: 11, fontWeight: '700', color: '#ffffff' },
  listContent: { gap: 8, paddingBottom: 32 },
  emptyCard: { alignItems: 'center', padding: 28, gap: 6 },
  emptyEmoji: { fontSize: 36 },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: '#1e293b' },
  emptySub: { fontSize: 12, color: '#64748b', textAlign: 'center' },
  notifCard: { gap: 6 },
  notifCardUnread: { borderLeftWidth: 3, borderLeftColor: '#0284c7', backgroundColor: '#f0f9ff' },
  notifTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  notifIdentity: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#0284c7' },
  notifTitle: { fontSize: 13, fontWeight: '600', color: '#334155' },
  notifTitleUnread: { fontWeight: '700', color: '#0f172a' },
  notifMsg: { fontSize: 12, color: '#475569', lineHeight: 18 },
  notifMeta: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  metaTag: { fontSize: 10, color: '#0284c7', fontWeight: '600', backgroundColor: '#e0f2fe', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  notifDate: { fontSize: 10, color: '#94a3b8' },
});
