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

const VACCINE_LIST = [
  'Foot and Mouth Disease (FMD)',
  'Hemorrhagic Septicemia (HS)',
  'Black Quarter (BQ)',
  'Brucellosis S19',
  'Peste des Petits Ruminants (PPR)',
  'Anthrax Spore Vaccine',
  'Rabies Veterinary',
  'Ranikhet Disease (LaSota / R2B)',
];

const ROUTES = ['SC', 'IM', 'Intranasal', 'Eye Drop', 'Drinking Water'];

export default function ParaVaccinationScreen({
  initialCase,
  onBack,
  onNavigate,
}) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const [cases, setCases] = useState([]);
  const [records, setRecords] = useState([]);
  const [selectedCase, setSelectedCase] = useState(initialCase || null);

  // Form
  const [vaccineName, setVaccineName] = useState(VACCINE_LIST[0]);
  const [customVaccine, setCustomVaccine] = useState('');
  const [batchNo, setBatchNo] = useState('');
  const [dose, setDose] = useState('2 ml');
  const [route, setRoute] = useState(ROUTES[0]);
  const [nextDueDate, setNextDueDate] = useState('');
  const [notes, setNotes] = useState('');

  const loadData = async () => {
    try {
      setError(null);
      const [casesRes, vxRes] = await Promise.all([
        fetchCases(),
        apiFetch('/paraveterinary/records/vaccinations'),
      ]);

      const caseList = Array.isArray(casesRes?.items) ? casesRes.items : (Array.isArray(casesRes?.data) ? casesRes.data : []);
      const vxList = Array.isArray(vxRes?.data?.items) ? vxRes.data.items : [];

      setCases(caseList);
      setRecords(vxList);

      if (!selectedCase && caseList.length > 0) {
        setSelectedCase(caseList[0]);
      }
    } catch (e) {
      console.warn('Failed to load vaccinations:', e);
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

  const handleRecordVaccination = async () => {
    if (!selectedCase) {
      return Alert.alert('Case Required', 'Select an assigned case/animal.');
    }
    const vaccine = customVaccine.trim() || vaccineName;

    setBusy(true);
    try {
      const payload = {
        caseId: selectedCase.caseId,
        farmerName: selectedCase.data?.farmerName || selectedCase.farmerName || 'Farmer',
        animalId: selectedCase.animalIds?.[0] || selectedCase.animalId || 'Herd',
        species: selectedCase.species || 'Livestock',
        location: selectedCase.location?.village || selectedCase.data?.village || 'Field',
        vaccineName: vaccine,
        batchNo: batchNo.trim() || `BATCH-${Date.now().toString().slice(-6)}`,
        dose,
        route,
        date: new Date().toISOString().split('T')[0],
        nextDueDate: nextDueDate.trim() || undefined,
        notes: notes.trim(),
        status: 'COMPLETED',
      };

      await appendParavetRecord('vaccinations', payload);
      Alert.alert('Vaccination Saved', `Vaccination activity for ${vaccine} persisted to field register.`);

      setBatchNo('');
      setNotes('');
      setNextDueDate('');
      setCustomVaccine('');
      await loadData();
    } catch (e) {
      Alert.alert('Error', e.message || 'Could not save vaccination record.');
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

      <Title sub="Administer and log immunization drives, prophylactic vaccines & booster dates.">
        Vaccination Activities
      </Title>

      {error ? (
        <Card style={{ marginHorizontal: 4, padding: 16, backgroundColor: '#fef2f2', borderColor: '#fecaca', borderWidth: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#b91c1c', marginBottom: 4 }}>Unable to load vaccination records</Text>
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
          <Text style={s.sectionHeader}>1. Linked Health Case / Animal</Text>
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

        {/* VACCINATION FORM */}
        <Card>
          <Text style={s.sectionHeader}>2. Vaccine & Batch Information</Text>
          <Text style={s.fieldLabel}>Select Vaccine</Text>
          <View style={s.chipRow}>
            {VACCINE_LIST.slice(0, 6).map(v => (
              <TouchableOpacity
                key={v}
                style={[s.typeChip, vaccineName === v && s.typeChipActive]}
                onPress={() => {
                  setVaccineName(v);
                  setCustomVaccine('');
                }}
              >
                <Text style={[s.typeChipText, vaccineName === v && s.typeChipTextActive]}>{v}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Field
            label="Other Vaccine Name"
            placeholder="Or enter custom vaccine..."
            value={customVaccine}
            onChangeText={setCustomVaccine}
          />

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Field
                label="Batch / Lot No."
                placeholder="e.g. FMD-2026-9A"
                value={batchNo}
                onChangeText={setBatchNo}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label="Dose Administered"
                value={dose}
                onChangeText={setDose}
              />
            </View>
          </View>

          <Text style={s.fieldLabel}>Route of Administration</Text>
          <View style={s.chipRow}>
            {ROUTES.map(r => (
              <TouchableOpacity
                key={r}
                style={[s.typeChip, route === r && s.typeChipActive]}
                onPress={() => setRoute(r)}
              >
                <Text style={[s.typeChipText, route === r && s.typeChipTextActive]}>{r}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Field
            label="Next Due Date (YYYY-MM-DD)"
            placeholder="e.g. 2027-03-28"
            value={nextDueDate}
            onChangeText={setNextDueDate}
          />

          <Field
            label="Field Notes & Observations"
            placeholder="Cold-chain verified, no adverse reaction..."
            value={notes}
            onChangeText={setNotes}
          />

          <Button
            kind="primary"
            title={busy ? 'Saving...' : '💾 Persist Vaccination Activity'}
            onPress={handleRecordVaccination}
            disabled={busy}
            style={{ marginTop: 8 }}
          />
        </Card>

        {/* COMPLETED VACCINATIONS LEDGER */}
        <Card>
          <Text style={s.sectionHeader}>Vaccination Activities Register ({records.length})</Text>
          {records.length === 0 ? (
            <Text style={s.emptyText}>No field vaccinations recorded yet.</Text>
          ) : (
            <View style={{ gap: 8, marginTop: 8 }}>
              {records.slice(0, 8).map((vx, i) => (
                <View key={vx.id || i} style={s.vxRow}>
                  <View style={s.rowBetween}>
                    <Text style={s.vxName}>💉 {vx.vaccineName}</Text>
                    <Pill tone="green">Administered</Pill>
                  </View>
                  <Text style={s.vxMeta}>
                    Case: {vx.caseId || 'Direct'} • Animal: {vx.animalId || 'Herd'} • Route: {vx.route}
                  </Text>
                  <Text style={s.vxBatch}>Batch: {vx.batchNo || 'Standard'} • Date: {vx.date || 'Recent'}</Text>
                  {vx.nextDueDate && <Text style={s.vxDue}>Next Booster Due: {vx.nextDueDate}</Text>}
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
  vxRow: {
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
  vxName: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
  },
  vxMeta: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  vxBatch: {
    fontSize: 11,
    color: '#334155',
    marginTop: 2,
  },
  vxDue: {
    fontSize: 11,
    color: '#0d9488',
    fontWeight: '700',
    marginTop: 2,
  },
});
