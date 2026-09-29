import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import {
  fetchDealerPurchases,
  saveDealerPurchases,
} from '../../services/data';

const generateTxnRef = () => {
  const code = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `TXN-${code}`;
};

export default function DealerPaymentsScreen({ onBack }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [purchases, setPurchases] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'PENDING' | 'PAID'
  const [settlingId, setSettlingId] = useState(null);

  const loadData = async () => {
    try {
      setError(null);
      const res = await fetchDealerPurchases();
      setPurchases(Array.isArray(res) ? res : []);
    } catch (err) {
      console.warn('Failed to load payments ledger:', err);
      setError('Unable to load payment records from server.');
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

  // Web calculation formulas: Milk @ ₹42/L, Eggs @ ₹160/Tray
  const calculateAmount = (item) => {
    if (item.amount || item.estimatedAmount) {
      return Number(item.amount || item.estimatedAmount);
    }
    const qty = parseFloat(item.quantity) || 0;
    const isMilk = String(item.product || '').toLowerCase().includes('milk');
    if (isMilk) {
      return Math.round(qty * 42);
    }
    // Egg calculation
    const unit = String(item.unit || '').toLowerCase();
    if (unit.includes('crate')) {
      return Math.round(qty * 7 * 160);
    }
    if (unit.includes('individual') || unit.includes('unit')) {
      return Math.round((qty / 30) * 160);
    }
    return Math.round(qty * 160); // Default trays
  };

  const handleMarkPaid = async (item) => {
    const txnRef = generateTxnRef();
    const today = new Date().toISOString().slice(0, 10);
    const targetId = item._id || item.batchId || item.purchaseId;

    setSettlingId(targetId);
    try {
      const updatedList = purchases.map((p) => {
        const pId = p._id || p.batchId || p.purchaseId;
        if (pId === targetId) {
          return {
            ...p,
            paymentStatus: 'Paid',
            status: 'Paid',
            paymentDate: today,
            transactionRef: txnRef,
            settledAt: new Date().toISOString(),
          };
        }
        return p;
      });

      // Persist to MongoDB
      await saveDealerPurchases(updatedList);
      setPurchases(updatedList);

      Alert.alert(
        'Payout Settled',
        `Batch ${item.batchId} has been marked as Paid.\nTransaction Reference: ${txnRef}`
      );
    } catch (err) {
      Alert.alert('Settlement Failed', err.message || 'Unable to update payment status on backend.');
    } finally {
      setSettlingId(null);
    }
  };

  // Compute Financial Metrics
  let totalAmount = 0;
  let settledAmount = 0;
  let pendingAmount = 0;

  purchases.forEach((p) => {
    const amt = calculateAmount(p);
    totalAmount += amt;
    const isPaid = String(p.paymentStatus || '').toLowerCase() === 'paid';
    if (isPaid) settledAmount += amt;
    else pendingAmount += amt;
  });

  const filtered = purchases.filter((item) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      String(item.farmerName || '').toLowerCase().includes(q) ||
      String(item.farmId || '').toLowerCase().includes(q) ||
      String(item.batchId || item.purchaseId || '').toLowerCase().includes(q) ||
      String(item.transactionRef || '').toLowerCase().includes(q);

    if (!matchesSearch) return false;

    const isPaid = String(item.paymentStatus || '').toLowerCase() === 'paid';
    if (statusFilter === 'PAID' && !isPaid) return false;
    if (statusFilter === 'PENDING' && isPaid) return false;

    return true;
  });

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {onBack && (
            <TouchableOpacity style={styles.backBtn} onPress={onBack}>
              <Text style={styles.backBtnText}>←</Text>
            </TouchableOpacity>
          )}
          <View>
            <Text style={styles.headerTitle}>Payments & Payouts</Text>
            <Text style={styles.headerSub}>Farmer Settlement Ledger & Bank References</Text>
          </View>
        </View>
      </View>

      {/* Financial Summary Cards */}
      <View style={styles.kpiContainer}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>TOTAL PROCURED</Text>
          <Text style={styles.kpiVal}>₹{totalAmount.toLocaleString('en-IN')}</Text>
        </View>
        <View style={[styles.kpiCard, { borderColor: '#bbf7d0', backgroundColor: '#f0fdf4' }]}>
          <Text style={[styles.kpiLabel, { color: '#166534' }]}>SETTLED</Text>
          <Text style={[styles.kpiVal, { color: '#15803d' }]}>₹{settledAmount.toLocaleString('en-IN')}</Text>
        </View>
        <View style={[styles.kpiCard, { borderColor: '#fde68a', backgroundColor: '#fffbeb' }]}>
          <Text style={[styles.kpiLabel, { color: '#92400e' }]}>PENDING</Text>
          <Text style={[styles.kpiVal, { color: '#b45309' }]}>₹{pendingAmount.toLocaleString('en-IN')}</Text>
        </View>
      </View>

      {/* Filter Section */}
      <View style={styles.filterSection}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search Farmer, Farm ID, Batch, TXN Ref..."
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
          {['ALL', 'PENDING', 'PAID'].map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tabBtn, statusFilter === tab && styles.tabBtnActive]}
              onPress={() => setStatusFilter(tab)}
            >
              <Text style={[styles.tabText, statusFilter === tab && styles.tabTextActive]}>
                {tab === 'ALL' ? 'All Settlements' : tab === 'PENDING' ? 'Pending Payouts' : 'Settled Payouts'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#0284c7" />
          <Text style={styles.loadingText}>Fetching payment settlement records...</Text>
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
              <Text style={styles.emptyIcon}>💳</Text>
              <Text style={styles.emptyTitle}>No Payment Records</Text>
              <Text style={styles.emptyDesc}>
                {searchQuery || statusFilter !== 'ALL'
                  ? 'No records match your active search and status filter.'
                  : 'No procurement batches available for payout settlement.'}
              </Text>
            </View>
          ) : (
            filtered.map((item, idx) => {
              const targetId = item._id || item.batchId || item.purchaseId;
              const isPaid = String(item.paymentStatus || '').toLowerCase() === 'paid';
              const isMilk = String(item.product || '').toLowerCase().includes('milk');
              const amount = calculateAmount(item);
              const isBusy = settlingId === targetId;

              return (
                <View key={targetId || idx} style={styles.paymentCard}>
                  <View style={styles.cardHeader}>
                    <View>
                      <Text style={styles.farmerName}>{item.farmerName || 'Supplier'}</Text>
                      <Text style={styles.farmerSub}>Farm: {item.farmId || '—'} • Batch: {item.batchId || '—'}</Text>
                    </View>
                    <View style={styles.amountBox}>
                      <Text style={styles.amountVal}>₹{amount.toLocaleString('en-IN')}</Text>
                      <Text style={styles.amountSub}>
                        {item.quantity} {item.unit || (isMilk ? 'L' : 'Trays')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailsBox}>
                    <View style={styles.dRow}>
                      <Text style={styles.dLbl}>Commodity:</Text>
                      <Text style={styles.dVal}>{item.product || (isMilk ? 'Milk' : 'Eggs')}</Text>
                    </View>
                    <View style={styles.dRow}>
                      <Text style={styles.dLbl}>Procured On:</Text>
                      <Text style={styles.dVal}>
                        {item.date ? new Date(item.date).toLocaleDateString('en-IN') : 'Recent'}
                      </Text>
                    </View>
                    {isPaid && item.transactionRef ? (
                      <View style={styles.dRow}>
                        <Text style={styles.dLbl}>Transaction Reference:</Text>
                        <Text style={[styles.dVal, { color: '#0284c7', fontWeight: '800' }]}>
                          {item.transactionRef}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.actionFooter}>
                    {isPaid ? (
                      <View style={styles.settledBadge}>
                        <Text style={styles.settledBadgeText}>✓ Settled</Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.markPaidBtn}
                        onPress={() => handleMarkPaid(item)}
                        disabled={isBusy}
                      >
                        {isBusy ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <Text style={styles.markPaidText}>Mark Paid (Disburse ₹{amount})</Text>
                        )}
                      </TouchableOpacity>
                    )}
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
  kpiContainer: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    backgroundColor: '#ffffff',
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  kpiLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748b',
  },
  kpiVal: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0f172a',
    marginTop: 2,
  },
  filterSection: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 8,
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
  paymentCard: {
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
  farmerName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  farmerSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  amountBox: {
    alignItems: 'flex-end',
  },
  amountVal: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0f172a',
  },
  amountSub: {
    fontSize: 10,
    color: '#64748b',
  },
  detailsBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 8,
    gap: 3,
    marginBottom: 10,
  },
  dRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dLbl: {
    fontSize: 11,
    color: '#64748b',
  },
  dVal: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0f172a',
  },
  actionFooter: {
    alignItems: 'flex-end',
  },
  settledBadge: {
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  settledBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#16a34a',
  },
  markPaidBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
  },
  markPaidText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
});
