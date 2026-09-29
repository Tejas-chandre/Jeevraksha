import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { AppScreen, Card, Title, Pill, Button, Field } from '../../components/UI';
import { fetchCases, fetchFollowUps, createFollowUp } from '../../services/data';

export default function VetFollowupsScreen({
  initialCase,
  onBack,
  onNavigate,
}) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const [followups, setFollowups] = useState([]);
  const [cases, setCases] = useState([]);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCase, setSelectedCase] = useState(initialCase || null);
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('');
  const [instructions, setInstructions] = useState('');
  const [error, setError] = useState(null);

  const loadData = async () => {
    try {
      setError(null);
      const [flwRes, casesRes] = await Promise.all([
        fetchFollowUps(),
        fetchCases(),
      ]);

      const flwList = Array.isArray(flwRes?.items) ? flwRes.items : (Array.isArray(flwRes?.data) ? flwRes.data : []);
      const caseList = Array.isArray(casesRes?.items) ? casesRes.items : (Array.isArray(casesRes?.data) ? casesRes.data : []);

      setFollowups(flwList);
      setCases(caseList);

      if (!selectedCase && caseList.length > 0) {
        setSelectedCase(caseList[0]);
      }
    } catch (e) {
      console.warn('Failed to load follow-ups:', e);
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

  const handleScheduleFollowup = async () => {
    if (!selectedCase) {
      return Alert.alert('Case Required', 'Select an authorized health case.');
    }
    if (!reason.trim()) {
      return Alert.alert('Reason Required', 'Enter a reason or objective for this follow-up.');
    }

    setBusy(true);
    try {
      const payload = {
        animalId: selectedCase.animalIds?.[0] || selectedCase.animalId,
        scheduledDate,
        reason: reason.trim(),
        instructions: instructions.trim(),
        status: 'SCHEDULED',
      };

      await createFollowUp(selectedCase.caseId, payload);
      Alert.alert('Follow-up Scheduled', 'Clinical re-check registered and dispatched to field queue.');
      setModalOpen(false);
      setReason('');
      setInstructions('');
      await loadData();
    } catch (e) {
      Alert.alert('Scheduling Error', e.message || 'Could not schedule follow-up.');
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
        <Button
          kind="primary"
          title="✚ Schedule Follow-up"
          onPress={() => setModalOpen(true)}
          style={{ minHeight: 36, marginLeft: 'auto' }}
        />
      </View>

      <Title sub="Manage clinical re-checks, post-treatment assessments & recovery validation.">
        Clinical Follow-ups
      </Title>

      {loading ? (
        <View style={s.centerBox}>
          <ActivityIndicator size="large" color="#16a34a" />
          <Text style={s.loadingText}>Loading scheduled follow-ups...</Text>
        </View>
      ) : error ? (
        <Card style={{ marginHorizontal: 4, padding: 16, backgroundColor: '#fef2f2', borderColor: '#fecaca', borderWidth: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#b91c1c', marginBottom: 4 }}>Unable to load follow-ups</Text>
          <Text style={{ fontSize: 13, color: '#7f1d1d', marginBottom: 12 }}>{error}</Text>
          <Button kind="secondary" title="Retry" onPress={loadData} />
        </Card>
      ) : (
        <ScrollView
          contentContainerStyle={{ gap: 12, paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#16a34a']} />}
        >
          {followups.length === 0 ? (
            <Card style={s.emptyCard}>
              <Text style={s.emptyIcon}>↻</Text>
              <Text style={s.emptyTitle}>No Scheduled Follow-ups</Text>
              <Text style={s.emptySub}>All clinical cases are up-to-date. Tap '+ Schedule' to create a visit.</Text>
            </Card>
          ) : (
            followups.map((item, idx) => {
              const id = item.followUpId || item.id || `FLW-${idx}`;
              const isCompleted = item.status === 'COMPLETED' || item.status === 'Completed';
              return (
                <Card key={id} style={s.itemCard}>
                  <View style={s.rowBetween}>
                    <Text style={s.itemCase}>Case: {item.caseId}</Text>
                    <Pill tone={isCompleted ? 'green' : 'blue'}>
                      {item.status || 'SCHEDULED'}
                    </Pill>
                  </View>

                  <Text style={s.itemReason}>📋 {item.reason || 'Clinical Re-check'}</Text>
                  <Text style={s.itemMeta}>
                    Scheduled: {item.scheduledDate ? new Date(item.scheduledDate).toLocaleDateString() : 'Pending'} • Animal: {item.animalId || 'Herd'}
                  </Text>
                  {item.instructions && (
                    <Text style={s.itemNotes}>Instructions: {item.instructions}</Text>
                  )}
                </Card>
              );
            })
          )}
        </ScrollView>
      )}

      {/* SCHEDULE MODAL */}
      <Modal visible={modalOpen} animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <AppScreen>
          <View style={s.modalNav}>
            <Button kind="secondary" title="✕ Cancel" onPress={() => setModalOpen(false)} style={{ minHeight: 36 }} />
          </View>

          <Title sub="Schedule a clinical follow-up or field visit for an active case.">
            Schedule Clinical Follow-up
          </Title>

          <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 32 }}>
            <Card>
              <Text style={s.sectionHeader}>Select Case</Text>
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
            </Card>

            <Card>
              <Text style={s.sectionHeader}>Follow-up Plan</Text>
              <Field
                label="Scheduled Date (YYYY-MM-DD)"
                value={scheduledDate}
                onChangeText={setScheduledDate}
              />
              <Field
                label="Clinical Objective / Reason"
                placeholder="e.g. Verify mastitis recovery, inspect surgical site"
                value={reason}
                onChangeText={setReason}
              />
              <Field
                label="Field Instructions for Para-vet"
                placeholder="Temperature check, administer booster, evaluate mobility..."
                value={instructions}
                onChangeText={setInstructions}
              />

              <Button
                kind="primary"
                title={busy ? 'Saving...' : '💾 Schedule Follow-up'}
                onPress={handleScheduleFollowup}
                disabled={busy}
                style={{ marginTop: 8 }}
              />
            </Card>
          </ScrollView>
        </AppScreen>
      </Modal>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  centerBox: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: '#64748b',
  },
  emptyCard: {
    padding: 32,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  emptyIcon: {
    fontSize: 32,
    marginBottom: 6,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
  },
  emptySub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
    textAlign: 'center',
  },
  itemCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemCase: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  itemReason: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 6,
  },
  itemMeta: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  itemNotes: {
    fontSize: 12,
    color: '#475569',
    marginTop: 4,
    fontStyle: 'italic',
  },
  modalNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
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
  },
  caseChipTextActive: {
    color: '#ffffff',
  },
});
