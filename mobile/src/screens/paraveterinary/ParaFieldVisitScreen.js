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
import { fetchCases, appendParavetRecord } from '../../services/data';
import { apiFetch } from '../../services/api';

export default function ParaFieldVisitScreen({
  initialCase,
  onBack,
  onNavigate,
}) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const [cases, setCases] = useState([]);
  const [visits, setVisits] = useState([]);
  const [selectedCase, setSelectedCase] = useState(initialCase || null);

  // Form Fields
  const [temp, setTemp] = useState('');
  const [pulse, setPulse] = useState('');
  const [resp, setResp] = useState('');
  const [procedureNotes, setProcedureNotes] = useState('');
  const [observations, setObservations] = useState('');

  const loadData = async () => {
    try {
      setError(null);
      const [casesRes, visitsRes] = await Promise.all([
        fetchCases(),
        apiFetch('/paraveterinary/records/visits'),
      ]);

      const caseList = Array.isArray(casesRes?.items) ? casesRes.items : (Array.isArray(casesRes?.data) ? casesRes.data : []);
      const visitList = Array.isArray(visitsRes?.data?.items) ? visitsRes.data.items : [];

      setCases(caseList);
      setVisits(visitList);

      if (!selectedCase && caseList.length > 0) {
        setSelectedCase(caseList[0]);
      }
    } catch (e) {
      console.warn('Failed to load visits:', e);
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

  const handleLogVisit = async () => {
    if (!selectedCase) {
      return Alert.alert('Case Required', 'Select a case for this field visit.');
    }
    if (!observations.trim() && !procedureNotes.trim()) {
      return Alert.alert('Notes Required', 'Enter field observations or procedure details.');
    }

    setBusy(true);
    try {
      const payload = {
        caseId: selectedCase.caseId,
        farmerName: selectedCase.data?.farmerName || selectedCase.farmerName || 'Farmer',
        animalId: selectedCase.animalIds?.[0] || selectedCase.animalId || 'Herd',
        location: selectedCase.location?.village || selectedCase.data?.village || 'Field',
        date: new Date().toISOString().split('T')[0],
        vitals: {
          temperature: temp ? Number(temp) : undefined,
          pulse: pulse ? Number(pulse) : undefined,
          respiration: resp ? Number(resp) : undefined,
        },
        observations: observations.trim(),
        procedureNotes: procedureNotes.trim(),
        status: 'COMPLETED',
      };

      await appendParavetRecord('visits', payload);
      Alert.alert('Field Visit Logged', 'Visit report and animal vitals saved to clinical timeline.');
      setTemp('');
      setPulse('');
      setResp('');
      setProcedureNotes('');
      setObservations('');
      await loadData();
    } catch (e) {
      Alert.alert('Error', e.message || 'Could not log field visit.');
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

      <Title sub="Record physical livestock examination, vital parameters & procedures.">
        Field Visit Log
      </Title>

      {error ? (
        <Card style={{ marginHorizontal: 4, padding: 16, backgroundColor: '#fef2f2', borderColor: '#fecaca', borderWidth: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#b91c1c', marginBottom: 4 }}>Unable to load field visit records</Text>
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

        {/* VITALS & CLINICAL OBSERVATIONS FORM */}
        <Card>
          <Text style={s.sectionHeader}>2. Vital Signs & Examination</Text>
          <View style={s.vitalsGrid}>
            <View style={{ flex: 1 }}>
              <Field
                label="Temperature (°F)"
                placeholder="101.5"
                keyboardType="numeric"
                value={temp}
                onChangeText={setTemp}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label="Pulse (bpm)"
                placeholder="65"
                keyboardType="numeric"
                value={pulse}
                onChangeText={setPulse}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label="Resp (bpm)"
                placeholder="24"
                keyboardType="numeric"
                value={resp}
                onChangeText={setResp}
              />
            </View>
          </View>

          <Field
            label="Field Observations"
            placeholder="Appetite, mobility, dehydration, nasal discharge..."
            value={observations}
            onChangeText={setObservations}
          />

          <Field
            label="Procedures Administered / Treatment Execution"
            placeholder="Wound cleaning, supportive dressing, fluid therapy..."
            value={procedureNotes}
            onChangeText={setProcedureNotes}
          />

          <Button
            kind="primary"
            title={busy ? 'Saving...' : '💾 Persist Field Visit Record'}
            onPress={handleLogVisit}
            disabled={busy}
            style={{ marginTop: 8 }}
          />
        </Card>

        {/* VISIT HISTORY */}
        <Card>
          <Text style={s.sectionHeader}>Completed Field Visits ({visits.length})</Text>
          {visits.length === 0 ? (
            <Text style={s.emptyText}>No field visits logged in this session yet.</Text>
          ) : (
            <View style={{ gap: 8, marginTop: 8 }}>
              {visits.slice(0, 6).map((v, i) => (
                <View key={v.id || i} style={s.visitRow}>
                  <View style={s.rowBetween}>
                    <Text style={s.visitCase}>{v.caseId || 'Field Visit'}</Text>
                    <Pill tone="green">Logged</Pill>
                  </View>
                  <Text style={s.visitMeta}>
                    📍 {v.location || 'Field'} • Date: {v.date || 'Today'}
                  </Text>
                  {v.observations && <Text style={s.visitObs}>Obs: {v.observations}</Text>}
                  {v.procedureNotes && <Text style={s.visitProc}>Procedure: {v.procedureNotes}</Text>}
                </View>
              ))}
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
  vitalsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  emptyText: {
    fontSize: 12,
    color: '#64748b',
    paddingVertical: 12,
  },
  visitRow: {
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
  visitCase: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
  },
  visitMeta: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  visitObs: {
    fontSize: 11,
    color: '#334155',
    marginTop: 4,
  },
  visitProc: {
    fontSize: 11,
    color: '#0d9488',
    marginTop: 2,
    fontWeight: '600',
  },
});
