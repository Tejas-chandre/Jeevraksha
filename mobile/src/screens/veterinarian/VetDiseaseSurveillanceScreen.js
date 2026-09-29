import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { AppScreen, Card, Title, Pill, Button } from '../../components/UI';

export default function VetDiseaseSurveillanceScreen({ onBack, onNavigate }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [clusters, setClusters] = useState([]);
  const [alerts, setAlerts] = useState([]);

  const loadData = async () => {
    try {
      setError(null);
      const { apiFetch } = await import('../../services/api');

      const [clustersRes, alertsRes] = await Promise.all([
        apiFetch('/v2/clusters'),
        apiFetch('/v2/alerts'),
      ]);

      const clusterList = clustersRes?.data?.items || clustersRes?.items || [];
      const alertList = alertsRes?.data?.items || alertsRes?.items || [];

      setClusters(Array.isArray(clusterList) ? clusterList : []);
      setAlerts(Array.isArray(alertList) ? alertList : []);
    } catch (e) {
      setError(e.message || 'Unable to load surveillance data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleRefresh = () => { setRefreshing(true); loadData(); };

  const getRiskTone = (level) => {
    const l = String(level || '').toUpperCase();
    if (l.includes('CRITICAL') || l.includes('HIGH') || l.includes('EMERGENCY')) return 'red';
    if (l.includes('MODERATE') || l.includes('MEDIUM') || l.includes('ELEVATED')) return 'amber';
    if (l.includes('LOW') || l.includes('MINIMAL')) return 'green';
    return 'gray';
  };

  if (loading && !refreshing) {
    return (
      <AppScreen>
        <Title sub="Regional Disease Intelligence">Disease Surveillance</Title>
        <View style={s.centered}>
          <ActivityIndicator size="large" color="#0284c7" />
          <Text style={s.stateText}>Loading surveillance data...</Text>
        </View>
      </AppScreen>
    );
  }

  if (error && clusters.length === 0 && alerts.length === 0) {
    return (
      <AppScreen>
        <Title sub="Regional Disease Intelligence">Disease Surveillance</Title>
        <View style={s.centered}>
          <Text style={s.errorTitle}>Connection Failed</Text>
          <Text style={s.errorSub}>{error}</Text>
          <Button kind="primary" title="🔄 Retry" onPress={loadData} style={{ marginTop: 12 }} />
        </View>
      </AppScreen>
    );
  }

  const activeClusters = clusters.filter((c) =>
    ['ACTIVE', 'EMERGING', 'CONFIRMED', 'MONITORING'].includes(String(c.status || '').toUpperCase())
  );

  return (
    <AppScreen>
      <View style={s.headerRow}>
        <Title sub="Epidemiological Intelligence">Disease Surveillance</Title>
        <TouchableOpacity style={s.refreshBtn} onPress={handleRefresh}>
          <Text style={s.refreshBtnText}>🔄</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={s.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      >
        {/* KPI ROW */}
        <View style={s.kpiRow}>
          <Card style={s.kpiCard}>
            <Text style={s.kpiVal}>{clusters.length}</Text>
            <Text style={s.kpiLabel}>Total Clusters</Text>
          </Card>
          <Card style={s.kpiCard}>
            <Text style={[s.kpiVal, { color: '#dc2626' }]}>{activeClusters.length}</Text>
            <Text style={s.kpiLabel}>Active</Text>
          </Card>
          <Card style={s.kpiCard}>
            <Text style={[s.kpiVal, { color: '#d97706' }]}>{alerts.length}</Text>
            <Text style={s.kpiLabel}>Alerts</Text>
          </Card>
        </View>

        {/* ACTIVE ALERTS */}
        {alerts.length > 0 && (
          <>
            <Text style={s.sectionHeader}>📢 Active Surveillance Alerts</Text>
            {alerts.slice(0, 10).map((alert, idx) => (
              <Card key={alert._id || alert.id || idx} style={[s.alertCard, { borderLeftColor: getRiskTone(alert.severity) === 'red' ? '#dc2626' : (getRiskTone(alert.severity) === 'amber' ? '#d97706' : '#16a34a') }]}>
                <View style={s.alertTop}>
                  <Text style={s.alertTitle}>{alert.title || alert.disease || 'Health Alert'}</Text>
                  <Pill tone={getRiskTone(alert.severity || alert.priority)}>{alert.severity || alert.priority || 'INFO'}</Pill>
                </View>
                <Text style={s.alertMsg} numberOfLines={2}>{alert.message || alert.description || ''}</Text>
                {(alert.district || alert.village) && (
                  <Text style={s.alertGeo}>📍 {[alert.village, alert.district, alert.state].filter(Boolean).join(', ')}</Text>
                )}
                <Text style={s.alertDate}>
                  {alert.createdAt ? new Date(alert.createdAt).toLocaleDateString() : ''}
                </Text>
              </Card>
            ))}
          </>
        )}

        {/* DISEASE CLUSTERS */}
        <Text style={s.sectionHeader}>🗺️ Disease Clusters</Text>
        {clusters.length === 0 ? (
          <Card style={s.emptyCard}>
            <Text style={s.emptyEmoji}>🛡️</Text>
            <Text style={s.emptyTitle}>No Disease Clusters</Text>
            <Text style={s.emptySub}>No active disease clusters detected in your surveillance area.</Text>
          </Card>
        ) : (
          clusters.map((cluster, idx) => (
            <Card key={cluster._id || cluster.id || idx}>
              <View style={s.clusterTop}>
                <View style={s.clusterIdentity}>
                  <Text style={s.clusterName}>{cluster.name || cluster.disease || `Cluster ${idx + 1}`}</Text>
                  <Text style={s.clusterDisease}>{cluster.disease || cluster.suspectedDisease || 'Under Investigation'}</Text>
                </View>
                <Pill tone={getRiskTone(cluster.riskLevel || cluster.status)}>
                  {cluster.status || cluster.riskLevel || 'MONITORING'}
                </Pill>
              </View>
              <View style={s.clusterGrid}>
                <View style={s.gridRow}>
                  <Text style={s.gridLabel}>Cases in Cluster:</Text>
                  <Text style={s.gridVal}>{cluster.caseCount || cluster.cases?.length || 0}</Text>
                </View>
                {cluster.district && (
                  <View style={s.gridRow}>
                    <Text style={s.gridLabel}>Area:</Text>
                    <Text style={s.gridVal}>{[cluster.village, cluster.district].filter(Boolean).join(', ')}</Text>
                  </View>
                )}
                {cluster.species && (
                  <View style={s.gridRow}>
                    <Text style={s.gridLabel}>Species:</Text>
                    <Text style={s.gridVal}>{Array.isArray(cluster.species) ? cluster.species.join(', ') : cluster.species}</Text>
                  </View>
                )}
                {cluster.startDate && (
                  <View style={s.gridRow}>
                    <Text style={s.gridLabel}>First Detected:</Text>
                    <Text style={s.gridVal}>{new Date(cluster.startDate).toLocaleDateString()}</Text>
                  </View>
                )}
              </View>
            </Card>
          ))
        )}

        {/* NOTICE */}
        <Card style={s.noticeCard}>
          <Text style={s.noticeTitle}>ℹ️ Surveillance Intelligence</Text>
          <Text style={s.noticeBody}>
            Disease clusters and alerts are generated by the JeevRaksha ML surveillance engine based on spatial-temporal analysis of reported cases, lab results, and environmental factors. Contact the Government Veterinary Authority for official containment protocols.
          </Text>
        </Card>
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
  refreshBtn: { padding: 8, backgroundColor: '#e0f2fe', borderRadius: 8 },
  refreshBtnText: { fontSize: 16 },
  listContent: { gap: 10, paddingBottom: 32 },
  kpiRow: { flexDirection: 'row', gap: 8 },
  kpiCard: { flex: 1, alignItems: 'center', padding: 12 },
  kpiVal: { fontSize: 22, fontWeight: '900', color: '#0f172a' },
  kpiLabel: { fontSize: 10, fontWeight: '600', color: '#64748b', marginTop: 2, textAlign: 'center' },
  sectionHeader: { fontSize: 14, fontWeight: '700', color: '#0f172a', marginTop: 8, marginBottom: 4 },
  alertCard: { borderLeftWidth: 3, gap: 4 },
  alertTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  alertTitle: { fontSize: 13, fontWeight: '700', color: '#0f172a', flex: 1 },
  alertMsg: { fontSize: 12, color: '#475569', lineHeight: 17 },
  alertGeo: { fontSize: 11, color: '#0284c7' },
  alertDate: { fontSize: 10, color: '#94a3b8' },
  clusterTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 8 },
  clusterIdentity: { flex: 1, marginRight: 8 },
  clusterName: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  clusterDisease: { fontSize: 12, color: '#0284c7', fontWeight: '600', marginTop: 2 },
  clusterGrid: { gap: 3, marginTop: 4 },
  gridRow: { flexDirection: 'row', justifyContent: 'space-between' },
  gridLabel: { fontSize: 11, color: '#64748b' },
  gridVal: { fontSize: 11, fontWeight: '600', color: '#1e293b' },
  emptyCard: { alignItems: 'center', padding: 28, gap: 6 },
  emptyEmoji: { fontSize: 36 },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: '#1e293b' },
  emptySub: { fontSize: 12, color: '#64748b', textAlign: 'center' },
  noticeCard: { backgroundColor: '#eff6ff', borderColor: '#bfdbfe', gap: 4 },
  noticeTitle: { fontSize: 12, fontWeight: '700', color: '#1d4ed8' },
  noticeBody: { fontSize: 11, color: '#1e40af', lineHeight: 16 },
});
