import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { AppScreen, Button, Card, Field, Pill, Title } from '../../components/UI';
import { C } from '../../config/theme';
import {
  getActiveTelemetrySession,
  getAnimalTelemetry,
  submitFarmerHealthReport,
  uploadEvidence,
} from '../../services/data';

const SPECIES_OPTIONS = ['Cattle', 'Buffalo', 'Goat', 'Sheep', 'Poultry'];
const SPECIES_ICONS = { Cattle: '🐄', Buffalo: '🐃', Goat: '🐐', Sheep: '🐑', Poultry: '🐔' };

const SPECIES_SYMPTOMS = {
  Cattle: [
    'Fever', 'Loss of appetite', 'Diarrhea', 'Breathing difficulty',
    'Nasal/eye discharge', 'Coughing', 'Lethargy / Weakness', 'Lameness',
    'Swelling / Edema', 'Wound / Injury', 'Abnormal milk yield',
    'Salivation', 'Skin nodules / lesions', 'Recumbency', 'Other',
  ],
  Buffalo: [
    'Fever', 'Loss of appetite', 'Diarrhea', 'Breathing difficulty',
    'Nasal/eye discharge', 'Coughing', 'Lethargy / Weakness', 'Lameness',
    'Swelling / Edema', 'Wound / Injury', 'Abnormal milk yield',
    'Salivation', 'Skin problem / lesions', 'Recumbency', 'Other',
  ],
  Goat: [
    'Fever', 'Off-feed / Anorexia', 'Diarrhea', 'Respiratory distress',
    'Nasal discharge', 'Weakness / Isolation', 'Lameness', 'Swelling',
    'Wound', 'Salivation', 'Skin nodules / lesions', 'Bloat', 'Other',
  ],
  Sheep: [
    'Fever', 'Off-feed / Anorexia', 'Diarrhea', 'Respiratory distress',
    'Nasal discharge', 'Weakness / Isolation', 'Lameness', 'Swelling',
    'Wound', 'Salivation', 'Skin nodules / lesions', 'Bloat', 'Other',
  ],
  Poultry: [
    'Reduced feed/water intake', 'Fever', 'Cough / sneeze',
    'Breathing difficulty / gasping', 'Nose/eye discharge',
    'Diarrhea / abnormal droppings', 'Weak / lethargic',
    'Difficulty walking / neuro signs', 'Head/comb/wattle swelling',
    'Reduced egg production', 'Sudden deaths', 'Feather/skin abnormality',
    'Wound / injury', 'Other',
  ],
};

const todayStr = () => new Date().toISOString().slice(0, 10);

export default function ReportHealthIssueScreen({
  bundle,
  user,
  initialAnimal = null,
  onBack,
  onDone,
}) {
  const livestock = Array.isArray(bundle.livestock) ? bundle.livestock : [];
  const activeLivestock = livestock.filter((a) => (a.status || 'active').toLowerCase() !== 'deceased');
  const farm = (bundle.farm || [])[0] || {};
  const userProfile = user?.profile || {};

  const [currentStep, setCurrentStep] = useState(1);
  const [affectedType, setAffectedType] = useState('single'); // 'single' | 'group'
  const [selectedSpecies, setSelectedSpecies] = useState(initialAnimal?.species || 'Cattle');
  const [selectedAnimalId, setSelectedAnimalId] = useState(
    initialAnimal ? (initialAnimal.animalId || initialAnimal._recordId || initialAnimal.id) : ''
  );

  // Symptoms state
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [otherSymptomText, setOtherSymptomText] = useState('');

  // IoT Sensor Telemetry state
  const [sensorData, setSensorData] = useState(null);
  const [sensorSessionActive, setSensorSessionActive] = useState(false);
  const [checkingSensor, setCheckingSensor] = useState(false);

  // Details state
  const [symptomDate, setSymptomDate] = useState(todayStr());
  const [timeNoticed, setTimeNoticed] = useState('Morning');
  const [severity, setSeverity] = useState('moderate'); // 'mild' | 'moderate' | 'severe'
  const [additionalInfo, setAdditionalInfo] = useState('');

  // Evidence state
  const [evidenceAssets, setEvidenceAssets] = useState([]);
  const [uploadedEvidence, setUploadedEvidence] = useState([]);

  // Location state
  const [farmName, setFarmName] = useState(farm.farmName || userProfile.farmName || 'Registered Farm');
  const [village, setVillage] = useState(farm.village || farm.villageArea || userProfile.village || userProfile.villageArea || '');
  const [district, setDistrict] = useState(farm.district || userProfile.district || '');
  const [state, setState] = useState(farm.state || userProfile.state || 'Maharashtra');

  // Submit / Success state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedCaseId, setSubmittedCaseId] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Filter animals matching chosen species
  const matchingAnimals = activeLivestock.filter((a) => (a.species || a.category) === selectedSpecies);
  const chosenAnimal = activeLivestock.find((a) => String(a.animalId || a._recordId || a.id) === String(selectedAnimalId));

  // Toggle symptom
  const toggleSymptom = (sym) => {
    setSelectedSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]
    );
  };

  // Check IoT telemetry when animal changes
  useEffect(() => {
    if (!selectedAnimalId) {
      setSensorData(null);
      setSensorSessionActive(false);
      return;
    }

    let active = true;
    setCheckingSensor(true);

    Promise.all([
      getActiveTelemetrySession(selectedAnimalId).catch(() => null),
      getAnimalTelemetry(selectedAnimalId).catch(() => null),
    ])
      .then(([session, telemetry]) => {
        if (!active) return;
        const hasSession = Boolean(session && (session.status === 'ACTIVE' || session.sessionId));
        setSensorSessionActive(hasSession);
        setSensorData(telemetry);
      })
      .finally(() => {
        if (active) setCheckingSensor(false);
      });

    return () => {
      active = false;
    };
  }, [selectedAnimalId]);

  // Evidence picker
  const pickEvidence = async (source) => {
    if (evidenceAssets.length >= 5) {
      Alert.alert('Limit Reached', 'You can upload up to 5 photos as clinical evidence.');
      return;
    }
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Camera Permission', 'Camera access is required to photograph animal symptoms.');
          return;
        }
        const res = await ImagePicker.launchCameraAsync({ quality: 0.8 });
        if (!res.canceled && res.assets?.[0]) {
          setEvidenceAssets((prev) => [...prev, res.assets[0]].slice(0, 5));
          setUploadedEvidence([]);
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission Needed', 'Media library access is needed to select symptom evidence.');
          return;
        }
        const res = await ImagePicker.launchImageLibraryAsync({
          allowsMultipleSelection: true,
          selectionLimit: Math.max(1, 5 - evidenceAssets.length),
          quality: 0.8,
        });
        if (!res.canceled && res.assets?.length) {
          setEvidenceAssets((prev) => [...prev, ...res.assets].slice(0, 5));
          setUploadedEvidence([]);
        }
      }
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  const removeEvidence = (uri) => {
    setEvidenceAssets((prev) => prev.filter((a) => a.uri !== uri));
    setUploadedEvidence([]);
  };

  // Step Validations
  const validateAndNext = () => {
    if (currentStep === 1) {
      if (!selectedAnimalId) {
        Alert.alert('Select Livestock', 'Please choose the affected animal or flock block.');
        return;
      }
      setCurrentStep(2);
    } else if (currentStep === 2) {
      if (selectedSymptoms.length === 0 && !otherSymptomText.trim()) {
        Alert.alert('Symptoms Required', 'Select at least one symptom observed in the livestock.');
        return;
      }
      setCurrentStep(3);
    } else if (currentStep === 3) {
      if (!symptomDate) {
        Alert.alert('Date Required', 'Please enter the date symptoms were first noticed.');
        return;
      }
      setCurrentStep(4);
    } else if (currentStep === 4) {
      if (!village.trim() || !district.trim()) {
        Alert.alert('Location Required', 'Village and district are required so field veterinary teams can reach you.');
        return;
      }
      setCurrentStep(5);
    }
  };

  // Final submission
  const handleSubmit = async () => {
    setIsSubmitting(true);
    setShowConfirmModal(false);

    try {
      let finalEvidence = uploadedEvidence;
      if (evidenceAssets.length > 0 && finalEvidence.length === 0) {
        finalEvidence = await uploadEvidence(evidenceAssets, {
          animalIds: [selectedAnimalId],
        });
        setUploadedEvidence(finalEvidence);
      }

      const allSymptoms = [...selectedSymptoms];
      if (otherSymptomText.trim()) allSymptoms.push(otherSymptomText.trim());

      const payload = {
        clientSubmissionId: `mobile-health-${Date.now()}`,
        affectedType,
        groupCategory: selectedSpecies,
        selectedAnimalIds: [selectedAnimalId],
        symptoms: allSymptoms,
        symptomStartDate: symptomDate,
        timeNoticed,
        severity,
        otherSymptomText: otherSymptomText.trim(),
        additionalInfo: additionalInfo.trim(),
        location: {
          farmName: farmName.trim() || 'Registered Farm',
          village: village.trim(),
          district: district.trim(),
          state: state.trim() || 'Maharashtra',
        },
        evidenceFiles: finalEvidence,
        telemetrySnapshot: sensorData
          ? {
              temperature: sensorData.temperature,
              heartRate: sensorData.heartRate,
              movement: sensorData.movement,
              timestamp: sensorData.timestamp,
            }
          : null,
      };

      const result = await submitFarmerHealthReport(payload);
      const caseId = result?.report?.caseId || result?.caseId || `JR-${Date.now().toString().slice(-6)}`;
      setSubmittedCaseId(caseId);
      setCurrentStep(6); // Success step
    } catch (e) {
      Alert.alert('Submission Failed', e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // SUCCESS SCREEN
  if (currentStep === 6) {
    return (
      <AppScreen style={{ justifyContent: 'center' }}>
        <Card style={{ alignItems: 'center', padding: 24 }}>
          <Text style={{ fontSize: 48, marginBottom: 10 }}>✅</Text>
          <Text style={{ fontSize: 20, fontWeight: '900', color: C.ink, textAlign: 'center' }}>
            Health Report Submitted
          </Text>
          <Text style={{ fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: 6, lineHeight: 18 }}>
            Your clinical observation report has been registered and alerted to attending veterinary professionals.
          </Text>

          <View style={s.caseIdBox}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: '#065F46' }}>OFFICIAL CASE ID</Text>
            <Text style={{ fontSize: 20, fontWeight: '900', color: '#065F46', marginTop: 2 }}>{submittedCaseId}</Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#10B981' }} />
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#10B981' }}>SYNCED WITH BACKEND</Text>
          </View>

          <Button
            title="View Health Records"
            onPress={onDone}
            style={{ width: '100%', marginTop: 20 }}
          />
          <Button
            kind="secondary"
            title="Report Another Issue"
            onPress={() => {
              setCurrentStep(1);
              setSelectedSymptoms([]);
              setOtherSymptomText('');
              setEvidenceAssets([]);
              setUploadedEvidence([]);
              setSubmittedCaseId('');
            }}
            style={{ width: '100%', marginTop: 8 }}
          />
        </Card>
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Button kind="secondary" title="← Cancel" onPress={onBack} style={{ minHeight: 38 }} />
        <Text style={{ fontSize: 13, fontWeight: '800', color: C.muted }}>Step {currentStep} of 5</Text>
      </View>

      <Title sub="Structured 5-step clinical report with optional IoT telemetry & photo evidence.">
        Report Health Issue
      </Title>

      {/* 5-STEP PROGRESS BAR */}
      <View style={s.stepsRow}>
        {[1, 2, 3, 4, 5].map((step) => (
          <View
            key={step}
            style={[
              s.stepCircle,
              step === currentStep && s.stepCircleActive,
              step < currentStep && s.stepCircleDone,
            ]}
          >
            <Text
              style={[
                s.stepNum,
                (step === currentStep || step < currentStep) && { color: '#fff' },
              ]}
            >
              {step < currentStep ? '✓' : step}
            </Text>
          </View>
        ))}
      </View>

      {/* ================= STEP 1: AFFECTED LIVESTOCK ================= */}
      {currentStep === 1 && (
        <Card>
          <Text style={s.stepTitle}>1. Select Affected Livestock</Text>

          {/* Type Toggle */}
          <Text style={s.label}>REPORTING TYPE</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            <Pressable
              onPress={() => setAffectedType('single')}
              style={[s.typeChip, affectedType === 'single' && s.typeChipActive]}
            >
              <Text style={[s.typeChipText, affectedType === 'single' && { color: '#fff' }]}>Single Animal</Text>
            </Pressable>
            <Pressable
              onPress={() => setAffectedType('group')}
              style={[s.typeChip, affectedType === 'group' && s.typeChipActive]}
            >
              <Text style={[s.typeChipText, affectedType === 'group' && { color: '#fff' }]}>Group / Flock</Text>
            </Pressable>
          </View>

          {/* Species Category */}
          <Text style={s.label}>SPECIES CATEGORY</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {SPECIES_OPTIONS.map((sp) => (
                <Pressable
                  key={sp}
                  onPress={() => {
                    setSelectedSpecies(sp);
                    setSelectedAnimalId('');
                  }}
                  style={[s.speciesPill, selectedSpecies === sp && s.speciesPillActive]}
                >
                  <Text style={{ fontSize: 16 }}>{SPECIES_ICONS[sp]}</Text>
                  <Text style={[s.speciesPillText, selectedSpecies === sp && { color: '#fff' }]}>{sp}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>

          {/* Registered Livestock Selection List */}
          <Text style={s.label}>CHOOSE FROM YOUR REGISTERED {selectedSpecies.toUpperCase()}</Text>
          {matchingAnimals.length === 0 ? (
            <View style={s.noAnimalsBox}>
              <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '700' }}>
                No active {selectedSpecies} registered.
              </Text>
              <Text style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
                Please add livestock to your herd first.
              </Text>
            </View>
          ) : (
            matchingAnimals.map((item) => {
              const id = item.animalId || item._recordId || item.id;
              const isSelected = selectedAnimalId === id;
              const isPoultry = selectedSpecies === 'Poultry';

              return (
                <Pressable
                  key={id}
                  onPress={() => setSelectedAnimalId(id)}
                  style={[s.animalSelectCard, isSelected && s.animalSelectCardActive]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.animalSelectTag, isSelected && { color: C.primary }]}>
                        {item.billaNumber || item.tagNumber || `ID: ${id}`}
                      </Text>
                      <Text style={s.animalSelectSub}>
                        {item.name || (isPoultry ? `${item.quantity || 1} Birds` : item.breed || selectedSpecies)}
                      </Text>
                    </View>
                    <View style={[s.radioCircle, isSelected && s.radioCircleActive]}>
                      {isSelected && <View style={s.radioInner} />}
                    </View>
                  </View>
                </Pressable>
              );
            })
          )}

          <Button title="Next: Symptoms →" onPress={validateAndNext} style={{ marginTop: 16 }} />
        </Card>
      )}

      {/* ================= STEP 2: SYMPTOMS & IOT TELEMETRY ================= */}
      {currentStep === 2 && (
        <Card>
          <Text style={s.stepTitle}>2. Symptoms & Sensor Readings</Text>
          <Text style={{ fontSize: 12, color: C.muted, marginBottom: 12 }}>
            Selected: {chosenAnimal?.billaNumber || chosenAnimal?.tagNumber || selectedSpecies}
          </Text>

          {/* IOT SENSOR TELEMETRY CARD */}
          <Card style={s.sensorBox}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ fontSize: 16 }}>📡</Text>
                <Text style={{ fontSize: 12, fontWeight: '900', color: C.ink }}>IoT Telemetry Sensor</Text>
              </View>
              <Pill tone={sensorSessionActive ? 'green' : 'amber'}>
                {sensorSessionActive ? 'Active Stream' : 'Not Active'}
              </Pill>
            </View>

            {checkingSensor ? (
              <Text style={{ fontSize: 11, color: C.muted }}>Checking active telemetry…</Text>
            ) : sensorData && sensorData.temperature != null ? (
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                <View style={s.sensorMetricTile}>
                  <Text style={s.sensorMetricLabel}>TEMP</Text>
                  <Text style={s.sensorMetricVal}>{sensorData.temperature} °C</Text>
                </View>
                {sensorData.heartRate && (
                  <View style={s.sensorMetricTile}>
                    <Text style={s.sensorMetricLabel}>PULSE</Text>
                    <Text style={s.sensorMetricVal}>{sensorData.heartRate} bpm</Text>
                  </View>
                )}
                <View style={s.sensorMetricTile}>
                  <Text style={s.sensorMetricLabel}>ACTIVITY</Text>
                  <Text style={s.sensorMetricVal}>{sensorData.movement || 'Normal'}</Text>
                </View>
              </View>
            ) : (
              <Text style={{ fontSize: 11, color: '#64748B', lineHeight: 16 }}>
                Sensor vitals not currently streaming. Manual observation will be recorded.
              </Text>
            )}
          </Card>

          {/* SPECIES SPECIFIC SYMPTOMS */}
          <Text style={[s.label, { marginTop: 12 }]}>SELECT OBSERVED SYMPTOMS</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {(SPECIES_SYMPTOMS[selectedSpecies] || SPECIES_SYMPTOMS.Cattle).map((sym) => {
              const isChecked = selectedSymptoms.includes(sym);
              return (
                <Pressable
                  key={sym}
                  onPress={() => toggleSymptom(sym)}
                  style={[s.symptomChip, isChecked && s.symptomChipActive]}
                >
                  <Text style={[s.symptomChipText, isChecked && { color: '#fff' }]}>
                    {isChecked ? '✓ ' : '+ '}{sym}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Field
            label="Other Symptoms (Optional)"
            value={otherSymptomText}
            onChangeText={setOtherSymptomText}
            placeholder="Type any other symptoms observed..."
          />

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            <Button kind="secondary" title="← Back" onPress={() => setCurrentStep(1)} style={{ flex: 1 }} />
            <Button title="Next: Details →" onPress={validateAndNext} style={{ flex: 1 }} />
          </View>
        </Card>
      )}

      {/* ================= STEP 3: SYMPTOM DETAILS & SEVERITY ================= */}
      {currentStep === 3 && (
        <Card>
          <Text style={s.stepTitle}>3. Symptom Details & Severity</Text>

          <Text style={s.label}>SEVERITY LEVEL</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
            {[
              { id: 'mild', label: 'Mild', color: '#10B981' },
              { id: 'moderate', label: 'Moderate', color: '#F59E0B' },
              { id: 'severe', label: 'Severe', color: '#EF4444' },
            ].map((sev) => (
              <Pressable
                key={sev.id}
                onPress={() => setSeverity(sev.id)}
                style={[
                  s.severityChip,
                  severity === sev.id && { backgroundColor: sev.color, borderColor: sev.color },
                ]}
              >
                <Text style={[s.severityChipText, severity === sev.id && { color: '#fff' }]}>
                  {sev.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Field
            label="Symptom Start Date (YYYY-MM-DD)"
            value={symptomDate}
            onChangeText={setSymptomDate}
            placeholder="YYYY-MM-DD"
          />

          <Field
            label="Time Noticed"
            value={timeNoticed}
            onChangeText={setTimeNoticed}
            placeholder="e.g. Morning, 08:30"
          />

          <Field
            label="Additional Observations / History"
            value={additionalInfo}
            onChangeText={setAdditionalInfo}
            multiline
            placeholder="Feed changes, changes in behavior, previous treatments..."
          />

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            <Button kind="secondary" title="← Back" onPress={() => setCurrentStep(2)} style={{ flex: 1 }} />
            <Button title="Next: Evidence →" onPress={validateAndNext} style={{ flex: 1 }} />
          </View>
        </Card>
      )}

      {/* ================= STEP 4: EVIDENCE & LOCATION ================= */}
      {currentStep === 4 && (
        <Card>
          <Text style={s.stepTitle}>4. Evidence & Farm Location</Text>

          <Text style={s.label}>EVIDENCE PHOTOS (MAX 5 • OPTIONAL)</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
            <Button
              kind="ghost"
              title="📷 Camera"
              onPress={() => pickEvidence('camera')}
              style={{ flex: 1, minHeight: 40 }}
            />
            <Button
              kind="secondary"
              title="▧ Gallery"
              onPress={() => pickEvidence('gallery')}
              style={{ flex: 1, minHeight: 40 }}
            />
          </View>

          {evidenceAssets.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {evidenceAssets.map((asset, i) => (
                  <View key={i} style={s.evidenceThumbBox}>
                    <Image source={{ uri: asset.uri }} style={s.evidenceThumb} />
                    <Pressable onPress={() => removeEvidence(asset.uri)} style={s.evidenceDeleteBtn}>
                      <Text style={{ color: '#fff', fontSize: 10, fontWeight: '900' }}>✕</Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            </ScrollView>
          ) : (
            <Text style={{ fontSize: 11, color: C.muted, marginBottom: 12 }}>
              Clear photos of visible lesions, swelling, or discharge help the vet triage quickly.
            </Text>
          )}

          <Text style={[s.label, { marginTop: 6 }]}>FARM LOCATION</Text>
          <Field label="Farm Name" value={farmName} onChangeText={setFarmName} />
          <Field label="Village / Area" value={village} onChangeText={setVillage} />
          <Field label="District" value={district} onChangeText={setDistrict} />
          <Field label="State" value={state} onChangeText={setState} />

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            <Button kind="secondary" title="← Back" onPress={() => setCurrentStep(3)} style={{ flex: 1 }} />
            <Button title="Next: Review →" onPress={validateAndNext} style={{ flex: 1 }} />
          </View>
        </Card>
      )}

      {/* ================= STEP 5: REVIEW & SUBMISSION ================= */}
      {currentStep === 5 && (
        <Card>
          <Text style={s.stepTitle}>5. Review & Submit</Text>

          {/* Section 1 Review */}
          <View style={s.reviewBox}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={s.reviewHeader}>AFFECTED ANIMAL</Text>
              <Pressable onPress={() => setCurrentStep(1)}>
                <Text style={s.editLink}>Edit</Text>
              </Pressable>
            </View>
            <Text style={s.reviewText}>
              Tag: <Text style={{ fontWeight: '800' }}>{chosenAnimal?.billaNumber || chosenAnimal?.tagNumber || selectedAnimalId}</Text>
            </Text>
            <Text style={s.reviewText}>Species: {selectedSpecies} ({affectedType === 'single' ? 'Single Animal' : 'Group/Flock'})</Text>
          </View>

          {/* Section 2 & 3 Review */}
          <View style={s.reviewBox}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={s.reviewHeader}>SYMPTOMS & SEVERITY</Text>
              <Pressable onPress={() => setCurrentStep(2)}>
                <Text style={s.editLink}>Edit</Text>
              </Pressable>
            </View>
            <Text style={s.reviewText}>
              Symptoms: <Text style={{ fontWeight: '800' }}>{[...selectedSymptoms, otherSymptomText].filter(Boolean).join(', ')}</Text>
            </Text>
            <Text style={s.reviewText}>Severity: <Text style={{ fontWeight: '800', textTransform: 'capitalize' }}>{severity}</Text></Text>
            <Text style={s.reviewText}>Started: {symptomDate} ({timeNoticed})</Text>
            {sensorData && sensorData.temperature != null && (
              <Text style={[s.reviewText, { color: C.primary, fontWeight: '700' }]}>
                Attached Telemetry: {sensorData.temperature} °C
              </Text>
            )}
          </View>

          {/* Section 4 Review */}
          <View style={s.reviewBox}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={s.reviewHeader}>EVIDENCE & LOCATION</Text>
              <Pressable onPress={() => setCurrentStep(4)}>
                <Text style={s.editLink}>Edit</Text>
              </Pressable>
            </View>
            <Text style={s.reviewText}>Photos: {evidenceAssets.length} attached</Text>
            <Text style={s.reviewText}>Location: {[farmName, village, district, state].filter(Boolean).join(', ')}</Text>
          </View>

          <Button
            title={isSubmitting ? 'Submitting Report…' : 'Submit Health Report'}
            onPress={() => setShowConfirmModal(true)}
            disabled={isSubmitting}
            style={{ marginTop: 14 }}
          />
          <Button kind="secondary" title="← Back" onPress={() => setCurrentStep(4)} style={{ marginTop: 8 }} />
        </Card>
      )}

      {/* CONFIRMATION DIALOG MODAL */}
      <Modal visible={showConfirmModal} transparent animationType="fade">
        <View style={s.confirmOverlay}>
          <View style={s.confirmCard}>
            <Text style={{ fontSize: 24, textAlign: 'center' }}>🚨</Text>
            <Text style={s.confirmTitle}>Confirm Health Report Submission</Text>
            <Text style={s.confirmDesc}>
              This will create an official clinical case and immediately notify veterinary officers assigned to your area.
            </Text>
            <Button
              title={isSubmitting ? 'Submitting…' : 'Yes, Confirm & Submit'}
              onPress={handleSubmit}
              disabled={isSubmitting}
              style={{ width: '100%', marginTop: 14 }}
            />
            <Button
              kind="ghost"
              title="Review Details"
              onPress={() => setShowConfirmModal(false)}
              style={{ width: '100%', marginTop: 6 }}
            />
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  stepsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginVertical: 14,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: C.primary,
  },
  stepCircleDone: {
    backgroundColor: '#10B981',
  },
  stepNum: {
    fontSize: 12,
    fontWeight: '900',
    color: '#64748B',
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: C.ink,
    marginBottom: 12,
  },
  label: {
    fontSize: 10,
    fontWeight: '900',
    color: '#64748B',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  typeChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  typeChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  typeChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
  },
  speciesPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  speciesPillActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  speciesPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
  },
  animalSelectCard: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
  },
  animalSelectCardActive: {
    backgroundColor: '#ECFDF5',
    borderColor: C.primary,
  },
  animalSelectTag: {
    fontSize: 13,
    fontWeight: '900',
    color: C.ink,
  },
  animalSelectSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: C.primary,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: C.primary,
  },
  noAnimalsBox: {
    padding: 16,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  sensorBox: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    padding: 12,
    marginBottom: 10,
  },
  sensorMetricTile: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#D1FAE5',
    alignItems: 'center',
  },
  sensorMetricLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#065F46',
  },
  sensorMetricVal: {
    fontSize: 13,
    fontWeight: '900',
    color: '#065F46',
    marginTop: 2,
  },
  symptomChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  symptomChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  symptomChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  severityChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  severityChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
  },
  evidenceThumbBox: {
    width: 80,
    height: 80,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  evidenceThumb: {
    width: '100%',
    height: '100%',
  },
  evidenceDeleteBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  reviewHeader: {
    fontSize: 10,
    fontWeight: '900',
    color: C.primary,
    letterSpacing: 0.5,
  },
  editLink: {
    fontSize: 11,
    fontWeight: '800',
    color: C.primary,
  },
  reviewText: {
    fontSize: 12,
    color: '#334155',
    marginTop: 4,
  },
  caseIdBox: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    padding: 14,
    width: '100%',
    alignItems: 'center',
    marginVertical: 14,
  },
  confirmOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  confirmCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 380,
  },
  confirmTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: C.ink,
    textAlign: 'center',
    marginTop: 10,
  },
  confirmDesc: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
});
