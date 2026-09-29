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
import { fetchDealerMrlProcurement } from '../../services/data';

export default function DealerMilkSafetyScreen({
  onNavigate,
  onSelectFarmer,
}) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [records, setRecords] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [productFilter, setProductFilter] = useState('ALL'); // 'ALL' | 'MILK' | 'EGGS'
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'SAFE' | 'RESTRICTED'

  const loadMrlData = async () => {
    try {
      setError(null);
      const res = await fetchDealerMrlProcurement();
      setRecords(Array.isArray(res) ? res : []);
    } catch (err) {
      console.warn('Failed to load MRL procurement records:', err);
      setError('Unable to load MRL Food Safety data from server.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadMrlData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadMrlData();
  };

  // Filter records based on search and selected product/status tabs
  const filteredRecords = records.filter((r) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      String(r.farmerName || '').toLowerCase().includes(q) ||
      String(r.farmerId || '').toLowerCase().includes(q) ||
      String(r.farmName || r.farmId || '').toLowerCase().includes(q) ||
      String(r.animalTag || r.tagId || '').toLowerCase().includes(q) ||
      String(r.drugName || '').toLowerCase().includes(q);

    if (!matchesSearch) return false;

    // Status filtering
    const isMilkRestricted =
      r.milkSafetyStatus === 'RESTRICTED' ||
      r.milkSafetyStatus === 'DO NOT COLLECT' ||
      r.milkSafetyStatus === 'WITHDRAWAL_ACTIVE';
    const isEggRestricted =
      r.eggSafetyStatus === 'RESTRICTED' ||
      r.eggSafetyStatus === 'DO NOT COLLECT' ||
      r.eggSafetyStatus === 'WITHDRAWAL_ACTIVE';

    const hasAnyRestriction = r.withdrawalActive || isMilkRestricted || isEggRestricted;

    if (statusFilter === 'SAFE' && hasAnyRestriction) return false;
    if (statusFilter === 'RESTRICTED' && !hasAnyRestriction) return false;

    if (productFilter === 'MILK' && r.productType && !String(r.productType).toLowerCase().includes('milk')) {
      return false;
    }
    if (productFilter === 'EGGS' && r.productType && !String(r.productType).toLowerCase().includes('egg')) {
      return false;
    }

    return true;
  });

  return (
    <View style={styles.container}>
      {/* Hero Banner */}
      <View style={styles.heroBanner}>
        <View style={styles.heroTop}>
          <Text style={styles.heroEyebrow}>DEALER PORTAL</Text>
          <View style={styles.confidentialPill}>
            <Text style={styles.confidentialText}>AMU Confidential • MRL Only</Text>
          </View>
        </View>
        <Text style={styles.heroTitle}>CONNECTED FARMERS MRL AUDIT</Text>
        <Text style={styles.heroSub}>
          Authoritative Maximum Residue Limit & Veterinary Withdrawal Verification
        </Text>
      </View>

      {/* Filter & Search Bar */}
      <View style={styles.filtersSection}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search farmer, farm, tag, medication..."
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

        {/* Tab Filter Row */}
        <View style={styles.filterPillRow}>
          {/* Product Selectors */}
          <TouchableOpacity
            style={[styles.fPill, productFilter === 'ALL' && styles.fPillActive]}
            onPress={() => setProductFilter('ALL')}
          >
            <Text style={[styles.fPillText, productFilter === 'ALL' && styles.fPillTextActive]}>
              All Products
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.fPill, productFilter === 'MILK' && styles.fPillActive]}
            onPress={() => setProductFilter('MILK')}
          >
            <Text style={[styles.fPillText, productFilter === 'MILK' && styles.fPillTextActive]}>
              Milk
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.fPill, productFilter === 'EGGS' && styles.fPillActive]}
            onPress={() => setProductFilter('EGGS')}
          >
            <Text style={[styles.fPillText, productFilter === 'EGGS' && styles.fPillTextActive]}>
              Eggs
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.filterPillRow, { marginTop: 6 }]}>
          {/* Status Selectors */}
          <TouchableOpacity
            style={[styles.fPill, statusFilter === 'ALL' && styles.fPillActiveDark]}
            onPress={() => setStatusFilter('ALL')}
          >
            <Text style={[styles.fPillText, statusFilter === 'ALL' && styles.fPillTextActive]}>
              All Status
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.fPill, statusFilter === 'SAFE' && styles.fPillActiveGreen]}
            onPress={() => setStatusFilter('SAFE')}
          >
            <Text style={[styles.fPillText, statusFilter === 'SAFE' && styles.fPillTextActive]}>
              SAFE TO COLLECT
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.fPill, statusFilter === 'RESTRICTED' && styles.fPillActiveRed]}
            onPress={() => setStatusFilter('RESTRICTED')}
          >
            <Text style={[styles.fPillText, statusFilter === 'RESTRICTED' && styles.fPillTextActive]}>
              DO NOT COLLECT
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Dossier List */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#0284c7" />
          <Text style={styles.loadingText}>Fetching authoritative MRL safety evaluations...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorTitle}>Communication Error</Text>
          <Text style={styles.errorDesc}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadMrlData}>
            <Text style={styles.retryBtnText}>Retry</Text>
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
          {filteredRecords.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🛡️</Text>
              <Text style={styles.emptyTitle}>No Safety Records Found</Text>
              <Text style={styles.emptyDesc}>
                {searchQuery || statusFilter !== 'ALL'
                  ? 'No records match your active search and safety filter criteria.'
                  : 'All connected suppliers currently have cleared Food Safety and MRL compliance status.'}
              </Text>
            </View>
          ) : (
            filteredRecords.map((r, idx) => {
              const isRestricted =
                r.withdrawalActive ||
                r.milkSafetyStatus === 'RESTRICTED' ||
                r.eggSafetyStatus === 'RESTRICTED' ||
                r.milkSafetyStatus === 'DO NOT COLLECT' ||
                r.eggSafetyStatus === 'DO NOT COLLECT';

              // Exact mathematical withdrawal calculation
              let daysElapsed = 0;
              let daysRemaining = r.daysRemaining || 0;
              let resumeDateStr = r.resumeDate ? new Date(r.resumeDate).toDateString() : 'Immediate';

              if (r.prescriptionDate && r.withdrawalPeriodDays) {
                const pDate = new Date(r.prescriptionDate);
                daysElapsed = Math.max(0, Math.floor((Date.now() - pDate.getTime()) / 86400000));
                daysRemaining = Math.max(0, r.withdrawalPeriodDays - daysElapsed);
                const rDate = new Date(pDate.getTime() + r.withdrawalPeriodDays * 86400000);
                resumeDateStr = rDate.toDateString();
              }

              return (
                <View
                  key={r._id || r.id || `mrl-${idx}`}
                  style={[styles.dossierCard, isRestricted && styles.dossierCardRestricted]}
                >
                  <View style={styles.cardHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.farmerTitle}>{r.farmerName || 'Supplier Partner'}</Text>
                      <Text style={styles.farmerSub}>
                        Farmer ID: {r.farmerId || '—'} • Farm: {r.farmName || r.farmId || '—'}
                      </Text>
                      <Text style={styles.tagText}>Animal Tag / Batch: {r.animalTag || r.tagId || 'Herd Unit'}</Text>
                    </View>
                    <View
                      style={[
                        styles.badgeStatus,
                        isRestricted ? styles.badgeRestricted : styles.badgeSafe,
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeStatusText,
                          { color: isRestricted ? '#b91c1c' : '#15803d' },
                        ]}
                      >
                        {isRestricted ? 'DO NOT COLLECT' : 'SAFE TO COLLECT'}
                      </Text>
                    </View>
                  </View>

                  {/* Dual Status Cards for Milk & Eggs */}
                  <View style={styles.dualStatusRow}>
                    <View
                      style={[
                        styles.productDossierBox,
                        r.milkSafetyStatus === 'RESTRICTED' || r.milkSafetyStatus === 'DO NOT COLLECT'
                          ? styles.pBoxRestricted
                          : styles.pBoxSafe,
                      ]}
                    >
                      <Text style={styles.pBoxLabel}>MILK SAFETY</Text>
                      <Text
                        style={[
                          styles.pBoxValue,
                          {
                            color:
                              r.milkSafetyStatus === 'RESTRICTED' || r.milkSafetyStatus === 'DO NOT COLLECT'
                                ? '#b91c1c'
                                : '#15803d',
                          },
                        ]}
                      >
                        {r.milkSafetyStatus || 'SAFE TO COLLECT'}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.productDossierBox,
                        r.eggSafetyStatus === 'RESTRICTED' || r.eggSafetyStatus === 'DO NOT COLLECT'
                          ? styles.pBoxRestricted
                          : styles.pBoxSafe,
                      ]}
                    >
                      <Text style={styles.pBoxLabel}>EGG SAFETY</Text>
                      <Text
                        style={[
                          styles.pBoxValue,
                          {
                            color:
                              r.eggSafetyStatus === 'RESTRICTED' || r.eggSafetyStatus === 'DO NOT COLLECT'
                                ? '#b91c1c'
                                : '#15803d',
                          },
                        ]}
                      >
                        {r.eggSafetyStatus || 'SAFE TO COLLECT'}
                      </Text>
                    </View>
                  </View>

                  {/* Withdrawal Details if Restricted */}
                  {isRestricted && (
                    <View style={styles.withdrawalBox}>
                      <Text style={styles.wTitle}>⚠️ Active Veterinary Chemical Withdrawal</Text>
                      <View style={styles.wGrid}>
                        <View style={styles.wItem}>
                          <Text style={styles.wLabel}>Days Remaining:</Text>
                          <Text style={[styles.wVal, { color: '#b91c1c', fontWeight: '800' }]}>
                            {daysRemaining} day{daysRemaining === 1 ? '' : 's'}
                          </Text>
                        </View>
                        <View style={styles.wItem}>
                          <Text style={styles.wLabel}>Collection Resume Date:</Text>
                          <Text style={styles.wVal}>{resumeDateStr}</Text>
                        </View>
                        {r.drugName && (
                          <View style={styles.wItem}>
                            <Text style={styles.wLabel}>Prescribed Medication:</Text>
                            <Text style={styles.wVal}>{r.drugName}</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  )}

                  {/* Rationale and Compliance Notice */}
                  <View style={styles.rationaleBox}>
                    <Text style={styles.rLabel}>Procurement Rationale:</Text>
                    <Text style={styles.rDesc}>
                      {r.procurementRationale ||
                        (isRestricted
                          ? 'Active antimicrobial withdrawal restriction. Collection prohibited to ensure food safety.'
                          : 'No active clinical restrictions. Product meets FSSAI Maximum Residue Limit compliance thresholds.')}
                    </Text>
                  </View>

                  {/* Card Action */}
                  <TouchableOpacity
                    style={styles.viewFarmerDossierBtn}
                    onPress={() => {
                      if (onSelectFarmer) onSelectFarmer(r);
                      if (onNavigate) onNavigate('farmer-safety', { farmer: r });
                    }}
                  >
                    <Text style={styles.viewFarmerDossierText}>
                      View Farmer Dossier ({r.farmerId || 'Supplier'}) →
                    </Text>
                  </TouchableOpacity>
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
  heroBanner: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: '#38bdf8',
    letterSpacing: 1,
  },
  confidentialPill: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  confidentialText: {
    fontSize: 9,
    color: '#94a3b8',
    fontWeight: '700',
  },
  heroTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  heroSub: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  filtersSection: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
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
    marginBottom: 8,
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
  filterPillRow: {
    flexDirection: 'row',
    gap: 6,
  },
  fPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
  },
  fPillActive: {
    backgroundColor: '#0284c7',
  },
  fPillActiveDark: {
    backgroundColor: '#0f172a',
  },
  fPillActiveGreen: {
    backgroundColor: '#16a34a',
  },
  fPillActiveRed: {
    backgroundColor: '#dc2626',
  },
  fPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  fPillTextActive: {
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
  dossierCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  dossierCardRestricted: {
    borderColor: '#fca5a5',
    backgroundColor: '#fffcfc',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  farmerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  farmerSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 1,
  },
  tagText: {
    fontSize: 11,
    color: '#475569',
    marginTop: 2,
    fontWeight: '600',
  },
  badgeStatus: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeSafe: {
    backgroundColor: '#dcfce7',
  },
  badgeRestricted: {
    backgroundColor: '#fee2e2',
  },
  badgeStatusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  dualStatusRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  productDossierBox: {
    flex: 1,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  pBoxSafe: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
  },
  pBoxRestricted: {
    backgroundColor: '#fef2f2',
    borderColor: '#fca5a5',
  },
  pBoxLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 2,
  },
  pBoxValue: {
    fontSize: 11,
    fontWeight: '800',
  },
  withdrawalBox: {
    backgroundColor: '#fef2f2',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fecaca',
    marginBottom: 10,
  },
  wTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#991b1b',
    marginBottom: 6,
  },
  wGrid: {
    gap: 3,
  },
  wItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  wLabel: {
    fontSize: 11,
    color: '#7f1d1d',
  },
  wVal: {
    fontSize: 11,
    color: '#0f172a',
    fontWeight: '600',
  },
  rationaleBox: {
    backgroundColor: '#f8fafc',
    padding: 8,
    borderRadius: 6,
    marginBottom: 10,
  },
  rLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 2,
  },
  rDesc: {
    fontSize: 11,
    color: '#334155',
    lineHeight: 15,
  },
  viewFarmerDossierBtn: {
    backgroundColor: '#f1f5f9',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  viewFarmerDossierText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0284c7',
  },
});
