import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  RefreshControl,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { AppScreen, Card, Title, Pill, Button } from '../../components/UI';
import { fetchLabResults } from '../../services/data';

const OUTCOME_FILTERS = ['ALL', 'POSITIVE', 'NEGATIVE', 'INCONCLUSIVE'];

export default function LabResultsScreen({ onBack, onNavigate }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [results, setResults] = useState([]);
  const [search, setSearch] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState('ALL');
  const [selectedResult, setSelectedResult] = useState(null);

  const loadData = async () => {
    try {
      setError(null);
      const res = await fetchLabResults();
      const list = Array.isArray(res?.items) ? res.items : (Array.isArray(res?.data) ? res.data : []);
      setResults(list);
    } catch (e) {
      setError(e.message || 'Unable to load published laboratory results.');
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

  const filteredResults = results.filter((r) => {
    const outcome = String(r.outcome || r.result || '').toUpperCase();
    if (outcomeFilter !== 'ALL' && outcome !== outcomeFilter) {
      return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      const sampleId = String(r.sampleId || '').toLowerCase();
      const caseId = String(r.caseId || '').toLowerCase();
      const animalId = String(r.animalId || '').toLowerCase();
      const testName = String(r.testName || r.test || '').toLowerCase();
      const findings = String(r.findings || '').toLowerCase();
      return (
        sampleId.includes(q) ||
        caseId.includes(q) ||
        animalId.includes(q) ||
        testName.includes(q) ||
        findings.includes(q)
      );
    }
    return true;
  });

  const getOutcomeTone = (outcome) => {
    const s = String(outcome || '').toUpperCase();
    if (s === 'POSITIVE') return 'red';
    if (s === 'NEGATIVE') return 'green';
    if (s === 'INCONCLUSIVE') return 'amber';
    return 'gray';
  };

  if (loading && !refreshing) {
    return (
      <AppScreen>
        <Title sub="Published Diagnostic Reports">Laboratory Results</Title>
        <View style={s.centered}>
          <ActivityIndicator size="large" color="#0284c7" />
          <Text style={s.stateText}>Loading laboratory results from backend...</Text>
        </View>
      </AppScreen>
    );
  }

  if (error && results.length === 0) {
    return (
      <AppScreen>
        <Title sub="Published Diagnostic Reports">Laboratory Results</Title>
        <View style={s.centered}>
          <Text style={s.errorTitle}>Connection Failed</Text>
          <Text style={s.errorSubtitle}>{error}</Text>
          <Button kind="primary" title="🔄 Retry Connection" onPress={loadData} style={{ marginTop: 12 }} />
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <View style={s.headerRow}>
        <Title sub="Official Diagnostic Assays & Findings">
          Laboratory Results
        </Title>
        <TouchableOpacity style={s.refreshBtn} onPress={handleRefresh}>
          <Text style={s.refreshBtnText}>🔄</Text>
        </TouchableOpacity>
      </View>

      {/* SEARCH BAR */}
      <View style={s.searchContainer}>
        <Text style={s.searchIcon}>🔍</Text>
        <TextInput
          style={s.searchInput}
          placeholder="Search by Sample, Case, Animal ID or Test..."
          placeholderTextColor="#94a3b8"
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Text style={s.clearIcon}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* FILTER TABS */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterRow}>
        {OUTCOME_FILTERS.map((f) => (
          <TouchableOpacity
            key={f}
            style={[s.filterChip, outcomeFilter === f && s.filterChipActive]}
            onPress={() => setOutcomeFilter(f)}
          >
            <Text style={[s.filterChipText, outcomeFilter === f && s.filterChipTextActive]}>
              {f === 'ALL' ? `All (${results.length})` : f}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* RESULTS LIST */}
      <ScrollView
        contentContainerStyle={s.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      >
        {filteredResults.length === 0 ? (
          <Card style={s.emptyCard}>
            <Text style={s.emptyEmoji}>🧪</Text>
            <Text style={s.emptyTitle}>No Published Results Found</Text>
            <Text style={s.emptySubtitle}>
              {search || outcomeFilter !== 'ALL'
                ? 'Try adjusting your search criteria or filter tabs.'
                : 'Completed test results published by laboratory technicians will appear here.'}
            </Text>
          </Card>
        ) : (
          filteredResults.map((result) => {
            const outcome = String(result.outcome || result.result || 'RECORDED').toUpperCase();
            return (
              <Card key={result._id || result.id || `${result.sampleId}-${result.createdAt}`} style={s.resultCard}>
                <View style={s.cardTop}>
                  <View style={s.cardIdentity}>
                    <Text style={s.sampleIdText}>Specimen: {result.sampleId || 'N/A'}</Text>
                    <Text style={s.testNameText}>{result.testName || result.test || 'Laboratory Assay'}</Text>
                  </View>
                  <Pill tone={getOutcomeTone(outcome)}>{outcome}</Pill>
                </View>

                <View style={s.detailGrid}>
                  <View style={s.gridRow}>
                    <Text style={s.gridLabel}>Canonical Case:</Text>
                    <Text style={s.gridValBold}>{result.caseId || 'Direct'}</Text>
                  </View>
                  <View style={s.gridRow}>
                    <Text style={s.gridLabel}>Animal ID:</Text>
                    <Text style={s.gridVal}>{result.animalId || 'Herd Specimen'}</Text>
                  </View>
                  {result.method && (
                    <View style={s.gridRow}>
                      <Text style={s.gridLabel}>Assay Method:</Text>
                      <Text style={s.gridVal}>{result.method}</Text>
                    </View>
                  )}
                  {result.findings ? (
                    <View style={s.findingsBox}>
                      <Text style={s.findingsLabel}>Clinical Findings:</Text>
                      <Text style={s.findingsText} numberOfLines={2}>{result.findings}</Text>
                    </View>
                  ) : null}
                  <View style={s.gridRow}>
                    <Text style={s.gridLabel}>Reported:</Text>
                    <Text style={s.gridVal}>
                      {result.createdAt || result.reportedAt
                        ? new Date(result.createdAt || result.reportedAt).toLocaleDateString()
                        : 'Certified'}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={s.viewDetailsBtn}
                  onPress={() => setSelectedResult(result)}
                >
                  <Text style={s.viewDetailsBtnText}>📄 View Full Laboratory Report</Text>
                </TouchableOpacity>
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* DETAIL MODAL */}
      <Modal
        visible={Boolean(selectedResult)}
        animationType="slide"
        onRequestClose={() => setSelectedResult(null)}
      >
        {selectedResult && (
          <AppScreen>
            <View style={s.modalNav}>
              <Button
                kind="secondary"
                title="✕ Close Report"
                onPress={() => setSelectedResult(null)}
                style={{ minHeight: 36 }}
              />
              <Pill tone={getOutcomeTone(selectedResult.outcome || selectedResult.result)}>
                {String(selectedResult.outcome || selectedResult.result || 'RECORDED').toUpperCase()}
              </Pill>
            </View>

            <Title sub={`Specimen ID: ${selectedResult.sampleId || 'N/A'}`}>
              Laboratory Investigation Report
            </Title>

            <ScrollView contentContainerStyle={s.modalScroll}>
              <Card>
                <Text style={s.sectionHeader}>Case & Specimen Association</Text>
                <View style={s.modalRow}>
                  <Text style={s.modalKey}>Specimen ID:</Text>
                  <Text style={s.modalValBold}>{selectedResult.sampleId || 'N/A'}</Text>
                </View>
                <View style={s.modalRow}>
                  <Text style={s.modalKey}>Canonical Case ID:</Text>
                  <Text style={s.modalValBold}>{selectedResult.caseId || 'Direct Testing'}</Text>
                </View>
                <View style={s.modalRow}>
                  <Text style={s.modalKey}>Animal Tag / ID:</Text>
                  <Text style={s.modalVal}>{selectedResult.animalId || 'Herd'}</Text>
                </View>
                {selectedResult.species && (
                  <View style={s.modalRow}>
                    <Text style={s.modalKey}>Species:</Text>
                    <Text style={s.modalVal}>{selectedResult.species}</Text>
                  </View>
                )}
                {selectedResult.farmerName && (
                  <View style={s.modalRow}>
                    <Text style={s.modalKey}>Farmer / Owner:</Text>
                    <Text style={s.modalVal}>{selectedResult.farmerName}</Text>
                  </View>
                )}
              </Card>

              <Card style={{ borderColor: selectedResult.outcome === 'POSITIVE' ? '#fca5a5' : '#86efac' }}>
                <Text style={s.sectionHeader}>Diagnostic Verification</Text>
                <View style={s.modalRow}>
                  <Text style={s.modalKey}>Investigation / Test:</Text>
                  <Text style={s.modalValBold}>{selectedResult.testName || selectedResult.test || 'Assay'}</Text>
                </View>
                <View style={s.modalRow}>
                  <Text style={s.modalKey}>Methodology:</Text>
                  <Text style={s.modalVal}>{selectedResult.method || 'Standard Laboratory Protocol'}</Text>
                </View>
                <View style={s.modalRow}>
                  <Text style={s.modalKey}>Diagnostic Outcome:</Text>
                  <Text style={[
                    s.modalValBold,
                    { color: selectedResult.outcome === 'POSITIVE' ? '#dc2626' : (selectedResult.outcome === 'NEGATIVE' ? '#16a34a' : '#d97706') }
                  ]}>
                    {String(selectedResult.outcome || selectedResult.result || 'RECORDED').toUpperCase()}
                  </Text>
                </View>
                <View style={s.modalRow}>
                  <Text style={s.modalKey}>Certified On:</Text>
                  <Text style={s.modalVal}>
                    {selectedResult.createdAt || selectedResult.reportedAt
                      ? new Date(selectedResult.createdAt || selectedResult.reportedAt).toLocaleString()
                      : 'Recorded'}
                  </Text>
                </View>
              </Card>

              <Card>
                <Text style={s.sectionHeader}>Findings & Observations</Text>
                <Text style={s.findingsBody}>
                  {selectedResult.findings || 'No detailed qualitative findings recorded.'}
                </Text>
              </Card>

              {selectedResult.notes ? (
                <Card>
                  <Text style={s.sectionHeader}>Clinical Recommendations / Notes</Text>
                  <Text style={s.findingsBody}>{selectedResult.notes}</Text>
                </Card>
              ) : null}

              <Card style={s.noticeCard}>
                <Text style={s.noticeTitle}>ℹ️ Cross-Role Visibility Notice</Text>
                <Text style={s.noticeBody}>
                  This verified laboratory result is automatically synchronized with the canonical Case ID and is visible in real-time to the attending Veterinarian and Paraveterinary field staff.
                </Text>
              </Card>
            </ScrollView>
          </AppScreen>
        )}
      </Modal>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  refreshBtn: {
    padding: 8,
    backgroundColor: '#e0f2fe',
    borderRadius: 8,
  },
  refreshBtnText: {
    fontSize: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 10,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0f172a',
    paddingVertical: 0,
  },
  clearIcon: {
    fontSize: 14,
    color: '#94a3b8',
    padding: 4,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  filterChipActive: {
    backgroundColor: '#0284c7',
    borderColor: '#0284c7',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  listContent: {
    gap: 12,
    paddingBottom: 32,
  },
  resultCard: {
    gap: 8,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 8,
  },
  cardIdentity: {
    flex: 1,
    marginRight: 8,
  },
  sampleIdText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  testNameText: {
    fontSize: 13,
    color: '#0284c7',
    fontWeight: '600',
    marginTop: 2,
  },
  detailGrid: {
    gap: 4,
    marginTop: 4,
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gridLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  gridVal: {
    fontSize: 12,
    color: '#1e293b',
  },
  gridValBold: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0f172a',
  },
  findingsBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 6,
    padding: 8,
    marginTop: 4,
    borderLeftWidth: 3,
    borderLeftColor: '#0284c7',
  },
  findingsLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 2,
  },
  findingsText: {
    fontSize: 12,
    color: '#334155',
  },
  viewDetailsBtn: {
    marginTop: 6,
    paddingVertical: 8,
    backgroundColor: '#f0f9ff',
    borderRadius: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  viewDetailsBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0369a1',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  stateText: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 10,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#b91c1c',
  },
  errorSubtitle: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 6,
  },
  emptyCard: {
    alignItems: 'center',
    padding: 28,
    gap: 6,
  },
  emptyEmoji: {
    fontSize: 36,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 18,
  },
  modalNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalScroll: {
    gap: 12,
    paddingBottom: 36,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 4,
  },
  modalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  modalKey: {
    fontSize: 12,
    color: '#64748b',
  },
  modalVal: {
    fontSize: 12,
    color: '#1e293b',
  },
  modalValBold: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
  findingsBody: {
    fontSize: 13,
    lineHeight: 18,
    color: '#334155',
  },
  noticeCard: {
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
    gap: 4,
  },
  noticeTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1d4ed8',
  },
  noticeBody: {
    fontSize: 11,
    color: '#1e40af',
    lineHeight: 16,
  },
});
