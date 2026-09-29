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
import { fetchTreatments } from '../../services/data';

export default function VetAmuMrlScreen({
  onBack,
  onNavigate,
}) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'SAFE'
  const [records, setRecords] = useState([]);
  const [error, setError] = useState(null);

  const loadData = async () => {
    try {
      setError(null);
      const res = await fetchTreatments();
      const items = Array.isArray(res?.items) ? res.items : (Array.isArray(res?.data) ? res.data : []);
      // Filter for antimicrobial records
      const amuItems = items.filter(t => t.antimicrobial !== false);
      setRecords(amuItems);
    } catch (e) {
      console.warn('Failed to load AMU/MRL records:', e);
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

  const computeMrlCountdown = (item) => {
    const rxDate = item.prescriptionDate || item.date || item.createdAt ? new Date(item.prescriptionDate || item.date || item.createdAt) : new Date();
    const period = Number(item.withdrawal?.withdrawalDays ?? item.withdrawalDays ?? 7);
    const elapsedDays = Math.max(0, Math.floor((Date.now() - rxDate.getTime()) / 86400000));
    const remainingDays = Math.max(0, period - elapsedDays);
    const resumeDate = new Date(rxDate.getTime() + period * 86400000);
    const isSafe = remainingDays === 0;

    return {
      period,
      elapsedDays,
      remainingDays,
      resumeDate,
      isSafe,
    };
  };

  const filteredRecords = records.filter(item => {
    const { isSafe } = computeMrlCountdown(item);
    if (filter === 'ACTIVE' && isSafe) return false;
    if (filter === 'SAFE' && !isSafe) return false;
    return true;
  });

  return (
    <AppScreen>
      <View style={s.topNav}>
        {onBack && (
          <Button kind="secondary" title="← Back" onPress={onBack} style={{ minHeight: 36, alignSelf: 'flex-start' }} />
        )}
      </View>

      <Title sub="Antimicrobial usage surveillance, countdown timers & food safety withholding audit.">
        AMU & MRL Safety Gate
      </Title>

      {/* FILTER TABS */}
      <View style={s.tabRow}>
        {[
          { key: 'ALL', label: `All (${records.length})` },
          { key: 'ACTIVE', label: '⛔ Active Withholding' },
          { key: 'SAFE', label: '✓ Cleared Safe' },
        ].map(t => (
          <TouchableOpacity
            key={t.key}
            style={[s.tab, filter === t.key && s.tabActive]}
            onPress={() => setFilter(t.key)}
          >
            <Text style={[s.tabText, filter === t.key && s.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={s.centerBox}>
          <ActivityIndicator size="large" color="#16a34a" />
          <Text style={s.loadingText}>Auditing antimicrobial records...</Text>
        </View>
      ) : error ? (
        <Card style={{ marginHorizontal: 4, padding: 16, backgroundColor: '#fef2f2', borderColor: '#fecaca', borderWidth: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#b91c1c', marginBottom: 4 }}>Unable to load AMU/MRL records</Text>
          <Text style={{ fontSize: 13, color: '#7f1d1d', marginBottom: 12 }}>{error}</Text>
          <Button kind="secondary" title="Retry" onPress={loadData} />
        </Card>
      ) : (
        <ScrollView
          contentContainerStyle={{ gap: 12, paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#16a34a']} />}
        >
          {filteredRecords.length === 0 ? (
            <Card style={s.emptyCard}>
              <Text style={s.emptyIcon}>🛡️</Text>
              <Text style={s.emptyTitle}>No Matching AMU Records</Text>
              <Text style={s.emptySub}>No antimicrobial treatments match this filter.</Text>
            </Card>
          ) : (
            filteredRecords.map(item => {
              const { period, elapsedDays, remainingDays, resumeDate, isSafe } = computeMrlCountdown(item);
              const id = item.treatmentId || item.id;
              return (
                <Card key={id} style={[s.card, !isSafe && s.cardActiveWithholding]}>
                  <View style={s.rowBetween}>
                    <Text style={s.idText}>{id}</Text>
                    <Pill tone={isSafe ? 'green' : 'red'}>
                      {isSafe ? 'SAFE FOR HARVEST' : `${remainingDays} DAYS WITHHOLD`}
                    </Pill>
                  </View>

                  <Text style={s.medTitle}>💊 {item.medication || item.medicine || 'Antimicrobial Drug'}</Text>
                  <Text style={s.subMeta}>
                    Case: {item.caseId} • Animal ID: {item.animalId || 'Herd'} • Route: {item.route || 'IM'}
                  </Text>

                  {/* WITHDRAWAL METRICS GRID */}
                  <View style={s.countdownGrid}>
                    <View style={s.metricTile}>
                      <Text style={s.metricVal}>{period}d</Text>
                      <Text style={s.metricLbl}>Total MRL</Text>
                    </View>
                    <View style={s.metricTile}>
                      <Text style={s.metricVal}>{elapsedDays}d</Text>
                      <Text style={s.metricLbl}>Elapsed</Text>
                    </View>
                    <View style={s.metricTile}>
                      <Text style={[s.metricVal, { color: isSafe ? '#16a34a' : '#dc2626' }]}>
                        {remainingDays}d
                      </Text>
                      <Text style={s.metricLbl}>Remaining</Text>
                    </View>
                  </View>

                  <View style={s.infoRow}>
                    <Text style={s.infoLabel}>Earliest Procurement Resume Date:</Text>
                    <Text style={s.infoVal}>{resumeDate.toLocaleDateString()}</Text>
                  </View>

                  <View style={s.infoRow}>
                    <Text style={s.infoLabel}>Milk Withholding Status:</Text>
                    <Text style={[s.infoVal, { color: isSafe ? '#16a34a' : '#dc2626' }]}>
                      {isSafe ? 'Safe (MRL Compliant)' : 'Blocked (DO NOT COLLECT)'}
                    </Text>
                  </View>
                </Card>
              );
            })
          )}
        </ScrollView>
      )}
    </AppScreen>
  );
}

const s = StyleSheet.create({
  topNav: {
    marginBottom: 8,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  tabActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  tabText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  tabTextActive: {
    color: '#ffffff',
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
  emptyCard: {
    padding: 32,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  emptyIcon: {
    fontSize: 32,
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
  },
  card: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardActiveWithholding: {
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  idText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  medTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 6,
  },
  subMeta: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  countdownGrid: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 10,
  },
  metricTile: {
    flex: 1,
    backgroundColor: '#f8fafc',
    padding: 8,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  metricVal: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  metricLbl: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 2,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  infoLabel: {
    fontSize: 11,
    color: '#64748b',
  },
  infoVal: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1e293b',
  },
});
