import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { AppScreen, Card, Title, Pill, Button } from '../../components/UI';
import { fetchSamples, updateSampleCustody } from '../../services/data';

export default function LabSamplesScreen({
  initialSample,
  initialFilter,
  onNavigate,
  onBack,
}) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [acting, setActing] = useState(false);

  const [samples, setSamples] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialFilter === 'received' ? 'RECEIVED' : 'ALL');
  const [selectedSample, setSelectedSample] = useState(initialSample || null);
  const [error, setError] = useState(null);

  const loadSamples = async () => {
    try {
      setError(null);
      const res = await fetchSamples();
      const list = Array.isArray(res?.items) ? res.items : (Array.isArray(res?.data) ? res.data : []);
      setSamples(list);
    } catch (e) {
      console.warn('Failed to load lab samples:', e);
      setError(e.message || 'Unable to connect to JeevRaksha server.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadSamples();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadSamples();
  };

  const handleCustodyTransition = async (sample, action, notes) => {
    setActing(true);
    try {
      const sampleId = sample.sampleId || sample.id;
      await updateSampleCustody(sampleId, action, notes);
      Alert.alert('Custody Updated', `Sample ${sampleId} transitioned via ${action}.`);
      await loadSamples();
      setSelectedSample(null);
    } catch (e) {
      Alert.alert('Transition Error', e.message || 'Could not update custody state.');
    } finally {
      setActing(false);
    }
  };

  const filteredSamples = samples.filter(s => {
    const raw = String(s?.status || '').toUpperCase();
    if (statusFilter === 'RECEIVED' && raw !== 'RECEIVED') return false;
    if (statusFilter === 'TESTING' && !['PROCESSING', 'TESTING', 'UNDER TESTING'].includes(raw)) return false;
    if (statusFilter === 'REPORTED' && !['REPORTED', 'COMPLETED'].includes(raw)) return false;

    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const id = String(s.sampleId || s.id || '').toLowerCase();
    const cId = String(s.caseId || '').toLowerCase();
    const test = String(s.testRequired || '').toLowerCase();
    return id.includes(q) || cId.includes(q) || test.includes(q);
  });

  const getStatusTone = (st) => {
    const s = String(st || '').toUpperCase();
    if (s === 'REPORTED' || s === 'COMPLETED') return 'green';
    if (s === 'PROCESSING' || s === 'TESTING') return 'amber';
    if (s === 'RECEIVED') return 'blue';
    if (s === 'IN_TRANSIT') return 'teal';
    return 'gray';
  };

  return (
    <AppScreen>
      <View style={s.topNav}>
        {onBack && (
          <Button kind="secondary" title="← Back" onPress={onBack} style={{ minHeight: 36, alignSelf: 'flex-start' }} />
        )}
      </View>

      <Title sub="Receive diagnostic specimens, advance custody & initiate testing protocols.">
        Sample Management
      </Title>

      <View style={s.searchBox}>
        <TextInput
          style={s.searchInput}
          placeholder="Search by Sample ID, Case ID or Test..."
          placeholderTextColor="#94a3b8"
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')} style={s.clearBtn}>
            <Text style={s.clearBtnText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* FILTER TABS */}
      <View style={s.tabRow}>
        {[
          { key: 'ALL', label: `All (${samples.length})` },
          { key: 'RECEIVED', label: 'Received' },
          { key: 'TESTING', label: 'Under Testing' },
          { key: 'REPORTED', label: 'Reported' },
        ].map(t => (
          <TouchableOpacity
            key={t.key}
            style={[s.tab, statusFilter === t.key && s.tabActive]}
            onPress={() => setStatusFilter(t.key)}
          >
            <Text style={[s.tabText, statusFilter === t.key && s.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={s.centerBox}>
          <ActivityIndicator size="large" color="#7c3aed" />
          <Text style={s.loadingText}>Fetching specimen register...</Text>
        </View>
      ) : error ? (
        <Card style={{ marginHorizontal: 4, padding: 16, backgroundColor: '#fef2f2', borderColor: '#fecaca', borderWidth: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#b91c1c', marginBottom: 4 }}>Unable to load laboratory samples</Text>
          <Text style={{ fontSize: 13, color: '#7f1d1d', marginBottom: 12 }}>{error}</Text>
          <Button kind="secondary" title="Retry" onPress={loadSamples} />
        </Card>
      ) : filteredSamples.length === 0 ? (
        <Card style={s.emptyCard}>
          <Text style={s.emptyIcon}>🧪</Text>
          <Text style={s.emptyTitle}>No Matching Samples</Text>
          <Text style={s.emptyDesc}>No diagnostic specimens found for this filter.</Text>
        </Card>
      ) : (
        <ScrollView
          contentContainerStyle={{ gap: 10, paddingBottom: 24 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#7c3aed']} />}
        >
          {filteredSamples.map(item => {
            const id = item.sampleId || item.id;
            return (
              <TouchableOpacity
                key={id}
                style={s.sampleCard}
                onPress={() => setSelectedSample(item)}
              >
                <View style={s.rowBetween}>
                  <Text style={s.sampleId}>{id}</Text>
                  <Pill tone={getStatusTone(item.status)}>{item.status || 'REQUESTED'}</Pill>
                </View>
                <Text style={s.caseMeta}>
                  Case: {item.caseId} • Specimen: {item.sampleType || 'Specimen'} • Animal: {item.animalId || 'Herd'}
                </Text>
                <Text style={s.testName}>Test: {item.testRequired || 'Laboratory Investigation'}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* SAMPLE CUSTODY ACTION MODAL */}
      <Modal visible={Boolean(selectedSample)} animationType="slide" onRequestClose={() => setSelectedSample(null)}>
        {selectedSample && (
          <AppScreen>
            <View style={s.modalNav}>
              <Button kind="secondary" title="✕ Close" onPress={() => setSelectedSample(null)} style={{ minHeight: 36 }} />
              <Pill tone={getStatusTone(selectedSample.status)}>{selectedSample.status || 'COLLECTED'}</Pill>
            </View>

            <Title sub={`Sample ID: ${selectedSample.sampleId || selectedSample.id} • Case: ${selectedSample.caseId}`}>
              Specimen Custody Workflow
            </Title>

            <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 32 }}>
              <Card>
                <Text style={s.sectionHeader}>Specimen Intake Verification</Text>
                <View style={s.kvRow}><Text style={s.k}>Specimen Type:</Text><Text style={s.vBold}>{selectedSample.sampleType || 'Specimen'}</Text></View>
                <View style={s.kvRow}><Text style={s.k}>Requested Test:</Text><Text style={s.v}>{selectedSample.testRequired || 'Standard'}</Text></View>
                <View style={s.kvRow}><Text style={s.k}>Canonical Case:</Text><Text style={s.vBold}>{selectedSample.caseId}</Text></View>
                <View style={s.kvRow}><Text style={s.k}>Animal Tag:</Text><Text style={s.v}>{selectedSample.animalId || 'Herd'}</Text></View>
                <View style={s.kvRow}><Text style={s.k}>Current Custody:</Text><Text style={s.vBold}>{selectedSample.status || 'COLLECTED'}</Text></View>
              </Card>

              {/* CUSTODY ACTIONS */}
              <Card>
                <Text style={s.sectionHeader}>Advance Laboratory Custody</Text>
                <View style={{ gap: 8 }}>
                  {['COLLECTED', 'IN_TRANSIT'].includes(String(selectedSample.status).toUpperCase()) && (
                    <Button
                      kind="primary"
                      title={acting ? 'Processing...' : '📥 Receive Sample at Laboratory'}
                      onPress={() => handleCustodyTransition(selectedSample, 'RECEIVE', 'Specimen received and logged in lab custody.')}
                      disabled={acting}
                    />
                  )}

                  {['RECEIVED', 'COLLECTED', 'IN_TRANSIT'].includes(String(selectedSample.status).toUpperCase()) && (
                    <Button
                      kind="secondary"
                      title={acting ? 'Processing...' : '⚗️ Initiate Testing (START_TESTING)'}
                      onPress={() => handleCustodyTransition(selectedSample, 'START_TESTING', 'Testing commenced on active bench.')}
                      disabled={acting}
                    />
                  )}

                  {['PROCESSING', 'TESTING', 'UNDER TESTING', 'RECEIVED'].includes(String(selectedSample.status).toUpperCase()) && (
                    <Button
                      kind="primary"
                      title="📑 Record & Publish Test Result →"
                      onPress={() => {
                        const s = selectedSample;
                        setSelectedSample(null);
                        onNavigate('testing', { selectedSample: s });
                      }}
                    />
                  )}

                  <Button
                    kind="danger"
                    title={acting ? 'Processing...' : '✕ Reject Specimen (Hemolyzed / Damaged)'}
                    onPress={() => handleCustodyTransition(selectedSample, 'REJECT', 'Specimen rejected due to packaging or hemolysis issue.')}
                    disabled={acting}
                  />
                </View>
              </Card>
            </ScrollView>
          </AppScreen>
        )}
      </Modal>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  topNav: {
    marginBottom: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    height: 42,
    fontSize: 13,
    color: '#0f172a',
  },
  clearBtn: {
    padding: 6,
  },
  clearBtnText: {
    fontSize: 13,
    color: '#94a3b8',
    fontWeight: '700',
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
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
  emptyDesc: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  sampleCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sampleId: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  caseMeta: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 4,
  },
  testName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginTop: 2,
  },
  modalNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  k: {
    fontSize: 12,
    color: '#64748b',
  },
  v: {
    fontSize: 12,
    color: '#1e293b',
  },
  vBold: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
});
