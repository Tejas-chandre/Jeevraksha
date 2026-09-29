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
import { fetchCases, acceptParavetCase, transitionCaseStatus } from '../../services/data';

export default function ParaCasesScreen({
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
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedCase, setSelectedCase] = useState(initialCase || null);
  const [acting, setActing] = useState(false);

  const loadCases = async () => {
    try {
      setError(null);
      const res = await fetchCases();
      const list = Array.isArray(res?.items) ? res.items : (Array.isArray(res?.data) ? res.data : []);
      setCases(list);
    } catch (e) {
      console.warn('Failed to load paravet cases:', e);
      setError(e.message || 'Unable to connect to JeevRaksha server.');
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

  const handleAcceptCase = async (caseId) => {
    setActing(true);
    try {
      await acceptParavetCase(caseId);
      Alert.alert('Case Accepted', `Case ${caseId} accepted for field execution.`);
      await loadCases();
      setSelectedCase(prev => prev ? { ...prev, status: 'FIELD_REVIEW' } : null);
    } catch (e) {
      Alert.alert('Accept Error', e.message || 'Could not accept case.');
    } finally {
      setActing(false);
    }
  };

  const handleEscalateToVet = async (caseId) => {
    Alert.alert(
      'Escalate to Veterinarian',
      'Are you sure you want to escalate this case to the authorized Veterinarian?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Escalate',
          style: 'destructive',
          onPress: async () => {
            setActing(true);
            try {
              await transitionCaseStatus(caseId, 'CONTAINMENT', 'Escalated by Para-veterinary worker from field visit.');
              Alert.alert('Case Escalated', `Case ${caseId} has been escalated for high-level veterinary review.`);
              await loadCases();
              setSelectedCase(null);
            } catch (e) {
              Alert.alert('Escalation Failed', e.message || 'Could not escalate case.');
            } finally {
              setActing(false);
            }
          },
        },
      ]
    );
  };

  const filteredCases = cases.filter(c => {
    const rawStatus = String(c?.status || '').toUpperCase();
    if (statusFilter === 'ACTIVE' && ['RESOLVED', 'CLOSED'].includes(rawStatus)) return false;
    if (statusFilter === 'RESOLVED' && !['RESOLVED', 'CLOSED'].includes(rawStatus)) return false;

    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const id = String(c.caseId || '').toLowerCase();
    const farmer = String(c.data?.farmerName || c.farmerName || '').toLowerCase();
    const village = String(c.location?.village || c.data?.village || '').toLowerCase();
    return id.includes(q) || farmer.includes(q) || village.includes(q);
  });

  return (
    <AppScreen>
      <View style={s.topNav}>
        {onBack && (
          <Button kind="secondary" title="← Back" onPress={onBack} style={{ minHeight: 36, alignSelf: 'flex-start' }} />
        )}
      </View>

      <Title sub="Review assigned health cases, accept field visits & escalate severe presentations.">
        Assigned Field Cases
      </Title>

      <View style={s.searchBox}>
        <TextInput
          style={s.searchInput}
          placeholder="Search by Case ID, Farmer or Village..."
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

      <View style={s.tabRow}>
        {[
          { key: 'ALL', label: `All (${cases.length})` },
          { key: 'ACTIVE', label: 'In Progress' },
          { key: 'RESOLVED', label: 'Completed' },
        ].map(t => (
          <TouchableOpacity
            key={t.key}
            style={[s.tab, statusFilter === t.key && s.tabActive]}
            onPress={() => setStatusFilter(t.key)}
          >
            <Text style={[s.tabText, statusFilter === t.key && s.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={s.centerBox}>
          <ActivityIndicator size="large" color="#0d9488" />
          <Text style={s.loadingText}>Loading assigned cases...</Text>
        </View>
      ) : error ? (
        <Card style={s.errorCard}>
          <Text style={s.errorTitle}>Error Loading Cases</Text>
          <Text style={s.errorBody}>{error}</Text>
          <Button kind="secondary" title="Retry" onPress={loadCases} style={{ marginTop: 12 }} />
        </Card>
      ) : filteredCases.length === 0 ? (
        <Card style={s.emptyCard}>
          <Text style={s.emptyIcon}>📋</Text>
          <Text style={s.emptyTitle}>No Assigned Cases</Text>
          <Text style={s.emptyDesc}>No cases match the selected search or filter.</Text>
        </Card>
      ) : (
        <ScrollView
          contentContainerStyle={{ gap: 10, paddingBottom: 24 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#0d9488']} />}
        >
          {filteredCases.map(item => (
            <TouchableOpacity
              key={item.caseId || item._id}
              style={s.caseCard}
              onPress={() => setSelectedCase(item)}
            >
              <View style={s.rowBetween}>
                <Text style={s.caseId}>{item.caseId}</Text>
                <Pill tone={item.priority === 'HIGH' || item.priority === 'URGENT' ? 'red' : 'blue'}>
                  {item.priority || item.status || 'ASSIGNED'}
                </Pill>
              </View>

              <Text style={s.farmerName}>👤 {item.data?.farmerName || item.farmerName || 'Farmer'}</Text>
              <Text style={s.locationText}>
                📍 {item.location?.village || item.data?.village || 'Field'} • Animal: {item.animalIds?.[0] || item.animalId || 'Herd'}
              </Text>
              <Text style={s.symptomsText} numberOfLines={2}>
                Symptoms: {Array.isArray(item.symptoms) ? item.symptoms.join(', ') : item.symptoms || 'Observations pending'}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* CASE DETAIL & ACTION MODAL */}
      <Modal visible={Boolean(selectedCase)} animationType="slide" onRequestClose={() => setSelectedCase(null)}>
        {selectedCase && (
          <AppScreen>
            <View style={s.modalNav}>
              <Button kind="secondary" title="✕ Close" onPress={() => setSelectedCase(null)} style={{ minHeight: 36 }} />
              <Pill tone="teal">{selectedCase.status || 'ASSIGNED'}</Pill>
            </View>

            <Title sub={`Case ID: ${selectedCase.caseId} • Field Execution`}>
              Case Operations
            </Title>

            <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 32 }}>
              <Card>
                <Text style={s.sectionHeader}>Case Profile</Text>
                <View style={s.kvRow}><Text style={s.k}>Farmer:</Text><Text style={s.vBold}>{selectedCase.data?.farmerName || selectedCase.farmerName || 'Farmer'}</Text></View>
                <View style={s.kvRow}><Text style={s.k}>Location:</Text><Text style={s.v}>{selectedCase.location?.village || selectedCase.data?.village || '—'}</Text></View>
                <View style={s.kvRow}><Text style={s.k}>Species:</Text><Text style={s.v}>{selectedCase.species || 'Livestock'}</Text></View>
                <View style={s.kvRow}><Text style={s.k}>Animal Tag:</Text><Text style={s.vBold}>{selectedCase.animalIds?.[0] || selectedCase.animalId || 'Herd'}</Text></View>
                <View style={s.kvRow}><Text style={s.k}>Priority:</Text><Text style={s.v}>{selectedCase.priority || 'Normal'}</Text></View>
              </Card>

              <Card>
                <Text style={s.sectionHeader}>Reported Symptoms</Text>
                <Text style={s.bodyText}>
                  {Array.isArray(selectedCase.symptoms) ? selectedCase.symptoms.join(', ') : selectedCase.symptoms || 'None'}
                </Text>
              </Card>

              {/* ACTION BUTTONS */}
              <View style={{ gap: 8 }}>
                <Button
                  kind="primary"
                  title={acting ? 'Processing...' : '✓ Accept Field Assignment'}
                  onPress={() => handleAcceptCase(selectedCase.caseId)}
                  disabled={acting}
                />
                <Button
                  kind="secondary"
                  title="🚐 Log Field Visit & Vitals"
                  onPress={() => {
                    const c = selectedCase;
                    setSelectedCase(null);
                    onNavigate('visits', { selectedCase: c });
                  }}
                />
                <Button
                  kind="secondary"
                  title="🧪 Collect Diagnostic Sample"
                  onPress={() => {
                    const c = selectedCase;
                    setSelectedCase(null);
                    onNavigate('samples', { selectedCase: c });
                  }}
                />
                <Button
                  kind="secondary"
                  title="💉 Record Vaccination Activity"
                  onPress={() => {
                    const c = selectedCase;
                    setSelectedCase(null);
                    onNavigate('vaccinations', { selectedCase: c });
                  }}
                />
                <Button
                  kind="danger"
                  title="↗ Escalate to Veterinarian"
                  onPress={() => handleEscalateToVet(selectedCase.caseId)}
                  disabled={acting}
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
  tabRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  tabActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  tabText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  tabTextActive: {
    color: '#ffffff',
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
    marginTop: 2,
  },
  caseCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  caseId: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  farmerName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 4,
  },
  locationText: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  symptomsText: {
    fontSize: 12,
    color: '#475569',
    marginTop: 4,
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
    paddingVertical: 3,
  },
  k: {
    fontSize: 12,
    color: '#64748b',
  },
  v: {
    fontSize: 12,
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
});
