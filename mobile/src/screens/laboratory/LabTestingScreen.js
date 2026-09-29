import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { AppScreen, Card, Title, Pill, Button, Field } from '../../components/UI';
import { fetchSamples, publishLabResult } from '../../services/data';

const METHODS = ['Microscopy & Staining', 'RT-PCR Molecular Assay', 'Rapid Antigen Test', 'Bacterial Culture & AST', 'ELISA Serology'];
const OUTCOMES = ['POSITIVE', 'NEGATIVE', 'INCONCLUSIVE'];

export default function LabTestingScreen({
  initialSample,
  onBack,
  onNavigate,
}) {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [samples, setSamples] = useState([]);
  const [selectedSample, setSelectedSample] = useState(initialSample || null);

  // Form Fields
  const [method, setMethod] = useState(METHODS[0]);
  const [outcome, setOutcome] = useState('NEGATIVE');
  const [testName, setTestName] = useState(initialSample?.testRequired || '');
  const [findings, setFindings] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState(null);

  const loadSamples = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchSamples();
      const list = Array.isArray(res?.items) ? res.items : (Array.isArray(res?.data) ? res.data : []);
      // Samples awaiting or under testing
      setSamples(list);
      if (!selectedSample && list.length > 0) {
        const defaultSample = list.find(s => ['PROCESSING', 'TESTING', 'RECEIVED'].includes(String(s.status).toUpperCase())) || list[0];
        setSelectedSample(defaultSample);
        setTestName(defaultSample.testRequired || 'Laboratory Investigation');
      }
    } catch (e) {
      console.warn('Failed to load testing samples:', e);
      setError(e.message || 'Unable to connect to JeevRaksha server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSamples();
  }, []);

  const handleSelectSample = (sample) => {
    setSelectedSample(sample);
    setTestName(sample.testRequired || 'Diagnostic Test');
  };

  const handlePublishResult = async () => {
    if (!selectedSample) {
      return Alert.alert('Sample Required', 'Select a sample for test publication.');
    }
    if (!findings.trim()) {
      return Alert.alert('Findings Required', 'Enter diagnostic findings or laboratory remarks.');
    }

    setBusy(true);
    try {
      const sampleId = selectedSample.sampleId || selectedSample.id;
      const payload = {
        outcome,
        result: outcome,
        testName: testName.trim() || selectedSample.testRequired || 'Diagnostic Assay',
        method,
        findings: findings.trim(),
        notes: notes.trim(),
        sampleId,
        caseId: selectedSample.caseId,
      };

      await publishLabResult(sampleId, payload);
      Alert.alert(
        'Result Published',
        `Diagnostic outcome (${outcome}) for sample ${sampleId} published to canonical case ${selectedSample.caseId}.\n\nResults are now visible to the attending Veterinarian.`
      );

      setFindings('');
      setNotes('');
      if (onNavigate) {
        onNavigate('results');
      }
    } catch (e) {
      Alert.alert('Publish Error', e.message || 'Could not publish laboratory result.');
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

      <Title sub="Conduct assay analysis, record test parameters & publish verified laboratory reports.">
        Sample Testing Workbench
      </Title>

      {loading ? (
        <View style={s.centerBox}>
          <ActivityIndicator size="large" color="#7c3aed" />
          <Text style={s.loadingText}>Loading testing workbench...</Text>
        </View>
      ) : error ? (
        <Card style={{ marginHorizontal: 4, padding: 16, backgroundColor: '#fef2f2', borderColor: '#fecaca', borderWidth: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#b91c1c', marginBottom: 4 }}>Unable to load testing specimens</Text>
          <Text style={{ fontSize: 13, color: '#7f1d1d', marginBottom: 12 }}>{error}</Text>
          <Button kind="secondary" title="Retry" onPress={loadSamples} />
        </Card>
      ) : (
        <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 32 }}>
          {/* SELECT SPECIMEN */}
          <Card>
            <Text style={s.sectionHeader}>1. Active Specimen</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.samplePickerRow}>
              {samples.map(smp => {
                const id = smp.sampleId || smp.id;
                const isSelected = selectedSample && (selectedSample.sampleId === id || selectedSample.id === id);
                return (
                  <TouchableOpacity
                    key={id}
                    style={[s.smpChip, isSelected && s.smpChipActive]}
                    onPress={() => handleSelectSample(smp)}
                  >
                    <Text style={[s.smpChipId, isSelected && s.smpChipTextActive]}>{id}</Text>
                    <Text style={[s.smpChipMeta, isSelected && s.smpChipTextActive]}>
                      {smp.sampleType || 'Sample'} • {smp.caseId}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {selectedSample && (
              <View style={s.sampleInfoBox}>
                <Text style={s.infoTitle}>Target: {selectedSample.sampleId || selectedSample.id}</Text>
                <Text style={s.infoMeta}>
                  Case: {selectedSample.caseId} • Specimen: {selectedSample.sampleType || 'Specimen'} • Animal: {selectedSample.animalId || 'Herd'}
                </Text>
                <Text style={s.infoTest}>Required: {selectedSample.testRequired || 'Laboratory Screening'}</Text>
              </View>
            )}
          </Card>

          {/* TEST FORM */}
          <Card>
            <Text style={s.sectionHeader}>2. Diagnostic Assay Findings</Text>

            <Field
              label="Test Assay / Target"
              value={testName}
              onChangeText={setTestName}
            />

            <Text style={s.label}>Testing Method / Technique</Text>
            <View style={s.chipRow}>
              {METHODS.map(m => (
                <TouchableOpacity
                  key={m}
                  style={[s.optChip, method === m && s.optChipActive]}
                  onPress={() => setMethod(m)}
                >
                  <Text style={[s.optChipText, method === m && s.optChipTextActive]}>{m}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={s.label}>Verified Diagnostic Result</Text>
            <View style={s.outcomeRow}>
              {OUTCOMES.map(out => {
                const isSelected = outcome === out;
                const isPos = out === 'POSITIVE';
                const isNeg = out === 'NEGATIVE';
                return (
                  <TouchableOpacity
                    key={out}
                    style={[
                      s.outcomeBtn,
                      isSelected && (isPos ? s.posActive : (isNeg ? s.negActive : s.incActive)),
                    ]}
                    onPress={() => setOutcome(out)}
                  >
                    <Text
                      style={[
                        s.outcomeText,
                        isSelected && { color: '#ffffff', fontWeight: '800' },
                      ]}
                    >
                      {out === 'POSITIVE' ? '● Positive' : (out === 'NEGATIVE' ? '✓ Negative' : '▲ Inconclusive')}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Field
              label="Quantitative / Microscopic Findings"
              placeholder="e.g. Gram-negative bacilli observed, bacterial load > 10^5 CFU/ml"
              value={findings}
              onChangeText={setFindings}
            />

            <Field
              label="Laboratory Remarks & Sensitivity Notes"
              placeholder="Sensitive to Ceftiofur, resistant to Oxytetracycline..."
              value={notes}
              onChangeText={setNotes}
            />

            <Button
              kind="primary"
              title={busy ? 'Publishing Result...' : '📑 Publish Diagnostic Result to Case'}
              onPress={handlePublishResult}
              disabled={busy}
              style={{ marginTop: 8 }}
            />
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
  centerBox: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: '#64748b',
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
  },
  samplePickerRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  smpChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  smpChipActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  smpChipId: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
  },
  smpChipMeta: {
    fontSize: 10,
    color: '#64748b',
  },
  smpChipTextActive: {
    color: '#ffffff',
  },
  sampleInfoBox: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#faf5ff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#f3e8ff',
  },
  infoTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#7c3aed',
  },
  infoMeta: {
    fontSize: 11,
    color: '#6b21a8',
    marginTop: 2,
  },
  infoTest: {
    fontSize: 11,
    color: '#581c87',
    marginTop: 2,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginTop: 8,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  optChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  optChipActive: {
    backgroundColor: '#7c3aed',
    borderColor: '#7c3aed',
  },
  optChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  optChipTextActive: {
    color: '#ffffff',
  },
  outcomeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  outcomeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  outcomeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  posActive: {
    backgroundColor: '#ef4444',
    borderColor: '#ef4444',
  },
  negActive: {
    backgroundColor: '#16a34a',
    borderColor: '#16a34a',
  },
  incActive: {
    backgroundColor: '#f59e0b',
    borderColor: '#f59e0b',
  },
});
