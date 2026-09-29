import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { AppScreen, Card, Title, Pill, Button } from '../../components/UI';
import { fetchCases, fetchSamples, fetchFollowUps } from '../../services/data';

export default function ParaDashboardScreen({
  user,
  onNavigate,
  onLogout,
}) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [cases, setCases] = useState([]);
  const [samples, setSamples] = useState([]);
  const [followups, setFollowups] = useState([]);

  const loadData = async () => {
    try {
      setError(null);
      const [caseRes, smpRes, flwRes] = await Promise.all([
        fetchCases(),
        fetchSamples(),
        fetchFollowUps(),
      ]);

      setCases(Array.isArray(caseRes?.items) ? caseRes.items : (Array.isArray(caseRes?.data) ? caseRes.data : []));
      setSamples(Array.isArray(smpRes?.items) ? smpRes.items : (Array.isArray(smpRes?.data) ? smpRes.data : []));
      setFollowups(Array.isArray(flwRes?.items) ? flwRes.items : (Array.isArray(flwRes?.data) ? flwRes.data : []));
    } catch (e) {
      console.warn('Failed to load paravet dashboard:', e);
      setError(e.message || 'Unable to load field assignments. Tap Retry.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const assignedCases = cases.filter(c => !['RESOLVED', 'CLOSED'].includes(String(c?.status || '').toUpperCase()));
  const urgentCases = cases.filter(c => ['HIGH', 'URGENT', 'CRITICAL'].includes(String(c?.priority || c?.severity || '').toUpperCase()));
  const pendingSamples = samples.filter(s => ['REQUESTED', 'COLLECTED'].includes(String(s?.status || '').toUpperCase()));
  const pendingFollowups = followups.filter(f => !['COMPLETED', 'Completed'].includes(f?.status));

  return (
    <AppScreen>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#16a34a']} />}
      >
        <View style={s.topBar}>
          <View>
            <Text style={s.subTitle}>Field Worker Operations</Text>
            <Text style={s.nameTitle}>{user?.fullName || user?.name || 'Para-veterinary Officer'}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <Pill tone="teal">Para-vet</Pill>
            {onLogout && (
              <TouchableOpacity onPress={onLogout} style={s.logoutBtn}>
                <Text style={s.logoutText}>Sign Out</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <Title sub="Field visits, diagnostic sample collection, vaccination delivery & veterinary escalation.">
          Field Operations
        </Title>

        {loading ? (
          <View style={s.centerBox}>
            <ActivityIndicator size="large" color="#0d9488" />
            <Text style={s.loadingText}>Syncing assigned field assignments...</Text>
          </View>
        ) : error ? (
          <Card style={s.errorCard}>
            <Text style={s.errorTitle}>Error Syncing Field Work</Text>
            <Text style={s.errorBody}>{error}</Text>
            <Button kind="secondary" title="Retry" onPress={loadData} style={{ marginTop: 12 }} />
          </Card>
        ) : (
          <>
            {/* 4 KPI CARDS GRID */}
            <View style={s.kpiGrid}>
              <TouchableOpacity
                style={[s.kpiCard, { borderColor: '#0d9488' }]}
                onPress={() => onNavigate('cases')}
              >
                <View style={s.kpiHead}>
                  <Text style={s.kpiIcon}>📋</Text>
                  <Pill tone="teal">Active</Pill>
                </View>
                <Text style={s.kpiVal}>{assignedCases.length}</Text>
                <Text style={s.kpiLbl}>Assigned Cases</Text>
                <Text style={s.kpiSub}>Requiring field visit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[s.kpiCard, { borderColor: '#ef4444' }]}
                onPress={() => onNavigate('cases', { filter: 'urgent' })}
              >
                <View style={s.kpiHead}>
                  <Text style={s.kpiIcon}>🚨</Text>
                  <Pill tone="red">Urgent</Pill>
                </View>
                <Text style={[s.kpiVal, { color: '#dc2626' }]}>{urgentCases.length}</Text>
                <Text style={s.kpiLbl}>Urgent Attention</Text>
                <Text style={s.kpiSub}>High risk or severe</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[s.kpiCard, { borderColor: '#8b5cf6' }]}
                onPress={() => onNavigate('samples')}
              >
                <View style={s.kpiHead}>
                  <Text style={s.kpiIcon}>🧪</Text>
                  <Pill tone="purple">Lab</Pill>
                </View>
                <Text style={s.kpiVal}>{pendingSamples.length}</Text>
                <Text style={s.kpiLbl}>Pending Samples</Text>
                <Text style={s.kpiSub}>Collection required</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[s.kpiCard, { borderColor: '#3b82f6' }]}
                onPress={() => onNavigate('visits')}
              >
                <View style={s.kpiHead}>
                  <Text style={s.kpiIcon}>🚐</Text>
                  <Pill tone="blue">Visits</Pill>
                </View>
                <Text style={s.kpiVal}>{pendingFollowups.length || assignedCases.length}</Text>
                <Text style={s.kpiLbl}>Pending Visits</Text>
                <Text style={s.kpiSub}>Scheduled re-visits</Text>
              </TouchableOpacity>
            </View>

            {/* QUICK ACTIONS */}
            <Card style={{ marginVertical: 14 }}>
              <Text style={s.sectionHeader}>Quick Field Tasks</Text>
              <View style={s.actionRow}>
                <Button
                  kind="primary"
                  title="🚐 Log Field Visit"
                  onPress={() => onNavigate('visits')}
                  style={{ flex: 1 }}
                />
                <Button
                  kind="secondary"
                  title="🧪 Collect Sample"
                  onPress={() => onNavigate('samples')}
                  style={{ flex: 1 }}
                />
              </View>
            </Card>

            {/* FIELD ASSIGNMENTS QUEUE */}
            <Card>
              <View style={s.rowBetween}>
                <Text style={s.sectionHeader}>Active Field Tasks</Text>
                <TouchableOpacity onPress={() => onNavigate('cases')}>
                  <Text style={s.viewAllLink}>View All ({assignedCases.length}) →</Text>
                </TouchableOpacity>
              </View>

              {assignedCases.length === 0 ? (
                <View style={s.emptyBox}>
                  <Text style={s.emptyIcon}>✓</Text>
                  <Text style={s.emptyTitle}>All Assigned Cases Up-to-Date</Text>
                  <Text style={s.emptySub}>No pending field visits or emergency tasks assigned.</Text>
                </View>
              ) : (
                <View style={{ gap: 8, marginTop: 8 }}>
                  {assignedCases.slice(0, 5).map(c => (
                    <TouchableOpacity
                      key={c.caseId || c._id}
                      style={s.caseItem}
                      onPress={() => onNavigate('cases', { selectCase: c })}
                    >
                      <View style={s.rowBetween}>
                        <Text style={s.caseId}>{c.caseId}</Text>
                        <Pill tone={c.priority === 'HIGH' || c.priority === 'URGENT' ? 'red' : 'blue'}>
                          {c.priority || 'NORMAL'}
                        </Pill>
                      </View>
                      <Text style={s.caseFarmer}>Farmer: {c.data?.farmerName || c.farmerName || 'Farmer'}</Text>
                      <Text style={s.caseLocation}>
                        📍 {c.location?.village || c.data?.village || 'Field Area'} • Animal: {c.animalIds?.[0] || c.animalId || 'Herd'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </Card>
          </>
        )}
      </ScrollView>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  subTitle: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  nameTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
  },
  logoutBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 6,
  },
  logoutText: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  centerBox: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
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
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  kpiCard: {
    width: '48%',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 2,
  },
  kpiHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  kpiIcon: {
    fontSize: 18,
  },
  kpiVal: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0f172a',
    marginVertical: 2,
  },
  kpiLbl: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  kpiSub: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 2,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  viewAllLink: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0d9488',
  },
  emptyBox: {
    padding: 24,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 28,
    color: '#0d9488',
    marginBottom: 6,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
  },
  emptySub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
    textAlign: 'center',
  },
  caseItem: {
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  caseId: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  caseFarmer: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginTop: 2,
  },
  caseLocation: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
});
