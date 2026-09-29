import React, { useMemo, useState } from 'react';
import {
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
import { createFarmerVaccination, deleteVaccination } from '../../services/data';

const VACCINE_LIST = [
  'FMD (Foot & Mouth)',
  'Rabies Vaccine',
  'Brucellosis Vaccine',
  'Anthrax Spore Vaccine',
  'PPR (Peste des Petits Ruminants)',
  'HS (Hemorrhagic Septicemia)',
  'Blackleg Vaccine',
  'Enterotoxemia',
  'Ranikhet / Newcastle Disease',
  'Marek\'s Disease',
  'Other',
];

const ROUTE_OPTIONS = ['Subcutaneous', 'Intramuscular', 'Oral', 'Intranasal'];
const ADMIN_OPTIONS = ['Veterinarian', 'Paraveterinary Worker', 'Self / Farmer'];
const SPECIES_LIST = ['All', 'Cattle', 'Buffalo', 'Goat', 'Sheep', 'Poultry'];
const SPECIES_ICONS = { Cattle: '🐄', Buffalo: '🐃', Goat: '🐐', Sheep: '🐑', Poultry: '🐔' };

const todayStr = () => new Date().toISOString().slice(0, 10);
const calcDefaultNextDue = (dateStr) => {
  const d = new Date(dateStr);
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
};

export default function VaccinationScreen({
  bundle,
  onBack,
  refresh,
}) {
  const livestock = Array.isArray(bundle.livestock) ? bundle.livestock : [];
  const activeLivestock = livestock.filter((a) => (a.status || 'active').toLowerCase() !== 'deceased');
  const vaccinations = Array.isArray(bundle.vaccinations) ? bundle.vaccinations : [];

  const [activeTab, setActiveTab] = useState('All'); // 'All' | 'Upcoming' | 'Overdue' | 'Completed'
  const [selectedSpecies, setSelectedSpecies] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Record modal state
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [detailRecord, setDetailRecord] = useState(null);
  const [busy, setBusy] = useState(false);

  // Form fields
  const [selectedAnimalId, setSelectedAnimalId] = useState('');
  const [vaccineName, setVaccineName] = useState(VACCINE_LIST[0]);
  const [customVaccine, setCustomVaccine] = useState('');
  const [vaxDate, setVaxDate] = useState(todayStr());
  const [nextDueDate, setNextDueDate] = useState(calcDefaultNextDue(todayStr()));
  const [dose, setDose] = useState('2 ml');
  const [route, setRoute] = useState(ROUTE_OPTIONS[0]);
  const [administeredBy, setAdministeredBy] = useState(ADMIN_OPTIONS[0]);
  const [batchNumber, setBatchNumber] = useState('');
  const [notes, setNotes] = useState('');

  // Metrics calculation
  const totalLivestockCount = activeLivestock.reduce(
    (acc, a) => acc + (a.species === 'Poultry' ? Number(a.quantity || a.numberOfBirds || 1) : 1),
    0
  );

  // Vaccinated animals set
  const vaccinatedAnimalIds = new Set(vaccinations.map((v) => v.animalId || v.animalRecordId).filter(Boolean));
  const vaccinatedCount = activeLivestock.filter((a) =>
    vaccinatedAnimalIds.has(a.animalId || a._recordId || a.id)
  ).length;

  const coveragePct = totalLivestockCount > 0 ? Math.min(100, Math.round((vaccinatedCount / activeLivestock.length) * 100)) : 0;

  const now = new Date();
  const upcomingCount = vaccinations.filter((v) => {
    if (!v.nextDueDate) return false;
    const due = new Date(v.nextDueDate);
    const diff = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
    return diff >= 0 && diff <= 30;
  }).length;

  const overdueCount = vaccinations.filter((v) => {
    if (!v.nextDueDate) return false;
    const due = new Date(v.nextDueDate);
    const diff = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
    return diff < 0;
  }).length;

  // Filtered list
  const filteredVaccinations = useMemo(() => {
    return vaccinations.filter((item) => {
      // Species
      if (selectedSpecies !== 'All' && item.species !== selectedSpecies) return false;

      // Tab
      if (activeTab === 'Upcoming') {
        if (!item.nextDueDate) return false;
        const due = new Date(item.nextDueDate);
        const diff = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
        if (diff < 0 || diff > 30) return false;
      } else if (activeTab === 'Overdue') {
        if (!item.nextDueDate) return false;
        const due = new Date(item.nextDueDate);
        const diff = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
        if (diff >= 0) return false;
      }

      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const str = [
          item.vaccineName,
          item.animalName,
          item.tagNumber,
          item.animalId,
          item.species,
          item.administeredBy,
          item.batchNumber,
        ].filter(Boolean).join(' ').toLowerCase();
        if (!str.includes(q)) return false;
      }

      return true;
    });
  }, [vaccinations, selectedSpecies, activeTab, searchQuery]);

  const handleOpenRecord = () => {
    setSelectedAnimalId(activeLivestock[0]?.animalId || activeLivestock[0]?._recordId || '');
    setVaccineName(VACCINE_LIST[0]);
    setCustomVaccine('');
    setVaxDate(todayStr());
    setNextDueDate(calcDefaultNextDue(todayStr()));
    setDose('2 ml');
    setRoute(ROUTE_OPTIONS[0]);
    setAdministeredBy(ADMIN_OPTIONS[0]);
    setBatchNumber('');
    setNotes('');
    setShowRecordModal(true);
  };

  const handleSaveVaccination = async () => {
    if (!selectedAnimalId) {
      Alert.alert('Select Animal', 'Please choose the vaccinated animal.');
      return;
    }
    const finalVaccine = vaccineName === 'Other' && customVaccine.trim() ? customVaccine.trim() : vaccineName;
    if (!finalVaccine) {
      Alert.alert('Vaccine Name', 'Vaccine name is required.');
      return;
    }

    setBusy(true);
    try {
      const chosen = activeLivestock.find((a) => String(a.animalId || a._recordId || a.id) === String(selectedAnimalId));
      const payload = {
        animalId: selectedAnimalId,
        animalRecordId: chosen?._recordId || chosen?.id || selectedAnimalId,
        tagNumber: chosen?.billaNumber || chosen?.tagNumber || '',
        animalName: chosen?.name || chosen?.animalName || '',
        species: chosen?.species || 'Livestock',
        breed: chosen?.breed || '',
        vaccineName: finalVaccine,
        date: vaxDate,
        nextDueDate,
        dose,
        route,
        administeredBy,
        batchNumber: batchNumber.trim(),
        notes: notes.trim(),
      };

      await createFarmerVaccination(payload);
      setShowRecordModal(false);
      Alert.alert('Vaccination Recorded', `${finalVaccine} was saved successfully.`);
      if (refresh) await refresh();
    } catch (e) {
      Alert.alert('Failed to Save', e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRecord = (rec) => {
    const id = rec.id || rec._recordId || rec._id;
    Alert.alert(
      'Delete Vaccination Record',
      `Delete vaccination record for ${rec.vaccineName || 'this animal'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteVaccination(id);
              setDetailRecord(null);
              if (refresh) await refresh();
              Alert.alert('Deleted', 'Record removed.');
            } catch (e) {
              Alert.alert('Delete failed', e.message);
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
        <Button title="＋ Record Vaccine" onPress={handleOpenRecord} style={{ minHeight: 38 }} />
      </View>

      <Title sub="Immunization tracking, coverage rates & upcoming follow-ups.">
        Vaccination Management
      </Title>

      {/* 4 SUMMARY METRIC TILES */}
      <View style={s.statsGrid}>
        <Card style={[s.statCard, { borderLeftWidth: 4, borderLeftColor: '#10B981' }]}>
          <Text style={s.statVal}>{vaccinatedCount}</Text>
          <Text style={s.statLabel}>TOTAL VACCINATED</Text>
          <Text style={s.statSub}>{vaccinatedCount} of {activeLivestock.length} animals</Text>
        </Card>

        <Card style={[s.statCard, { borderLeftWidth: 4, borderLeftColor: '#6366F1' }]}>
          <Text style={s.statVal}>{upcomingCount}</Text>
          <Text style={s.statLabel}>UPCOMING DUE</Text>
          <Text style={s.statSub}>Within 30 days</Text>
        </Card>

        <Card style={[s.statCard, { borderLeftWidth: 4, borderLeftColor: overdueCount > 0 ? '#EF4444' : '#10B981' }]}>
          <Text style={[s.statVal, { color: overdueCount > 0 ? '#DC2626' : C.primary }]}>{overdueCount}</Text>
          <Text style={s.statLabel}>OVERDUE</Text>
          <Text style={s.statSub}>{overdueCount > 0 ? 'Requires attention' : 'Up to date'}</Text>
        </Card>

        <Card style={[s.statCard, { borderLeftWidth: 4, borderLeftColor: '#059669' }]}>
          <Text style={[s.statVal, { color: '#059669' }]}>{coveragePct}%</Text>
          <Text style={s.statLabel}>HERD COVERAGE</Text>
          <Text style={s.statSub}>🛡️ Protected</Text>
        </Card>
      </View>

      {/* SPECIES CATEGORY FILTER ROW */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {SPECIES_LIST.map((sp) => (
            <Pressable
              key={sp}
              onPress={() => setSelectedSpecies(sp)}
              style={[s.speciesChip, selectedSpecies === sp && s.speciesChipActive]}
            >
              <Text style={{ fontSize: 13 }}>{sp === 'All' ? '🐾' : SPECIES_ICONS[sp]}</Text>
              <Text style={[s.speciesChipText, selectedSpecies === sp && { color: '#fff' }]}>{sp}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {/* TABS: ALL / UPCOMING / OVERDUE */}
      <View style={s.tabSegment}>
        {['All', 'Upcoming', 'Overdue'].map((tab) => (
          <Pressable
            key={tab}
            onPress={() => setActiveTab(tab)}
            style={[s.tabBtn, activeTab === tab && s.tabBtnActive]}
          >
            <Text style={[s.tabBtnText, activeTab === tab && s.tabBtnTextActive]}>{tab}</Text>
          </Pressable>
        ))}
      </View>

      {/* SEARCH */}
      <Card style={{ padding: 10, marginBottom: 12 }}>
        <Field
          label=""
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="🔍 Search vaccine, animal, lot number..."
        />
      </Card>

      {/* VACCINATION RECORDS LIST */}
      {filteredVaccinations.length === 0 ? (
        <Empty
          title="No vaccination records"
          text="No immunizations found for this filter. Tap 'Record Vaccine' to add."
        />
      ) : (
        filteredVaccinations.map((item, idx) => {
          const isOverdue = item.status === 'Overdue';
          const isDueSoon = item.status === 'Due Soon';

          return (
            <Pressable key={item.id || item._recordId || idx} onPress={() => setDetailRecord(item)}>
              <Card style={{ marginBottom: 8, padding: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.vaxName}>💉 {item.vaccineName}</Text>
                    <Text style={s.vaxAnimal}>
                      {item.tagNumber || item.animalId} • {item.species || 'Livestock'} ({item.animalName || 'Animal'})
                    </Text>
                    <Text style={s.vaxDates}>
                      Administered: {item.date} • Next Due: <Text style={{ fontWeight: '800', color: isOverdue ? '#DC2626' : '#0F172A' }}>{item.nextDueDate || 'Not set'}</Text>
                    </Text>
                  </View>

                  <Pill tone={isOverdue ? 'red' : isDueSoon ? 'amber' : 'green'}>
                    {item.status || 'Recorded'}
                  </Pill>
                </View>
              </Card>
            </Pressable>
          );
        })
      )}

      {/* RECORD VACCINATION MODAL */}
      <Modal visible={showRecordModal} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={s.modalSheet}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Record Vaccination</Text>
              <Pressable onPress={() => setShowRecordModal(false)}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: '#64748B' }}>✕</Text>
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
              {/* Select Animal */}
              <Text style={s.label}>1. SELECT ANIMAL</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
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

              {/* Vaccine Selection */}
              <Text style={s.label}>2. VACCINE NAME</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                {VACCINE_LIST.map((v) => (
                  <Pressable
                    key={v}
                    onPress={() => setVaccineName(v)}
                    style={[s.vaxChip, vaccineName === v && s.vaxChipActive]}
                  >
                    <Text style={[s.vaxChipText, vaccineName === v && { color: '#fff' }]}>{v}</Text>
                  </Pressable>
                ))}
              </View>

              {vaccineName === 'Other' && (
                <Field
                  label="Custom Vaccine Name"
                  value={customVaccine}
                  onChangeText={setCustomVaccine}
                  placeholder="Enter vaccine name..."
                />
              )}

              <Field
                label="Vaccination Date (YYYY-MM-DD)"
                value={vaxDate}
                onChangeText={(v) => {
                  setVaxDate(v);
                  setNextDueDate(calcDefaultNextDue(v));
                }}
              />

              <Field
                label="Next Due Date (YYYY-MM-DD)"
                value={nextDueDate}
                onChangeText={setNextDueDate}
              />

              <Field label="Dose Quantity" value={dose} onChangeText={setDose} />

              {/* Route */}
              <Text style={s.label}>ROUTE</Text>
              <View style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}>
                {ROUTE_OPTIONS.map((r) => (
                  <Pressable
                    key={r}
                    onPress={() => setRoute(r)}
                    style={[s.routeChip, route === r && s.routeChipActive]}
                  >
                    <Text style={[s.routeChipText, route === r && { color: '#fff' }]}>{r}</Text>
                  </Pressable>
                ))}
              </View>

              {/* Administered By */}
              <Text style={s.label}>ADMINISTERED BY</Text>
              <View style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}>
                {ADMIN_OPTIONS.map((adm) => (
                  <Pressable
                    key={adm}
                    onPress={() => setAdministeredBy(adm)}
                    style={[s.routeChip, administeredBy === adm && s.routeChipActive]}
                  >
                    <Text style={[s.routeChipText, administeredBy === adm && { color: '#fff' }]}>{adm}</Text>
                  </Pressable>
                ))}
              </View>

              <Field
                label="Batch / Lot Number (Optional)"
                value={batchNumber}
                onChangeText={setBatchNumber}
                placeholder="e.g. LOT-2026-FMD"
              />

              <Field
                label="Notes / Adverse Reactions"
                value={notes}
                onChangeText={setNotes}
                multiline
                placeholder="No adverse reaction observed..."
              />

              <Button
                title={busy ? 'Saving…' : 'Save Vaccination Record'}
                onPress={handleSaveVaccination}
                disabled={busy}
                style={{ marginTop: 14 }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* DETAIL MODAL WITH DELETE */}
      <Modal visible={Boolean(detailRecord)} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={s.modalSheet}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Vaccination Details</Text>
              <Pressable onPress={() => setDetailRecord(null)}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: '#64748B' }}>✕</Text>
              </Pressable>
            </View>

            {detailRecord && (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
                <Card style={{ backgroundColor: '#F8FAFC', marginBottom: 12 }}>
                  <Text style={{ fontSize: 18, fontWeight: '900', color: C.ink }}>
                    💉 {detailRecord.vaccineName}
                  </Text>
                  <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                    Animal: {detailRecord.tagNumber || detailRecord.animalId} ({detailRecord.species})
                  </Text>
                  <Pill style={{ alignSelf: 'flex-start', marginTop: 6 }} tone={detailRecord.status === 'Overdue' ? 'red' : 'green'}>
                    Status: {detailRecord.status}
                  </Pill>
                </Card>

                <View style={{ gap: 6, marginBottom: 14 }}>
                  <Text style={s.detailRow}>📅 Date Administered: <Text style={{ fontWeight: '800' }}>{detailRecord.date}</Text></Text>
                  <Text style={s.detailRow}>⏰ Next Due Date: <Text style={{ fontWeight: '800' }}>{detailRecord.nextDueDate || 'None'}</Text></Text>
                  <Text style={s.detailRow}>💧 Dose & Route: <Text style={{ fontWeight: '800' }}>{detailRecord.dose || '2 ml'} ({detailRecord.route || 'Subcutaneous'})</Text></Text>
                  <Text style={s.detailRow}>🧑‍⚕️ Administered By: <Text style={{ fontWeight: '800' }}>{detailRecord.administeredBy || 'Veterinarian'}</Text></Text>
                  {detailRecord.batchNumber ? (
                    <Text style={s.detailRow}>🏷️ Batch / Lot: <Text style={{ fontWeight: '800' }}>{detailRecord.batchNumber}</Text></Text>
                  ) : null}
                  {detailRecord.notes ? (
                    <Text style={s.detailRow}>📝 Notes: <Text style={{ fontWeight: '800' }}>{detailRecord.notes}</Text></Text>
                  ) : null}
                </View>

                <Button
                  kind="danger"
                  title="🗑 Delete Record"
                  onPress={() => handleDeleteRecord(detailRecord)}
                  style={{ marginBottom: 8 }}
                />
                <Button
                  kind="secondary"
                  title="Close"
                  onPress={() => setDetailRecord(null)}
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
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  statCard: {
    width: '48.5%',
    padding: 10,
    marginBottom: 0,
  },
  statVal: {
    fontSize: 20,
    fontWeight: '900',
    color: C.primary,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: '#64748B',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  statSub: {
    fontSize: 10,
    color: C.muted,
    marginTop: 1,
  },
  speciesChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  speciesChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  speciesChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#334155',
  },
  tabSegment: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 3,
    marginBottom: 10,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  tabBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
  },
  tabBtnTextActive: {
    color: C.primary,
  },
  vaxName: {
    fontSize: 13,
    fontWeight: '900',
    color: C.ink,
  },
  vaxAnimal: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    marginTop: 2,
  },
  vaxDates: {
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
    fontSize: 18,
    fontWeight: '900',
    color: C.ink,
  },
  label: {
    fontSize: 10,
    fontWeight: '900',
    color: '#64748B',
    marginBottom: 6,
    letterSpacing: 0.5,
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
  vaxChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  vaxChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  vaxChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  routeChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  routeChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  routeChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#334155',
  },
  detailRow: {
    fontSize: 12,
    color: '#334155',
    lineHeight: 18,
  },
});
