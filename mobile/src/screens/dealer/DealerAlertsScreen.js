import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { AppScreen, Card, Title, Pill, Button } from '../../components/UI';
import {
  fetchDealerAlerts,
  fetchDealerNotifications,
  markAllDealerNotificationsRead,
} from '../../services/data';

export const DealerAlertsScreen = ({ onBack, onNavigate }) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'critical' | 'warning' | 'info'

  const loadAlerts = async () => {
    try {
      setError(null);
      // Fetch both dealer alert records and platform notifications
      const [alertsRes, notifsRes] = await Promise.all([
        fetchDealerAlerts().catch(() => ({ success: true, data: [] })),
        fetchDealerNotifications().catch(() => ({ success: true, data: [] })),
      ]);

      const rawAlerts = Array.isArray(alertsRes?.data) ? alertsRes.data : [];
      const rawNotifs = Array.isArray(notifsRes?.data) ? notifsRes.data : [];

      // Unify alerts and notifications into normalized list
      const combined = [
        ...rawAlerts.map(a => ({
          id: a._id || a.id || `alert-${Math.random()}`,
          title: a.title || a.subject || 'Safety Alert',
          message: a.message || a.desc || a.body || '',
          severity: (a.severity || a.type || 'critical').toLowerCase(),
          date: a.createdAt || a.timestamp || a.date || new Date().toISOString(),
          read: a.read || false,
          farmerId: a.farmerId || a.farmId,
        })),
        ...rawNotifs.map(n => ({
          id: n._id || n.id || `notif-${Math.random()}`,
          title: n.title || 'Platform Notification',
          message: n.message || n.body || '',
          severity: (n.type === 'error' || n.type === 'alert' || n.priority === 'high')
            ? 'critical'
            : (n.type === 'warning' ? 'warning' : 'info'),
          date: n.createdAt || n.timestamp || new Date().toISOString(),
          read: n.isRead || n.read || false,
          farmerId: n.data?.farmerId || n.farmerId,
        })),
      ];

      // Sort newest first
      combined.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setAlerts(combined);
    } catch (e) {
      console.warn('Failed to load dealer alerts:', e);
      setError('Unable to load safety alerts. Please check connectivity.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadAlerts();
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllDealerNotificationsRead();
      setAlerts(prev => prev.map(a => ({ ...a, read: true })));
      Alert.alert('Updated', 'All notifications and alerts marked as read.');
    } catch (e) {
      Alert.alert('Notice', 'Failed to update alert status on server.');
    }
  };

  const filteredAlerts = alerts.filter(a => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'critical') return a.severity === 'critical' || a.severity === 'danger' || a.severity === 'error';
    if (activeFilter === 'warning') return a.severity === 'warning' || a.severity === 'amber' || a.severity === 'medium';
    if (activeFilter === 'info') return a.severity === 'info' || a.severity === 'low';
    return true;
  });

  const getTone = (sev) => {
    if (sev === 'critical' || sev === 'danger' || sev === 'error') return 'red';
    if (sev === 'warning' || sev === 'amber' || sev === 'medium') return 'amber';
    return 'blue';
  };

  return (
    <AppScreen>
      <View style={s.topNav}>
        {onBack && (
          <Button
            kind="secondary"
            title="← Back"
            onPress={onBack}
            style={{ minHeight: 36, alignSelf: 'flex-start' }}
          />
        )}
        <View style={{ flexDirection: 'row', gap: 6, marginLeft: 'auto' }}>
          <Button
            kind="ghost"
            title="↻ Refresh"
            onPress={handleRefresh}
            style={{ minHeight: 36 }}
          />
          {alerts.some(a => !a.read) && (
            <Button
              kind="secondary"
              title="✓ Mark Read"
              onPress={handleMarkAllRead}
              style={{ minHeight: 36 }}
            />
          )}
        </View>
      </View>

      <Title sub="Real-time AMU withdrawal warnings, quality holds, and platform updates.">
        Safety Alerts
      </Title>

      {/* Filter Tabs */}
      <View style={s.filtersRow}>
        {[
          { key: 'all', label: `All (${alerts.length})` },
          { key: 'critical', label: 'Critical' },
          { key: 'warning', label: 'Warnings' },
          { key: 'info', label: 'Info' },
        ].map(f => (
          <TouchableOpacity
            key={f.key}
            style={[s.filterChip, activeFilter === f.key && s.filterChipActive]}
            onPress={() => setActiveFilter(f.key)}
          >
            <Text style={[s.filterChipText, activeFilter === f.key && s.filterChipTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={s.centerBox}>
          <ActivityIndicator size="large" color="#16a34a" />
          <Text style={s.loadingText}>Syncing safety alerts...</Text>
        </View>
      ) : error ? (
        <Card style={s.errorCard}>
          <Text style={s.errorTitle}>Error Loading Alerts</Text>
          <Text style={s.errorBody}>{error}</Text>
          <Button kind="secondary" title="Retry" onPress={loadAlerts} style={{ marginTop: 12 }} />
        </Card>
      ) : filteredAlerts.length === 0 ? (
        <Card style={s.emptyCard}>
          <Text style={s.emptyEmoji}>🛡️</Text>
          <Text style={s.emptyTitle}>No active safety alerts</Text>
          <Text style={s.emptyDesc}>
            All connected farms have cleared active withdrawal periods. No urgent MRL holds or quality flags reported.
          </Text>
        </Card>
      ) : (
        <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 24 }}>
          {filteredAlerts.map(item => (
            <Card
              key={item.id}
              style={[
                s.alertCard,
                !item.read && s.unreadCard,
                item.severity === 'critical' && s.criticalBorder,
              ]}
            >
              <View style={s.alertHeader}>
                <Pill tone={getTone(item.severity)}>
                  {item.severity.toUpperCase()}
                </Pill>
                <Text style={s.alertDate}>
                  {new Date(item.date).toLocaleDateString()} {new Date(item.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>

              <Text style={s.alertTitle}>{item.title}</Text>
              <Text style={s.alertMsg}>{item.message}</Text>

              {item.farmerId && onNavigate && (
                <TouchableOpacity
                  style={s.actionRow}
                  onPress={() => onNavigate('farmer-safety', item.farmerId)}
                >
                  <Text style={s.actionLink}>View Supplier MRL Dossier →</Text>
                </TouchableOpacity>
              )}
            </Card>
          ))}
        </ScrollView>
      )}
    </AppScreen>
  );
};

const s = StyleSheet.create({
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  filtersRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterChipActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  centerBox: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: '#64748b',
  },
  errorCard: {
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444',
  },
  errorTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#991b1b',
  },
  errorBody: {
    fontSize: 13,
    color: '#b91c1c',
    marginTop: 4,
  },
  emptyCard: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fafc',
  },
  emptyEmoji: {
    fontSize: 36,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 18,
  },
  alertCard: {
    backgroundColor: '#ffffff',
  },
  unreadCard: {
    backgroundColor: '#f0fdf4',
  },
  criticalBorder: {
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444',
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  alertDate: {
    fontSize: 11,
    color: '#94a3b8',
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  alertMsg: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
  },
  actionRow: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e2e8f0',
  },
  actionLink: {
    fontSize: 12,
    fontWeight: '600',
    color: '#16a34a',
  },
});

export default DealerAlertsScreen;
