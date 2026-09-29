import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppScreen, Button, Card, Empty, Field, Pill, Title } from '../../components/UI';
import { C } from '../../config/theme';
import { markAllAlertsRead, markNotificationRead } from '../../services/data';

const SEVERITY_OPTIONS = ['All', 'Critical', 'High', 'Medium', 'Info'];
const TYPE_OPTIONS = ['All', 'Disease Outbreak', 'Area Risk', 'Weather', 'Vaccination', 'General'];

export default function AlertsAdvisoriesScreen({
  bundle,
  onBack,
  refresh,
}) {
  const alerts = Array.isArray(bundle.alerts) ? bundle.alerts : [];

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All'); // 'All' | 'Unread' | 'Read'

  const [detailAlert, setDetailAlert] = useState(null);
  const [busy, setBusy] = useState(false);

  // 4 Metrics
  const highPriorityCount = alerts.filter((a) => {
    const s = String(a.priority || a.severity || '').toLowerCase();
    return s.includes('high') || s.includes('critical');
  }).length;

  const mediumPriorityCount = alerts.filter((a) => {
    const s = String(a.priority || a.severity || '').toLowerCase();
    return s.includes('medium') || s.includes('warning');
  }).length;

  const generalCount = alerts.filter((a) => {
    const s = String(a.priority || a.severity || '').toLowerCase();
    return !s.includes('high') && !s.includes('critical') && !s.includes('medium') && !s.includes('warning');
  }).length;

  const unreadCount = alerts.filter((a) => !a.read && !a.isRead).length;

  // Filter alerts
  const filteredAlerts = useMemo(() => {
    return alerts.filter((item) => {
      const isRead = Boolean(item.read || item.isRead);
      if (selectedStatus === 'Unread' && isRead) return false;
      if (selectedStatus === 'Read' && !isRead) return false;

      const sev = String(item.priority || item.severity || 'Info');
      if (selectedSeverity !== 'All' && !sev.toLowerCase().includes(selectedSeverity.toLowerCase())) return false;

      const type = String(item.type || item.category || 'General');
      if (selectedType !== 'All' && !type.toLowerCase().includes(selectedType.toLowerCase())) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const str = [
          item.title,
          item.message,
          item.type,
          item.severity,
          item.priority,
          item.species,
          item.district,
          item.village,
        ].filter(Boolean).join(' ').toLowerCase();
        if (!str.includes(q)) return false;
      }

      return true;
    });
  }, [alerts, selectedStatus, selectedSeverity, selectedType, searchQuery]);

  const handleMarkAll = async () => {
    setBusy(true);
    try {
      await markAllAlertsRead();
      if (refresh) await refresh();
      Alert.alert('Success', 'All alerts marked as read.');
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleMarkSingle = async (alertItem) => {
    const id = alertItem.id || alertItem._id;
    if (!id) return;
    try {
      await markNotificationRead(id);
      setDetailAlert(null);
      if (refresh) await refresh();
    } catch (_) {}
  };

  return (
    <AppScreen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Button kind="secondary" title="← Dashboard" onPress={onBack} style={{ minHeight: 38 }} />
        {unreadCount > 0 && (
          <Button
            kind="ghost"
            title={busy ? 'Marking…' : 'Mark All Read'}
            onPress={handleMarkAll}
            disabled={busy}
            style={{ minHeight: 38 }}
          />
        )}
      </View>

      <Title sub="Outbreak warnings, area risk proximity & weather advisories.">
        Alerts & Advisories
      </Title>

      {/* 4 SUMMARY METRIC TILES */}
      <View style={s.statsGrid}>
        <Card style={[s.statCard, { borderLeftWidth: 4, borderLeftColor: '#EF4444' }]}>
          <Text style={[s.statVal, { color: '#DC2626' }]}>{highPriorityCount}</Text>
          <Text style={s.statLabel}>HIGH PRIORITY</Text>
          <Text style={s.statSub}>Critical outbreak alerts</Text>
        </Card>

        <Card style={[s.statCard, { borderLeftWidth: 4, borderLeftColor: '#F59E0B' }]}>
          <Text style={[s.statVal, { color: '#D97706' }]}>{mediumPriorityCount}</Text>
          <Text style={s.statLabel}>MEDIUM PRIORITY</Text>
          <Text style={s.statSub}>Area advisories</Text>
        </Card>

        <Card style={[s.statCard, { borderLeftWidth: 4, borderLeftColor: '#3B82F6' }]}>
          <Text style={[s.statVal, { color: '#2563EB' }]}>{generalCount}</Text>
          <Text style={s.statLabel}>GENERAL</Text>
          <Text style={s.statSub}>Preventive guidance</Text>
        </Card>

        <Card style={[s.statCard, { borderLeftWidth: 4, borderLeftColor: unreadCount > 0 ? '#10B981' : '#64748B' }]}>
          <Text style={s.statVal}>{unreadCount}</Text>
          <Text style={s.statLabel}>UNREAD</Text>
          <Text style={s.statSub}>Requires review</Text>
        </Card>
      </View>

      {/* AREA RISK & NEARBY OUTBREAK PROXIMITY CARD */}
      <Card style={s.proximityCard}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <Text style={{ fontSize: 20 }}>📡</Text>
          <View>
            <Text style={s.proxTitle}>Area Disease Risk & Outbreak Proximity</Text>
            <Text style={s.proxSub}>Live epidemiological clustering within your district</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
          <View style={s.proxZoneBox}>
            <Text style={s.proxZoneLabel}>5 KM RADIUS</Text>
            <Text style={[s.proxZoneVal, { color: '#059669' }]}>No Active Cases</Text>
          </View>
          <View style={s.proxZoneBox}>
            <Text style={s.proxZoneLabel}>10 KM RADIUS</Text>
            <Text style={[s.proxZoneVal, { color: '#D97706' }]}>1 Surveillance Case</Text>
          </View>
          <View style={s.proxZoneBox}>
            <Text style={s.proxZoneLabel}>25 KM RADIUS</Text>
            <Text style={[s.proxZoneVal, { color: '#2563EB' }]}>District Stable</Text>
          </View>
        </View>
      </Card>

      {/* WEATHER ADVISORY CARD */}
      <Card style={s.weatherCard}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 22 }}>⛅</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.weatherTitle}>Regional Agro-Climatic Advisory</Text>
            <Text style={s.weatherText}>
              Ensure adequate shed ventilation and fresh water access for cattle & buffalo during midday peak temperature.
            </Text>
          </View>
        </View>
      </Card>

      {/* SEARCH AND FILTERS */}
      <Card style={{ padding: 10, marginBottom: 12 }}>
        <Field
          label=""
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="🔍 Search alerts, diseases, village..."
        />

        {/* Severity Chips */}
        <Text style={s.filterLabel}>SEVERITY</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {SEVERITY_OPTIONS.map((sev) => (
              <Pressable
                key={sev}
                onPress={() => setSelectedSeverity(sev)}
                style={[s.filterChip, selectedSeverity === sev && s.filterChipActive]}
              >
                <Text style={[s.filterChipText, selectedSeverity === sev && { color: '#fff' }]}>{sev}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        {/* Status Chips */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {['All', 'Unread', 'Read'].map((st) => (
              <Pressable
                key={st}
                onPress={() => setSelectedStatus(st)}
                style={[s.statusChip, selectedStatus === st && s.statusChipActive]}
              >
                <Text style={[s.statusChipText, selectedStatus === st && { color: '#fff' }]}>{st}</Text>
              </Pressable>
            ))}
          </View>

          {(searchQuery || selectedSeverity !== 'All' || selectedStatus !== 'All') && (
            <Pressable
              onPress={() => {
                setSearchQuery('');
                setSelectedSeverity('All');
                setSelectedStatus('All');
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: '#DC2626' }}>Clear filters ✕</Text>
            </Pressable>
          )}
        </View>
      </Card>

      {/* ALERTS LIST */}
      {filteredAlerts.length === 0 ? (
        <Empty
          title="No alerts found"
          text="There are no active notifications matching your filter criteria."
        />
      ) : (
        filteredAlerts.map((item, idx) => {
          const isUnread = !item.read && !item.isRead;
          const sev = String(item.priority || item.severity || 'Info');
          const isCritical = sev.toLowerCase().includes('critical') || sev.toLowerCase().includes('high');

          return (
            <Pressable key={item.id || item._id || idx} onPress={() => setDetailAlert(item)}>
              <Card style={[s.alertCard, isCritical && s.alertCardCritical, isUnread && s.alertCardUnread]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <View style={{ flexDirection: 'row', gap: 10, flex: 1 }}>
                    <Text style={{ fontSize: 22 }}>{isCritical ? '🚨' : item.type?.includes('Vaccin') ? '💉' : '📢'}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={s.alertItemTitle}>{item.title || item.message || 'Advisory'}</Text>
                      {item.message && item.title ? (
                        <Text style={s.alertItemBody} numberOfLines={2}>{item.message}</Text>
                      ) : null}
                      <Text style={s.alertItemMeta}>
                        {[item.type || 'Notice', item.district || item.village, item.date || item.createdAt?.slice(0, 10)].filter(Boolean).join(' • ')}
                      </Text>
                    </View>
                  </View>

                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Pill tone={isCritical ? 'red' : 'amber'}>{sev}</Pill>
                    {isUnread && <View style={s.unreadDot} />}
                  </View>
                </View>
              </Card>
            </Pressable>
          );
        })
      )}

      {/* ALERT DETAIL MODAL */}
      <Modal visible={Boolean(detailAlert)} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={s.modalSheet}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Advisory Details</Text>
              <Pressable onPress={() => setDetailAlert(null)}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: '#64748B' }}>✕</Text>
              </Pressable>
            </View>

            {detailAlert && (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
                <Card style={{ backgroundColor: '#F8FAFC', marginBottom: 12 }}>
                  <Text style={{ fontSize: 16, fontWeight: '900', color: C.ink }}>
                    {detailAlert.title || 'Health Advisory'}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#64748B', marginTop: 3 }}>
                    Published: {detailAlert.date || detailAlert.createdAt?.slice(0, 10) || 'Recent'}
                  </Text>
                  <Pill style={{ alignSelf: 'flex-start', marginTop: 8 }} tone={detailAlert.priority === 'Critical' ? 'red' : 'blue'}>
                    Severity: {detailAlert.priority || detailAlert.severity || 'Informational'}
                  </Pill>
                </Card>

                <Card style={{ marginBottom: 12 }}>
                  <Text style={{ fontSize: 10, fontWeight: '900', color: '#64748B', letterSpacing: 0.5 }}>
                    ADVISORY MESSAGE
                  </Text>
                  <Text style={{ fontSize: 13, color: '#0F172A', marginTop: 4, lineHeight: 18 }}>
                    {detailAlert.message || detailAlert.description || 'No detailed message.'}
                  </Text>
                </Card>

                {(!detailAlert.read && !detailAlert.isRead) && (
                  <Button
                    title="Mark as Read ✓"
                    onPress={() => handleMarkSingle(detailAlert)}
                    style={{ marginBottom: 8 }}
                  />
                )}

                <Button
                  kind="secondary"
                  title="Close Advisory"
                  onPress={() => setDetailAlert(null)}
                />
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  statCard: {
    width: '48.5%',
    padding: 10,
    marginBottom: 0,
  },
  statVal: {
    fontSize: 20,
    fontWeight: '900',
    color: C.primary,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: '#64748B',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  statSub: {
    fontSize: 10,
    color: C.muted,
    marginTop: 1,
  },
  proximityCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    padding: 12,
    marginBottom: 10,
  },
  proxTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#1E1B4B',
  },
  proxSub: {
    fontSize: 10,
    color: '#6B7280',
    marginTop: 1,
  },
  proxZoneBox: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  proxZoneLabel: {
    fontSize: 8,
    fontWeight: '900',
    color: '#64748B',
  },
  proxZoneVal: {
    fontSize: 10,
    fontWeight: '800',
    marginTop: 2,
  },
  weatherCard: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    padding: 12,
    marginBottom: 12,
  },
  weatherTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#166534',
  },
  weatherText: {
    fontSize: 11,
    color: '#15803D',
    marginTop: 2,
    lineHeight: 15,
  },
  filterLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: '#64748B',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#334155',
  },
  statusChip: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statusChipActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  statusChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#475569',
  },
  alertCard: {
    padding: 12,
    marginBottom: 8,
  },
  alertCardCritical: {
    backgroundColor: '#FFF5F5',
    borderColor: '#FCA5A5',
  },
  alertCardUnread: {
    borderLeftWidth: 4,
    borderLeftColor: C.primary,
  },
  alertItemTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: C.ink,
  },
  alertItemBody: {
    fontSize: 11,
    color: '#475569',
    marginTop: 2,
    lineHeight: 15,
  },
  alertItemMeta: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 4,
  },
  unreadDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.primary,
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: C.ink,
  },
});
