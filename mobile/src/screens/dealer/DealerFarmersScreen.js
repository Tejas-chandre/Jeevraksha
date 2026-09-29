import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  Alert,
  RefreshControl,
} from 'react-native';
import {
  fetchDealerDirectory,
  fetchDealerFarmers,
  addDealerFarmer,
  saveDealerFarmers,
  fetchDealerMrlProcurement,
} from '../../services/data';

export default function DealerFarmersScreen({
  onNavigate,
  onSelectFarmer,
  onProcureMilk,
  onProcureEggs,
}) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [connectedFarmers, setConnectedFarmers] = useState([]);
  const [directoryItems, setDirectoryItems] = useState([]);
  const [mrlRecords, setMrlRecords] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Add Farmer Modal State
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [searchIdentifier, setSearchIdentifier] = useState('');
  const [verifiedCandidate, setVerifiedCandidate] = useState(null);
  const [searchingCandidate, setSearchingCandidate] = useState(false);
  const [addCandidateError, setAddCandidateError] = useState(null);
  const [submittingAdd, setSubmittingAdd] = useState(false);

  // Farmer Details Modal State
  const [selectedFarmer, setSelectedFarmer] = useState(null);

  const loadAll = async () => {
    try {
      setError(null);
      const [farmers, directory, mrl] = await Promise.all([
        fetchDealerFarmers().catch(() => []),
        fetchDealerDirectory().catch(() => []),
        fetchDealerMrlProcurement().catch(() => []),
      ]);
      setConnectedFarmers(Array.isArray(farmers) ? farmers : []);
      setDirectoryItems(Array.isArray(directory) ? directory : []);
      setMrlRecords(Array.isArray(mrl) ? mrl : []);
    } catch (err) {
      console.warn('Failed to load supplier directory:', err);
      setError('Unable to load supplier directory. Check your connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadAll();
  };

  // Search & verify against platform directory
  const handleVerifyCandidate = () => {
    const q = searchIdentifier.trim().toLowerCase();
    if (!q) {
      setAddCandidateError('Please enter a Farmer ID or registered Mobile Number.');
      return;
    }
    setSearchingCandidate(true);
    setAddCandidateError(null);
    setVerifiedCandidate(null);

    const cleanDigits = q.replace(/\D/g, '');

    const found = directoryItems.find((item) => {
      const fid = String(item.farmerId || item.id || '').toLowerCase();
      const phone = String(item.mobile || item.phone || item.mobileNumber || '').replace(/\D/g, '');
      const farmId = String(item.farmId || '').toLowerCase();
      return (
        fid === q ||
        (cleanDigits.length >= 10 && phone.includes(cleanDigits.slice(-10))) ||
        farmId === q
      );
    });

    setSearchingCandidate(false);
    if (found) {
      const alreadyConnected = connectedFarmers.some((cf) => {
        const cfFid = String(cf.farmerId || cf.id || '');
        const fFid = String(found.farmerId || found.id || '');
        return cfFid && fFid && cfFid === fFid;
      });
      setVerifiedCandidate({ ...found, alreadyConnected });
    } else {
      setAddCandidateError('No registered & verified farmer matches this ID or Mobile Number in JeevRaksha.');
    }
  };

  const handleAddConfirmed = async () => {
    if (!verifiedCandidate) return;
    if (verifiedCandidate.alreadyConnected) {
      Alert.alert('Already Connected', 'This farmer is already present in your supplier network.');
      return;
    }
    setSubmittingAdd(true);
    try {
      await addDealerFarmer(verifiedCandidate);
      Alert.alert('Supplier Added', `${verifiedCandidate.farmerName || verifiedCandidate.fullName || 'Farmer'} is now connected to your procurement network.`);
      setAddModalVisible(false);
      setVerifiedCandidate(null);
      setSearchIdentifier('');
      loadAll();
    } catch (e) {
      Alert.alert('Connection Failed', e.message || 'Unable to add farmer.');
    } finally {
      setSubmittingAdd(false);
    }
  };

  const handleRemoveFarmer = (farmer) => {
    const name = farmer.farmerName || farmer.fullName || 'Farmer';
    const targetId = farmer.farmerId || farmer.id;

    Alert.alert(
      'Remove Supplier',
      `Are you sure you want to disconnect ${name} from your procurement supplier list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              const updated = connectedFarmers.filter(
                (f) => (f.farmerId || f.id) !== targetId
              );
              await saveDealerFarmers(updated);
              setConnectedFarmers(updated);
              Alert.alert('Removed', `${name} has been removed from your network.`);
            } catch (err) {
              Alert.alert('Error', 'Unable to remove supplier. Please try again.');
            }
          },
        },
      ]
    );
  };

  // Helper to determine real-time safety status from authoritative MRL records
  const getSafetyBadge = (farmer) => {
    const fid = String(farmer.farmerId || farmer.id || '').trim();
    const farmId = String(farmer.farmId || '').trim();
    const mrl = mrlRecords.find((r) => {
      const rfId = String(r.farmerId || '').trim();
      const rFarmId = String(r.farmId || '').trim();
      return (fid && rfId === fid) || (farmId && rFarmId === farmId);
    });

    if (!mrl) return { text: 'SAFE TO COLLECT', color: '#16a34a', bg: '#f0fdf4' };

    const isRestricted =
      mrl.withdrawalActive ||
      mrl.milkSafetyStatus === 'RESTRICTED' ||
      mrl.eggSafetyStatus === 'RESTRICTED' ||
      mrl.milkSafetyStatus === 'DO NOT COLLECT' ||
      mrl.eggSafetyStatus === 'DO NOT COLLECT';

    if (isRestricted) {
      return { text: 'WITHDRAWAL ACTIVE (RESTRICTED)', color: '#dc2626', bg: '#fef2f2' };
    }
    return { text: 'SAFE TO COLLECT', color: '#16a34a', bg: '#f0fdf4' };
  };

  const filteredFarmers = connectedFarmers.filter((f) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      String(f.farmerName || f.fullName || '').toLowerCase().includes(q) ||
      String(f.farmerId || f.id || '').toLowerCase().includes(q) ||
      String(f.farmId || '').toLowerCase().includes(q) ||
      String(f.village || '').toLowerCase().includes(q) ||
      String(f.district || '').toLowerCase().includes(q)
    );
  });

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Supplier Directory</Text>
          <Text style={styles.headerSub}>
            {connectedFarmers.length} Connected Farmer{connectedFarmers.length === 1 ? '' : 's'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => {
            setSearchIdentifier('');
            setVerifiedCandidate(null);
            setAddCandidateError(null);
            setAddModalVisible(true);
          }}
        >
          <Text style={styles.addBtnText}>+ Connect Farmer</Text>
        </TouchableOpacity>
      </View>

      {/* Search Input */}
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search by Farmer Name, Farm ID, Village..."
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
      </View>

      {/* Main Content */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#0284c7" />
          <Text style={styles.loadingText}>Fetching connected supplier directory...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Error Loading Directory</Text>
          <Text style={styles.errorDesc}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadAll}>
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
          {filteredFarmers.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>👥</Text>
              <Text style={styles.emptyTitle}>
                {searchQuery ? 'No Matching Suppliers' : 'No Connected Farmers Found'}
              </Text>
              <Text style={styles.emptyDesc}>
                {searchQuery
                  ? 'No suppliers match your current search terms.'
                  : 'Connect registered livestock farmers to start recording milk and egg procurement batches.'}
              </Text>
              <TouchableOpacity
                style={styles.emptyAddBtn}
                onPress={() => setAddModalVisible(true)}
              >
                <Text style={styles.emptyAddBtnText}>+ Add First Farmer</Text>
              </TouchableOpacity>
            </View>
          ) : (
            filteredFarmers.map((f, idx) => {
              const safety = getSafetyBadge(f);
              const products = Array.isArray(f.products) ? f.products : ['Milk'];
              const hasMilk = products.some((p) => String(p).toLowerCase().includes('milk'));
              const hasEggs = products.some(
                (p) => String(p).toLowerCase().includes('egg') || String(p).toLowerCase().includes('poultry')
              );

              return (
                <View key={f.farmerId || f.id || `cf-${idx}`} style={styles.supplierCard}>
                  <View style={styles.cardTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.supplierName}>
                        {f.farmerName || f.fullName || 'Registered Farmer'}
                      </Text>
                      <Text style={styles.supplierSub}>
                        Farmer ID: {f.farmerId || f.id || '—'} • Farm: {f.farmId || f.farmName || '—'}
                      </Text>
                    </View>
                    <View style={[styles.safetyPill, { backgroundColor: safety.bg }]}>
                      <Text style={[styles.safetyPillText, { color: safety.color }]}>
                        {safety.text}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cardDetails}>
                    <Text style={styles.detailRow}>
                      📱 Mobile: <Text style={styles.detailVal}>{f.phone || f.mobile || '—'}</Text>
                    </Text>
                    <Text style={styles.detailRow}>
                      📍 Location: <Text style={styles.detailVal}>{f.village ? `${f.village}, ` : ''}{f.district || f.state || 'Maharashtra'}</Text>
                    </Text>
                    <Text style={styles.detailRow}>
                      🌾 Products: <Text style={styles.detailVal}>{products.join(', ')}</Text>
                    </Text>
                  </View>

                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      style={styles.actionBtnOutline}
                      onPress={() => setSelectedFarmer(f)}
                    >
                      <Text style={styles.actionBtnOutlineText}>Details</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.actionBtnOutline}
                      onPress={() => {
                        if (onSelectFarmer) onSelectFarmer(f);
                        if (onNavigate) onNavigate('farmer-safety', { farmer: f });
                      }}
                    >
                      <Text style={styles.actionBtnOutlineText}>Safety Dossier</Text>
                    </TouchableOpacity>

                    {hasMilk && (
                      <TouchableOpacity
                        style={styles.procureBtn}
                        onPress={() => {
                          if (onProcureMilk) onProcureMilk(f);
                          else if (onNavigate) onNavigate('purchase-milk', { farmer: f });
                        }}
                      >
                        <Text style={styles.procureBtnText}>+ Milk</Text>
                      </TouchableOpacity>
                    )}

                    {hasEggs && (
                      <TouchableOpacity
                        style={[styles.procureBtn, { backgroundColor: '#ea580c' }]}
                        onPress={() => {
                          if (onProcureEggs) onProcureEggs(f);
                          else if (onNavigate) onNavigate('purchase-eggs', { farmer: f });
                        }}
                      >
                        <Text style={styles.procureBtnText}>+ Eggs</Text>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      style={styles.removeBtn}
                      onPress={() => handleRemoveFarmer(f)}
                    >
                      <Text style={styles.removeBtnText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Add Farmer Modal */}
      <Modal visible={addModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.addModalCard}>
            <View style={styles.addModalHeader}>
              <Text style={styles.addModalTitle}>Connect Registered Farmer</Text>
              <TouchableOpacity onPress={() => setAddModalVisible(false)}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.addModalHint}>
              Enter Farmer ID or 10-digit mobile number to verify supplier identity against JeevRaksha directory.
            </Text>

            <View style={styles.inputSearchWrap}>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. FAR-1002 or 9876543210"
                placeholderTextColor="#94a3b8"
                value={searchIdentifier}
                onChangeText={setSearchIdentifier}
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={styles.verifyBtn}
                onPress={handleVerifyCandidate}
                disabled={searchingCandidate}
              >
                {searchingCandidate ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.verifyBtnText}>Verify</Text>
                )}
              </TouchableOpacity>
            </View>

            {addCandidateError && (
              <View style={styles.candidateErrorBox}>
                <Text style={styles.candidateErrorText}>{addCandidateError}</Text>
              </View>
            )}

            {verifiedCandidate && (
              <View style={styles.candidateBox}>
                <View style={styles.candidateTop}>
                  <Text style={styles.candidateName}>
                    {verifiedCandidate.farmerName || verifiedCandidate.fullName}
                  </Text>
                  <View style={styles.verifiedTag}>
                    <Text style={styles.verifiedTagText}>✓ Registered & Verified</Text>
                  </View>
                </View>

                <Text style={styles.candDetail}>Farmer ID: <Text style={styles.bold}>{verifiedCandidate.farmerId || verifiedCandidate.id}</Text></Text>
                <Text style={styles.candDetail}>Farm: <Text style={styles.bold}>{verifiedCandidate.farmName || verifiedCandidate.farmId || 'Main Farm'}</Text></Text>
                <Text style={styles.candDetail}>Mobile: <Text style={styles.bold}>{verifiedCandidate.mobile || verifiedCandidate.phone}</Text></Text>
                <Text style={styles.candDetail}>Village: <Text style={styles.bold}>{verifiedCandidate.village || '—'}, {verifiedCandidate.district || '—'}</Text></Text>
                <Text style={styles.candDetail}>Products: <Text style={styles.bold}>{Array.isArray(verifiedCandidate.products) ? verifiedCandidate.products.join(', ') : 'Milk'}</Text></Text>

                {verifiedCandidate.alreadyConnected ? (
                  <View style={styles.connectedNotice}>
                    <Text style={styles.connectedNoticeText}>Already in your connected supplier list.</Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.confirmAddBtn}
                    onPress={handleAddConfirmed}
                    disabled={submittingAdd}
                  >
                    {submittingAdd ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Text style={styles.confirmAddText}>Add to My Farmers Network</Text>
                    )}
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Farmer Details Modal */}
      {selectedFarmer && (
        <Modal visible={true} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.detailsCard}>
              <Text style={styles.detHeader}>Supplier Dossier</Text>
              <Text style={styles.detName}>{selectedFarmer.farmerName || selectedFarmer.fullName}</Text>

              <View style={styles.detList}>
                <View style={styles.detRow}>
                  <Text style={styles.detLabel}>Farmer ID</Text>
                  <Text style={styles.detVal}>{selectedFarmer.farmerId || selectedFarmer.id}</Text>
                </View>
                <View style={styles.detRow}>
                  <Text style={styles.detLabel}>Farm ID</Text>
                  <Text style={styles.detVal}>{selectedFarmer.farmId || '—'}</Text>
                </View>
                <View style={styles.detRow}>
                  <Text style={styles.detLabel}>Farm Name</Text>
                  <Text style={styles.detVal}>{selectedFarmer.farmName || '—'}</Text>
                </View>
                <View style={styles.detRow}>
                  <Text style={styles.detLabel}>Mobile Number</Text>
                  <Text style={styles.detVal}>{selectedFarmer.phone || selectedFarmer.mobile || '—'}</Text>
                </View>
                <View style={styles.detRow}>
                  <Text style={styles.detLabel}>Village / Sector</Text>
                  <Text style={styles.detVal}>{selectedFarmer.village || '—'}</Text>
                </View>
                <View style={styles.detRow}>
                  <Text style={styles.detLabel}>District</Text>
                  <Text style={styles.detVal}>{selectedFarmer.district || '—'}</Text>
                </View>
                <View style={styles.detRow}>
                  <Text style={styles.detLabel}>State</Text>
                  <Text style={styles.detVal}>{selectedFarmer.state || 'Maharashtra'}</Text>
                </View>
                <View style={styles.detRow}>
                  <Text style={styles.detLabel}>Products</Text>
                  <Text style={styles.detVal}>
                    {Array.isArray(selectedFarmer.products) ? selectedFarmer.products.join(', ') : 'Milk, Eggs'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.closeModalBtn}
                onPress={() => setSelectedFarmer(null)}
              >
                <Text style={styles.closeModalText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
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
  addBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 12,
  },
  searchSection: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 40,
  },
  searchIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0f172a',
  },
  clearText: {
    fontSize: 14,
    color: '#94a3b8',
    paddingHorizontal: 4,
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
  },
  errorContainer: {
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
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 20,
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
    marginBottom: 16,
  },
  emptyAddBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  emptyAddBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  supplierCard: {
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
    marginBottom: 8,
  },
  supplierName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  supplierSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  safetyPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  safetyPillText: {
    fontSize: 9,
    fontWeight: '800',
  },
  cardDetails: {
    gap: 3,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    marginBottom: 10,
  },
  detailRow: {
    fontSize: 12,
    color: '#64748b',
  },
  detailVal: {
    color: '#0f172a',
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  actionBtnOutline: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
  },
  actionBtnOutlineText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#334155',
  },
  procureBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  procureBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  removeBtn: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  removeBtnText: {
    color: '#b91c1c',
    fontSize: 12,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  addModalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    width: '100%',
    padding: 20,
    maxHeight: '85%',
  },
  addModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  addModalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  modalCloseText: {
    fontSize: 18,
    color: '#94a3b8',
    fontWeight: '700',
  },
  addModalHint: {
    fontSize: 12,
    color: '#64748b',
    lineHeight: 16,
    marginBottom: 14,
  },
  inputSearchWrap: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  modalInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 13,
    color: '#0f172a',
  },
  verifyBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  verifyBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  candidateErrorBox: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fca5a5',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  candidateErrorText: {
    color: '#b91c1c',
    fontSize: 12,
  },
  candidateBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 4,
  },
  candidateTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  candidateName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  verifiedTag: {
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  verifiedTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#059669',
  },
  candDetail: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 3,
  },
  bold: {
    color: '#0f172a',
    fontWeight: '600',
  },
  confirmAddBtn: {
    backgroundColor: '#059669',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  confirmAddText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  connectedNotice: {
    backgroundColor: '#e0f2fe',
    padding: 8,
    borderRadius: 6,
    marginTop: 10,
    alignItems: 'center',
  },
  connectedNoticeText: {
    color: '#0369a1',
    fontSize: 12,
    fontWeight: '600',
  },
  detailsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    width: '100%',
    padding: 20,
  },
  detHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
  },
  detName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 14,
  },
  detList: {
    gap: 8,
    marginBottom: 16,
  },
  detRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  detLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  detVal: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0f172a',
  },
  closeModalBtn: {
    backgroundColor: '#0284c7',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  closeModalText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
});
