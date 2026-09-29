import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppScreen, Button, Card, Empty, Field, Pill, Title } from '../../components/UI';
import { C } from '../../config/theme';
import { MAHARASHTRA_DISTRICTS } from '../../data/locationData';
import {
  cancelVeterinaryAssistance,
  createVeterinaryAssistance,
  fetchProfessionals,
  triggerEmergencyAssistance,
} from '../../services/data';

const HEALTH_ISSUES = [
  'Fever',
  'Loss of Appetite',
  'Diarrhea',
  'Breathing Difficulty',
  'Injury / Wound',
  'Lameness',
  'Reduced Milk Yield',
  'Skin Lesions',
  'Swelling',
  'General livestock health concern',
  'Other',
];

const ASSISTANCE_TYPES = ['Farm Visit', 'Tele-Consultation', 'Nearby Professional'];

export default function VeterinaryAssistanceScreen({
  bundle,
  user,
  initialAnimal = null,
  onBack,
  refresh,
}) {
  const livestock = Array.isArray(bundle.livestock) ? bundle.livestock : [];
  const activeLivestock = livestock.filter((a) => (a.status || 'active').toLowerCase() !== 'deceased');
  const requests = Array.isArray(bundle.assistance_requests) ? bundle.assistance_requests : [];
  const farm = (bundle.farm || [])[0] || {};
  const userProfile = user?.profile || {};

  const [showRequestModal, setShowRequestModal] = useState(false);
  const [detailItem, setDetailItem] = useState(null);
  const [busy, setBusy] = useState(false);
  const [busySos, setBusySos] = useState(false);

  // Form states
  const [selectedAnimalId, setSelectedAnimalId] = useState(
    initialAnimal ? (initialAnimal.animalId || initialAnimal._recordId || initialAnimal.id) : ''
  );
  const [healthIssue, setHealthIssue] = useState(HEALTH_ISSUES[0]);
  const [assistanceType, setAssistanceType] = useState(ASSISTANCE_TYPES[0]);
  const [description, setDescription] = useState('');
  const [requestedDate, setRequestedDate] = useState(new Date().toISOString().slice(0, 10));
  const [preferredTime, setPreferredTime] = useState('Morning');

  // Location cascade
  const [state, setState] = useState('Maharashtra');
  const [district, setDistrict] = useState(farm.district || userProfile.district || 'Ahmednagar');
  const [taluka, setTaluka] = useState('Kopargaon');
  const [village, setVillage] = useState(farm.village || farm.villageArea || userProfile.village || '');
  const [landmark, setLandmark] = useState('');

  // Attending Professionals
  const [professionals, setProfessionals] = useState([]);
  const [selectedProfessionalId, setSelectedProfessionalId] = useState('');
  const [loadingPros, setLoadingPros] = useState(false);

  // Find talukas for chosen district
  const districtObj = MAHARASHTRA_DISTRICTS.find(
    (d) => d.name.toLowerCase() === district.toLowerCase() || d.displayName.toLowerCase().includes(district.toLowerCase())
  );
  const availableTalukas = districtObj ? districtObj.talukas : ['Kopargaon', 'Sangamner', 'Rahata'];

  // Load professionals when Taluka changes (per Web Rule: filtered by Taluka, NOT Village)
  useEffect(() => {
    let active = true;
    if (!taluka) return;

    setLoadingPros(true);
    fetchProfessionals({ state, district, taluka })
      .then((items) => {
        if (active) {
          setProfessionals(Array.isArray(items) ? items : []);
          if (items && items.length > 0) setSelectedProfessionalId(items[0].id || items[0]._id);
          else setSelectedProfessionalId('');
        }
      })
      .catch(() => {
        if (active) setProfessionals([]);
      })
      .finally(() => {
        if (active) setLoadingPros(false);
      });

    return () => {
      active = false;
    };
  }, [state, district, taluka]);

  // 1-Click SOS Emergency Dispatch
  const handleEmergencySOS = () => {
    Alert.alert(
      '🚨 EMERGENCY SOS DISPATCH',
      'This will dispatch an IMMEDIATE red priority emergency alert with your farm coordinates and mobile number to on-duty veterinary officers. Trigger now?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'DISPATCH SOS',
          style: 'destructive',
          onPress: async () => {
            setBusySos(true);
            try {
              const payload = {
                assistanceType: 'Farm Visit',
                healthIssue: 'Critical Emergency SOS',
                description: 'Immediate veterinary emergency assistance requested via 1-click mobile SOS.',
                location: [village, taluka, district, state].filter(Boolean).join(', ') || 'Farmer Farm Location',
                locationDetails: { state, district, taluka, village, landmark },
                emergency: true,
              };
              await triggerEmergencyAssistance(payload);
              Alert.alert('SOS Dispatched', 'Emergency alert has been broadcast to on-duty veterinary response teams.');
              if (refresh) await refresh();
            } catch (e) {
              Alert.alert('Emergency Dispatch Failed', e.message);
            } finally {
              setBusySos(false);
            }
          },
        },
      ]
    );
  };

  const handleOpenForm = () => {
    setSelectedAnimalId(activeLivestock[0]?.animalId || activeLivestock[0]?._recordId || '');
    setDescription('');
    setShowRequestModal(true);
  };

  const handleSubmitRequest = async () => {
    if (!description.trim()) {
      Alert.alert('Description Required', 'Please provide a brief problem description.');
      return;
    }

    setBusy(true);
    try {
      const chosen = activeLivestock.find((a) => String(a.animalId || a._recordId || a.id) === String(selectedAnimalId));
      const locStr = [village, taluka, district, state].filter(Boolean).join(', ');

      const payload = {
        animalId: selectedAnimalId,
        animalRecordId: chosen?._recordId || chosen?.id || selectedAnimalId,
        tagNumber: chosen?.billaNumber || chosen?.tagNumber || '',
        animalName: chosen?.name || chosen?.animalName || '',
        species: chosen?.species || 'Livestock',
        healthIssue,
        assistanceType,
        description: description.trim(),
        location: locStr,
        locationDetails: { state, district, taluka, village, landmark },
        requestedDate,
        preferredTime,
        requestedProfessionalId: selectedProfessionalId || undefined,
      };

      await createVeterinaryAssistance(payload);
      setShowRequestModal(false);
      Alert.alert('Request Submitted', 'Your assistance request has been queued.');
      if (refresh) await refresh();
    } catch (e) {
      Alert.alert('Could Not Submit Request', e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCancelRequest = (reqItem) => {
    const id = reqItem.id || reqItem._recordId || reqItem._id;
    Alert.alert(
      'Cancel Assistance Request',
      'Are you sure you want to cancel this veterinary visit request?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelVeterinaryAssistance(id);
              setDetailItem(null);
              Alert.alert('Cancelled', 'Assistance request has been cancelled.');
              if (refresh) await refresh();
            } catch (e) {
              Alert.alert('Cancel failed', e.message);
            }
          },
        },
      ]
    );
  };

  return (
    <AppScreen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Button kind="secondary" title="← Dashboard" onPress={onBack} style={{ minHeight: 38 }} />
        <Button title="＋ Request Visit" onPress={handleOpenForm} style={{ minHeight: 38 }} />
      </View>

      <Title sub="Connect with attending veterinarians & 1-click Emergency SOS response.">
        Veterinary Assistance
      </Title>

      {/* 1-CLICK EMERGENCY SOS DISPATCH CARD */}
      <Card style={s.sosCard}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={{ fontSize: 32 }}>🚨</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.sosTitle}>EMERGENCY VETERINARY SOS</Text>
            <Text style={s.sosDesc}>
              Critical medical emergencies, acute bloat, severe injury or recumbency.
            </Text>
          </View>
        </View>
        <Button
          kind="danger"
          title={busySos ? 'Dispatching SOS…' : '🚨 1-Click Emergency SOS Dispatch'}
          onPress={handleEmergencySOS}
          disabled={busySos}
          style={{ marginTop: 12 }}
        />
      </Card>

      {/* SECTION HEADER */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 10 }}>
        <Text style={{ fontSize: 16, fontWeight: '900', color: C.ink }}>
          Assistance Requests ({requests.length})
        </Text>
      </View>

      {/* REQUESTS LIST */}
      {requests.length === 0 ? (
        <Empty
          title="No assistance requests"
          text="You haven't requested any veterinary visits yet. Tap 'Request Visit' above to schedule an attending doctor."
        />
      ) : (
        requests.map((item, idx) => {
          const status = item.status || 'Submitted';
          const isPending = status === 'Submitted' || status === 'Pending';
          const isAssigned = status === 'Assigned' || status === 'Accepted' || status === 'In Progress';
          const isCancelled = status === 'Cancelled' || status === 'Rejected';

          return (
            <Pressable key={item.id || item._recordId || idx} onPress={() => setDetailItem(item)}>
              <Card style={{ marginBottom: 10, padding: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.requestIssue}>🩺 {item.healthIssue || 'Health Consultation'}</Text>
                    <Text style={s.requestAnimal}>
                      Animal: {item.animalName || item.tagNumber || item.animalId || 'General Herd'} ({item.species || 'Livestock'})
                    </Text>
                    <Text style={s.requestMeta}>
                      Date: {item.requestedDate || item.createdAt?.slice(0, 10)} • Type: {item.assistanceType || 'Farm Visit'}
                    </Text>
                    {item.assignedProfessionalName && (
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#059669', marginTop: 2 }}>
                        👨‍⚕️ Attending Vet: {item.assignedProfessionalName}
                      </Text>
                    )}
                  </View>

                  <Pill tone={isCancelled ? 'red' : isAssigned ? 'green' : 'blue'}>
                    {status}
                  </Pill>
                </View>
              </Card>
            </Pressable>
          );
        })
      )}

      {/* REQUEST ASSISTANCE MODAL */}
      <Modal visible={showRequestModal} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={s.modalSheet}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Request Veterinary Assistance</Text>
              <Pressable onPress={() => setShowRequestModal(false)}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: '#64748B' }}>✕</Text>
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
              {/* Animal Selection */}
              <Text style={s.formLabel}>1. SELECT ANIMAL</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {activeLivestock.map((a) => {
                    const id = a.animalId || a._recordId || a.id;
                    const isSelected = selectedAnimalId === id;
                    return (
                      <Pressable
                        key={id}
                        onPress={() => setSelectedAnimalId(id)}
                        style={[s.animalChip, isSelected && s.animalChipActive]}
                      >
                        <Text style={[s.animalChipText, isSelected && { color: '#fff' }]}>
                          {a.billaNumber || a.tagNumber} ({a.species})
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>

              {/* Health Issue */}
              <Text style={s.formLabel}>2. HEALTH ISSUE</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {HEALTH_ISSUES.map((issue) => (
                    <Pressable
                      key={issue}
                      onPress={() => setHealthIssue(issue)}
                      style={[s.choiceChip, healthIssue === issue && s.choiceChipActive]}
                    >
                      <Text style={[s.choiceChipText, healthIssue === issue && { color: '#fff' }]}>{issue}</Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>

              {/* Assistance Type */}
              <Text style={s.formLabel}>3. ASSISTANCE TYPE</Text>
              <View style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}>
                {ASSISTANCE_TYPES.map((t) => (
                  <Pressable
                    key={t}
                    onPress={() => setAssistanceType(t)}
                    style={[s.choiceChip, { flex: 1 }, assistanceType === t && s.choiceChipActive]}
                  >
                    <Text style={[s.choiceChipText, assistanceType === t && { color: '#fff' }]}>{t}</Text>
                  </Pressable>
                ))}
              </View>

              <Field
                label="Problem Description"
                value={description}
                onChangeText={setDescription}
                multiline
                placeholder="Describe current symptoms and how long observed..."
              />

              <Field
                label="Preferred Date (YYYY-MM-DD)"
                value={requestedDate}
                onChangeText={setRequestedDate}
              />

              {/* 4-LEVEL LOCATION CASCADE */}
              <Text style={[s.formLabel, { marginTop: 8 }]}>4. LOCATION CASCADE</Text>
              <Field label="State" value={state} onChangeText={setState} />

              <Text style={s.miniLabel}>DISTRICT</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {MAHARASHTRA_DISTRICTS.map((d) => (
                    <Pressable
                      key={d.name}
                      onPress={() => {
                        setDistrict(d.name);
                        setTaluka(d.talukas[0] || 'Kopargaon');
                      }}
                      style={[s.locChip, district === d.name && s.locChipActive]}
                    >
                      <Text style={[s.locChipText, district === d.name && { color: '#fff' }]}>{d.name}</Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>

              <Text style={s.miniLabel}>TALUKA / BLOCK (DOCTOR SEARCH AREA)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {availableTalukas.map((t) => (
                    <Pressable
                      key={t}
                      onPress={() => setTaluka(t)}
                      style={[s.locChip, taluka === t && s.locChipActive]}
                    >
                      <Text style={[s.locChipText, taluka === t && { color: '#fff' }]}>{t}</Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>

              <Field label="Village / Farm Area" value={village} onChangeText={setVillage} />
              <Field label="Landmark (Optional)" value={landmark} onChangeText={setLandmark} />

              {/* ATTENDING PROFESSIONAL SELECTION */}
              <Text style={[s.formLabel, { marginTop: 10 }]}>5. ATTENDING PROFESSIONAL</Text>
              {loadingPros ? (
                <Text style={{ fontSize: 11, color: C.muted, marginVertical: 6 }}>Finding doctors in {taluka}…</Text>
              ) : professionals.length === 0 ? (
                <Card style={{ backgroundColor: '#F8FAFC', marginBottom: 12 }}>
                  <Text style={{ fontSize: 12, color: '#64748B' }}>
                    No specific veterinarian pinned to {taluka}. JeevRaksha will automatically assign the nearest on-call veterinary officer.
                  </Text>
                </Card>
              ) : (
                <View style={{ gap: 6, marginBottom: 12 }}>
                  {professionals.map((pro) => {
                    const id = pro.id || pro._id;
                    const isSelected = selectedProfessionalId === id;
                    return (
                      <Pressable
                        key={id}
                        onPress={() => setSelectedProfessionalId(id)}
                        style={[s.proCard, isSelected && s.proCardActive]}
                      >
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <View>
                            <Text style={[s.proName, isSelected && { color: C.primary }]}>
                              👨‍⚕️ {pro.fullName || pro.name}
                            </Text>
                            <Text style={s.proMeta}>
                              {pro.role || 'Veterinarian'} • {pro.clinic || pro.taluka || taluka}
                            </Text>
                          </View>
                          <Pill tone={isSelected ? 'green' : 'blue'}>{pro.availability || 'Available'}</Pill>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              <Button
                title={busy ? 'Submitting…' : 'Submit Assistance Request'}
                onPress={handleSubmitRequest}
                disabled={busy}
                style={{ marginTop: 14 }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* DETAIL MODAL WITH CANCEL */}
      <Modal visible={Boolean(detailItem)} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={s.modalSheet}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Request Details</Text>
              <Pressable onPress={() => setDetailItem(null)}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: '#64748B' }}>✕</Text>
              </Pressable>
            </View>

            {detailItem && (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
                <Card style={{ backgroundColor: '#F8FAFC', marginBottom: 12 }}>
                  <Text style={{ fontSize: 18, fontWeight: '900', color: C.ink }}>
                    🩺 {detailItem.healthIssue || 'Visit Request'}
                  </Text>
                  <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                    Animal: {detailItem.animalName || detailItem.tagNumber || detailItem.animalId || 'General Herd'}
                  </Text>
                  <Pill style={{ alignSelf: 'flex-start', marginTop: 6 }} tone={detailItem.status === 'Cancelled' ? 'red' : 'green'}>
                    Status: {detailItem.status}
                  </Pill>
                </Card>

                <View style={{ gap: 6, marginBottom: 14 }}>
                  <Text style={s.detailRow}>📅 Preferred Date: <Text style={{ fontWeight: '800' }}>{detailItem.requestedDate}</Text></Text>
                  <Text style={s.detailRow}>📍 Location: <Text style={{ fontWeight: '800' }}>{detailItem.location}</Text></Text>
                  <Text style={s.detailRow}>🩺 Assistance: <Text style={{ fontWeight: '800' }}>{detailItem.assistanceType}</Text></Text>
                  {detailItem.assignedProfessionalName && (
                    <Text style={s.detailRow}>👨‍⚕️ Assigned Vet: <Text style={{ fontWeight: '800' }}>{detailItem.assignedProfessionalName} ({detailItem.assignedProfessionalPhone || 'Contact available'})</Text></Text>
                  )}
                  {detailItem.description ? (
                    <Text style={s.detailRow}>📝 Problem Notes: <Text style={{ fontWeight: '800' }}>{detailItem.description}</Text></Text>
                  ) : null}
                </View>

                {detailItem.status !== 'Cancelled' && detailItem.status !== 'Completed' && (
                  <Button
                    kind="danger"
                    title="Cancel Visit Request"
                    onPress={() => handleCancelRequest(detailItem)}
                    style={{ marginBottom: 8 }}
                  />
                )}
                <Button
                  kind="secondary"
                  title="Close"
                  onPress={() => setDetailItem(null)}
                />
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  sosCard: {
    backgroundColor: '#FEF2F2',
    borderWidth: 2,
    borderColor: '#F87171',
    marginBottom: 12,
    padding: 14,
  },
  sosTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#991B1B',
  },
  sosDesc: {
    fontSize: 11,
    color: '#7F1D1D',
    marginTop: 2,
    lineHeight: 15,
  },
  requestIssue: {
    fontSize: 13,
    fontWeight: '900',
    color: C.ink,
  },
  requestAnimal: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    marginTop: 2,
  },
  requestMeta: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 3,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: C.ink,
  },
  formLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: C.primary,
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  miniLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748B',
    marginBottom: 4,
  },
  animalChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  animalChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  animalChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#334155',
  },
  choiceChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  choiceChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  choiceChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  locChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  locChipActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  locChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#334155',
  },
  proCard: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  proCardActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  proName: {
    fontSize: 12,
    fontWeight: '900',
    color: C.ink,
  },
  proMeta: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
  },
  detailRow: {
    fontSize: 12,
    color: '#334155',
    lineHeight: 18,
  },
});
