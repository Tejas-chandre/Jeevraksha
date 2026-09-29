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
import { fetchSamples, fetchLabResults } from '../../services/data';

export default function LabDashboardScreen({
  user,
  onNavigate,
  onLogout,
}) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [samples, setSamples] = useState([]);
  const [results, setLabResults] = useState([]);

  const loadData = async () => {
    try {
      setError(null);
      const [smpRes, resRes] = await Promise.all([
        fetchSamples(),
        fetchLabResults(),
      ]);

      setSamples(Array.isArray(smpRes?.items) ? smpRes.items : (Array.isArray(smpRes?.data) ? smpRes.data : []));
      setLabResults(Array.isArray(resRes?.items) ? resRes.items : (Array.isArray(resRes?.data) ? resRes.data : []));
    } catch (e) {
      console.warn('Failed to load lab dashboard:', e);
      setError(e.message || 'Unable to load laboratory workspace. Tap Retry.');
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

  // Metrics
  const totalSamples = samples.length;
  const receivedSamples = samples.filter(s => s.status === 'RECEIVED' || s.status === 'Received');
  const testingSamples = samples.filter(s => ['PROCESSING', 'TESTING', 'Under Testing'].includes(s.status));
  const completedResults = results.filter(r => ['POSITIVE', 'NEGATIVE', 'INCONCLUSIVE', 'Reported'].includes(String(r.result || r.outcome || '').toUpperCase()));
  const urgentSamples = samples.filter(s => s.priority === 'High' || s.priority === 'Urgent');

  return (
    <AppScreen>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#7c3aed']} />}
      >
        <View style={s.topBar}>
          <View>
            <Text style={s.subTitle}>Diagnostic Laboratory Terminal</Text>
            <Text style={s.nameTitle}>{user?.fullName || user?.name || 'Laboratory Officer'}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <Pill tone="purple">Lab Officer</Pill>
            {onLogout && (
              <TouchableOpacity onPress={onLogout} style={s.logoutBtn}>
                <Text style={s.logoutText}>Sign Out</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <Title sub="Diagnostic specimen intake, chain-of-custody tracking & test publication.">
          Laboratory Operations
        </Title>

        {loading ? (
          <View style={s.centerBox}>
            <ActivityIndicator size="large" color="#7c3aed" />
            <Text style={s.loadingText}>Syncing laboratory samples & tests...</Text>
          </View>
        ) : error ? (
          <Card style={s.errorCard}>
            <Text style={s.errorTitle}>Synchronization Error</Text>
            <Text style={s.errorBody}>{error}</Text>
            <Button kind="secondary" title="Retry" onPress={loadData} style={{ marginTop: 12 }} />
          </Card>
        ) : (
          <>
            {/* KPI METRICS */}
            <View style={s.kpiGrid}>
              <TouchableOpacity
                style={[s.kpiCard, { borderColor: '#7c3aed' }]}
                onPress={() => onNavigate('samples')}
              >
                <View style={s.kpiHead}>
                  <Text style={s.kpiIcon}>🧪</Text>
                  <Pill tone="purple">Total</Pill>
                </View>
                <Text style={s.kpiVal}>{totalSamples}</Text>
                <Text style={s.kpiLbl}>Total Samples</Text>
                <Text style={s.kpiSub}>Referred specimens</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[s.kpiCard, { borderColor: '#2563eb' }]}
                onPress={() => onNavigate('samples', { filter: 'received' })}
              >
                <View style={s.kpiHead}>
                  <Text style={s.kpiIcon}>📥</Text>
                  <Pill tone="blue">Received</Pill>
                </View>
                <Text style={s.kpiVal}>{receivedSamples.length}</Text>
                <Text style={s.kpiLbl}>Received</Text>
                <Text style={s.kpiSub}>In laboratory custody</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[s.kpiCard, { borderColor: '#d97706' }]}
                onPress={() => onNavigate('testing')}
              >
                <View style={s.kpiHead}>
                  <Text style={s.kpiIcon}>⚗️</Text>
                  <Pill tone="amber">Testing</Pill>
                </View>
                <Text style={s.kpiVal}>{testingSamples.length}</Text>
                <Text style={s.kpiLbl}>Under Testing</Text>
                <Text style={s.kpiSub}>Active testing bench</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[s.kpiCard, { borderColor: '#16a34a' }]}
                onPress={() => onNavigate('results')}
              >
                <View style={s.kpiHead}>
                  <Text style={s.kpiIcon}>📑</Text>
                  <Pill tone="green">Reported</Pill>
                </View>
                <Text style={s.kpiVal}>{completedResults.length}</Text>
                <Text style={s.kpiLbl}>Completed Results</Text>
                <Text style={s.kpiSub}>Published to cases</Text>
              </TouchableOpacity>
            </View>

            {/* QUICK ACTIONS */}
            <Card style={{ marginVertical: 14 }}>
              <Text style={s.sectionHeader}>Quick Diagnostic Actions</Text>
              <View style={s.actionRow}>
                <Button
                  kind="primary"
                  title="🧪 Inspect Intake Inbox"
                  onPress={() => onNavigate('samples')}
                  style={{ flex: 1 }}
                />
                <Button
                  kind="secondary"
                  title="📑 Published Reports"
                  onPress={() => onNavigate('results')}
                  style={{ flex: 1 }}
                />
              </View>
            </Card>

            {/* RECENT SPECIMENS QUEUE */}
            <Card>
              <View style={s.rowBetween}>
                <Text style={s.sectionHeader}>Specimen Intake Queue</Text>
                <TouchableOpacity onPress={() => onNavigate('samples')}>
                  <Text style={s.viewAllLink}>View All ({samples.length}) →</Text>
                </TouchableOpacity>
              </View>

              {samples.length === 0 ? (
                <View style={s.emptyBox}>
                  <Text style={s.emptyIcon}>🧪</Text>
                  <Text style={s.emptyTitle}>No Referred Samples</Text>
                  <Text style={s.emptySub}>Samples referred by Veterinarians or Para-veterinary workers will appear here.</Text>
                </View>
              ) : (
                <View style={{ gap: 8, marginTop: 8 }}>
                  {samples.slice(0, 5).map(smp => {
                    const id = smp.sampleId || smp.id;
                    return (
                      <TouchableOpacity
                        key={id}
                        style={s.sampleItem}
                        onPress={() => onNavigate('samples', { selectSample: smp })}
                      >
                        <View style={s.rowBetween}>
                          <Text style={s.sampleId}>{id}</Text>
                          <Pill tone={smp.status === 'RECEIVED' ? 'green' : (smp.status === 'PROCESSING' ? 'amber' : 'blue')}>
                            {smp.status || 'COLLECTED'}
                          </Pill>
                        </View>
                        <Text style={s.sampleMeta}>
                          Case: {smp.caseId} • {smp.sampleType || 'Specimen'} • Animal: {smp.animalId || 'Herd'}
                        </Text>
                        <Text style={s.sampleTest}>Test: {smp.testRequired || 'Laboratory Investigation'}</Text>
                      </TouchableOpacity>
                    );
                  })}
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
    color: '#7c3aed',
  },
  emptyBox: {
    padding: 24,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 28,
    color: '#7c3aed',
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
  sampleItem: {
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sampleId: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  sampleMeta: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  sampleTest: {
    fontSize: 11,
    color: '#475569',
    marginTop: 2,
  },
});
