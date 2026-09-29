import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppScreen, Button, Card, Empty, Field, Pill, Title } from '../../components/UI';
import { C } from '../../config/theme';
import { addLivestock, deleteLivestock, updateLivestock } from '../../services/data';

const SPECIES = ['All', 'Cattle', 'Buffalo', 'Goat', 'Sheep', 'Poultry'];
const SPECIES_ICONS = { Cattle: '🐄', Buffalo: '🐃', Goat: '🐐', Sheep: '🐑', Poultry: '🐔' };

const BREEDS = {
  Cattle: ['Gir', 'Sahiwal', 'Jersey', 'HF', 'Tharparkar', 'Red Sindhi', 'Other'],
  Buffalo: ['Murrah', 'Jaffarabadi', 'Mehsana', 'Surti', 'Nagpuri', 'Other'],
  Goat: ['Osmanabadi', 'Beetal', 'Sirohi', 'Jamunapari', 'Sangamneri', 'Other'],
  Sheep: ['Deccani', 'Nellore', 'Marwari', 'Madgyal', 'Other'],
  Poultry: ['Broiler', 'Layer', 'Desi', 'Kadaknath', 'Other'],
};

const AGE_BRACKETS = [
  'Below 1 year',
  '1–2 years',
  '3–5 years',
  '6–10 years',
  'Above 10 years',
];

const HEALTH_STATUSES = ['Healthy', 'Under Observation', 'Under Treatment'];

export default function MyLivestockScreen({ bundle, onBack, refresh, onSelectAnimal }) {
  const livestock = Array.isArray(bundle.livestock) ? bundle.livestock : [];
  const activeAnimals = livestock.filter((a) => (a.status || 'active').toLowerCase() !== 'deceased');

  const [activeSpeciesTab, setActiveSpeciesTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterGender, setFilterGender] = useState('All');
  const [filterHealth, setFilterHealth] = useState('All');
  const [filterBreed, setFilterBreed] = useState('All');

  // Add / Edit Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAnimal, setEditingAnimal] = useState(null);
  const [busy, setBusy] = useState(false);

  // Individual animal form
  const [selectedSpecies, setSelectedSpecies] = useState('Cattle');
  const [tagNumber, setTagNumber] = useState('');
  const [breed, setBreed] = useState('Gir');
  const [gender, setGender] = useState('Female');
  const [ageGroup, setAgeGroup] = useState('1–2 years');
  const [healthStatus, setHealthStatus] = useState('Healthy');
  const [animalName, setAnimalName] = useState('');

  // Poultry batch form: blocks list
  const [poultryBlocks, setPoultryBlocks] = useState([
    { blockName: 'Block A', quantity: '50', breed: 'Layer', healthStatus: 'Healthy' },
  ]);

  const resetForm = () => {
    setSelectedSpecies('Cattle');
    setTagNumber('');
    setBreed(BREEDS.Cattle[0]);
    setGender('Female');
    setAgeGroup('1–2 years');
    setHealthStatus('Healthy');
    setAnimalName('');
    setPoultryBlocks([{ blockName: 'Block A', quantity: '50', breed: 'Layer', healthStatus: 'Healthy' }]);
    setEditingAnimal(null);
  };

  const openAdd = () => {
    resetForm();
    setShowAddModal(true);
  };

  const openEdit = (item) => {
    setEditingAnimal(item);
    setSelectedSpecies(item.species || 'Cattle');
    setTagNumber(item.billaNumber || item.tagNumber || '');
    setBreed(item.breed || (BREEDS[item.species] ? BREEDS[item.species][0] : 'Other'));
    setGender(item.gender || item.sex || 'Female');
    setAgeGroup(item.ageGroup || (item.age ? `${item.age} years` : '1–2 years'));
    setHealthStatus(item.healthStatus || 'Healthy');
    setAnimalName(item.name || item.animalName || '');
    setShowAddModal(true);
  };

  // Add block to poultry form
  const addPoultryBlock = () => {
    const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    const nextLetter = letters[poultryBlocks.length] || String(poultryBlocks.length + 1);
    setPoultryBlocks((prev) => [
      ...prev,
      { blockName: `Block ${nextLetter}`, quantity: '50', breed: 'Layer', healthStatus: 'Healthy' },
    ]);
  };

  const updatePoultryBlock = (idx, field, val) => {
    setPoultryBlocks((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: val };
      return copy;
    });
  };

  const removePoultryBlock = (idx) => {
    if (poultryBlocks.length <= 1) return;
    setPoultryBlocks((prev) => prev.filter((_, i) => i !== idx));
  };

  const totalPoultryBirds = poultryBlocks.reduce((acc, b) => acc + (Number(b.quantity) || 0), 0);

  // Save animal or poultry batch
  const handleSave = async () => {
    setBusy(true);
    try {
      if (selectedSpecies === 'Poultry') {
        // Validate blocks
        const names = new Set();
        for (const b of poultryBlocks) {
          const trimmed = b.blockName.trim();
          if (!trimmed) throw new Error('Every poultry block must have a name.');
          if (names.has(trimmed.toLowerCase())) throw new Error(`Duplicate block name: "${trimmed}".`);
          names.add(trimmed.toLowerCase());
          if (!b.quantity || Number(b.quantity) <= 0) throw new Error(`Invalid bird count for ${trimmed}.`);
        }

        // Add each block
        for (const b of poultryBlocks) {
          const blockTag = b.blockName.trim();
          await addLivestock({
            species: 'Poultry',
            category: 'Poultry',
            registrationType: 'batch',
            tagNumber: blockTag,
            billaNumber: blockTag,
            name: `${blockTag} (${b.quantity} birds)`,
            animalName: `${blockTag} (${b.quantity} birds)`,
            breed: b.breed,
            quantity: Number(b.quantity),
            numberOfBirds: Number(b.quantity),
            healthStatus: b.healthStatus,
            status: 'active',
            createdAt: new Date().toISOString(),
          });
        }
        Alert.alert('Poultry Blocks Registered', `${poultryBlocks.length} block(s) registered with total ${totalPoultryBirds} birds.`);
      } else {
        // Individual animal validation
        const prefix = { Cattle: 'CAT', Buffalo: 'BUF', Goat: 'GOA', Sheep: 'SHP' }[selectedSpecies] || 'LIV';
        const finalTag = tagNumber.trim() || `${prefix}-${String(Date.now()).slice(-6)}`;
        const payload = {
          species: selectedSpecies,
          category: selectedSpecies,
          registrationType: 'individual',
          tagNumber: finalTag,
          billaNumber: finalTag,
          name: animalName.trim() || `${selectedSpecies} ${finalTag}`,
          animalName: animalName.trim() || `${selectedSpecies} ${finalTag}`,
          breed,
          gender,
          sex: gender,
          ageGroup,
          age: ageGroup.includes('Below') ? 0.5 : ageGroup.includes('1–2') ? 1.5 : ageGroup.includes('3–5') ? 4 : ageGroup.includes('6–10') ? 8 : 11,
          healthStatus,
          status: 'active',
          createdAt: new Date().toISOString(),
        };

        if (editingAnimal) {
          const id = editingAnimal.id || editingAnimal._recordId || editingAnimal._id;
          await updateLivestock({ ...editingAnimal, ...payload, id });
          Alert.alert('Livestock Updated', `${finalTag} has been updated.`);
        } else {
          await addLivestock(payload);
          Alert.alert('Livestock Registered', `${selectedSpecies} registered with tag ${finalTag}.`);
        }
      }

      setShowAddModal(false);
      resetForm();
      if (refresh) await refresh();
    } catch (e) {
      Alert.alert('Could not save livestock', e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = (item) => {
    const id = item.id || item._recordId || item._id;
    const label = item.billaNumber || item.tagNumber || item.name || 'this animal';
    Alert.alert(
      'Delete Livestock Record',
      `Are you sure you want to remove ${label} from your registered herd? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteLivestock(id);
              if (refresh) await refresh();
              Alert.alert('Deleted', `${label} was removed.`);
            } catch (e) {
              Alert.alert('Delete failed', e.message);
            }
          },
        },
      ]
    );
  };

  // Filtered livestock list
  const filteredLivestock = useMemo(() => {
    return activeAnimals.filter((item) => {
      // Species filter
      if (activeSpeciesTab !== 'All' && (item.species || item.category) !== activeSpeciesTab) {
        return false;
      }
      // Gender filter
      if (filterGender !== 'All' && (item.gender || item.sex) !== filterGender) {
        return false;
      }
      // Health filter
      if (filterHealth !== 'All' && item.healthStatus !== filterHealth) {
        return false;
      }
      // Breed filter
      if (filterBreed !== 'All' && item.breed !== filterBreed) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const str = [
          item.name,
          item.animalName,
          item.tagNumber,
          item.billaNumber,
          item.species,
          item.category,
          item.breed,
          item.healthStatus,
        ].filter(Boolean).join(' ').toLowerCase();
        if (!str.includes(q)) return false;
      }
      return true;
    });
  }, [activeAnimals, activeSpeciesTab, filterGender, filterHealth, filterBreed, searchQuery]);

  // Species counts
  const countsBySpecies = useMemo(() => {
    const c = { All: activeAnimals.length, Cattle: 0, Buffalo: 0, Goat: 0, Sheep: 0, Poultry: 0 };
    activeAnimals.forEach((a) => {
      const sp = a.species || a.category;
      if (c[sp] !== undefined) c[sp]++;
    });
    return c;
  }, [activeAnimals]);

  return (
    <AppScreen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Button kind="secondary" title="← Dashboard" onPress={onBack} style={{ minHeight: 38 }} />
        <Button title="＋ Add Livestock" onPress={openAdd} style={{ minHeight: 38 }} />
      </View>

      <Title sub="Manage individual cattle, buffalo, goat, sheep, and poultry flock blocks.">
        My Livestock ({activeAnimals.length})
      </Title>

      {/* SPECIES CATEGORY TABS */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {SPECIES.map((sp) => {
            const count = countsBySpecies[sp] || 0;
            const isActive = activeSpeciesTab === sp;
            return (
              <Pressable
                key={sp}
                onPress={() => {
                  setActiveSpeciesTab(sp);
                  setFilterBreed('All');
                }}
                style={[s.speciesTab, isActive && s.speciesTabActive]}
              >
                <Text style={{ fontSize: 14 }}>{sp === 'All' ? '🐾' : SPECIES_ICONS[sp]}</Text>
                <Text style={[s.speciesTabText, isActive && s.speciesTabTextActive]}>
                  {sp} ({count})
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {/* SEARCH AND FILTERS */}
      <Card style={{ padding: 12, marginBottom: 12 }}>
        <Field
          label=""
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="🔍 Search tag, name, breed, status..."
        />

        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
          {/* Gender Filter */}
          <View style={{ flex: 1, minWidth: 100 }}>
            <Text style={s.filterMiniLabel}>GENDER</Text>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {['All', 'Female', 'Male'].map((g) => (
                <Pressable
                  key={g}
                  onPress={() => setFilterGender(g)}
                  style={[s.filterChip, filterGender === g && s.filterChipActive]}
                >
                  <Text style={[s.filterChipText, filterGender === g && { color: '#fff' }]}>{g}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Health Filter */}
          <View style={{ flex: 1, minWidth: 140 }}>
            <Text style={s.filterMiniLabel}>HEALTH</Text>
            <View style={{ flexDirection: 'row', gap: 4, flexWrap: 'wrap' }}>
              {['All', 'Healthy', 'Under Treatment'].map((h) => (
                <Pressable
                  key={h}
                  onPress={() => setFilterHealth(h)}
                  style={[s.filterChip, filterHealth === h && s.filterChipActive]}
                >
                  <Text style={[s.filterChipText, filterHealth === h && { color: '#fff' }]}>{h}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        {(searchQuery || filterGender !== 'All' || filterHealth !== 'All' || filterBreed !== 'All') && (
          <Pressable
            onPress={() => {
              setSearchQuery('');
              setFilterGender('All');
              setFilterHealth('All');
              setFilterBreed('All');
            }}
            style={{ alignSelf: 'flex-end', marginTop: 8 }}
          >
            <Text style={{ fontSize: 11, fontWeight: '800', color: C.primary }}>Clear filters ✕</Text>
          </Pressable>
        )}
      </Card>

      {/* LIVESTOCK CARDS LIST */}
      {filteredLivestock.length === 0 ? (
        <Empty
          title="No livestock found"
          text="No animals match your selected filters. Tap 'Add Livestock' to register."
        />
      ) : (
        filteredLivestock.map((item, index) => {
          const isPoultry = item.species === 'Poultry' || item.category === 'Poultry';
          const tag = item.billaNumber || item.tagNumber || `ID-${index + 1}`;
          const isHealthy = (item.healthStatus || 'Healthy').toLowerCase() === 'healthy';
          const isTreatment = (item.healthStatus || '').toLowerCase().includes('treatment');

          return (
            <Card key={item.id || item._recordId || item._id || index} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={{ fontSize: 18 }}>{SPECIES_ICONS[item.species] || '🐾'}</Text>
                    <Text style={s.animalTag}>{tag}</Text>
                    {isPoultry && (
                      <View style={s.poultryBadge}>
                        <Text style={s.poultryBadgeText}>{item.quantity || item.numberOfBirds || 1} Birds</Text>
                      </View>
                    )}
                  </View>
                  <Text style={s.animalName}>{item.name || item.animalName || `${item.species} - ${tag}`}</Text>
                  <Text style={s.animalMeta}>
                    {[item.species, item.breed, !isPoultry && (item.gender || item.sex), !isPoultry && (item.ageGroup || (item.age ? `${item.age} yr` : ''))].filter(Boolean).join(' • ')}
                  </Text>
                </View>

                <Pill tone={isHealthy ? 'green' : isTreatment ? 'red' : 'amber'}>
                  {item.healthStatus || 'Active'}
                </Pill>
              </View>

              {/* ACTION BUTTONS ROW */}
              <View style={s.itemActionRow}>
                <Pressable onPress={() => handleDelete(item)} style={s.iconActionBtn}>
                  <Text style={{ fontSize: 14, color: '#DC2626' }}>🗑️ Delete</Text>
                </Pressable>
                <Pressable onPress={() => openEdit(item)} style={s.iconActionBtn}>
                  <Text style={{ fontSize: 14, color: '#334155' }}>✏️ Edit</Text>
                </Pressable>
                <Pressable onPress={() => onSelectAnimal(item)} style={[s.iconActionBtn, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: C.primary }}>View Profile →</Text>
                </Pressable>
              </View>
            </Card>
          );
        })
      )}

      {/* ADD / EDIT LIVESTOCK MODAL */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={s.modalSheet}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>{editingAnimal ? 'Edit Animal' : 'Add Livestock'}</Text>
              <Pressable onPress={() => setShowAddModal(false)}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: '#64748B' }}>✕</Text>
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
              {/* SPECIES SELECTION */}
              {!editingAnimal && (
                <>
                  <Text style={s.formSectionLabel}>1. SPECIES CATEGORY</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                    {['Cattle', 'Buffalo', 'Goat', 'Sheep', 'Poultry'].map((sp) => (
                      <Pressable
                        key={sp}
                        onPress={() => {
                          setSelectedSpecies(sp);
                          if (BREEDS[sp]) setBreed(BREEDS[sp][0]);
                        }}
                        style={[s.speciesChip, selectedSpecies === sp && s.speciesChipActive]}
                      >
                        <Text style={{ fontSize: 16 }}>{SPECIES_ICONS[sp]}</Text>
                        <Text style={[s.speciesChipText, selectedSpecies === sp && { color: '#fff' }]}>{sp}</Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              )}

              {/* NON-POULTRY FORM */}
              {selectedSpecies !== 'Poultry' ? (
                <>
                  <Text style={s.formSectionLabel}>2. ANIMAL IDENTITY & DETAILS</Text>
                  <Field
                    label="Official Tag / Billa Number"
                    value={tagNumber}
                    onChangeText={setTagNumber}
                    placeholder="Leave blank to auto-generate"
                  />
                  <Field
                    label="Animal Name (Optional)"
                    value={animalName}
                    onChangeText={setAnimalName}
                    placeholder="e.g. Ganga, Laxmi"
                  />

                  {/* Breed */}
                  <Text style={s.inputLabel}>BREED</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {(BREEDS[selectedSpecies] || ['Other']).map((b) => (
                        <Pressable
                          key={b}
                          onPress={() => setBreed(b)}
                          style={[s.optionChip, breed === b && s.optionChipActive]}
                        >
                          <Text style={[s.optionChipText, breed === b && { color: '#fff' }]}>{b}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </ScrollView>

                  {/* Gender */}
                  <Text style={s.inputLabel}>GENDER</Text>
                  <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                    {['Female', 'Male'].map((g) => (
                      <Pressable
                        key={g}
                        onPress={() => setGender(g)}
                        style={[s.optionChip, { flex: 1 }, gender === g && s.optionChipActive]}
                      >
                        <Text style={[s.optionChipText, gender === g && { color: '#fff' }]}>{g}</Text>
                      </Pressable>
                    ))}
                  </View>

                  {/* Age Bracket */}
                  <Text style={s.inputLabel}>AGE BRACKET</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                    {AGE_BRACKETS.map((ab) => (
                      <Pressable
                        key={ab}
                        onPress={() => setAgeGroup(ab)}
                        style={[s.optionChip, ageGroup === ab && s.optionChipActive]}
                      >
                        <Text style={[s.optionChipText, ageGroup === ab && { color: '#fff' }]}>{ab}</Text>
                      </Pressable>
                    ))}
                  </View>

                  {/* Health Status */}
                  <Text style={s.inputLabel}>HEALTH STATUS</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                    {HEALTH_STATUSES.map((hs) => (
                      <Pressable
                        key={hs}
                        onPress={() => setHealthStatus(hs)}
                        style={[s.optionChip, healthStatus === hs && s.optionChipActive]}
                      >
                        <Text style={[s.optionChipText, healthStatus === hs && { color: '#fff' }]}>{hs}</Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              ) : (
                /* POULTRY BATCH FORM */
                <>
                  <Text style={s.formSectionLabel}>2. POULTRY FLOCK / BLOCK REGISTRATION</Text>
                  <Text style={{ fontSize: 12, color: C.muted, marginBottom: 10 }}>
                    Register poultry by batch blocks. Each block maintains live bird counts.
                  </Text>

                  {poultryBlocks.map((blk, idx) => (
                    <Card key={idx} style={{ backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', marginBottom: 10 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <Text style={{ fontSize: 13, fontWeight: '900', color: C.ink }}>Block #{idx + 1}</Text>
                        {poultryBlocks.length > 1 && (
                          <Pressable onPress={() => removePoultryBlock(idx)}>
                            <Text style={{ fontSize: 12, color: '#DC2626', fontWeight: '800' }}>Remove Block</Text>
                          </Pressable>
                        )}
                      </View>

                      <Field
                        label="Block Name"
                        value={blk.blockName}
                        onChangeText={(v) => updatePoultryBlock(idx, 'blockName', v)}
                        placeholder="e.g. Block A, Shed 1"
                      />
                      <Field
                        label="Number of Birds"
                        value={blk.quantity}
                        onChangeText={(v) => updatePoultryBlock(idx, 'quantity', v)}
                        keyboardType="number-pad"
                        placeholder="e.g. 50"
                      />

                      <Text style={s.inputLabel}>BREED / TYPE</Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                        {BREEDS.Poultry.map((pBreed) => (
                          <Pressable
                            key={pBreed}
                            onPress={() => updatePoultryBlock(idx, 'breed', pBreed)}
                            style={[s.optionChip, blk.breed === pBreed && s.optionChipActive]}
                          >
                            <Text style={[s.optionChipText, blk.breed === pBreed && { color: '#fff' }]}>{pBreed}</Text>
                          </Pressable>
                        ))}
                      </View>
                    </Card>
                  ))}

                  <Button kind="secondary" title="＋ Add Another Block" onPress={addPoultryBlock} style={{ marginBottom: 12 }} />

                  <Card style={{ backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }}>
                    <Text style={{ fontSize: 13, fontWeight: '900', color: '#065F46' }}>
                      Total Birds to Register: {totalPoultryBirds}
                    </Text>
                  </Card>
                </>
              )}

              <Button
                title={busy ? 'Saving…' : editingAnimal ? 'Update Animal' : 'Register Livestock'}
                onPress={handleSave}
                disabled={busy}
                style={{ marginTop: 14 }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  speciesTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  speciesTabActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  speciesTabText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#475569',
  },
  speciesTabTextActive: {
    color: '#FFFFFF',
  },
  filterMiniLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: '#64748B',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  filterChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#334155',
  },
  animalTag: {
    fontSize: 14,
    fontWeight: '900',
    color: C.ink,
  },
  poultryBadge: {
    backgroundColor: '#E0E7FF',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  poultryBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#3730A3',
  },
  animalName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginTop: 2,
  },
  animalMeta: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
  },
  itemActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  iconActionBtn: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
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
  formSectionLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: C.primary,
    letterSpacing: 0.6,
    marginBottom: 8,
    marginTop: 6,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: '#64748B',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  speciesChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  speciesChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  speciesChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
  },
  optionChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  optionChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  optionChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
  },
});
