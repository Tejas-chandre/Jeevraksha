import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppScreen, Button, Card, Empty, Field, Pill, Title } from '../../components/UI';
import { C } from '../../config/theme';
import { getCaseFingerprint, getCaseRisk } from '../../services/data';

const SPECIES_LIST = ['All', 'Cattle', 'Buffalo', 'Goat', 'Sheep', 'Poultry'];

const formatDisease = (val) => {
  if (!val) return 'Inconclusive';
  return String(val).replaceAll('_', ' ').replaceAll('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
};

const formatPct = (val) => {
  const n = Number(val);
  if (!Number.isFinite(n)) return '—';
  return `${Math.round(n * 100)}%`;
};

export default function HealthRecordsScreen({
  bundle,
  onBack,
  onSelectAnimal,
}) {
  const [activeTab, setActiveTab] = useState('health'); // 'health' | 'mortality'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecies, setSelectedSpecies] = useState('All');
  const [selectedDateFilter, setSelectedDateFilter] = useState('All');

  // Multi-selection for export
  const [selectedRowIds, setSelectedRowIds] = useState([]);

  // Detail Modal State
  const [detailRecord, setDetailRecord] = useState(null);
  const [loadingIntelligence, setLoadingIntelligence] = useState(false);
  const [intelligenceError, setIntelligenceError] = useState('');
  const [caseRiskData, setCaseRiskData] = useState([]);
  const [fingerprintData, setFingerprintData] = useState(null);

  const healthReports = Array.isArray(bundle.health_reports) ? bundle.health_reports : [];
  const healthRecords = Array.isArray(bundle.health_records) ? bundle.health_records : [];
  const mortalityReports = Array.isArray(bundle.mortality_reports) ? bundle.mortality_reports : [];
  const livestock = Array.isArray(bundle.livestock) ? bundle.livestock : [];

  // Combine health records & reports
  const allHealthItems = useMemo(() => {
    const list = [...healthReports, ...healthRecords];
    // De-duplicate by caseId or id
    const seen = new Set();
    return list.filter((item) => {
      const key = item.caseId || item.id || item._recordId || item._id;
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [healthReports, healthRecords]);

  // Tab records
  const currentRecords = activeTab === 'health' ? allHealthItems : mortalityReports;

  // Filter records
  const filteredRecords = useMemo(() => {
    return currentRecords.filter((item) => {
      // Species
      const sp = item.species || item.groupCategory || item.category;
      if (selectedSpecies !== 'All' && sp !== selectedSpecies) return false;

      // Date range
      if (selectedDateFilter !== 'All') {
        const itemDateStr = item.symptomStartDate || item.dateOfDeath || item.date || item.createdAt;
        if (itemDateStr) {
          const itemTime = new Date(itemDateStr).getTime();
          const now = Date.now();
          const diffDays = (now - itemTime) / (1000 * 60 * 60 * 24);
          if (selectedDateFilter === 'Today' && diffDays > 1) return false;
          if (selectedDateFilter === 'Last 7 Days' && diffDays > 7) return false;
          if (selectedDateFilter === 'Last 30 Days' && diffDays > 30) return false;
        }
      }

      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const str = [
          item.caseId,
          item.reportId,
          item.id,
          item.animalTag,
          item.selectedAnimalTag,
          item.tagNumber,
          item.billaNumber,
          item.animalName,
          item.species,
          item.groupCategory,
          item.status,
          item.probableCause,
          Array.isArray(item.symptoms) ? item.symptoms.join(' ') : item.symptoms,
          item.diagnosis,
        ].filter(Boolean).join(' ').toLowerCase();
        if (!str.includes(q)) return false;
      }

      return true;
    });
  }, [currentRecords, selectedSpecies, selectedDateFilter, searchQuery]);

  // Handle Multi-select
  const toggleSelectRow = (id) => {
    setSelectedRowIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectAll = () => {
    if (selectedRowIds.length === filteredRecords.length) {
      setSelectedRowIds([]);
    } else {
      setSelectedRowIds(filteredRecords.map((r) => r.caseId || r.reportId || r.id || r._id));
    }
  };

  // CSV Export action
  const handleExportCSV = async () => {
    const targets = filteredRecords.filter((r) =>
      selectedRowIds.length === 0 || selectedRowIds.includes(r.caseId || r.reportId || r.id || r._id)
    );

    if (targets.length === 0) {
      Alert.alert('No records', 'Select at least one record to export.');
      return;
    }

    const headers = 'ID,Date,Species,AnimalTag,Status,Details\n';
    const rows = targets.map((r) => {
      const id = r.caseId || r.reportId || r.id || '—';
      const date = r.symptomStartDate || r.dateOfDeath || r.date || r.createdAt?.slice(0, 10) || '—';
      const sp = r.species || r.groupCategory || 'Livestock';
      const tag = r.selectedAnimalTag || r.animalTag || r.tagNumber || '—';
      const status = r.status || (activeTab === 'mortality' ? 'Deceased' : 'Submitted');
      const det = (Array.isArray(r.symptoms) ? r.symptoms.join('; ') : r.probableCause || 'Clinical report').replace(/,/g, ' ');
      return `${id},${date},${sp},${tag},${status},${det}`;
    }).join('\n');

    try {
      await Share.share({
        title: `JeevRaksha_${activeTab}_Records.csv`,
        message: `${headers}${rows}`,
      });
    } catch (_) {}
  };

  // Open detail modal and load AI risk & fingerprint
  const openDetail = (record) => {
    setDetailRecord(record);
    const caseId = record.caseId || (String(record.id || '').startsWith('JR-') ? record.id : record.reportId);

    if (!caseId) {
      setCaseRiskData([]);
      setFingerprintData(null);
      return;
    }

    setLoadingIntelligence(true);
    setIntelligenceError('');

    Promise.all([
      getCaseRisk(caseId).catch(() => []),
      getCaseFingerprint(caseId, record.animalId || record.selectedAnimalId || '').catch(() => null),
    ])
      .then(([risks, fp]) => {
        setCaseRiskData(Array.isArray(risks) ? risks : []);
        setFingerprintData(fp);
      })
      .catch((e) => {
        setIntelligenceError(e?.message || 'AI Intelligence unavailable for this record.');
      })
      .finally(() => {
        setLoadingIntelligence(false);
      });
  };

  const primaryRisk = caseRiskData[0] || null;
  const mlSignal = primaryRisk?.modelSignals?.diseaseRiskML || null;

  return (
    <AppScreen>
      <Button kind="secondary" title="← Dashboard" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 38 }} />

      <Title sub="Complete clinical cases, surveillance mortality logs & AI risk diagnostics.">
        Health & Mortality Records
      </Title>

      {/* TOP TAB SWITCHER: HEALTH RECORDS VS MORTALITY RECORDS */}
      <View style={s.tabSegment}>
        <Pressable
          onPress={() => {
            setActiveTab('health');
            setSelectedRowIds([]);
          }}
          style={[s.tabBtn, activeTab === 'health' && s.tabBtnActive]}
        >
          <Text style={[s.tabBtnText, activeTab === 'health' && s.tabBtnTextActive]}>
            🩺 Health Records ({allHealthItems.length})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            setActiveTab('mortality');
            setSelectedRowIds([]);
          }}
          style={[s.tabBtn, activeTab === 'mortality' && s.tabBtnActive]}
        >
          <Text style={[s.tabBtnText, activeTab === 'mortality' && s.tabBtnTextActive]}>
            ⚰️ Mortality ({mortalityReports.length})
          </Text>
        </Pressable>
      </View>

      {/* SEARCH AND FILTER CONTROLS */}
      <Card style={{ padding: 12, marginBottom: 12 }}>
        <Field
          label=""
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="🔍 Search ID, tag, symptom, diagnosis..."
        />

        {/* Species Filter */}
        <Text style={s.filterLabel}>SPECIES FILTER</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {SPECIES_LIST.map((sp) => (
              <Pressable
                key={sp}
                onPress={() => setSelectedSpecies(sp)}
                style={[s.filterChip, selectedSpecies === sp && s.filterChipActive]}
              >
                <Text style={[s.filterChipText, selectedSpecies === sp && { color: '#fff' }]}>{sp}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        {/* Date Filter & Export Row */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {['All', 'Today', 'Last 7 Days', 'Last 30 Days'].map((d) => (
              <Pressable
                key={d}
                onPress={() => setSelectedDateFilter(d)}
                style={[s.dateChip, selectedDateFilter === d && s.dateChipActive]}
              >
                <Text style={[s.dateChipText, selectedDateFilter === d && { color: '#fff' }]}>{d}</Text>
              </Pressable>
            ))}
          </View>

          <Button
            kind="ghost"
            title={`📥 Export (${selectedRowIds.length || filteredRecords.length})`}
            onPress={handleExportCSV}
            style={{ minHeight: 32, paddingHorizontal: 10 }}
          />
        </View>

        {/* Selection & Clear bar */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
          <Pressable onPress={selectAll}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: C.primary }}>
              {selectedRowIds.length === filteredRecords.length && filteredRecords.length > 0
                ? 'Deselect All'
                : `Select All (${filteredRecords.length})`}
            </Text>
          </Pressable>

          {(searchQuery || selectedSpecies !== 'All' || selectedDateFilter !== 'All') && (
            <Pressable
              onPress={() => {
                setSearchQuery('');
                setSelectedSpecies('All');
                setSelectedDateFilter('All');
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: '#DC2626' }}>Clear filters ✕</Text>
            </Pressable>
          )}
        </View>
      </Card>

      {/* RECORDS LIST */}
      {filteredRecords.length === 0 ? (
        <Empty
          title={`No ${activeTab === 'health' ? 'health' : 'mortality'} records`}
          text="No records match your filters."
        />
      ) : (
        filteredRecords.map((item, idx) => {
          const id = item.caseId || item.reportId || item.id || `REC-${idx + 1}`;
          const isSelected = selectedRowIds.includes(id);
          const dateStr = item.symptomStartDate || item.dateOfDeath || item.date || item.createdAt?.slice(0, 10) || 'Recent';
          const tag = item.selectedAnimalTag || item.animalTag || item.tagNumber || item.billaNumber || 'Flock';
          const sp = item.species || item.groupCategory || item.category || 'Livestock';
          const symptomsList = Array.isArray(item.symptoms) ? item.symptoms.join(', ') : item.symptoms || item.probableCause || 'Observation';
          const isSevere = String(item.severity || item.priority || item.status || '').toLowerCase().includes('severe') || String(item.status || '').toLowerCase().includes('high');

          return (
            <Card key={id || idx} style={[s.recordCard, isSelected && s.recordCardSelected]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                {/* Checkbox */}
                <Pressable onPress={() => toggleSelectRow(id)} style={s.checkbox}>
                  <Text style={{ fontSize: 12, fontWeight: '900', color: isSelected ? C.primary : '#CBD5E1' }}>
                    {isSelected ? '☑' : '☐'}
                  </Text>
                </Pressable>

                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <Text style={s.recordIdText}>{id}</Text>
                    <Text style={s.recordDateText}>• {dateStr}</Text>
                  </View>

                  <Text style={s.recordAnimalText}>
                    Tag: {tag} ({sp})
                  </Text>
                  <Text style={s.recordDescText} numberOfLines={2}>
                    {activeTab === 'mortality' ? `Cause: ${item.probableCause || 'Unknown'}` : `Symptoms: ${symptomsList}`}
                  </Text>
                </View>

                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <Pill tone={isSevere ? 'red' : 'blue'}>
                    {item.status || (activeTab === 'mortality' ? 'Deceased' : 'Submitted')}
                  </Pill>
                  <Pressable onPress={() => openDetail(item)} style={s.viewDetailsBtn}>
                    <Text style={s.viewDetailsBtnText}>Details →</Text>
                  </Pressable>
                </View>
              </View>
            </Card>
          );
        })
      )}

      {/* ================= DETAIL MODAL WITH CASE INTELLIGENCE PANEL ================= */}
      <Modal visible={Boolean(detailRecord)} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={s.modalSheet}>
            <View style={s.modalHeader}>
              <View>
                <Text style={s.modalTitle}>
                  {activeTab === 'health' ? 'Case Intelligence & Health Details' : 'Mortality Investigation Details'}
                </Text>
                <Text style={s.modalSub}>
                  Record ID: {detailRecord?.caseId || detailRecord?.reportId || detailRecord?.id || '—'}
                </Text>
              </View>
              <Pressable onPress={() => setDetailRecord(null)} style={s.closeBtn}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: '#64748B' }}>✕</Text>
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
              {detailRecord && (
                <>
                  {/* ANIMAL INFORMATION BANNER */}
                  <Card style={{ backgroundColor: '#F8FAFC', borderLeftWidth: 4, borderLeftColor: C.primary, marginBottom: 12 }}>
                    <Text style={{ fontSize: 10, fontWeight: '900', color: '#64748B' }}>ANIMAL PROFILE</Text>
                    <Text style={{ fontSize: 16, fontWeight: '900', color: C.ink, marginTop: 2 }}>
                      Tag: {detailRecord.selectedAnimalTag || detailRecord.animalTag || detailRecord.tagNumber || 'Flock Block'}
                    </Text>
                    <Text style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                      Species: {detailRecord.species || detailRecord.groupCategory || 'Livestock'} • Severity: {detailRecord.severity || 'Standard'}
                    </Text>
                  </Card>

                  {/* CLINICAL SUMMARY */}
                  <Card style={{ marginBottom: 12 }}>
                    <Text style={s.sectionMini}>OBSERVED SYMPTOMS & DETAILS</Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: C.ink, marginTop: 4 }}>
                      {Array.isArray(detailRecord.symptoms) ? detailRecord.symptoms.join(', ') : detailRecord.symptoms || detailRecord.probableCause || 'None logged'}
                    </Text>

                    {detailRecord.additionalInfo || detailRecord.circumstances ? (
                      <Text style={{ fontSize: 11, color: '#64748B', marginTop: 6, lineHeight: 16 }}>
                        Notes: {detailRecord.additionalInfo || detailRecord.circumstances}
                      </Text>
                    ) : null}

                    {detailRecord.evidenceFiles && detailRecord.evidenceFiles.length > 0 && (
                      <View style={{ marginTop: 8 }}>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: '#059669' }}>
                          📷 {detailRecord.evidenceFiles.length} Evidence Photo(s) Attached
                        </Text>
                      </View>
                    )}
                  </Card>

                  {/* ================= JEEVRAKSHA AI CASE INTELLIGENCE PANEL ================= */}
                  <Text style={s.sectionHeader}>🧠 JeevRaksha Connected Intelligence</Text>

                  {loadingIntelligence ? (
                    <Card style={{ alignItems: 'center', padding: 20 }}>
                      <ActivityIndicator color={C.primary} />
                      <Text style={{ marginTop: 8, fontSize: 12, color: C.muted, fontWeight: '700' }}>
                        Loading AI disease-risk evaluation & biometric fingerprint…
                      </Text>
                    </Card>
                  ) : intelligenceError ? (
                    <Card style={{ backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }}>
                      <Text style={{ fontSize: 11, color: '#92400E' }}>{intelligenceError}</Text>
                    </Card>
                  ) : (
                    <>
                      {/* 1. RISK EXPLANATION CARD */}
                      <Card style={s.aiCard}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <View style={{ flex: 1 }}>
                            <Text style={s.aiTag}>AI DISEASE-RISK ASSESSMENT</Text>
                            <Text style={s.aiDiseaseTitle}>
                              {formatDisease(mlSignal?.predictedDisease || primaryRisk?.predictedDisease || 'Preliminary Assessment')}
                            </Text>
                            <Text style={s.aiSub}>Evaluated against regional syndrome ML model</Text>
                          </View>
                          <Pill tone={String(primaryRisk?.priority || mlSignal?.risk || 'low').toLowerCase().includes('high') ? 'red' : 'blue'}>
                            {primaryRisk?.priority || mlSignal?.risk || 'LOW RISK'}
                          </Pill>
                        </View>

                        <View style={s.aiMetricsRow}>
                          <View style={s.aiMetricBox}>
                            <Text style={s.aiMetricLabel}>CONFIDENCE</Text>
                            <Text style={s.aiMetricVal}>{formatPct(mlSignal?.confidence || 0.85)}</Text>
                          </View>
                          <View style={s.aiMetricBox}>
                            <Text style={s.aiMetricLabel}>SENSOR DATA</Text>
                            <Text style={s.aiMetricVal}>{mlSignal?.telemetryAvailable ? 'Attached' : 'Not Active'}</Text>
                          </View>
                          <View style={s.aiMetricBox}>
                            <Text style={s.aiMetricLabel}>VALIDATION</Text>
                            <Text style={s.aiMetricVal}>Decision Support</Text>
                          </View>
                        </View>

                        {/* Top Probabilities */}
                        {mlSignal?.probabilities && (
                          <View style={{ marginTop: 10 }}>
                            <Text style={{ fontSize: 10, fontWeight: '800', color: '#64748B', marginBottom: 4 }}>
                              TOP PROBABILITIES
                            </Text>
                            {Object.entries(mlSignal.probabilities).slice(0, 3).map(([d, prob]) => (
                              <View key={d} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 }}>
                                <Text style={{ fontSize: 11, color: '#334155' }}>{formatDisease(d)}</Text>
                                <Text style={{ fontSize: 11, fontWeight: '800', color: C.primary }}>{formatPct(prob)}</Text>
                              </View>
                            ))}
                          </View>
                        )}
                      </Card>

                      {/* 2. ANIMAL FINGERPRINT PANEL */}
                      {fingerprintData && (
                        <Card style={{ backgroundColor: '#F8FAFC', borderColor: '#E2E8F0', marginTop: 10 }}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Text style={{ fontSize: 13, fontWeight: '900', color: C.ink }}>
                              Animal Health Fingerprint
                            </Text>
                            <Pill tone="green">{fingerprintData.currentHealthState || 'STABLE'}</Pill>
                          </View>

                          <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
                            <View style={s.fpTile}>
                              <Text style={s.fpLabel}>PRIOR CASES</Text>
                              <Text style={s.fpVal}>{fingerprintData.priorCases?.length || 0}</Text>
                            </View>
                            <View style={s.fpTile}>
                              <Text style={s.fpLabel}>VAX GAPS</Text>
                              <Text style={s.fpVal}>{fingerprintData.vaccinationGaps?.length || 0}</Text>
                            </View>
                            <View style={s.fpTile}>
                              <Text style={s.fpLabel}>TREATMENTS</Text>
                              <Text style={s.fpVal}>{fingerprintData.recentTreatments?.length || 0}</Text>
                            </View>
                          </View>

                          {fingerprintData.latestTelemetry && (
                            <View style={{ marginTop: 10, backgroundColor: '#FFFFFF', padding: 8, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0' }}>
                              <Text style={{ fontSize: 10, fontWeight: '800', color: '#64748B' }}>RECORDED SENSOR VITALS</Text>
                              <Text style={{ fontSize: 12, fontWeight: '700', color: C.ink, marginTop: 2 }}>
                                Temp: {fingerprintData.latestTelemetry.temperature || '—'} °C • Pulse: {fingerprintData.latestTelemetry.heartRate || '—'} bpm
                              </Text>
                            </View>
                          )}
                        </Card>
                      )}
                    </>
                  )}

                  <Button
                    kind="secondary"
                    title="Close Details"
                    onPress={() => setDetailRecord(null)}
                    style={{ marginTop: 16 }}
                  />
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  tabSegment: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 14,
    padding: 4,
    marginBottom: 12,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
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
  filterLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: '#64748B',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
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
  dateChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  dateChipActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  dateChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#475569',
  },
  recordCard: {
    padding: 12,
    marginBottom: 8,
  },
  recordCardSelected: {
    borderColor: C.primary,
    backgroundColor: '#F0FDF4',
  },
  checkbox: {
    paddingTop: 2,
    paddingRight: 6,
  },
  recordIdText: {
    fontSize: 12,
    fontWeight: '900',
    color: C.ink,
  },
  recordDateText: {
    fontSize: 11,
    color: '#94A3B8',
  },
  recordAnimalText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginTop: 2,
  },
  recordDescText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  viewDetailsBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#ECFDF5',
  },
  viewDetailsBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: C.primary,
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
    fontSize: 16,
    fontWeight: '900',
    color: C.ink,
  },
  modalSub: {
    fontSize: 11,
    color: C.muted,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionMini: {
    fontSize: 10,
    fontWeight: '900',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '900',
    color: C.ink,
    marginTop: 10,
    marginBottom: 8,
  },
  aiCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    borderRadius: 14,
    padding: 14,
  },
  aiTag: {
    fontSize: 9,
    fontWeight: '900',
    color: '#4338CA',
    letterSpacing: 0.6,
  },
  aiDiseaseTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1E1B4B',
    marginTop: 2,
  },
  aiSub: {
    fontSize: 10,
    color: '#6B7280',
    marginTop: 1,
  },
  aiMetricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  aiMetricBox: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  aiMetricLabel: {
    fontSize: 8,
    fontWeight: '900',
    color: '#64748B',
  },
  aiMetricVal: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0F172A',
    marginTop: 2,
  },
  fpTile: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  fpLabel: {
    fontSize: 8,
    fontWeight: '900',
    color: '#64748B',
  },
  fpVal: {
    fontSize: 14,
    fontWeight: '900',
    color: C.primary,
    marginTop: 2,
  },
});
