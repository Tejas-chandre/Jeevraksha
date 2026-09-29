import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { AppScreen, Card, Title, Pill, Button } from '../../components/UI';
import { fetchSamples } from '../../services/data';

export default function LabTrackingScreen({ onBack, onNavigate }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [samples, setSamples] = useState([]);
  const [search, setSearch] = useState('');

  const loadData = async () => {
    try {
      setError(null);
      const res = await fetchSamples();
      const list = Array.isArray(res?.items) ? res.items : (Array.isArray(res?.data) ? res.data : []);
      setSamples(list);
    } catch (e) {
      setError(e.message || 'Unable to load sample tracking data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleRefresh = () => { setRefreshing(true); loadData(); };

  const getStatusTone = (status) => {
    const s = String(status || '').toUpperCase();
    if (s === 'REPORTED' || s === 'COMPLETED') return 'green';
    if (s === 'PROCESSING' || s === 'TESTING') return 'blue';
    if (s === 'RECEIVED') return 'teal';
    if (s === 'IN_TRANSIT') return 'amber';
    if (s === 'REJECTED') return 'red';
    return 'gray';
  };

  const filtered = samples.filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      String(s.sampleId || '').toLowerCase().includes(q) ||
      String(s.caseId || '').toLowerCase().includes(q) ||
      String(s.animalId || '').toLowerCase().includes(q) ||
      String(s.farmerName || '').toLowerCase().includes(q) ||
      String(s.status || '').toLowerCase().includes(q)
    );
  });

  if (loading && !refreshing) {
    return (
      <AppScreen>
        <Title sub="Specimen Custody Chain">Sample Tracking</Title>
        <View style={st.centered}>
          <ActivityIndicator size="large" color="#0284c7" />
          <Text style={st.stateText}>Loading tracking data...</Text>
        </View>
      </AppScreen>
    );
  }

  if (error && samples.length === 0) {
    return (
      <AppScreen>
        <Title sub="Specimen Custody Chain">Sample Tracking</Title>
        <View style={st.centered}>
          <Text style={st.errorTitle}>Connection Failed</Text>
          <Text style={st.errorSub}>{error}</Text>
          <Button kind="primary" title="🔄 Retry" onPress={loadData} style={{ marginTop: 12 }} />
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <View style={st.headerRow}>
        <Title sub="Chain of Custody & Specimen Lifecycle">Sample Tracking</Title>
        <TouchableOpacity style={st.refreshBtn} onPress={handleRefresh}>
          <Text style={st.refreshBtnText}>🔄</Text>
        </TouchableOpacity>
      </View>

      {/* SEARCH */}
      <View style={st.searchContainer}>
        <Text style={st.searchIcon}>🔍</Text>
        <TextInput
          style={st.searchInput}
          placeholder="Search by Sample ID, Case, Farmer..."
          placeholderTextColor="#94a3b8"
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Text style={st.clearIcon}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        contentContainerStyle={st.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      >
        {filtered.length === 0 ? (
          <Card style={st.emptyCard}>
            <Text style={st.emptyEmoji}>📦</Text>
            <Text style={st.emptyTitle}>No Samples Found</Text>
            <Text style={st.emptySub}>
              {search ? 'Try adjusting your search criteria.' : 'No specimen tracking records available.'}
            </Text>
          </Card>
        ) : (
          filtered.map((sample, idx) => {
            const custody = Array.isArray(sample.custodyChain) ? sample.custodyChain : [];
            return (
              <Card key={sample._id || sample.sampleId || idx}>
                <View style={st.cardTop}>
                  <View style={st.cardIdentity}>
                    <Text style={st.sampleIdText}>{sample.sampleId || 'Specimen'}</Text>
                    <Text style={st.testText}>{sample.testRequired || sample.testName || 'Diagnostic Test'}</Text>
                  </View>
                  <Pill tone={getStatusTone(sample.status)}>{sample.status || 'COLLECTED'}</Pill>
                </View>

                <View style={st.detailGrid}>
                  <View style={st.gridRow}>
                    <Text style={st.gridLabel}>Case:</Text>
                    <Text style={st.gridVal}>{sample.caseId || 'Direct'}</Text>
                  </View>
                  <View style={st.gridRow}>
                    <Text style={st.gridLabel}>Animal:</Text>
                    <Text style={st.gridVal}>{sample.animalId || 'Herd'}</Text>
                  </View>
                  <View style={st.gridRow}>
                    <Text style={st.gridLabel}>Species:</Text>
                    <Text style={st.gridVal}>{sample.species || '—'}</Text>
                  </View>
                  {sample.farmerName && (
                    <View style={st.gridRow}>
                      <Text style={st.gridLabel}>Farmer:</Text>
                      <Text style={st.gridVal}>{sample.farmerName}</Text>
                    </View>
                  )}
                  {sample.collectionDate && (
                    <View style={st.gridRow}>
                      <Text style={st.gridLabel}>Collected:</Text>
                      <Text style={st.gridVal}>{new Date(sample.collectionDate).toLocaleDateString()}</Text>
                    </View>
                  )}
                </View>

                {/* CUSTODY CHAIN */}
                {custody.length > 0 && (
                  <View style={st.custodySection}>
                    <Text style={st.custodyTitle}>Chain of Custody</Text>
                    {custody.map((entry, cidx) => (
                      <View key={cidx} style={st.custodyEntry}>
                        <View style={st.custodyDot} />
                        <View style={st.custodyContent}>
                          <Text style={st.custodyAction}>{entry.action || entry.status || 'Transition'}</Text>
                          <Text style={st.custodyDetail}>
                            {entry.location || entry.notes || entry.actor || ''}
                            {entry.timestamp ? ` • ${new Date(entry.timestamp).toLocaleString()}` : ''}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </Card>
            );
          })
        )}
      </ScrollView>
    </AppScreen>
  );
}

const st = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  stateText: { fontSize: 13, color: '#64748b', marginTop: 10 },
  errorTitle: { fontSize: 16, fontWeight: '700', color: '#b91c1c' },
  errorSub: { fontSize: 13, color: '#64748b', textAlign: 'center', marginTop: 6 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  refreshBtn: { padding: 8, backgroundColor: '#e0f2fe', borderRadius: 8 },
  refreshBtnText: { fontSize: 16 },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', borderRadius: 10, borderWidth: 1, borderColor: '#cbd5e1', paddingHorizontal: 12, height: 44, marginBottom: 10 },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: { flex: 1, fontSize: 14, color: '#0f172a', paddingVertical: 0 },
  clearIcon: { fontSize: 14, color: '#94a3b8', padding: 4 },
  listContent: { gap: 10, paddingBottom: 32 },
  emptyCard: { alignItems: 'center', padding: 28, gap: 6 },
  emptyEmoji: { fontSize: 36 },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: '#1e293b' },
  emptySub: { fontSize: 12, color: '#64748b', textAlign: 'center' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 8 },
  cardIdentity: { flex: 1, marginRight: 8 },
  sampleIdText: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  testText: { fontSize: 12, color: '#0284c7', fontWeight: '600', marginTop: 2 },
  detailGrid: { gap: 3, marginTop: 4 },
  gridRow: { flexDirection: 'row', justifyContent: 'space-between' },
  gridLabel: { fontSize: 11, color: '#64748b' },
  gridVal: { fontSize: 11, fontWeight: '600', color: '#1e293b' },
  custodySection: { marginTop: 8, borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingTop: 8 },
  custodyTitle: { fontSize: 11, fontWeight: '700', color: '#475569', marginBottom: 6 },
  custodyEntry: { flexDirection: 'row', marginBottom: 6, gap: 8 },
  custodyDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#0284c7', marginTop: 4 },
  custodyContent: { flex: 1 },
  custodyAction: { fontSize: 11, fontWeight: '700', color: '#0f172a' },
  custodyDetail: { fontSize: 10, color: '#64748b', marginTop: 1 },
});
