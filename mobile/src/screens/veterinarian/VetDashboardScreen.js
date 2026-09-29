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
import { fetchCases, fetchTreatments, fetchSamples, fetchFollowUps } from '../../services/data';

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Good Morning';
  if (hour >= 12 && hour < 17) return 'Good Afternoon';
  if (hour >= 17 && hour < 21) return 'Good Evening';
  return 'Good Night';
};

export default function VetDashboardScreen({
  user,
  onNavigate,
  onLogout,
}) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [cases, setCases] = useState([]);
  const [treatments, setTreatments] = useState([]);
  const [samples, setSamples] = useState([]);
  const [followups, setFollowups] = useState([]);

  const loadData = async () => {
    try {
      setError(null);
      const [caseRes, rxRes, smpRes, flwRes] = await Promise.all([
        fetchCases(),
        fetchTreatments(),
        fetchSamples(),
        fetchFollowUps(),
      ]);

      setCases(Array.isArray(caseRes?.items) ? caseRes.items : (Array.isArray(caseRes?.data) ? caseRes.data : []));
      setTreatments(Array.isArray(rxRes?.items) ? rxRes.items : (Array.isArray(rxRes?.data) ? rxRes.data : []));
      setSamples(Array.isArray(smpRes?.items) ? smpRes.items : (Array.isArray(smpRes?.data) ? smpRes.data : []));
      setFollowups(Array.isArray(flwRes?.items) ? flwRes.items : (Array.isArray(flwRes?.data) ? flwRes.data : []));
    } catch (e) {
      console.warn('Failed to load vet dashboard:', e);
      setError(e.message || 'Unable to connect to JeevRaksha server.');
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

  // Metrics matching Web Veterinarian Dashboard
  const activeCases = cases.filter(c => c && !['RESOLVED', 'CLOSED', 'Resolved', 'Closed'].includes(c.status));
  const urgentCases = cases.filter(c => {
    const p = String(c?.priority || c?.severity || '').toUpperCase();
    return p === 'CRITICAL' || p === 'HIGH' || p === 'URGENT';
  });
  const underTreatment = cases.filter(c => ['IN_TREATMENT', 'ASSESSMENT', 'UNDER_REVIEW', 'In Treatment', 'Under Review'].includes(c.status));
  const pendingDiagnosis = cases.filter(c => ['REPORTED', 'TRIAGED', 'DIAGNOSIS_PENDING', 'NEW', 'New'].includes(c.status));
  const pendingLab = samples.filter(s => ['REQUESTED', 'COLLECTED', 'IN_TRANSIT', 'RECEIVED', 'Pending'].includes(s.status));
  const followupsDue = followups.filter(f => f.status !== 'COMPLETED' && f.status !== 'Completed');

  const rawName = user?.fullName || user?.name || '';
  const doctorName = rawName ? (rawName.startsWith('Dr') ? rawName : `Dr. ${rawName}`) : 'Veterinary Officer';

  return (
    <AppScreen>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#16a34a']} />}
      >
        {/* TOP STATUS BAR */}
        <View style={s.topBar}>
          <View>
            <Text style={s.greeting}>{getGreeting()},</Text>
            <Text style={s.doctorTitle}>{doctorName}</Text>
          </View>
          <View style={s.topRight}>
            <Pill tone="blue">Veterinarian</Pill>
            {onLogout && (
              <TouchableOpacity onPress={onLogout} style={s.logoutBtn}>
                <Text style={s.logoutText}>Sign Out</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <Title sub="Real-time clinical cases, disease diagnostics, prescription audits & surveillance.">
          Clinical Operations
        </Title>

        {loading ? (
          <View style={s.centerBox}>
            <ActivityIndicator size="large" color="#16a34a" />
            <Text style={s.loadingText}>Hydrating clinical records...</Text>
          </View>
        ) : error ? (
          <Card style={s.errorCard}>
            <Text style={s.errorTitle}>Synchronization Error</Text>
            <Text style={s.errorBody}>{error}</Text>
            <Button kind="secondary" title="Retry Sync" onPress={loadData} style={{ marginTop: 12 }} />
          </Card>
        ) : (
          <>
            {/* 6 KPI CARDS GRID */}
            <View style={s.kpiGrid}>
              <TouchableOpacity
                style={[s.kpiCard, { borderColor: '#16a34a' }]}
                onPress={() => onNavigate('cases', { filter: 'active' })}
              >
                <View style={s.kpiHeader}>
                  <Text style={s.kpiIcon}>🩺</Text>
                  <Pill tone="green">Active</Pill>
                </View>
                <Text style={s.kpiVal}>{activeCases.length}</Text>
                <Text style={s.kpiLabel}>Active Health Cases</Text>
                <Text style={s.kpiSub}>Under clinical care</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[s.kpiCard, { borderColor: '#ef4444' }]}
                onPress={() => onNavigate('cases', { filter: 'urgent' })}
              >
                <View style={s.kpiHeader}>
                  <Text style={s.kpiIcon}>🚨</Text>
                  <Pill tone="red">Urgent</Pill>
                </View>
                <Text style={[s.kpiVal, { color: '#dc2626' }]}>{urgentCases.length}</Text>
                <Text style={s.kpiLabel}>Urgent Priority</Text>
                <Text style={s.kpiSub}>High risk or severe</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[s.kpiCard, { borderColor: '#3b82f6' }]}
                onPress={() => onNavigate('treatments')}
              >
                <View style={s.kpiHeader}>
                  <Text style={s.kpiIcon}>💉</Text>
                  <Pill tone="blue">Treatment</Pill>
                </View>
                <Text style={s.kpiVal}>{underTreatment.length || treatments.length}</Text>
                <Text style={s.kpiLabel}>Under Treatment</Text>
                <Text style={s.kpiSub}>Prescription active</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[s.kpiCard, { borderColor: '#eab308' }]}
                onPress={() => onNavigate('cases', { filter: 'pending' })}
              >
                <View style={s.kpiHeader}>
                  <Text style={s.kpiIcon}>📋</Text>
                  <Pill tone="amber">Pending</Pill>
                </View>
                <Text style={s.kpiVal}>{pendingDiagnosis.length}</Text>
                <Text style={s.kpiLabel}>Pending Diagnosis</Text>
                <Text style={s.kpiSub}>Awaiting assessment</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[s.kpiCard, { borderColor: '#8b5cf6' }]}
                onPress={() => onNavigate('lab')}
              >
                <View style={s.kpiHeader}>
                  <Text style={s.kpiIcon}>🧪</Text>
                  <Pill tone="purple">Lab</Pill>
                </View>
                <Text style={s.kpiVal}>{pendingLab.length}</Text>
                <Text style={s.kpiLabel}>Lab Samples</Text>
                <Text style={s.kpiSub}>Diagnostics in flight</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[s.kpiCard, { borderColor: '#06b6d4' }]}
                onPress={() => onNavigate('followups')}
              >
                <View style={s.kpiHeader}>
                  <Text style={s.kpiIcon}>↻</Text>
                  <Pill tone="teal">Follow-up</Pill>
                </View>
                <Text style={s.kpiVal}>{followupsDue.length}</Text>
                <Text style={s.kpiLabel}>Follow-ups Due</Text>
                <Text style={s.kpiSub}>Scheduled re-visits</Text>
              </TouchableOpacity>
            </View>

            {/* QUICK ACTIONS ROW */}
            <Card style={{ marginTop: 14, marginBottom: 14 }}>
              <Text style={s.sectionTitle}>Quick Clinical Workflows</Text>
              <View style={s.actionRow}>
                <Button
                  kind="primary"
                  title="✚ Record Diagnosis"
                  onPress={() => onNavigate('treatments')}
                  style={{ flex: 1 }}
                />
                <Button
                  kind="secondary"
                  title="🛡 AMU / MRL"
                  onPress={() => onNavigate('amu')}
                  style={{ flex: 1 }}
                />
              </View>
            </Card>

            {/* URGENT CASES QUEUE */}
            <Card>
              <View style={s.queueHeader}>
                <Text style={s.sectionTitle}>Priority Triage Queue</Text>
                <TouchableOpacity onPress={() => onNavigate('cases')}>
                  <Text style={s.viewAllLink}>View All ({cases.length}) →</Text>
                </TouchableOpacity>
              </View>

              {urgentCases.length === 0 ? (
                <View style={s.emptyQueue}>
                  <Text style={s.emptyQueueIcon}>✓</Text>
                  <Text style={s.emptyQueueTitle}>No Urgent Cases Pending</Text>
                  <Text style={s.emptyQueueSub}>All priority livestock cases have been attended to.</Text>
                </View>
              ) : (
                <View style={{ gap: 10, marginTop: 8 }}>
                  {urgentCases.slice(0, 5).map(c => (
                    <TouchableOpacity
                      key={c.caseId || c._id}
                      style={s.caseItem}
                      onPress={() => onNavigate('cases', { selectCase: c })}
                    >
                      <View style={s.caseTop}>
                        <Text style={s.caseId}>{c.caseId}</Text>
                        <Pill tone="red">{c.priority || 'HIGH'}</Pill>
                      </View>
                      <Text style={s.caseFarmer}>Farmer: {c.data?.farmerName || c.farmerName || 'Registered Farmer'}</Text>
                      <Text style={s.caseAnimal}>
                        {c.species || 'Livestock'} • Animal: {c.animalIds?.[0] || c.animalId || 'Herd'}
                      </Text>
                      <Text style={s.caseSymptoms} numberOfLines={1}>
                        Symptoms: {Array.isArray(c.symptoms) ? c.symptoms.join(', ') : c.symptoms || 'Reported symptoms'}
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
    marginBottom: 10,
  },
  greeting: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
  },
  doctorTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  kpiHeader: {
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
  kpiLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  kpiSub: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  queueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  viewAllLink: {
    fontSize: 12,
    fontWeight: '700',
    color: '#16a34a',
  },
  emptyQueue: {
    padding: 24,
    alignItems: 'center',
  },
  emptyQueueIcon: {
    fontSize: 28,
    color: '#16a34a',
    marginBottom: 6,
  },
  emptyQueueTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
  },
  emptyQueueSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  caseItem: {
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  caseTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  caseId: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  caseFarmer: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  caseAnimal: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  caseSymptoms: {
    fontSize: 11,
    color: '#475569',
    marginTop: 4,
  },
});
