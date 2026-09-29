import React, { useState } from 'react';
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
import { submitFarmerMortality, uploadEvidence } from '../../services/data';

const SPECIES_OPTIONS = ['Cattle', 'Buffalo', 'Goat', 'Sheep', 'Poultry'];
const SPECIES_ICONS = { Cattle: '🐄', Buffalo: '🐃', Goat: '🐐', Sheep: '🐑', Poultry: '🐔' };

const PRE_DEATH_SYMPTOMS = [
  'Fever',
  'Bloat',
  'Frothing at Mouth',
  'Bleeding from Orifices',
  'Sudden Collapse',
  'Severe Diarrhea',
  'Respiratory Distress',
  'Convulsions / Tremors',
  'Loss of Appetite',
  'Severe Weakness',
  'Other',
];

const PROBABLE_CAUSES = [
  'Suspected Infectious Disease Outbreak',
  'Suspected Poisoning / Toxicity',
  'Bloat / Acidosis / Digestive',
  'Physical Injury / Trauma / Snakebite',
  'Extreme Weather / Heat Stroke / Cold Stress',
  'Unknown Cause',
  'Other',
];

const DEATH_LOCATIONS = [
  'Main Farm Shed',
  'Pasture / Grazing Area',
  'During Transit',
  'Isolation Pen',
  'Other',
];

const todayStr = () => new Date().toISOString().slice(0, 10);

export default function MortalityReportScreen({
  bundle,
  user,
  onBack,
  onDone,
}) {
  const livestock = Array.isArray(bundle.livestock) ? bundle.livestock : [];
  const activeLivestock = livestock.filter((a) => (a.status || 'active').toLowerCase() !== 'deceased');
  const farm = (bundle.farm || [])[0] || {};
  const userProfile = user?.profile || {};

  const [currentStep, setCurrentStep] = useState(1);

  // Step 1: Affected
  const [affectedType, setAffectedType] = useState('single');
  const [selectedSpecies, setSelectedSpecies] = useState('Cattle');
  const [selectedAnimalId, setSelectedAnimalId] = useState('');
  const [poultryBlockName, setPoultryBlockName] = useState('Block A');
  const [poultryFlockCount, setPoultryFlockCount] = useState('50');

  // Step 2: Death Details
  const [dateOfDeath, setDateOfDeath] = useState(todayStr());
  const [timeOfDeath, setTimeOfDeath] = useState('10:00');
  const [timeUnknown, setTimeUnknown] = useState(false);
  const [numberOfDeaths, setNumberOfDeaths] = useState('1');
  const [deathLocation, setDeathLocation] = useState('Main Farm Shed');
  const [circumstances, setCircumstances] = useState('');

  // Step 3: Symptoms & Cause
  const [isSuddenDeath, setIsSuddenDeath] = useState(false);
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [otherSymptomText, setOtherSymptomText] = useState('');
  const [probableCause, setProbableCause] = useState('Unknown Cause');
  const [otherCauseText, setOtherCauseText] = useState('');
  const [requestPostMortem, setRequestPostMortem] = useState(false);

  // Step 4: Evidence
  const [evidenceAssets, setEvidenceAssets] = useState([]);
  const [uploadedEvidence, setUploadedEvidence] = useState([]);

  // Step 5: Submission & Confirmation
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedReportId, setSubmittedReportId] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Matching animals
  const matchingAnimals = activeLivestock.filter((a) => (a.species || a.category) === selectedSpecies);
  const chosenAnimal = activeLivestock.find((a) => String(a.animalId || a._recordId || a.id) === String(selectedAnimalId));

  const toggleSymptom = (sym) => {
    setSelectedSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]
    );
  };

  const pickEvidence = async (source) => {
    if (evidenceAssets.length >= 5) {
      Alert.alert('Limit Reached', 'You can upload up to 5 photos.');
      return;
    }
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Camera Permission Needed', 'Camera access is required to photograph animal carcass.');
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
          Alert.alert('Media Library Permission', 'Gallery access is needed to select carcass photos.');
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

  // Step Navigations
  const validateAndNext = () => {
    if (currentStep === 1) {
      if (selectedSpecies !== 'Poultry' && !selectedAnimalId) {
        Alert.alert('Select Livestock', 'Please select the deceased animal.');
        return;
      }
      if (selectedSpecies === 'Poultry' && (!poultryBlockName.trim() || !numberOfDeaths || Number(numberOfDeaths) <= 0)) {
        Alert.alert('Poultry Details', 'Please specify block name and number of deaths.');
        return;
      }
      setCurrentStep(2);
    } else if (currentStep === 2) {
      if (!dateOfDeath) {
        Alert.alert('Date Required', 'Date of death is required.');
        return;
      }
      if (!numberOfDeaths || Number(numberOfDeaths) <= 0) {
        Alert.alert('Invalid Count', 'Please enter a valid number of deaths.');
        return;
      }
      setCurrentStep(3);
    } else if (currentStep === 3) {
      if (!isSuddenDeath && selectedSymptoms.length === 0 && !otherSymptomText.trim()) {
        Alert.alert('Symptoms Required', 'Select pre-death symptoms or check "Sudden death without symptoms".');
        return;
      }
      setCurrentStep(4);
    } else if (currentStep === 4) {
      setCurrentStep(5);
    }
  };

  // Submit to backend
  const handleSubmit = async () => {
    setIsSubmitting(true);
    setShowConfirmModal(false);

    try {
      let finalEvidence = uploadedEvidence;
      if (evidenceAssets.length > 0 && finalEvidence.length === 0) {
        finalEvidence = await uploadEvidence(evidenceAssets, {
          animalIds: selectedAnimalId ? [selectedAnimalId] : [],
        });
        setUploadedEvidence(finalEvidence);
      }

      const cause = probableCause === 'Other' && otherCauseText.trim() ? otherCauseText.trim() : probableCause;
      const tag = chosenAnimal?.billaNumber || chosenAnimal?.tagNumber || (selectedSpecies === 'Poultry' ? poultryBlockName : 'Unknown');

      const payload = {
        clientSubmissionId: `mobile-mortality-${Date.now()}`,
        affectedType,
        species: selectedSpecies,
        selectedAnimalId: selectedAnimalId || tag,
        selectedAnimalTag: tag,
        dateOfDeath,
        timeOfDeath: timeUnknown ? 'Unknown' : timeOfDeath,
        isTimeUnknown: timeUnknown,
        numberOfDeaths: Number(numberOfDeaths) || 1,
        locationArea: deathLocation,
        isSuddenDeath,
        symptoms: isSuddenDeath ? ['Sudden death without prior symptoms'] : [...selectedSymptoms, otherSymptomText].filter(Boolean),
        probableCause: cause,
        otherCauseDesc: otherCauseText,
        requestPostMortem,
        circumstances: circumstances.trim(),
        evidenceFiles: finalEvidence,
        farmLocation: {
          farmName: farm.farmName || userProfile.farmName || 'Registered Farm',
          village: farm.village || farm.villageArea || userProfile.village || '',
          district: farm.district || userProfile.district || '',
          state: farm.state || userProfile.state || 'Maharashtra',
        },
      };

      const result = await submitFarmerMortality(payload);
      const repId = result?.report?.reportId || result?.report?.caseId || result?.caseId || `JR-MORT-${Date.now().toString().slice(-6)}`;
      setSubmittedReportId(repId);
      setCurrentStep(6);
    } catch (e) {
      Alert.alert('Could Not Submit Mortality Report', e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ================= STEP 6: SUCCESS & BIOSECURITY SCREEN =================
  if (currentStep === 6) {
    return (
      <AppScreen style={{ justifyContent: 'center' }}>
        <Card style={{ alignItems: 'center', padding: 20 }}>
          <Text style={{ fontSize: 44, marginBottom: 8 }}>🚨</Text>
          <Text style={{ fontSize: 20, fontWeight: '900', color: C.ink, textAlign: 'center' }}>
            Mortality Report Logged
          </Text>
          <Text style={{ fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: 4, lineHeight: 18 }}>
            Reported to regional disease surveillance and district veterinary officer. The deceased animal status has been updated.
          </Text>

          <View style={s.reportIdBox}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: '#991B1B' }}>OFFICIAL MORTALITY REPORT ID</Text>
            <Text style={{ fontSize: 20, fontWeight: '900', color: '#991B1B', marginTop: 2 }}>{submittedReportId}</Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#10B981' }} />
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#10B981' }}>SYNCED WITH SURVEILLANCE</Text>
          </View>

          {/* BIOSECURITY & DISPOSAL GUIDANCE */}
          <Card style={s.bioCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
              <Text style={{ fontSize: 16 }}>🛡️</Text>
              <Text style={s.bioTitle}>Biosecurity & Disposal Guidance</Text>
            </View>
            <Text style={s.bioText}>
              • Isolate the shed area immediately from other livestock.{'\n'}
              • Avoid opening or butchering the carcass (prevents spore spread).{'\n'}
              • Await veterinary officer inspection if post-mortem was requested.{'\n'}
              • For disposal, perform deep burial (minimum 6 feet) with lime or incineration.
            </Text>
          </Card>

          <Button
            title="View Health & Mortality Records"
            onPress={onDone}
            style={{ width: '100%', marginTop: 14 }}
          />
          <Button
            kind="secondary"
            title="Report Another Mortality"
            onPress={() => {
              setCurrentStep(1);
              setSelectedSymptoms([]);
              setEvidenceAssets([]);
              setUploadedEvidence([]);
              setIsSuddenDeath(false);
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

      <Title sub="Complete 6-step disease surveillance mortality report.">
        Mortality Report
      </Title>

      {/* STEP PROGRESS */}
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
          <Text style={s.stepTitle}>1. Deceased Livestock</Text>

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
              <Text style={[s.typeChipText, affectedType === 'group' && { color: '#fff' }]}>Flock / Group</Text>
            </Pressable>
          </View>

          <Text style={s.label}>SPECIES</Text>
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

          {selectedSpecies !== 'Poultry' ? (
            <>
              <Text style={s.label}>SELECT DECEASED ANIMAL</Text>
              {matchingAnimals.length === 0 ? (
                <View style={s.noAnimalsBox}>
                  <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '700' }}>
                    No active {selectedSpecies} in your registered herd.
                  </Text>
                </View>
              ) : (
                matchingAnimals.map((item) => {
                  const id = item.animalId || item._recordId || item.id;
                  const isSelected = selectedAnimalId === id;
                  return (
                    <Pressable
                      key={id}
                      onPress={() => setSelectedAnimalId(id)}
                      style={[s.animalSelectCard, isSelected && s.animalSelectCardActive]}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View>
                          <Text style={[s.animalTag, isSelected && { color: C.primary }]}>
                            {item.billaNumber || item.tagNumber}
                          </Text>
                          <Text style={s.animalSub}>{item.name || item.breed || selectedSpecies}</Text>
                        </View>
                        <View style={[s.radioCircle, isSelected && s.radioCircleActive]}>
                          {isSelected && <View style={s.radioInner} />}
                        </View>
                      </View>
                    </Pressable>
                  );
                })
              )}
            </>
          ) : (
            <>
              <Text style={s.label}>POULTRY FLOCK / BLOCK DETAILS</Text>
              <Field
                label="Block Name"
                value={poultryBlockName}
                onChangeText={setPoultryBlockName}
                placeholder="e.g. Block A, Shed 1"
              />
              <Field
                label="Total Birds in Flock Before Death"
                value={poultryFlockCount}
                onChangeText={setPoultryFlockCount}
                keyboardType="number-pad"
              />
            </>
          )}

          <Button title="Next: Death Details →" onPress={validateAndNext} style={{ marginTop: 16 }} />
        </Card>
      )}

      {/* ================= STEP 2: DEATH DETAILS ================= */}
      {currentStep === 2 && (
        <Card>
          <Text style={s.stepTitle}>2. Date, Time & Circumstances</Text>

          <Field
            label="Date of Death (YYYY-MM-DD)"
            value={dateOfDeath}
            onChangeText={setDateOfDeath}
          />

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <Text style={s.label}>TIME OF DEATH</Text>
            <Pressable onPress={() => setTimeUnknown(!timeUnknown)}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: timeUnknown ? C.primary : '#64748B' }}>
                {timeUnknown ? '☑ Time unknown' : '☐ Time unknown'}
              </Text>
            </Pressable>
          </View>
          {!timeUnknown && (
            <Field
              label=""
              value={timeOfDeath}
              onChangeText={setTimeOfDeath}
              placeholder="e.g. 10:00 or Morning"
            />
          )}

          <Field
            label="Number of Deaths"
            value={numberOfDeaths}
            onChangeText={setNumberOfDeaths}
            keyboardType="number-pad"
          />

          <Text style={s.label}>LOCATION OF DEATH</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            {DEATH_LOCATIONS.map((loc) => (
              <Pressable
                key={loc}
                onPress={() => setDeathLocation(loc)}
                style={[s.locChip, deathLocation === loc && s.locChipActive]}
              >
                <Text style={[s.locChipText, deathLocation === loc && { color: '#fff' }]}>{loc}</Text>
              </Pressable>
            ))}
          </View>

          <Field
            label="Brief Circumstances / How Animal Was Found"
            value={circumstances}
            onChangeText={setCircumstances}
            multiline
            placeholder="Found recumbent in the morning, showed sudden distress..."
          />

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            <Button kind="secondary" title="← Back" onPress={() => setCurrentStep(1)} style={{ flex: 1 }} />
            <Button title="Next: Symptoms & Cause →" onPress={validateAndNext} style={{ flex: 1 }} />
          </View>
        </Card>
      )}

      {/* ================= STEP 3: SYMPTOMS & PROBABLE CAUSE ================= */}
      {currentStep === 3 && (
        <Card>
          <Text style={s.stepTitle}>3. Pre-Death Symptoms & Probable Cause</Text>

          {/* Sudden death toggle */}
          <Pressable
            onPress={() => {
              setIsSuddenDeath(!isSuddenDeath);
              if (!isSuddenDeath) setSelectedSymptoms([]);
            }}
            style={[s.suddenBox, isSuddenDeath && s.suddenBoxActive]}
          >
            <Text style={{ fontSize: 18 }}>⚡</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.suddenTitle}>Sudden Death without Prior Symptoms</Text>
              <Text style={s.suddenSub}>The animal collapsed or died without showing prior illness.</Text>
            </View>
            <Text style={{ fontSize: 16, fontWeight: '900', color: isSuddenDeath ? '#991B1B' : '#94A3B8' }}>
              {isSuddenDeath ? '☑' : '☐'}
            </Text>
          </Pressable>

          {!isSuddenDeath && (
            <>
              <Text style={[s.label, { marginTop: 10 }]}>PRE-DEATH SYMPTOMS OBSERVED</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {PRE_DEATH_SYMPTOMS.map((sym) => {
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
                label="Other Symptoms Observed"
                value={otherSymptomText}
                onChangeText={setOtherSymptomText}
                placeholder="Describe any other signs..."
              />
            </>
          )}

          <Text style={[s.label, { marginTop: 12 }]}>SUSPECTED / PROBABLE CAUSE</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            {PROBABLE_CAUSES.map((cause) => (
              <Pressable
                key={cause}
                onPress={() => setProbableCause(cause)}
                style={[s.causeChip, probableCause === cause && s.causeChipActive]}
              >
                <Text style={[s.causeChipText, probableCause === cause && { color: '#fff' }]}>
                  {cause}
                </Text>
              </Pressable>
            ))}
          </View>

          {probableCause === 'Other' && (
            <Field
              label="Describe Probable Cause"
              value={otherCauseText}
              onChangeText={setOtherCauseText}
              placeholder="e.g. Electrical accident, predator attack..."
            />
          )}

          {/* Post-mortem request toggle */}
          <Pressable
            onPress={() => setRequestPostMortem(!requestPostMortem)}
            style={[s.pmBox, requestPostMortem && s.pmBoxActive]}
          >
            <Text style={{ fontSize: 18 }}>🔬</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.pmTitle}>Request Official Post-Mortem Examination</Text>
              <Text style={s.pmSub}>Ask attending veterinary officer to perform necropsy.</Text>
            </View>
            <Text style={{ fontSize: 16, fontWeight: '900', color: requestPostMortem ? '#1E40AF' : '#94A3B8' }}>
              {requestPostMortem ? '☑' : '☐'}
            </Text>
          </Pressable>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            <Button kind="secondary" title="← Back" onPress={() => setCurrentStep(2)} style={{ flex: 1 }} />
            <Button title="Next: Carcass Evidence →" onPress={validateAndNext} style={{ flex: 1 }} />
          </View>
        </Card>
      )}

      {/* ================= STEP 4: CARCASS PHOTOS ================= */}
      {currentStep === 4 && (
        <Card>
          <Text style={s.stepTitle}>4. Carcass & Shed Surroundings Photos</Text>
          <Text style={{ fontSize: 12, color: C.muted, marginBottom: 12 }}>
            Attach clear photos of the carcass, natural orifices, visible lesions, and shed surroundings (Max 5 photos).
          </Text>

          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
            <Button
              kind="ghost"
              title="📷 Take Carcass Photo"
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
            <Card style={{ backgroundColor: '#FFFBEB', borderColor: '#FDE68A', marginBottom: 12 }}>
              <Text style={{ fontSize: 11, color: '#92400E', lineHeight: 16 }}>
                💡 Recommendation: Carcass photos assist epidemiologists in identifying notifiable outbreaks such as Anthrax or Hemorrhagic Septicemia.
              </Text>
            </Card>
          )}

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            <Button kind="secondary" title="← Back" onPress={() => setCurrentStep(3)} style={{ flex: 1 }} />
            <Button title="Next: Review →" onPress={validateAndNext} style={{ flex: 1 }} />
          </View>
        </Card>
      )}

      {/* ================= STEP 5: REVIEW & CONFIRMATION ================= */}
      {currentStep === 5 && (
        <Card>
          <Text style={s.stepTitle}>5. Review & Confirm Mortality</Text>

          <View style={s.reviewBox}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={s.reviewHeader}>DECEASED ANIMAL</Text>
              <Pressable onPress={() => setCurrentStep(1)}><Text style={s.editLink}>Edit</Text></Pressable>
            </View>
            <Text style={s.reviewText}>
              Identity: <Text style={{ fontWeight: '800' }}>{chosenAnimal?.billaNumber || chosenAnimal?.tagNumber || (selectedSpecies === 'Poultry' ? poultryBlockName : selectedAnimalId)}</Text>
            </Text>
            <Text style={s.reviewText}>Species: {selectedSpecies}</Text>
          </View>

          <View style={s.reviewBox}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={s.reviewHeader}>DEATH DETAILS</Text>
              <Pressable onPress={() => setCurrentStep(2)}><Text style={s.editLink}>Edit</Text></Pressable>
            </View>
            <Text style={s.reviewText}>Date & Time: {dateOfDeath} ({timeUnknown ? 'Unknown' : timeOfDeath})</Text>
            <Text style={s.reviewText}>Number of Deaths: <Text style={{ fontWeight: '800' }}>{numberOfDeaths}</Text></Text>
            <Text style={s.reviewText}>Location: {deathLocation}</Text>
          </View>

          <View style={s.reviewBox}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={s.reviewHeader}>SYMPTOMS & PROBABLE CAUSE</Text>
              <Pressable onPress={() => setCurrentStep(3)}><Text style={s.editLink}>Edit</Text></Pressable>
            </View>
            <Text style={s.reviewText}>
              Symptoms: {isSuddenDeath ? 'Sudden death without symptoms' : [...selectedSymptoms, otherSymptomText].filter(Boolean).join(', ')}
            </Text>
            <Text style={s.reviewText}>Probable Cause: <Text style={{ fontWeight: '800' }}>{probableCause === 'Other' ? otherCauseText : probableCause}</Text></Text>
            <Text style={s.reviewText}>Post-Mortem: {requestPostMortem ? 'Requested from Veterinarian' : 'Not requested'}</Text>
          </View>

          <View style={s.reviewBox}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={s.reviewHeader}>EVIDENCE</Text>
              <Pressable onPress={() => setCurrentStep(4)}><Text style={s.editLink}>Edit</Text></Pressable>
            </View>
            <Text style={s.reviewText}>{evidenceAssets.length} carcass photo(s) attached</Text>
          </View>

          <Button
            title={isSubmitting ? 'Submitting Report…' : 'Submit Mortality Report'}
            onPress={() => setShowConfirmModal(true)}
            disabled={isSubmitting}
            style={{ marginTop: 14 }}
          />
          <Button kind="secondary" title="← Back" onPress={() => setCurrentStep(4)} style={{ marginTop: 8 }} />
        </Card>
      )}

      {/* CONFIRMATION MODAL */}
      <Modal visible={showConfirmModal} transparent animationType="fade">
        <View style={s.confirmOverlay}>
          <View style={s.confirmCard}>
            <Text style={{ fontSize: 28, textAlign: 'center' }}>🚨</Text>
            <Text style={s.confirmTitle}>Confirm Livestock Mortality</Text>
            <Text style={s.confirmDesc}>
              Submitting will record the animal as deceased in your herd, alert regional disease surveillance, and archive the livestock profile.
            </Text>
            <Button
              title={isSubmitting ? 'Submitting…' : 'Yes, Submit Mortality Report'}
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
    backgroundColor: '#DC2626',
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
    backgroundColor: '#FEF2F2',
    borderColor: '#F87171',
  },
  animalTag: {
    fontSize: 13,
    fontWeight: '900',
    color: C.ink,
  },
  animalSub: {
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
    borderColor: '#DC2626',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#DC2626',
  },
  noAnimalsBox: {
    padding: 16,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  locChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  locChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  locChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#334155',
  },
  suddenBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    marginBottom: 10,
  },
  suddenBoxActive: {
    borderColor: '#EF4444',
  },
  suddenTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#991B1B',
  },
  suddenSub: {
    fontSize: 11,
    color: '#7F1D1D',
    marginTop: 2,
  },
  symptomChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  symptomChipActive: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626',
  },
  symptomChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  causeChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  causeChipActive: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626',
  },
  causeChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  pmBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginTop: 10,
  },
  pmBoxActive: {
    borderColor: '#3B82F6',
  },
  pmTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#1E40AF',
  },
  pmSub: {
    fontSize: 11,
    color: '#1E3A8A',
    marginTop: 2,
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
    marginBottom: 8,
  },
  reviewHeader: {
    fontSize: 10,
    fontWeight: '900',
    color: '#DC2626',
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
  reportIdBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 14,
    width: '100%',
    alignItems: 'center',
    marginVertical: 12,
  },
  bioCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 14,
    width: '100%',
    marginBottom: 10,
  },
  bioTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: C.ink,
  },
  bioText: {
    fontSize: 11,
    color: '#475569',
    lineHeight: 18,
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
