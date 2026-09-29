import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { AppScreen, Card, Title, Pill, Button, Field } from '../../components/UI';
import { fetchCases, fetchTreatments, createTreatment } from '../../services/data';

const ROUTES = ['IM', 'IV', 'SC', 'Oral', 'Topical', 'Intramammary'];
const FREQUENCIES = ['Once Daily', 'Twice Daily', 'Single Dose', 'Every 48h'];

export default function VetDiagnosisTreatmentScreen({
  initialCase,
  onBack,
  onNavigate,
}) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cases, setCases] = useState([]);
  const [treatments, setTreatments] = useState([]);

  // Form state
  const [selectedCase, setSelectedCase] = useState(initialCase || null);
  const [diagnosis, setDiagnosis] = useState('');
  const [medication, setMedication] = useState('');
  const [antimicrobial, setAntimicrobial] = useState(true);
  const [dose, setDose] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [route, setRoute] = useState(ROUTES[0]);
  const [frequency, setFrequency] = useState(FREQUENCIES[0]);
  const [durationDays, setDurationDays] = useState('3');
  const [notes, setNotes] = useState('');

  // Result from last submitted prescription
  const [lastRxResult, setLastRxResult] = useState(null);
  const [error, setError] = useState(null);

  const loadData = async () => {
    try {
      setError(null);
      const [casesRes, txRes] = await Promise.all([
        fetchCases(),
        fetchTreatments(),
      ]);
      const caseList = Array.isArray(casesRes?.items) ? casesRes.items : (Array.isArray(casesRes?.data) ? casesRes.data : []);
      const txList = Array.isArray(txRes?.items) ? txRes.items : (Array.isArray(txRes?.data) ? txRes.data : []);
      setCases(caseList);
      setTreatments(txList);

      if (!selectedCase && caseList.length > 0) {
        setSelectedCase(caseList[0]);
      }
    } catch (e) {
      console.warn('Failed to load treatments data:', e);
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

  const handlePrescribe = async () => {
    if (!selectedCase) {
      return Alert.alert('Case Required', 'Please select an authorized clinical health case.');
    }
    if (!diagnosis.trim()) {
      return Alert.alert('Diagnosis Required', 'Please enter a clinical diagnosis.');
    }
    if (!medication.trim()) {
      return Alert.alert('Medication Required', 'Please specify the drug name.');
    }
    if (antimicrobial && (!dose || !durationDays)) {
      return Alert.alert('Validation Error', 'Antimicrobial prescription requires dose and duration in days.');
    }

    setBusy(true);
    try {
      const payload = {
        animalId: selectedCase.animalIds?.[0] || selectedCase.animalId || 'Herd',
        diagnosis: diagnosis.trim(),
        medication: medication.trim(),
        antimicrobial: Boolean(antimicrobial),
        dose: dose ? Number(dose) : undefined,
        doseMl: dose ? Number(dose) : undefined,
        doseUnit: 'ml',
        weightKg: weightKg ? Number(weightKg) : undefined,
        route,
        frequency,
        durationDays: durationDays ? Number(durationDays) : 3,
        notes: notes.trim(),
        prescriptionDate: new Date().toISOString().split('T')[0],
        status: 'ONGOING',
      };

      const res = await createTreatment(selectedCase.caseId, payload);
      setLastRxResult(res);

      Alert.alert(
        'Treatment Prescribed',
        `Prescription ${res?.treatmentId || res?.prescriptionId || 'Recorded'} saved to clinical ledger.\n\nAMU & MRL surveillance evaluated automatically by backend.`
      );

      // Reset fields
      setDiagnosis('');
      setMedication('');
      setDose('');
      setWeightKg('');
      setNotes('');

      await loadData();
    } catch (e) {
      Alert.alert('Prescription Error', e.message || 'Could not record treatment.');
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

      <Title sub="Record clinical diagnosis, antimicrobial prescriptions & authoritative withdrawal periods.">
        Diagnosis & Treatment
      </Title>

      {error ? (
        <Card style={{ marginHorizontal: 4, padding: 16, backgroundColor: '#fef2f2', borderColor: '#fecaca', borderWidth: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#b91c1c', marginBottom: 4 }}>Unable to load treatments</Text>
          <Text style={{ fontSize: 13, color: '#7f1d1d', marginBottom: 12 }}>{error}</Text>
          <Button kind="secondary" title="Retry" onPress={loadData} />
        </Card>
      ) : (
      <ScrollView
        contentContainerStyle={{ gap: 14, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#16a34a']} />}
      >
        {/* SELECT CLINICAL CASE */}
        <Card>
          <Text style={s.sectionHeader}>1. Linked Health Case</Text>
          <Text style={s.subText}>Select the verified health case for this prescription:</Text>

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
                    {c.data?.farmerName || c.farmerName || 'Farmer'} • {c.species || 'Livestock'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {selectedCase && (
            <View style={s.selectedCaseBanner}>
              <Text style={s.bannerTitle}>Active Target: {selectedCase.caseId}</Text>
              <Text style={s.bannerSub}>
                Animal: {selectedCase.animalIds?.[0] || selectedCase.animalId || 'Herd'} • Farmer: {selectedCase.data?.farmerName || selectedCase.farmerName || 'Farmer'}
              </Text>
              <Text style={s.bannerSymptoms} numberOfLines={1}>
                Presenting symptoms: {Array.isArray(selectedCase.symptoms) ? selectedCase.symptoms.join(', ') : selectedCase.symptoms || 'None'}
              </Text>
            </View>
          )}
        </Card>

        {/* CLINICAL DIAGNOSIS & PRESCRIPTION FORM */}
        <Card>
          <Text style={s.sectionHeader}>2. Clinical Diagnosis & Medication</Text>
          <Field
            label="Clinical Diagnosis"
            placeholder="e.g. Acute Mastitis, Hemorrhagic Septicemia"
            value={diagnosis}
            onChangeText={setDiagnosis}
          />
          <Field
            label="Medication / Drug Name"
            placeholder="e.g. Ceftiofur, Oxytetracycline 20%"
            value={medication}
            onChangeText={setMedication}
          />

          <View style={s.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.toggleTitle}>Antimicrobial / Antibiotic (AMU)</Text>
              <Text style={s.toggleDesc}>Triggers MRL food safety surveillance and withdrawal gate</Text>
            </View>
            <Switch
              value={antimicrobial}
              onValueChange={setAntimicrobial}
              trackColor={{ false: '#cbd5e1', true: '#16a34a' }}
            />
          </View>

          {antimicrobial && (
            <View style={s.amuBox}>
              <Text style={s.amuBoxTitle}>🛡 AMU Precision Dosage & Withdrawal Gate</Text>
              <View style={s.inputGrid}>
                <View style={{ flex: 1 }}>
                  <Field
                    label="Dose (ml / units)"
                    placeholder="e.g. 10"
                    keyboardType="numeric"
                    value={dose}
                    onChangeText={setDose}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Field
                    label="Animal Weight (kg)"
                    placeholder="e.g. 350"
                    keyboardType="numeric"
                    value={weightKg}
                    onChangeText={setWeightKg}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Field
                    label="Duration (Days)"
                    placeholder="e.g. 3"
                    keyboardType="numeric"
                    value={durationDays}
                    onChangeText={setDurationDays}
                  />
                </View>
              </View>
            </View>
          )}

          {/* ROUTE PICKER */}
          <Text style={s.fieldLabel}>Route of Administration</Text>
          <View style={s.chipRow}>
            {ROUTES.map(r => (
              <TouchableOpacity
                key={r}
                style={[s.optionChip, route === r && s.optionChipActive]}
                onPress={() => setRoute(r)}
              >
                <Text style={[s.optionChipText, route === r && s.optionChipTextActive]}>{r}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* FREQUENCY PICKER */}
          <Text style={s.fieldLabel}>Frequency</Text>
          <View style={s.chipRow}>
            {FREQUENCIES.map(fr => (
              <TouchableOpacity
                key={fr}
                style={[s.optionChip, frequency === fr && s.optionChipActive]}
                onPress={() => setFrequency(fr)}
              >
                <Text style={[s.optionChipText, frequency === fr && s.optionChipTextActive]}>{fr}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Field
            label="Clinical Instructions & Farmer Guidance"
            placeholder="Withdrawal warning, dietary precautions..."
            value={notes}
            onChangeText={setNotes}
          />

          <Button
            kind="primary"
            title={busy ? 'Evaluating & Saving...' : '💾 Persist Treatment & Evaluate MRL'}
            onPress={handlePrescribe}
            disabled={busy}
            style={{ marginTop: 8 }}
          />
        </Card>

        {/* RECENT WITHDRAWAL / AMU RESULT CARD */}
        {lastRxResult && (
          <Card style={s.mrlCard}>
            <Text style={s.mrlTitle}>🛡️ Authoritative MRL Evaluation</Text>
            <Text style={s.mrlDesc}>
              Prescription {lastRxResult.treatmentId || lastRxResult.id} recorded.
            </Text>
            <View style={s.mrlDetails}>
              <Text style={s.mrlText}>
                Withdrawal Period: {lastRxResult.withdrawal?.withdrawalDays ?? lastRxResult.withdrawalDays ?? 'Calculated'} Days
              </Text>
              <Text style={s.mrlText}>
                Milk Restriction: {lastRxResult.withdrawal?.state || 'WITHHOLD'}
              </Text>
              <Text style={s.mrlText}>
                Earliest Resume Date: {lastRxResult.withdrawal?.safeDate ? new Date(lastRxResult.withdrawal.safeDate).toLocaleDateString() : 'Pending Clearance'}
              </Text>
            </View>
          </Card>
        )}

        {/* PAST TREATMENTS LEDGER */}
        <Card>
          <View style={s.rowBetween}>
            <Text style={s.sectionHeader}>Prescription Ledger ({treatments.length})</Text>
            {onNavigate && (
              <TouchableOpacity onPress={() => onNavigate('amu')}>
                <Text style={s.linkText}>View AMU Audits →</Text>
              </TouchableOpacity>
            )}
          </View>

          {treatments.length === 0 ? (
            <Text style={s.emptyText}>No treatment records recorded yet.</Text>
          ) : (
            <View style={{ gap: 8, marginTop: 8 }}>
              {treatments.slice(0, 8).map(tx => (
                <View key={tx.treatmentId || tx.id || tx._id} style={s.txRow}>
                  <View style={s.rowBetween}>
                    <Text style={s.txId}>{tx.treatmentId || tx.id}</Text>
                    <Pill tone={tx.antimicrobial ? 'red' : 'blue'}>
                      {tx.antimicrobial ? 'AMU Active' : 'General'}
                    </Pill>
                  </View>
                  <Text style={s.txMed}>💊 {tx.medication || tx.medicine} ({tx.dose || 'Standard dose'} • {tx.route})</Text>
                  <Text style={s.txDx}>Diagnosis: {tx.diagnosis || tx.diagnosisText || 'Clinical treatment'}</Text>
                  <Text style={s.txDate}>Date: {tx.prescriptionDate || tx.date || tx.createdAt ? new Date(tx.prescriptionDate || tx.date || tx.createdAt).toLocaleDateString() : 'Recent'}</Text>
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
    marginBottom: 6,
  },
  subText: {
    fontSize: 12,
    color: '#64748b',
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
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    minWidth: 120,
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
    marginTop: 2,
  },
  caseChipTextActive: {
    color: '#ffffff',
  },
  selectedCaseBanner: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  bannerTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1d4ed8',
  },
  bannerSub: {
    fontSize: 11,
    color: '#1e40af',
    marginTop: 2,
  },
  bannerSymptoms: {
    fontSize: 11,
    color: '#3b82f6',
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0',
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  toggleDesc: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  amuBox: {
    backgroundColor: '#fef2f2',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#fecaca',
    marginVertical: 10,
  },
  amuBoxTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#991b1b',
    marginBottom: 8,
  },
  inputGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginTop: 10,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  optionChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  optionChipActive: {
    backgroundColor: '#16a34a',
    borderColor: '#16a34a',
  },
  optionChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  optionChipTextActive: {
    color: '#ffffff',
  },
  mrlCard: {
    backgroundColor: '#f0fdf4',
    borderLeftWidth: 4,
    borderLeftColor: '#16a34a',
  },
  mrlTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#166534',
  },
  mrlDesc: {
    fontSize: 12,
    color: '#15803d',
    marginTop: 2,
  },
  mrlDetails: {
    marginTop: 8,
    gap: 4,
  },
  mrlText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#14532d',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  linkText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#16a34a',
  },
  emptyText: {
    fontSize: 12,
    color: '#64748b',
    paddingVertical: 12,
  },
  txRow: {
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  txId: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
  },
  txMed: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginTop: 2,
  },
  txDx: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  txDate: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 4,
  },
});
