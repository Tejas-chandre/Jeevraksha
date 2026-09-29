import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { AppScreen, Card, Title, Pill, Button, Field } from '../../components/UI';
import { fetchCases, fetchSamples, createDiagnosticSample, updateSampleCustody } from '../../services/data';

const SAMPLE_TYPES = [
  'Blood',
  'Nasal / oral swab',
  'Fecal sample',
  'Milk sample',
  'Tissue sample',
];

export default function ParaSampleCollectionScreen({
  initialCase,
  onBack,
  onNavigate,
}) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const [cases, setCases] = useState([]);
  const [samples, setSamples] = useState([]);
  const [selectedCase, setSelectedCase] = useState(initialCase || null);

  // Form
  const [sampleType, setSampleType] = useState(SAMPLE_TYPES[0]);
  const [testRequired, setTestRequired] = useState('');
  const [destinationLab, setDestinationLab] = useState('Regional Diagnostic Laboratory');
  const [notes, setNotes] = useState('');

  const loadData = async () => {
    try {
      setError(null);
      const [casesRes, smpRes] = await Promise.all([
        fetchCases(),
        fetchSamples(),
      ]);

      const caseList = Array.isArray(casesRes?.items) ? casesRes.items : (Array.isArray(casesRes?.data) ? casesRes.data : []);
      const smpList = Array.isArray(smpRes?.items) ? smpRes.items : (Array.isArray(smpRes?.data) ? smpRes.data : []);

      setCases(caseList);
      setSamples(smpList);

      if (!selectedCase && caseList.length > 0) {
        setSelectedCase(caseList[0]);
      }
    } catch (e) {
      console.warn('Failed to load samples:', e);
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

  const handleCollectAndDispatch = async () => {
    if (!selectedCase) {
      return Alert.alert('Case Required', 'Select a canonical case for specimen collection.');
    }

    setBusy(true);
    try {
      // 1. Create sample under the case
      const payload = {
        animalId: selectedCase.animalIds?.[0] || selectedCase.animalId || 'Herd',
        species: selectedCase.species || 'Livestock',
        sampleType,
        destinationLab,
        testRequired: testRequired.trim() || 'Diagnostic Screening',
        notes: notes.trim(),
        locationText: selectedCase.location?.village || selectedCase.data?.village || 'Field',
        clientSubmissionId: `field-smp-${Date.now()}`,
      };

      const created = await createDiagnosticSample(selectedCase.caseId, payload);
      const sampleId = created.sampleId || created.id;

      // 2. Dispatch custody event (IN_TRANSIT)
      if (sampleId) {
        await updateSampleCustody(sampleId, { action: 'IN_TRANSIT', status: 'IN_TRANSIT' }, 'Dispatched by Para-vet to diagnostic laboratory.');
      }

      Alert.alert(
        'Sample Dispatched',
        `Sample ${sampleId} collected and marked IN_TRANSIT to ${destinationLab}.`
      );

      setTestRequired('');
      setNotes('');
      await loadData();
    } catch (e) {
      Alert.alert('Collection / Custody Error', e.message || 'Could not record sample collection or dispatch.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen>
      <View style={s.topNav}>
        {onBack && (
          <Button kind="secondary" title="← Back" onPress={onBack} style={{ minHeight: 36, alignSelf: 'flex-start' }} />
        )}
      </View>

      <Title sub="Field sample collection, cold-chain preservation & laboratory dispatch.">
        Sample Collection & Custody
      </Title>

      {error ? (
        <Card style={{ marginHorizontal: 4, padding: 16, backgroundColor: '#fef2f2', borderColor: '#fecaca', borderWidth: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#b91c1c', marginBottom: 4 }}>Unable to load samples</Text>
          <Text style={{ fontSize: 13, color: '#7f1d1d', marginBottom: 12 }}>{error}</Text>
          <Button kind="secondary" title="Retry" onPress={loadData} />
        </Card>
      ) : (
      <ScrollView
        contentContainerStyle={{ gap: 12, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#0d9488']} />}
      >
        {/* SELECT CASE */}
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

          {selectedCase && (
            <View style={s.caseInfoBox}>
              <Text style={s.caseInfoTitle}>Selected Target: {selectedCase.caseId}</Text>
              <Text style={s.caseInfoMeta}>
                {selectedCase.species || 'Livestock'} • Tag: {selectedCase.animalIds?.[0] || selectedCase.animalId || 'Herd'} • 📍 {selectedCase.location?.village || selectedCase.data?.village || 'Field'}
              </Text>
            </View>
          )}
        </Card>

        {/* SPECIMEN FORM */}
        <Card>
          <Text style={s.sectionHeader}>2. Specimen Protocol & Custody</Text>
          <Text style={s.fieldLabel}>Sample Specimen Type</Text>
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
            label="Requested Test Category"
            placeholder="e.g. Blood Smear, Brucellosis, FMD Swab"
            value={testRequired}
            onChangeText={setTestRequired}
          />

          <Field
            label="Destination Laboratory"
            value={destinationLab}
            onChangeText={setDestinationLab}
          />

          <Field
            label="Collection Tube & Preservation Notes"
            placeholder="EDTA tube, cold chain ice box, sample integrity notes..."
            value={notes}
            onChangeText={setNotes}
          />

          <Button
            kind="primary"
            title={busy ? 'Registering & Dispatching...' : '💾 Collect & Dispatch Sample (IN_TRANSIT)'}
            onPress={handleCollectAndDispatch}
            disabled={busy}
            style={{ marginTop: 8 }}
          />
        </Card>

        {/* FIELD SAMPLES LEDGER */}
        <Card>
          <Text style={s.sectionHeader}>Field Collected Specimens ({samples.length})</Text>
          {samples.length === 0 ? (
            <Text style={s.emptyText}>No samples collected yet.</Text>
          ) : (
            <View style={{ gap: 8, marginTop: 8 }}>
              {samples.slice(0, 8).map(smp => {
                const id = smp.sampleId || smp.id;
                return (
                  <View key={id} style={s.sampleRow}>
                    <View style={s.rowBetween}>
                      <Text style={s.sampleId}>{id}</Text>
                      <Pill tone={smp.status === 'RECEIVED' ? 'green' : (smp.status === 'IN_TRANSIT' ? 'amber' : 'blue')}>
                        {smp.status || 'COLLECTED'}
                      </Pill>
                    </View>
                    <Text style={s.sampleMeta}>
                      Case: {smp.caseId} • {smp.sampleType || 'Specimen'} • Animal: {smp.animalId || 'Herd'}
                    </Text>
                    <Text style={s.sampleTest}>Test: {smp.testRequired || 'Laboratory Diagnostic Investigation'}</Text>
                  </View>
                );
              })}
            </View>
          )}
        </Card>
      </ScrollView>
      )}
    </AppScreen>
  );
}

const s = StyleSheet.create({
  topNav: {
    marginBottom: 8,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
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
    backgroundColor: '#0d9488',
    borderColor: '#0d9488',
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
  caseInfoBox: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#f0fdfa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccfbf1',
  },
  caseInfoTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f766e',
  },
  caseInfoMeta: {
    fontSize: 11,
    color: '#115e59',
    marginTop: 2,
  },
  fieldLabel: {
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
    backgroundColor: '#0d9488',
    borderColor: '#0d9488',
  },
  typeChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  typeChipTextActive: {
    color: '#ffffff',
  },
  emptyText: {
    fontSize: 12,
    color: '#64748b',
    paddingVertical: 12,
  },
  sampleRow: {
    backgroundColor: '#f8fafc',
    padding: 10,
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
    fontSize: 12,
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
    color: '#0d9488',
    fontWeight: '600',
    marginTop: 2,
  },
});
