import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { AppScreen, Card, Title, Pill, Button, Field } from '../../components/UI';
import { fetchCases, fetchSamples, fetchLabResults, createDiagnosticSample } from '../../services/data';

const SAMPLE_TYPES = ['Blood', 'Nasal swab', 'Fecal sample', 'Milk sample', 'Tissue'];

export default function VetLabSamplesScreen({
  initialCase,
  onBack,
  onNavigate,
}) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const [samples, setSamples] = useState([]);
  const [labResults, setLabResults] = useState([]);
  const [cases, setCases] = useState([]);

  // Referral modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCase, setSelectedCase] = useState(initialCase || null);
  const [sampleType, setSampleType] = useState(SAMPLE_TYPES[0]);
  const [testRequired, setTestRequired] = useState('');
  const [destinationLab, setDestinationLab] = useState('Central Diagnostic Laboratory');
  const [notes, setNotes] = useState('');

  // Sample detail modal state
  const [viewSample, setViewSample] = useState(null);
  const [error, setError] = useState(null);

  const loadData = async () => {
    try {
      setError(null);
      const [smpRes, resRes, casesRes] = await Promise.all([
        fetchSamples(),
        fetchLabResults(),
        fetchCases(),
      ]);

      const smpList = Array.isArray(smpRes?.items) ? smpRes.items : (Array.isArray(smpRes?.data) ? smpRes.data : []);
      const resList = Array.isArray(resRes?.items) ? resRes.items : (Array.isArray(resRes?.data) ? resRes.data : []);
      const caseList = Array.isArray(casesRes?.items) ? casesRes.items : (Array.isArray(casesRes?.data) ? casesRes.data : []);

      setSamples(smpList);
      setLabResults(resList);
      setCases(caseList);

      if (!selectedCase && caseList.length > 0) {
        setSelectedCase(caseList[0]);
      }
    } catch (e) {
      console.warn('Failed to load lab samples:', e);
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

  const handleCreateReferral = async () => {
    if (!selectedCase) {
      return Alert.alert('Case Required', 'Select an authorized health case for referral.');
    }
    if (!testRequired.trim()) {
      return Alert.alert('Test Required', 'Specify the requested laboratory test.');
    }

    setBusy(true);
    try {
      const payload = {
        animalId: selectedCase.animalIds?.[0] || selectedCase.animalId,
        species: selectedCase.species || 'Livestock',
        sampleType,
        destinationLab,
        testRequired: testRequired.trim(),
        notes: notes.trim(),
        clientSubmissionId: `vet-referral-${Date.now()}`,
      };

      const created = await createDiagnosticSample(selectedCase.caseId, payload);
      Alert.alert(
        'Sample Referral Dispatched',
        `Sample ${created.sampleId || 'Created'} has been registered on the canonical case and assigned for custody intake.`
      );
      setModalOpen(false);
      setTestRequired('');
      setNotes('');
      await loadData();
    } catch (e) {
      Alert.alert('Referral Failed', e.message || 'Could not register sample referral.');
    } finally {
      setBusy(false);
    }
  };

  const getStatusTone = (st) => {
    const s = String(st || '').toUpperCase();
    if (s === 'REPORTED' || s === 'COMPLETED') return 'green';
    if (s === 'PROCESSING' || s === 'TESTING' || s === 'RECEIVED') return 'blue';
    if (s === 'IN_TRANSIT') return 'amber';
    return 'gray';
  };

  return (
    <AppScreen>
      <View style={s.topNav}>
        {onBack && (
          <Button kind="secondary" title="← Back" onPress={onBack} style={{ minHeight: 36, alignSelf: 'flex-start' }} />
        )}
        <Button
          kind="primary"
          title="✚ Refer Sample"
          onPress={() => setModalOpen(true)}
          style={{ minHeight: 36, marginLeft: 'auto' }}
        />
      </View>

      <Title sub="Referred diagnostic specimens, chain of custody tracking & lab confirmations.">
        Laboratory Investigation
      </Title>

      {loading ? (
        <View style={s.centerBox}>
          <ActivityIndicator size="large" color="#16a34a" />
          <Text style={s.loadingText}>Syncing laboratory samples...</Text>
        </View>
      ) : error ? (
        <Card style={{ marginHorizontal: 4, padding: 16, backgroundColor: '#fef2f2', borderColor: '#fecaca', borderWidth: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#b91c1c', marginBottom: 4 }}>Unable to load laboratory data</Text>
          <Text style={{ fontSize: 13, color: '#7f1d1d', marginBottom: 12 }}>{error}</Text>
          <Button kind="secondary" title="Retry" onPress={loadData} />
        </Card>
      ) : (
        <ScrollView
          contentContainerStyle={{ gap: 12, paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#16a34a']} />}
        >
          {/* STATS STRIP */}
          <View style={s.statsRow}>
            <View style={s.statBox}>
              <Text style={s.statVal}>{samples.length}</Text>
              <Text style={s.statLbl}>Referred Samples</Text>
            </View>
            <View style={s.statBox}>
              <Text style={[s.statVal, { color: '#2563eb' }]}>
                {samples.filter(s => ['RECEIVED', 'PROCESSING', 'TESTING'].includes(s.status)).length}
              </Text>
              <Text style={s.statLbl}>Under Testing</Text>
            </View>
            <View style={s.statBox}>
              <Text style={[s.statVal, { color: '#16a34a' }]}>{labResults.length}</Text>
              <Text style={s.statLbl}>Results Published</Text>
            </View>
          </View>

          {/* SAMPLES LEDGER */}
          <Card>
            <Text style={s.sectionHeader}>Diagnostic Samples Ledger</Text>
            {samples.length === 0 ? (
              <Text style={s.emptyText}>No diagnostic samples have been referred yet.</Text>
            ) : (
              <View style={{ gap: 8, marginTop: 8 }}>
                {samples.map(item => {
                  const id = item.sampleId || item.id;
                  const result = labResults.find(r => r.sampleId === id || r.caseId === item.caseId);
                  return (
                    <TouchableOpacity
                      key={id}
                      style={s.sampleItem}
                      onPress={() => setViewSample({ ...item, linkedResult: result })}
                    >
                      <View style={s.rowBetween}>
                        <Text style={s.sampleId}>{id}</Text>
                        <Pill tone={getStatusTone(item.status)}>{item.status || 'REQUESTED'}</Pill>
                      </View>
                      <Text style={s.sampleMeta}>
                        Case: {item.caseId} • Animal: {item.animalId || 'Herd'} • {item.sampleType || 'Specimen'}
                      </Text>
                      <Text style={s.sampleTest}>Test: {item.testRequired || 'Laboratory Diagnostic Investigation'}</Text>

                      {result && (
                        <View style={s.resultBadge}>
                          <Text style={[s.resultText, result.outcome === 'POSITIVE' ? { color: '#dc2626' } : { color: '#16a34a' }]}>
                            Result: {result.outcome || result.result || 'Published'}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </Card>
        </ScrollView>
      )}

      {/* NEW SAMPLE REFERRAL MODAL */}
      <Modal visible={modalOpen} animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <AppScreen>
          <View style={s.modalNav}>
            <Button kind="secondary" title="✕ Cancel" onPress={() => setModalOpen(false)} style={{ minHeight: 36 }} />
          </View>

          <Title sub="Create an authoritative diagnostic specimen referral for an authorized case.">
            Refer Diagnostic Sample
          </Title>

          <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 32 }}>
            <Card>
              <Text style={s.sectionHeader}>1. Linked Health Case</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.casePickerRow}>
                {cases.map(c => {
                  const isSelected = selectedCase?.caseId === c.caseId;
                  return (
                    <TouchableOpacity
                      key={c.caseId || c._id}
                      style={[s.caseChip, isSelected && s.caseChipActive]}
                      onPress={() => setSelectedCase(c)}
                    >
                      <Text style={[s.caseChipId, isSelected && s.caseChipTextActive]}>{c.caseId}</Text>
                      <Text style={[s.caseChipMeta, isSelected && s.caseChipTextActive]}>
                        {c.data?.farmerName || c.farmerName || 'Farmer'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </Card>

            <Card>
              <Text style={s.sectionHeader}>2. Specimen & Test Parameters</Text>
              <Text style={s.label}>Specimen / Sample Type</Text>
              <View style={s.chipRow}>
                {SAMPLE_TYPES.map(st => (
                  <TouchableOpacity
                    key={st}
                    style={[s.typeChip, sampleType === st && s.typeChipActive]}
                    onPress={() => setSampleType(st)}
                  >
                    <Text style={[s.typeChipText, sampleType === st && s.typeChipTextActive]}>{st}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Field
                label="Requested Diagnostic Test"
                placeholder="e.g. Bacterial Culture, PCR, Milk CMT, Antibiotic Sensitivity"
                value={testRequired}
                onChangeText={setTestRequired}
              />

              <Field
                label="Destination Laboratory"
                placeholder="Central Diagnostic Laboratory"
                value={destinationLab}
                onChangeText={setDestinationLab}
              />

              <Field
                label="Clinical Sampling Notes"
                placeholder="Preservation requirements, ice pack transport..."
                value={notes}
                onChangeText={setNotes}
              />

              <Button
                kind="primary"
                title={busy ? 'Registering...' : '💾 Dispatch Sample Referral'}
                onPress={handleCreateReferral}
                disabled={busy}
                style={{ marginTop: 8 }}
              />
            </Card>
          </ScrollView>
        </AppScreen>
      </Modal>

      {/* SAMPLE DETAIL MODAL */}
      <Modal visible={Boolean(viewSample)} animationType="slide" onRequestClose={() => setViewSample(null)}>
        {viewSample && (
          <AppScreen>
            <View style={s.modalNav}>
              <Button kind="secondary" title="✕ Close" onPress={() => setViewSample(null)} style={{ minHeight: 36 }} />
              <Pill tone={getStatusTone(viewSample.status)}>{viewSample.status || 'COLLECTED'}</Pill>
            </View>

            <Title sub={`Specimen ID: ${viewSample.sampleId || viewSample.id} • Canonical Case: ${viewSample.caseId}`}>
              Sample Investigation
            </Title>

            <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 32 }}>
              <Card>
                <Text style={s.sectionHeader}>Specimen Details</Text>
                <View style={s.kvRow}><Text style={s.k}>Sample Type:</Text><Text style={s.vBold}>{viewSample.sampleType || 'Specimen'}</Text></View>
                <View style={s.kvRow}><Text style={s.k}>Test Required:</Text><Text style={s.v}>{viewSample.testRequired || 'Standard'}</Text></View>
                <View style={s.kvRow}><Text style={s.k}>Animal ID:</Text><Text style={s.v}>{viewSample.animalId || 'Herd'}</Text></View>
                <View style={s.kvRow}><Text style={s.k}>Collection Date:</Text><Text style={s.v}>{viewSample.collectionDate ? new Date(viewSample.collectionDate).toLocaleDateString() : 'Recorded'}</Text></View>
                <View style={s.kvRow}><Text style={s.k}>Destination Lab:</Text><Text style={s.v}>{viewSample.destinationLab || 'Central Lab'}</Text></View>
              </Card>

              {viewSample.linkedResult && (
                <Card style={{ backgroundColor: '#f0fdf4', borderColor: '#86efac' }}>
                  <Text style={[s.sectionHeader, { color: '#166534' }]}>Verified Laboratory Result</Text>
                  <View style={s.kvRow}>
                    <Text style={s.k}>Outcome:</Text>
                    <Text style={[s.vBold, viewSample.linkedResult.outcome === 'POSITIVE' ? { color: '#dc2626' } : { color: '#16a34a' }]}>
                      {viewSample.linkedResult.outcome || viewSample.linkedResult.result}
                    </Text>
                  </View>
                  <View style={s.kvRow}><Text style={s.k}>Method:</Text><Text style={s.v}>{viewSample.linkedResult.method || 'Standard protocol'}</Text></View>
                  <View style={s.kvRow}><Text style={s.k}>Findings:</Text><Text style={s.v}>{viewSample.linkedResult.findings || 'Completed'}</Text></View>
                </Card>
              )}
            </ScrollView>
          </AppScreen>
        )}
      </Modal>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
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
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  statVal: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
  },
  statLbl: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 2,
    textAlign: 'center',
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 12,
    color: '#64748b',
    paddingVertical: 12,
  },
  sampleItem: {
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 8,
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
  sampleMeta: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 4,
  },
  sampleTest: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginTop: 2,
  },
  resultBadge: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e2e8f0',
  },
  resultText: {
    fontSize: 12,
    fontWeight: '800',
  },
  modalNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  casePickerRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  caseChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  caseChipActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  caseChipId: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
  },
  caseChipMeta: {
    fontSize: 10,
    color: '#64748b',
  },
  caseChipTextActive: {
    color: '#ffffff',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  typeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  typeChipActive: {
    backgroundColor: '#16a34a',
    borderColor: '#16a34a',
  },
  typeChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  typeChipTextActive: {
    color: '#ffffff',
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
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
