import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppScreen, Button, Card, Pill, Title } from '../../components/UI';
import { C } from '../../config/theme';
import { getAnimalHistory, updateLivestock } from '../../services/data';

const ROLE_BADGE = {
  farmer: { bg: '#ECFDF5', border: '#A7F3D0', ink: '#065F46', label: 'Farmer' },
  veterinarian: { bg: '#EFF6FF', border: '#BFDBFE', ink: '#1E40AF', label: 'Veterinarian' },
  paraveterinary: { bg: '#FDF4FF', border: '#F0ABFC', ink: '#86198F', label: 'Paraveterinary Worker' },
  laboratory: { bg: '#FEF3C7', border: '#FDE68A', ink: '#92400E', label: 'Laboratory Officer' },
};

export default function AnimalProfileScreen({
  animal,
  bundle,
  onBack,
  onReportIssue,
  onRequestVet,
  refresh,
}) {
  const [historyData, setHistoryData] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [busyAction, setBusyAction] = useState(false);

  const animalId = animal.animalId || animal._recordId || animal.id || animal._id;
  const tag = animal.billaNumber || animal.tagNumber || '—';
  const isPoultry = animal.species === 'Poultry' || animal.category === 'Poultry';

  useEffect(() => {
    let active = true;
    if (!animalId) return;

    setLoadingHistory(true);
    setHistoryError('');

    getAnimalHistory(animalId)
      .then((data) => {
        if (active) setHistoryData(data);
      })
      .catch((err) => {
        if (active) setHistoryError(err?.message || 'Could not load clinical history.');
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });

    return () => {
      active = false;
    };
  }, [animalId]);

  // Extract counts and timeline
  const cases = historyData?.cases || [];
  const treatments = historyData?.treatments || [];
  const vaccinations = historyData?.vaccinations || [];
  const samples = historyData?.samples || [];
  const timeline = historyData?.timeline || [];

  // Logged symptoms across historical cases
  const loggedSymptoms = Array.from(
    new Set(
      cases
        .flatMap((c) => (Array.isArray(c.symptoms) ? c.symptoms : c.symptoms ? [c.symptoms] : []))
        .filter(Boolean)
    )
  );

  // Deactivate animal
  const handleDeactivate = () => {
    Alert.alert(
      'Deactivate Animal Record',
      `Deactivating will archive ${tag}. You can reactivate anytime. Proceed?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deactivate',
          style: 'destructive',
          onPress: async () => {
            setBusyAction(true);
            try {
              await updateLivestock({ ...animal, status: 'inactive' });
              if (refresh) await refresh();
              Alert.alert('Deactivated', `${tag} has been archived.`);
              onBack();
            } catch (e) {
              Alert.alert('Action failed', e.message);
            } finally {
              setBusyAction(false);
            }
          },
        },
      ]
    );
  };

  return (
    <AppScreen>
      <Button kind="secondary" title="← Back to My Livestock" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 38 }} />

      {/* HEADER CARD */}
      <Card style={{ borderLeftWidth: 4, borderLeftColor: C.primary, marginTop: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontSize: 24 }}>{animal.species === 'Poultry' ? '🐔' : '🐄'}</Text>
              <Text style={s.tagHeader}>{tag}</Text>
            </View>
            <Text style={s.animalSubHeader}>{animal.name || animal.animalName || `${animal.species} (${animal.breed})`}</Text>
            <Text style={s.animalMetaText}>
              {[animal.species, animal.breed, !isPoultry && (animal.gender || animal.sex), isPoultry ? `${animal.quantity || animal.numberOfBirds || 1} Birds` : (animal.ageGroup || (animal.age ? `${animal.age} yr` : ''))].filter(Boolean).join(' • ')}
            </Text>
          </View>
          <Pill tone={(animal.healthStatus || 'Healthy').toLowerCase() === 'healthy' ? 'green' : 'red'}>
            {animal.healthStatus || 'Healthy'}
          </Pill>
        </View>

        {/* QUICK STATS TILES */}
        <View style={s.summaryGrid}>
          <View style={s.summaryTile}>
            <Text style={s.tileLabel}>REGISTERED</Text>
            <Text style={s.tileVal}>{(animal.createdAt || animal.registrationDate || 'Recent').slice(0, 10)}</Text>
          </View>
          <View style={s.summaryTile}>
            <Text style={s.tileLabel}>STATUS</Text>
            <Text style={[s.tileVal, { color: C.primary }]}>{animal.status || 'Active'}</Text>
          </View>
          <View style={s.summaryTile}>
            <Text style={s.tileLabel}>BREED</Text>
            <Text style={s.tileVal}>{animal.breed || 'Standard'}</Text>
          </View>
          <View style={s.summaryTile}>
            <Text style={s.tileLabel}>VILLAGE</Text>
            <Text style={s.tileVal}>{animal.village || animal.location?.village || 'Farm Shed'}</Text>
          </View>
        </View>

        {/* ACTION BUTTONS */}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
          <Button
            title="＋ Report Health Issue"
            onPress={() => onReportIssue(animal)}
            style={{ flex: 1, minHeight: 40 }}
          />
          <Button
            kind="secondary"
            title="🩺 Request Vet"
            onPress={() => onRequestVet(animal)}
            style={{ flex: 1, minHeight: 40 }}
          />
        </View>

        <Pressable onPress={handleDeactivate} disabled={busyAction} style={{ alignSelf: 'center', marginTop: 10 }}>
          <Text style={{ fontSize: 11, fontWeight: '800', color: '#DC2626' }}>
            {busyAction ? 'Archiving…' : '📦 Deactivate / Archive Animal'}
          </Text>
        </Pressable>
      </Card>

      {/* LOGGED SYMPTOMS BANNER */}
      {loggedSymptoms.length > 0 && (
        <Card style={s.symptomsBanner}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <Text style={{ fontSize: 16 }}>⚠️</Text>
            <Text style={s.symptomsTitle}>Previously Logged Symptoms</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {loggedSymptoms.map((sym, i) => (
              <View key={i} style={s.symptomPill}>
                <Text style={s.symptomPillText}>{sym}</Text>
              </View>
            ))}
          </View>
        </Card>
      )}

      {/* 6 CLINICAL RECORD COUNTERS */}
      <Text style={s.sectionHeader}>Clinical Overview</Text>
      <View style={s.countersGrid}>
        <View style={s.counterBox}>
          <Text style={s.counterVal}>{cases.length}</Text>
          <Text style={s.counterLabel}>Health Cases</Text>
        </View>
        <View style={s.counterBox}>
          <Text style={s.counterVal}>{treatments.length}</Text>
          <Text style={s.counterLabel}>Treatments / Rx</Text>
        </View>
        <View style={s.counterBox}>
          <Text style={s.counterVal}>{vaccinations.length}</Text>
          <Text style={s.counterLabel}>Vaccinations</Text>
        </View>
        <View style={s.counterBox}>
          <Text style={s.counterVal}>{samples.length}</Text>
          <Text style={s.counterLabel}>Lab Reports</Text>
        </View>
      </View>

      {/* COMPLETE CHRONOLOGICAL CLINICAL TIMELINE */}
      <Text style={s.sectionHeader}>Chronological Clinical Timeline</Text>
      {loadingHistory ? (
        <Card style={{ alignItems: 'center', padding: 24 }}>
          <ActivityIndicator color={C.primary} />
          <Text style={{ marginTop: 8, color: C.muted, fontSize: 12, fontWeight: '700' }}>
            Loading clinical records from backend…
          </Text>
        </Card>
      ) : historyError ? (
        <Card style={{ backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' }}>
          <Text style={{ color: '#991B1B', fontWeight: '800', fontSize: 12 }}>{historyError}</Text>
        </Card>
      ) : timeline.length === 0 ? (
        <Card style={{ alignItems: 'center', padding: 24, borderStyle: 'dashed' }}>
          <Text style={{ fontSize: 24 }}>📋</Text>
          <Text style={{ fontWeight: '800', marginTop: 8, color: '#334155' }}>No clinical history yet</Text>
          <Text style={{ color: '#64748B', fontSize: 11, textAlign: 'center', marginTop: 4 }}>
            Vaccinations, clinical health reports, and veterinary treatments for this animal will be documented here.
          </Text>
        </Card>
      ) : (
        <View style={{ gap: 10, marginBottom: 20 }}>
          {timeline.map((event, idx) => {
            const roleKey = String(event.actorRole || event.role || 'farmer').toLowerCase();
            const badge = ROLE_BADGE[roleKey] || ROLE_BADGE.farmer;

            return (
              <Card key={event.id || idx} style={s.timelineCard}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.timelineDate}>{event.date || event.timestamp?.slice(0, 10) || 'Recent'}</Text>
                    <Text style={s.timelineEventTitle}>{event.title || event.eventType || event.type || 'Clinical Event'}</Text>
                  </View>
                  <View style={[s.actorBadge, { backgroundColor: badge.bg, borderColor: badge.border }]}>
                    <Text style={[s.actorBadgeText, { color: badge.ink }]}>{badge.label}</Text>
                  </View>
                </View>

                {event.description ? <Text style={s.timelineDesc}>{event.description}</Text> : null}

                {event.diagnosis ? (
                  <View style={{ marginTop: 6, backgroundColor: '#F8FAFC', padding: 8, borderRadius: 8 }}>
                    <Text style={{ fontSize: 11, fontWeight: '800', color: '#0F172A' }}>
                      Diagnosis: {event.diagnosis}
                    </Text>
                  </View>
                ) : null}

                {event.medicine || event.drug ? (
                  <Text style={{ fontSize: 11, color: '#059669', fontWeight: '700', marginTop: 4 }}>
                    Prescription: {event.medicine || event.drug} ({event.dose || 'Standard dose'})
                  </Text>
                ) : null}
              </Card>
            );
          })}
        </View>
      )}
    </AppScreen>
  );
}

const s = StyleSheet.create({
  tagHeader: {
    fontSize: 22,
    fontWeight: '900',
    color: C.ink,
  },
  animalSubHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: '#334155',
    marginTop: 2,
  },
  animalMetaText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  summaryTile: {
    flex: 1,
    minWidth: '46%',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 8,
  },
  tileLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: '#64748B',
  },
  tileVal: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  symptomsBanner: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    marginTop: 10,
    padding: 12,
  },
  symptomsTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#92400E',
  },
  symptomPill: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  symptomPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#78350F',
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '900',
    color: C.ink,
    marginTop: 16,
    marginBottom: 8,
  },
  countersGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  counterBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
  },
  counterVal: {
    fontSize: 18,
    fontWeight: '900',
    color: C.primary,
  },
  counterLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: C.muted,
    marginTop: 2,
    textAlign: 'center',
  },
  timelineCard: {
    borderLeftWidth: 3,
    borderLeftColor: C.primary,
    padding: 12,
    marginBottom: 0,
  },
  timelineDate: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '700',
  },
  timelineEventTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0F172A',
    marginTop: 2,
  },
  timelineDesc: {
    fontSize: 11,
    color: '#475569',
    marginTop: 4,
    lineHeight: 16,
  },
  actorBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  actorBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
});
