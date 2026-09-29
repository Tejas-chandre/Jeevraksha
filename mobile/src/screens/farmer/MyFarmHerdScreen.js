import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppScreen, Button, Card, Field, Pill, Title } from '../../components/UI';
import { C } from '../../config/theme';
import { saveFarm } from '../../services/data';

const SPECIES_ICONS = { Cattle: '🐄', Buffalo: '🐃', Goat: '🐐', Sheep: '🐑', Poultry: '🐔' };

export default function MyFarmHerdScreen({
  bundle,
  user,
  onBack,
  onNavigate,
  refresh,
}) {
  const farmList = bundle.farm || [];
  const farm = farmList[0] || {};
  const userProfile = user?.profile || {};
  const livestock = Array.isArray(bundle.livestock) ? bundle.livestock : [];
  const activeLivestock = livestock.filter((a) => (a.status || 'active').toLowerCase() !== 'deceased');
  const healthReports = Array.isArray(bundle.health_reports) ? bundle.health_reports : [];
  const vaccinations = Array.isArray(bundle.vaccinations) ? bundle.vaccinations : [];
  const mortality = Array.isArray(bundle.mortality_reports) ? bundle.mortality_reports : [];

  // Edit Farm Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [farmName, setFarmName] = useState(farm.farmName || userProfile.farmName || 'My Farm');
  const [village, setVillage] = useState(farm.village || farm.villageArea || userProfile.village || '');
  const [district, setDistrict] = useState(farm.district || userProfile.district || '');
  const [state, setState] = useState(farm.state || userProfile.state || 'Maharashtra');
  const [pincode, setPincode] = useState(farm.pinCode || farm.pincode || userProfile.pincode || '');
  const [address, setAddress] = useState(farm.address || userProfile.address || '');
  const [busy, setBusy] = useState(false);

  // Herd counts
  const speciesCounts = { Cattle: 0, Buffalo: 0, Goat: 0, Sheep: 0, Poultry: 0 };
  let totalBirds = 0;

  activeLivestock.forEach((item) => {
    const sp = item.species || item.category || 'Cattle';
    if (sp === 'Poultry') {
      speciesCounts.Poultry++;
      totalBirds += Number(item.quantity || item.numberOfBirds || 1);
    } else if (speciesCounts[sp] !== undefined) {
      speciesCounts[sp]++;
    }
  });

  const healthyCount = activeLivestock.filter((a) => (a.healthStatus || 'Healthy').toLowerCase() === 'healthy').length;
  const underTreatmentCount = activeLivestock.filter((a) => (a.healthStatus || '').toLowerCase().includes('treatment')).length;
  const observationCount = activeLivestock.filter((a) => (a.healthStatus || '').toLowerCase().includes('observation')).length;
  const healthScore = activeLivestock.length > 0 ? Math.round((healthyCount / activeLivestock.length) * 100) : 100;

  // Recent health events
  const recentEvents = [
    ...healthReports.map((r) => ({
      type: 'Health Issue',
      title: `Case ${r.caseId || 'Reported'}`,
      date: r.symptomStartDate || r.createdAt?.slice(0, 10),
      desc: Array.isArray(r.symptoms) ? r.symptoms.join(', ') : 'Symptoms reported',
      badgeTone: 'amber',
    })),
    ...vaccinations.map((v) => ({
      type: 'Vaccination',
      title: `Vaccine: ${v.vaccineName}`,
      date: v.date,
      desc: `Administered to ${v.tagNumber || v.animalId}`,
      badgeTone: 'green',
    })),
    ...mortality.map((m) => ({
      type: 'Mortality',
      title: `Mortality Logged: ${m.species}`,
      date: m.dateOfDeath || m.createdAt?.slice(0, 10),
      desc: `Cause: ${m.probableCause || 'Reported'}`,
      badgeTone: 'red',
    })),
  ].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)).slice(0, 6);

  const handleSaveFarm = async () => {
    setBusy(true);
    try {
      await saveFarm({
        farmName: farmName.trim(),
        village: village.trim(),
        district: district.trim(),
        state: state.trim(),
        pinCode: pincode.trim(),
        address: address.trim(),
      });
      setShowEditModal(false);
      Alert.alert('Farm Updated', 'Farm facility profile has been saved.');
      if (refresh) await refresh();
    } catch (e) {
      Alert.alert('Could Not Save Farm', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen>
      <Button kind="secondary" title="← Dashboard" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 38 }} />

      <Title sub="Farm location, herd composition, health index & recent facility events.">
        My Farm / Herd
      </Title>

      {/* 1. FARM PROFILE CARD */}
      <Card style={{ borderLeftWidth: 4, borderLeftColor: C.primary, marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ fontSize: 20 }}>🏡</Text>
              <Text style={s.farmTitle}>{farm.farmName || userProfile.farmName || 'Registered Farm'}</Text>
            </View>
            <Text style={s.farmLocation}>
              {[farm.village || userProfile.village, farm.district || userProfile.district, farm.state || userProfile.state, farm.pinCode || userProfile.pincode].filter(Boolean).join(', ')}
            </Text>
            <Text style={s.farmRegDate}>
              Facility ID: {farm.id || farm._id || 'FARM-REGISTERED'}
            </Text>
          </View>
          <Button
            kind="ghost"
            title="Edit Farm"
            onPress={() => setShowEditModal(true)}
            style={{ minHeight: 34, paddingHorizontal: 10 }}
          />
        </View>
      </Card>

      {/* 2. OVERALL FARM HEALTH SCORE */}
      <Card style={[s.healthScoreCard, { borderColor: healthScore >= 80 ? '#A7F3D0' : '#FCA5A5' }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={s.healthScoreLabel}>OVERALL FARM HEALTH INDEX</Text>
            <Text style={[s.healthScoreVal, { color: healthScore >= 80 ? '#059669' : '#DC2626' }]}>
              {healthScore}%
            </Text>
            <Text style={s.healthScoreSub}>
              {healthyCount} healthy • {underTreatmentCount} in treatment • {observationCount} observation
            </Text>
          </View>
          <Pill tone={healthScore >= 80 ? 'green' : 'red'}>
            {healthScore >= 80 ? 'Optimal Herd' : 'Care Needed'}
          </Pill>
        </View>
      </Card>

      {/* 3. HERD COMPOSITION BREAKDOWN */}
      <Text style={s.sectionTitle}>Herd Composition</Text>
      <View style={s.compositionGrid}>
        {['Cattle', 'Buffalo', 'Goat', 'Sheep', 'Poultry'].map((sp) => {
          const count = speciesCounts[sp] || 0;
          return (
            <View key={sp} style={s.compTile}>
              <Text style={{ fontSize: 24 }}>{SPECIES_ICONS[sp]}</Text>
              <Text style={s.compVal}>
                {sp === 'Poultry' && totalBirds > 0 ? totalBirds : count}
              </Text>
              <Text style={s.compLabel}>{sp}</Text>
              {sp === 'Poultry' && totalBirds > 0 ? (
                <Text style={s.compSub}>{count} Blocks</Text>
              ) : null}
            </View>
          );
        })}
      </View>

      {/* 4. RECENT HEALTH & FACILITY EVENTS */}
      <Text style={s.sectionTitle}>Recent Health & Facility Events</Text>
      {recentEvents.length === 0 ? (
        <Card style={{ alignItems: 'center', padding: 20 }}>
          <Text style={{ fontSize: 20 }}>📋</Text>
          <Text style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>No recent health incidents logged.</Text>
        </Card>
      ) : (
        <View style={{ gap: 8, marginBottom: 14 }}>
          {recentEvents.map((evt, idx) => (
            <Card key={idx} style={{ padding: 12, marginBottom: 0 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <Text style={s.evtDate}>{evt.date || 'Recent'}</Text>
                  <Text style={s.evtTitle}>{evt.title}</Text>
                  <Text style={s.evtDesc}>{evt.desc}</Text>
                </View>
                <Pill tone={evt.badgeTone}>{evt.type}</Pill>
              </View>
            </Card>
          ))}
        </View>
      )}

      {/* 5. QUICK ACTIONS */}
      <Text style={s.sectionTitle}>Farm Quick Actions</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 20 }}>
        <Button
          title="＋ Report Issue"
          onPress={() => onNavigate('report-health')}
          style={{ flex: 1, minHeight: 40 }}
        />
        <Button
          kind="secondary"
          title="🐄 Add Livestock"
          onPress={() => onNavigate('livestock')}
          style={{ flex: 1, minHeight: 40 }}
        />
      </View>

      {/* EDIT FARM MODAL */}
      <Modal visible={showEditModal} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={s.modalSheet}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Edit Farm Profile</Text>
              <Pressable onPress={() => setShowEditModal(false)}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: '#64748B' }}>✕</Text>
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
              <Field label="Farm Name" value={farmName} onChangeText={setFarmName} />
              <Field label="Village / Farm Area" value={village} onChangeText={setVillage} />
              <Field label="District" value={district} onChangeText={setDistrict} />
              <Field label="State" value={state} onChangeText={setState} />
              <Field label="PIN Code" value={pincode} onChangeText={setPincode} keyboardType="number-pad" />
              <Field label="Street Address / Landmark" value={address} onChangeText={setAddress} />

              <Button
                title={busy ? 'Saving…' : 'Save Farm Profile'}
                onPress={handleSaveFarm}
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
  farmTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: C.ink,
  },
  farmLocation: {
    fontSize: 12,
    color: '#475569',
    marginTop: 2,
  },
  farmRegDate: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 4,
  },
  healthScoreCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  healthScoreLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  healthScoreVal: {
    fontSize: 26,
    fontWeight: '900',
    marginTop: 2,
  },
  healthScoreSub: {
    fontSize: 11,
    color: '#475569',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: C.ink,
    marginVertical: 10,
  },
  compositionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  compTile: {
    width: '31%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 10,
    alignItems: 'center',
  },
  compVal: {
    fontSize: 18,
    fontWeight: '900',
    color: C.ink,
    marginTop: 4,
  },
  compLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
    marginTop: 1,
  },
  compSub: {
    fontSize: 9,
    color: C.muted,
  },
  evtDate: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '700',
  },
  evtTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0F172A',
    marginTop: 2,
  },
  evtDesc: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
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
    maxHeight: '85%',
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
});
