import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { AppScreen, Card, Title, Pill, Button } from '../../components/UI';
import { fetchCases, evaluateCaseRisk, transitionCaseStatus } from '../../services/data';

export default function VetCasesScreen({
  initialCase,
  initialFilter,
  onNavigate,
  onBack,
}) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [cases, setCases] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialFilter === 'active' ? 'ACTIVE' : (initialFilter === 'pending' ? 'PENDING' : 'ALL'));
  const [priorityFilter, setPriorityFilter] = useState(initialFilter === 'urgent' ? 'HIGH' : 'ALL');

  const [selectedCase, setSelectedCase] = useState(initialCase || null);
  const [evaluatingRisk, setEvaluatingRisk] = useState(false);
  const [riskResult, setRiskResult] = useState(null);
  const [transitioning, setTransitioning] = useState(false);

  const loadCases = async () => {
    try {
      setError(null);
      const res = await fetchCases();
      const list = Array.isArray(res?.items) ? res.items : (Array.isArray(res?.data) ? res.data : []);
      setCases(list);
    } catch (e) {
      console.warn('Failed to load vet cases:', e);
      setError(e.message || 'Unable to load clinical cases from server.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadCases();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadCases();
  };

  // Filter cases
  const filteredCases = cases.filter(c => {
    const rawStatus = String(c?.status || '').toUpperCase();
    if (statusFilter === 'ACTIVE' && ['RESOLVED', 'CLOSED'].includes(rawStatus)) return false;
    if (statusFilter === 'PENDING' && !['REPORTED', 'TRIAGED', 'NEW', 'DIAGNOSIS_PENDING'].includes(rawStatus)) return false;
    if (statusFilter === 'RESOLVED' && !['RESOLVED', 'CLOSED'].includes(rawStatus)) return false;

    const rawPriority = String(c?.priority || c?.severity || '').toUpperCase();
    if (priorityFilter === 'HIGH' && !['CRITICAL', 'HIGH', 'URGENT'].includes(rawPriority)) return false;
    if (priorityFilter === 'MEDIUM' && rawPriority !== 'MEDIUM') return false;

    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const id = String(c.caseId || '').toLowerCase();
    const farmer = String(c.data?.farmerName || c.farmerName || '').toLowerCase();
    const animal = String(c.animalIds?.[0] || c.animalId || '').toLowerCase();
    const village = String(c.location?.village || c.data?.village || '').toLowerCase();
    const species = String(c.species || '').toLowerCase();

    return id.includes(q) || farmer.includes(q) || animal.includes(q) || village.includes(q) || species.includes(q);
  });

  // Trigger ML Disease Risk
  const handleRunRiskAssessment = async (c) => {
    setEvaluatingRisk(true);
    try {
      const res = await evaluateCaseRisk({
        caseId: c.caseId,
        animalId: c.animalIds?.[0] || c.animalId,
        symptoms: Array.isArray(c.symptoms) ? c.symptoms : (c.symptoms ? [c.symptoms] : []),
        mortalityCount: c.mortalityCount || 0,
      });
      setRiskResult(res);
      Alert.alert(
        'ML Risk Assessment Completed',
        `Top Flag: ${res?.disease || res?.topDisease || 'Undetermined'}\nRisk Level: ${res?.priority || res?.level || 'Medium'}\n\n*Notice: AI risk prediction assists clinical triage. Veterinarian diagnosis remains authoritative.`
      );
    } catch (e) {
      Alert.alert('Evaluation Failed', e.message || 'Could not reach ML risk model.');
    } finally {
      setEvaluatingRisk(false);
    }
  };

  // Status transition
  const handleTransition = async (caseId, nextStatus) => {
    setTransitioning(true);
    try {
      await transitionCaseStatus(caseId, nextStatus, 'Veterinarian clinical status progression');
      Alert.alert('Status Updated', `Case transitioned to ${nextStatus}.`);
      await loadCases();
      setSelectedCase(prev => prev ? { ...prev, status: nextStatus } : null);
    } catch (e) {
      Alert.alert('Update Failed', e.message || 'Could not update case status.');
    } finally {
      setTransitioning(false);
    }
  };

  const getPriorityTone = (pri) => {
    const p = String(pri || '').toUpperCase();
    if (p === 'CRITICAL' || p === 'HIGH' || p === 'URGENT') return 'red';
    if (p === 'MEDIUM') return 'amber';
    return 'blue';
  };

  return (
    <AppScreen>
      <View style={s.topNav}>
        {onBack && (
          <Button kind="secondary" title="← Back" onPress={onBack} style={{ minHeight: 36, alignSelf: 'flex-start' }} />
        )}
      </View>

      <Title sub="Manage assigned farmer health reports, syndromic presentations & clinical triage.">
        Health Case Management
      </Title>

      {/* SEARCH BAR */}
      <View style={s.searchBox}>
        <TextInput
          style={s.searchInput}
          placeholder="Search by Case ID, Farmer, Animal or Village..."
          placeholderTextColor="#94a3b8"
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')} style={s.clearBtn}>
            <Text style={s.clearBtnText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* STATUS & PRIORITY FILTER CHIPS */}
      <View style={s.filterRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
          {[
            { key: 'ALL', label: 'All Cases' },
            { key: 'ACTIVE', label: 'Active Care' },
            { key: 'PENDING', label: 'Pending Dx' },
            { key: 'RESOLVED', label: 'Resolved' },
          ].map(f => (
            <TouchableOpacity
              key={f.key}
              style={[s.chip, statusFilter === f.key && s.chipActive]}
              onPress={() => setStatusFilter(f.key)}
            >
              <Text style={[s.chipText, statusFilter === f.key && s.chipTextActive]}>{f.label}</Text>
            </TouchableOpacity>
          ))}
          <View style={s.divider} />
          {[
            { key: 'ALL', label: 'All Priorities' },
            { key: 'HIGH', label: '🚨 Urgent / High' },
          ].map(f => (
            <TouchableOpacity
              key={f.key}
              style={[s.chip, priorityFilter === f.key && s.chipActive]}
              onPress={() => setPriorityFilter(f.key)}
            >
              <Text style={[s.chipText, priorityFilter === f.key && s.chipTextActive]}>{f.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <View style={s.centerBox}>
          <ActivityIndicator size="large" color="#16a34a" />
          <Text style={s.loadingText}>Fetching cases from clinical ledger...</Text>
        </View>
      ) : error ? (
        <Card style={s.errorCard}>
          <Text style={s.errorTitle}>Error Loading Cases</Text>
          <Text style={s.errorBody}>{error}</Text>
          <Button kind="secondary" title="Retry" onPress={loadCases} style={{ marginTop: 12 }} />
        </Card>
      ) : filteredCases.length === 0 ? (
        <Card style={s.emptyCard}>
          <Text style={s.emptyIcon}>📂</Text>
          <Text style={s.emptyTitle}>No Clinical Cases Found</Text>
          <Text style={s.emptyDesc}>No health cases match the selected filters or search terms.</Text>
        </Card>
      ) : (
        <ScrollView
          contentContainerStyle={{ gap: 10, paddingBottom: 24 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#16a34a']} />}
        >
          {filteredCases.map(item => (
            <TouchableOpacity
              key={item.caseId || item._id}
              style={s.caseCard}
              onPress={() => setSelectedCase(item)}
            >
              <View style={s.cardHead}>
                <Text style={s.caseId}>{item.caseId}</Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Pill tone={getPriorityTone(item.priority || item.severity)}>
                    {item.priority || item.severity || 'MEDIUM'}
                  </Pill>
                  <Pill tone="blue">{item.status || 'REPORTED'}</Pill>
                </View>
              </View>

              <View style={s.cardBody}>
                <Text style={s.farmerName}>
                  👤 {item.data?.farmerName || item.farmerName || 'Registered Farmer'}
                </Text>
                <Text style={s.animalMeta}>
                  🐄 {item.species || 'Livestock'} • Tag: {item.animalIds?.[0] || item.animalId || 'Herd'} • {item.location?.village || item.data?.village || 'Field Area'}
                </Text>
                <Text style={s.symptomsText} numberOfLines={2}>
                  Symptoms: {Array.isArray(item.symptoms) ? item.symptoms.join(', ') : item.symptoms || item.data?.otherSymptomText || 'Under observation'}
                </Text>
              </View>

              <View style={s.cardFoot}>
                <Text style={s.dateText}>
                  Reported: {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Recent'}
                </Text>
                <Text style={s.openLink}>Open Clinical Dossier →</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* CLINICAL CASE DETAIL MODAL */}
      <Modal
        visible={Boolean(selectedCase)}
        animationType="slide"
        onRequestClose={() => setSelectedCase(null)}
      >
        {selectedCase && (
          <AppScreen>
            <View style={s.modalNav}>
              <Button kind="secondary" title="✕ Close Dossier" onPress={() => setSelectedCase(null)} style={{ minHeight: 36 }} />
              <Pill tone={getPriorityTone(selectedCase.priority || selectedCase.severity)}>
                {selectedCase.priority || 'HIGH'}
              </Pill>
            </View>

            <Title sub={`Case ID: ${selectedCase.caseId} • Authoritative Clinical Record`}>
              Clinical Assessment
            </Title>

            <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 32 }}>
              {/* DOSSIER SUMMARY */}
              <Card>
                <Text style={s.sectionHeader}>Farmer & Animal Identity</Text>
                <View style={s.kvRow}><Text style={s.k}>Farmer Name:</Text><Text style={s.v}>{selectedCase.data?.farmerName || selectedCase.farmerName || 'Farmer'}</Text></View>
                <View style={s.kvRow}><Text style={s.k}>Village / Area:</Text><Text style={s.v}>{selectedCase.location?.village || selectedCase.data?.village || '—'}</Text></View>
                <View style={s.kvRow}><Text style={s.k}>Species / Breed:</Text><Text style={s.v}>{selectedCase.species || 'Livestock'}</Text></View>
                <View style={s.kvRow}><Text style={s.k}>Animal Identifier:</Text><Text style={s.vBold}>{selectedCase.animalIds?.[0] || selectedCase.animalId || 'Herd'}</Text></View>
                <View style={s.kvRow}><Text style={s.k}>Current Status:</Text><Text style={[s.vBold, { color: '#2563eb' }]}>{selectedCase.status || 'REPORTED'}</Text></View>
              </Card>

              {/* SYMPTOMS & CLINICAL OBSERVATIONS */}
              <Card>
                <Text style={s.sectionHeader}>Reported Symptoms & Field Notes</Text>
                <Text style={s.bodyText}>
                  {Array.isArray(selectedCase.symptoms) ? selectedCase.symptoms.join(' • ') : selectedCase.symptoms || 'No specific symptoms entered.'}
                </Text>
                {selectedCase.data?.otherSymptomText && (
                  <Text style={[s.bodyText, { marginTop: 6, fontStyle: 'italic', color: '#64748b' }]}>
                    Notes: {selectedCase.data.otherSymptomText}
                  </Text>
                )}
              </Card>

              {/* ML DISEASE RISK PREDICTION */}
              <Card style={{ backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }}>
                <View style={s.rowBetween}>
                  <Text style={[s.sectionHeader, { color: '#166534' }]}>🤖 ML Epidemiological Risk</Text>
                  <Button
                    kind="primary"
                    title={evaluatingRisk ? 'Analyzing...' : 'Run Risk Analysis'}
                    onPress={() => handleRunRiskAssessment(selectedCase)}
                    disabled={evaluatingRisk}
                    style={{ minHeight: 32 }}
                  />
                </View>
                <Text style={s.aiDisclaimer}>
                  JeevRaksha AI analyzes syndromic patterns against regional surveillance data. Result is advisory and does not replace confirmed diagnosis.
                </Text>

                {riskResult && (
                  <View style={s.riskBox}>
                    <Text style={s.riskTop}>Predicted Risk: {riskResult.disease || riskResult.topDisease || 'Evaluated'}</Text>
                    <Text style={s.riskSub}>Confidence: {riskResult.confidence ? `${Math.round(riskResult.confidence * 100)}%` : 'High Priority'}</Text>
                  </View>
                )}
              </Card>

              {/* STATUS TRANSITIONS */}
              <Card>
                <Text style={s.sectionHeader}>Clinical Workflow Actions</Text>
                <View style={s.transitionRow}>
                  <TouchableOpacity
                    style={[s.statusBtn, { backgroundColor: '#eff6ff' }]}
                    onPress={() => handleTransition(selectedCase.caseId, 'UNDER_REVIEW')}
                    disabled={transitioning}
                  >
                    <Text style={[s.statusBtnText, { color: '#1d4ed8' }]}>Under Review</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[s.statusBtn, { backgroundColor: '#fef3c7' }]}
                    onPress={() => handleTransition(selectedCase.caseId, 'INVESTIGATING')}
                    disabled={transitioning}
                  >
                    <Text style={[s.statusBtnText, { color: '#b45309' }]}>Investigating</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[s.statusBtn, { backgroundColor: '#dcfce7' }]}
                    onPress={() => handleTransition(selectedCase.caseId, 'RESOLVED')}
                    disabled={transitioning}
                  >
                    <Text style={[s.statusBtnText, { color: '#15803d' }]}>✓ Resolve Case</Text>
                  </TouchableOpacity>
                </View>
              </Card>

              {/* CLINICAL NAVIGATION SHORTCUTS */}
              <View style={{ gap: 8 }}>
                <Button
                  kind="primary"
                  title="💊 Prescribe Treatment & AMU/MRL"
                  onPress={() => {
                    const c = selectedCase;
                    setSelectedCase(null);
                    onNavigate('treatments', { selectedCase: c });
                  }}
                />
                <Button
                  kind="secondary"
                  title="🧪 Refer Laboratory Sample"
                  onPress={() => {
                    const c = selectedCase;
                    setSelectedCase(null);
                    onNavigate('lab', { selectedCase: c });
                  }}
                />
                <Button
                  kind="secondary"
                  title="↻ Schedule Clinical Follow-up"
                  onPress={() => {
                    const c = selectedCase;
                    setSelectedCase(null);
                    onNavigate('followups', { selectedCase: c });
                  }}
                />
              </View>
            </ScrollView>
          </AppScreen>
        )}
      </Modal>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  topNav: {
    marginBottom: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    height: 42,
    fontSize: 13,
    color: '#0f172a',
  },
  clearBtn: {
    padding: 6,
  },
  clearBtnText: {
    fontSize: 13,
    color: '#94a3b8',
    fontWeight: '700',
  },
  filterRow: {
    marginBottom: 10,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  chipActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  chipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  chipTextActive: {
    color: '#ffffff',
  },
  divider: {
    width: 1,
    height: 20,
    backgroundColor: '#cbd5e1',
    alignSelf: 'center',
    marginHorizontal: 4,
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
  errorCard: {
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444',
  },
  errorTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#991b1b',
  },
  errorBody: {
    fontSize: 13,
    color: '#b91c1c',
    marginTop: 4,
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
  emptyDesc: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 2,
  },
  caseCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  caseId: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  cardBody: {
    gap: 4,
  },
  farmerName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
  },
  animalMeta: {
    fontSize: 11,
    color: '#64748b',
  },
  symptomsText: {
    fontSize: 12,
    color: '#334155',
    lineHeight: 17,
  },
  cardFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#f1f5f9',
  },
  dateText: {
    fontSize: 11,
    color: '#94a3b8',
  },
  openLink: {
    fontSize: 12,
    fontWeight: '700',
    color: '#16a34a',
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
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  k: {
    fontSize: 12,
    color: '#64748b',
  },
  v: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1e293b',
  },
  vBold: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
  bodyText: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  aiDisclaimer: {
    fontSize: 11,
    color: '#15803d',
    lineHeight: 15,
    marginTop: 6,
  },
  riskBox: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#86efac',
  },
  riskTop: {
    fontSize: 13,
    fontWeight: '700',
    color: '#166534',
  },
  riskSub: {
    fontSize: 11,
    color: '#15803d',
    marginTop: 2,
  },
  transitionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  statusBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  statusBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
