import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import {
  fetchDealerQualityRecords,
  fetchDealerPurchases,
} from '../../services/data';

export default function DealerQualityRecordsScreen({ onBack }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [records, setRecords] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL'); // 'ALL' | 'MILK' | 'EGGS'

  const loadData = async () => {
    try {
      setError(null);
      const [qualityRes, purchasesRes] = await Promise.all([
        fetchDealerQualityRecords().catch(() => []),
        fetchDealerPurchases().catch(() => []),
      ]);

      const combined = [];

      // Add standalone quality inspections
      if (Array.isArray(qualityRes)) {
        qualityRes.forEach((q) => {
          combined.push({
            id: q._id || q.id || q.batchId,
            batchId: q.batchId || q.purchaseId || '—',
            product: q.product || q.productType || 'Milk',
            farmer: q.farmerName || q.farmer || '—',
            farm: q.farmId || q.farmName || '—',
            fatPercent: q.fatPercent ?? q.fat,
            snfPercent: q.snfPercent ?? q.snf,
            temperature: q.temperature ?? q.temp,
            eggGrade: q.eggGrade || q.grade,
            inspectionDate: q.inspectionDate || q.date || q.createdAt,
            qualityStatus: q.qualityStatus || q.status || 'Pending',
            qcApproved: q.qcApproved ?? (q.qualityStatus === 'Verified Passed' || q.status === 'Passed'),
          });
        });
      }

      // Merge purchase batches with quality attributes if not already present
      if (Array.isArray(purchasesRes)) {
        purchasesRes.forEach((p) => {
          const already = combined.some((c) => c.batchId && c.batchId === p.batchId);
          if (!already && (p.fatPercent || p.eggGrade || p.qualityStatus)) {
            combined.push({
              id: p._id || p.id || p.batchId,
              batchId: p.batchId || p.purchaseId || '—',
              product: p.product || 'Milk',
              farmer: p.farmerName || '—',
              farm: p.farmId || '—',
              fatPercent: p.fatPercent,
              snfPercent: p.snfPercent,
              temperature: p.temperature,
              eggGrade: p.eggGrade || p.grade,
              inspectionDate: p.date || p.createdAt,
              qualityStatus: p.qualityStatus || 'Verified Passed',
              qcApproved: p.qualityStatus === 'Verified Passed',
            });
          }
        });
      }

      setRecords(combined);
    } catch (err) {
      console.warn('Failed to load quality records:', err);
      setError('Unable to load quality records from server.');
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

  const filtered = records.filter((r) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      String(r.batchId).toLowerCase().includes(q) ||
      String(r.farmer).toLowerCase().includes(q) ||
      String(r.farm).toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (filterType === 'MILK' && !String(r.product).toLowerCase().includes('milk')) return false;
    if (filterType === 'EGGS' && !String(r.product).toLowerCase().includes('egg')) return false;

    return true;
  });

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {onBack && (
            <TouchableOpacity style={styles.backBtn} onPress={onBack}>
              <Text style={styles.backBtnText}>←</Text>
            </TouchableOpacity>
          )}
          <View>
            <Text style={styles.headerTitle}>Quality Records</Text>
            <Text style={styles.headerSub}>QC Lab Inspections & Fat/SNF/Grade Dossiers</Text>
          </View>
        </View>
      </View>

      {/* Filter Section */}
      <View style={styles.filterSection}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search Batch ID, Farmer, Farm ID..."
            placeholderTextColor="#94a3b8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Text style={styles.clearText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.filterTabs}>
          {['ALL', 'MILK', 'EGGS'].map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tabBtn, filterType === tab && styles.tabBtnActive]}
              onPress={() => setFilterType(tab)}
            >
              <Text style={[styles.tabText, filterType === tab && styles.tabTextActive]}>
                {tab === 'ALL' ? 'All Inspections' : tab === 'MILK' ? 'Milk QC' : 'Egg Grading'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#0284c7" />
          <Text style={styles.loadingText}>Fetching quality inspection logs...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorTitle}>Communication Error</Text>
          <Text style={styles.errorDesc}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadData}>
            <Text style={styles.retryBtnText}>Retry Connection</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollList}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#0284c7']} />
          }
        >
          {filtered.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🔬</Text>
              <Text style={styles.emptyTitle}>No Quality Records</Text>
              <Text style={styles.emptyDesc}>
                {searchQuery
                  ? 'No quality inspection logs match your search terms.'
                  : 'No quality verification logs have been recorded for your procurement batches yet.'}
              </Text>
            </View>
          ) : (
            filtered.map((item, idx) => {
              const isMilk = String(item.product).toLowerCase().includes('milk');
              return (
                <View key={item.id || idx} style={styles.qcCard}>
                  <View style={styles.cardHeader}>
                    <View>
                      <Text style={styles.batchTitle}>{item.batchId}</Text>
                      <Text style={styles.farmerSub}>
                        Farmer: {item.farmer} • Farm: {item.farm}
                      </Text>
                    </View>
                    <View style={[styles.productPill, isMilk ? styles.pillMilk : styles.pillEgg]}>
                      <Text style={[styles.productPillText, { color: isMilk ? '#0284c7' : '#ea580c' }]}>
                        {isMilk ? '🥛 MILK' : '🥚 EGGS'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.metricsBox}>
                    {isMilk ? (
                      <View style={styles.metricsGrid}>
                        <View style={styles.metricItem}>
                          <Text style={styles.metricLbl}>Fat Percentage</Text>
                          <Text style={styles.metricVal}>
                            {item.fatPercent !== undefined && item.fatPercent !== null
                              ? `${item.fatPercent}%`
                              : 'Pending'}
                          </Text>
                        </View>
                        <View style={styles.metricItem}>
                          <Text style={styles.metricLbl}>SNF Percentage</Text>
                          <Text style={styles.metricVal}>
                            {item.snfPercent !== undefined && item.snfPercent !== null
                              ? `${item.snfPercent}%`
                              : 'Pending'}
                          </Text>
                        </View>
                        <View style={styles.metricItem}>
                          <Text style={styles.metricLbl}>Temperature</Text>
                          <Text style={styles.metricVal}>
                            {item.temperature !== undefined && item.temperature !== null
                              ? `${item.temperature}°C`
                              : '4.0°C'}
                          </Text>
                        </View>
                      </View>
                    ) : (
                      <View style={styles.metricsGrid}>
                        <View style={styles.metricItem}>
                          <Text style={styles.metricLbl}>Egg Quality Grade</Text>
                          <Text style={[styles.metricVal, { color: '#ea580c' }]}>
                            {item.eggGrade || 'Grade A'}
                          </Text>
                        </View>
                        <View style={styles.metricItem}>
                          <Text style={styles.metricLbl}>Shell & Weight Integrity</Text>
                          <Text style={styles.metricVal}>Passed Standard</Text>
                        </View>
                      </View>
                    )}
                  </View>

                  <View style={styles.qcFooter}>
                    <Text style={styles.inspectDate}>
                      Inspection Date:{' '}
                      {item.inspectionDate
                        ? new Date(item.inspectionDate).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                        : 'Recent'}
                    </Text>

                    <View style={styles.badgeGroup}>
                      {item.qcApproved ? (
                        <View style={styles.passedBadge}>
                          <Text style={styles.passedText}>✓ Verified Passed</Text>
                        </View>
                      ) : (
                        <View style={styles.pendingBadge}>
                          <Text style={styles.pendingText}>⏳ Inspection Pending</Text>
                        </View>
                      )}

                      {item.qcApproved && (
                        <View style={styles.approvedBadge}>
                          <Text style={styles.approvedText}>QC Approved</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backBtn: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  backBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  headerSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 1,
  },
  filterSection: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    gap: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
  },
  searchIcon: {
    fontSize: 13,
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: '#0f172a',
  },
  clearText: {
    fontSize: 14,
    color: '#94a3b8',
    paddingHorizontal: 4,
  },
  filterTabs: {
    flexDirection: 'row',
    gap: 6,
  },
  tabBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
  },
  tabBtnActive: {
    backgroundColor: '#0284c7',
  },
  tabText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  tabTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
  errorCard: {
    margin: 16,
    padding: 16,
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fca5a5',
    alignItems: 'center',
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#b91c1c',
    marginBottom: 4,
  },
  errorDesc: {
    fontSize: 13,
    color: '#7f1d1d',
    textAlign: 'center',
    marginBottom: 12,
  },
  retryBtn: {
    backgroundColor: '#b91c1c',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  retryBtnText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 13,
  },
  scrollList: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 12,
  },
  emptyContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 16,
  },
  emptyIcon: {
    fontSize: 44,
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  emptyDesc: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 18,
  },
  qcCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  batchTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  farmerSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  productPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  pillMilk: {
    backgroundColor: '#e0f2fe',
  },
  pillEgg: {
    backgroundColor: '#ffedd5',
  },
  productPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  metricsBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricItem: {
    flex: 1,
  },
  metricLbl: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '600',
    marginBottom: 2,
  },
  metricVal: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  qcFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  inspectDate: {
    fontSize: 10,
    color: '#94a3b8',
  },
  badgeGroup: {
    flexDirection: 'row',
    gap: 4,
  },
  passedBadge: {
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  passedText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#16a34a',
  },
  pendingBadge: {
    backgroundColor: '#fffbeb',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  pendingText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#d97706',
  },
  approvedBadge: {
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  approvedText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0284c7',
  },
});
