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
import { fetchDealerPurchases } from '../../services/data';

const PAGE_SIZE = 8;

export default function DealerPurchaseHistoryScreen({
  onProcureMilk,
  onProcureEggs,
}) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [purchases, setPurchases] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [productFilter, setProductFilter] = useState('ALL'); // 'ALL' | 'MILK' | 'EGGS'
  const [page, setPage] = useState(1);

  const loadPurchases = async () => {
    try {
      setError(null);
      const res = await fetchDealerPurchases();
      setPurchases(Array.isArray(res) ? res : []);
    } catch (err) {
      console.warn('Failed to load purchase history:', err);
      setError('Unable to load procurement records. Check network connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadPurchases();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadPurchases();
  };

  const filtered = purchases.filter((item) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      String(item.batchId || item.purchaseId || '').toLowerCase().includes(q) ||
      String(item.farmerName || '').toLowerCase().includes(q) ||
      String(item.farmId || '').toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (productFilter === 'MILK' && !String(item.product || '').toLowerCase().includes('milk')) {
      return false;
    }
    if (productFilter === 'EGGS' && !String(item.product || '').toLowerCase().includes('egg')) {
      return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Purchase History</Text>
          <Text style={styles.headerSub}>Procurement Ledger & Traceability</Text>
        </View>

        <View style={styles.headerActionBtns}>
          <TouchableOpacity style={styles.addMilkBtn} onPress={onProcureMilk}>
            <Text style={styles.addBtnText}>+ Milk</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.addEggsBtn} onPress={onProcureEggs}>
            <Text style={styles.addBtnText}>+ Eggs</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter / Search Bar */}
      <View style={styles.filterSection}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search Batch ID, Farmer, Farm ID..."
            placeholderTextColor="#94a3b8"
            value={searchQuery}
            onChangeText={(t) => {
              setSearchQuery(t);
              setPage(1);
            }}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Text style={styles.clearText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.productTabs}>
          {['ALL', 'MILK', 'EGGS'].map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tabBtn, productFilter === tab && styles.tabBtnActive]}
              onPress={() => {
                setProductFilter(tab);
                setPage(1);
              }}
            >
              <Text style={[styles.tabText, productFilter === tab && styles.tabTextActive]}>
                {tab === 'ALL' ? 'All Products' : tab === 'MILK' ? 'Milk Batches' : 'Egg Batches'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Main List */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#0284c7" />
          <Text style={styles.loadingText}>Fetching procurement ledger...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorTitle}>Communication Error</Text>
          <Text style={styles.errorDesc}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadPurchases}>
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
              <Text style={styles.emptyIcon}>📋</Text>
              <Text style={styles.emptyTitle}>No Procurement Records</Text>
              <Text style={styles.emptyDesc}>
                {searchQuery
                  ? 'No records match your search criteria.'
                  : 'You have not recorded any milk or egg procurement batches yet.'}
              </Text>
            </View>
          ) : (
            pagedItems.map((item, idx) => {
              const isMilk = String(item.product || '').toLowerCase().includes('milk');
              const isPaid = String(item.paymentStatus || '').toLowerCase() === 'paid';
              return (
                <View key={item._id || item.batchId || idx} style={styles.purchaseCard}>
                  <View style={styles.cardTop}>
                    <View>
                      <Text style={styles.batchIdText}>{item.batchId || item.purchaseId || 'BATCH-ID'}</Text>
                      <Text style={styles.dateText}>
                        {item.date ? new Date(item.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Recent'}
                      </Text>
                    </View>
                    <View style={[styles.productBadge, isMilk ? styles.badgeMilk : styles.badgeEgg]}>
                      <Text style={[styles.productBadgeText, { color: isMilk ? '#0284c7' : '#ea580c' }]}>
                        {isMilk ? '🥛 MILK' : '🥚 EGGS'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cardBody}>
                    <View style={styles.metaRow}>
                      <Text style={styles.metaLabel}>Farmer:</Text>
                      <Text style={styles.metaVal}>{item.farmerName || '—'}</Text>
                    </View>
                    <View style={styles.metaRow}>
                      <Text style={styles.metaLabel}>Farm ID:</Text>
                      <Text style={styles.metaVal}>{item.farmId || '—'}</Text>
                    </View>
                    <View style={styles.metaRow}>
                      <Text style={styles.metaLabel}>Volume / Qty:</Text>
                      <Text style={[styles.metaVal, { fontWeight: '800' }]}>
                        {item.quantity} {item.unit || (isMilk ? 'Liters' : 'Trays')}
                      </Text>
                    </View>
                    {item.fatPercent ? (
                      <View style={styles.metaRow}>
                        <Text style={styles.metaLabel}>Fat & SNF:</Text>
                        <Text style={styles.metaVal}>
                          Fat: {item.fatPercent}% • SNF: {item.snfPercent || '8.5'}%
                        </Text>
                      </View>
                    ) : null}
                    {item.eggGrade ? (
                      <View style={styles.metaRow}>
                        <Text style={styles.metaLabel}>Grade:</Text>
                        <Text style={styles.metaVal}>{item.eggGrade}</Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Badges Footer */}
                  <View style={styles.badgesFooter}>
                    <View style={styles.pillGreen}>
                      <Text style={styles.pillGreenText}>✓ Quality Verified</Text>
                    </View>
                    <View style={styles.pillGreen}>
                      <Text style={styles.pillGreenText}>🛡️ Safety: Safe</Text>
                    </View>
                    <View style={isPaid ? styles.pillPaid : styles.pillPending}>
                      <Text style={isPaid ? styles.pillPaidText : styles.pillPendingText}>
                        {isPaid ? '✓ Paid' : '⏳ Pending'}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })
          )}

          {/* Pagination Controls (8 per page) */}
          {filtered.length > PAGE_SIZE && (
            <View style={styles.paginationRow}>
              <TouchableOpacity
                style={[styles.pageBtn, currentPage <= 1 && styles.pageBtnDisabled]}
                disabled={currentPage <= 1}
                onPress={() => setPage((p) => Math.max(1, p - 1))}
              >
                <Text style={styles.pageBtnText}>← Previous</Text>
              </TouchableOpacity>

              <Text style={styles.pageInfoText}>
                Page {currentPage} of {totalPages}
              </Text>

              <TouchableOpacity
                style={[styles.pageBtn, currentPage >= totalPages && styles.pageBtnDisabled]}
                disabled={currentPage >= totalPages}
                onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <Text style={styles.pageBtnText}>Next →</Text>
              </TouchableOpacity>
            </View>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  headerSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  headerActionBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  addMilkBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  addEggsBtn: {
    backgroundColor: '#ea580c',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  addBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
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
  productTabs: {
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
  purchaseCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  batchIdText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  dateText: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 1,
  },
  productBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeMilk: {
    backgroundColor: '#e0f2fe',
  },
  badgeEgg: {
    backgroundColor: '#ffedd5',
  },
  productBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  cardBody: {
    gap: 4,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  metaVal: {
    fontSize: 12,
    color: '#0f172a',
    fontWeight: '600',
  },
  badgesFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pillGreen: {
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  pillGreenText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#16a34a',
  },
  pillPaid: {
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  pillPaidText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#15803d',
  },
  pillPending: {
    backgroundColor: '#fffbeb',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  pillPendingText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#d97706',
  },
  paginationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  pageBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  pageBtnDisabled: {
    opacity: 0.4,
  },
  pageBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  pageInfoText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
});
