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
  RefreshControl,
} from 'react-native';
import {
  fetchDealerMrlProcurement,
  fetchDealerFarmers,
  fetchDealerNotifications,
  markAllDealerNotificationsRead,
} from '../../services/data';

export default function DealerDashboardScreen({
  user,
  onNavigate,
  onSelectFarmer,
  currentLang = 'en',
  onSelectLang,
  onLogout,
}) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [mrlRecords, setMrlRecords] = useState([]);
  const [farmers, setFarmers] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [productFilter, setProductFilter] = useState('ALL'); // 'ALL' | 'MILK' | 'EGGS'
  const [notificationModalVisible, setNotificationModalVisible] = useState(false);
  const [selectedRestriction, setSelectedRestriction] = useState(null);
  const [selectedFarmerDetails, setSelectedFarmerDetails] = useState(null);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const loadData = async () => {
    try {
      setError(null);
      const [mrlRes, farmersRes, notifsRes] = await Promise.all([
        fetchDealerMrlProcurement(),
        fetchDealerFarmers(),
        fetchDealerNotifications(),
      ]);
      setMrlRecords(Array.isArray(mrlRes) ? mrlRes : []);
      setFarmers(Array.isArray(farmersRes) ? farmersRes : []);
      setNotifications(Array.isArray(notifsRes) ? notifsRes : []);
    } catch (err) {
      console.warn('Dashboard load error:', err);
      setError(err.message || 'Unable to load dashboard data. Please verify your connection.');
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

  const handleMarkAllRead = async () => {
    try {
      await markAllDealerNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (e) {
      console.warn('Failed to mark notifications read:', e);
    }
  };

  // Compute live safety counts from authoritative MRL records
  const milkSafeCount = mrlRecords.filter(
    (r) =>
      r.milkSafetyStatus === 'SAFE TO COLLECT' ||
      r.milkSafetyStatus === 'CLEARED' ||
      (!r.withdrawalActive && r.milkSafetyStatus !== 'RESTRICTED' && r.milkSafetyStatus !== 'DO NOT COLLECT')
  ).length;

  const milkUnsafeCount = mrlRecords.filter(
    (r) =>
      r.milkSafetyStatus === 'RESTRICTED' ||
      r.milkSafetyStatus === 'DO NOT COLLECT' ||
      r.milkSafetyStatus === 'WITHDRAWAL_ACTIVE'
  ).length;

  const eggsSafeCount = mrlRecords.filter(
    (r) =>
      r.eggSafetyStatus === 'SAFE TO COLLECT' ||
      r.eggSafetyStatus === 'CLEARED' ||
      (!r.withdrawalActive && r.eggSafetyStatus !== 'RESTRICTED' && r.eggSafetyStatus !== 'DO NOT COLLECT')
  ).length;

  const eggsUnsafeCount = mrlRecords.filter(
    (r) =>
      r.eggSafetyStatus === 'RESTRICTED' ||
      r.eggSafetyStatus === 'DO NOT COLLECT' ||
      r.eggSafetyStatus === 'WITHDRAWAL_ACTIVE'
  ).length;

  // Combine farmers with their MRL safety dossier
  const combinedFarmers = farmers.map((f) => {
    const fid = String(f.farmerId || f.id || '').trim();
    const farmId = String(f.farmId || '').trim();
    const mrl = mrlRecords.find((r) => {
      const rfId = String(r.farmerId || '').trim();
      const rFarmId = String(r.farmId || '').trim();
      return (fid && rfId === fid) || (farmId && rFarmId === farmId);
    });

    const isMilkSafe = mrl
      ? mrl.milkSafetyStatus === 'SAFE TO COLLECT' || (!mrl.withdrawalActive && mrl.milkSafetyStatus !== 'RESTRICTED')
      : true;
    const isEggSafe = mrl
      ? mrl.eggSafetyStatus === 'SAFE TO COLLECT' || (!mrl.withdrawalActive && mrl.eggSafetyStatus !== 'RESTRICTED')
      : true;

    return {
      ...f,
      mrl,
      isMilkSafe,
      isEggSafe,
      milkStatus: mrl?.milkSafetyStatus || (isMilkSafe ? 'SAFE TO COLLECT' : 'DO NOT COLLECT'),
      eggStatus: mrl?.eggSafetyStatus || (isEggSafe ? 'SAFE TO COLLECT' : 'DO NOT COLLECT'),
      animalTag: mrl?.animalTag || mrl?.tagId || f.tagId || '—',
      batchNo: mrl?.batchNo || mrl?.batchId || f.batchNo || '—',
      lastAudit: mrl?.lastAuditDate || mrl?.updatedAt || 'Recent',
      restrictionInfo: mrl?.procurementRationale || mrl?.reason || null,
      drugName: mrl?.drugName || 'Veterinary Medication',
      resumeDate: mrl?.resumeDate || mrl?.withdrawalEndDate || null,
    };
  });

  // Filter based on search query and product tabs
  const filteredFarmers = combinedFarmers.filter((f) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      String(f.farmerName || f.fullName || '').toLowerCase().includes(q) ||
      String(f.farmerId || f.id || '').toLowerCase().includes(q) ||
      String(f.farmName || '').toLowerCase().includes(q) ||
      String(f.village || '').toLowerCase().includes(q) ||
      String(f.district || '').toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (productFilter === 'MILK') {
      const hasMilk = Array.isArray(f.products)
        ? f.products.some((p) => String(p).toLowerCase().includes('milk'))
        : true;
      return hasMilk;
    }
    if (productFilter === 'EGGS') {
      const hasEggs = Array.isArray(f.products)
        ? f.products.some((p) => String(p).toLowerCase().includes('egg') || String(p).toLowerCase().includes('poultry'))
        : true;
      return hasEggs;
    }
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.brandTitle}>JeevRaksha Dealer</Text>
          <Text style={styles.greetingText}>
            {getGreeting()}, {user?.fullName || user?.name || 'Partner'}
          </Text>
          <View style={styles.badgeRow}>
            <View style={styles.activeBadge}>
              <View style={styles.greenDot} />
              <Text style={styles.activeText}>Procurement Operations: Active</Text>
            </View>
          </View>
        </View>

        <View style={styles.headerRight}>
          {/* Tri-lingual Picker */}
          <View style={styles.langSelector}>
            {['en', 'hi', 'mr'].map((lang) => (
              <TouchableOpacity
                key={lang}
                onPress={() => onSelectLang && onSelectLang(lang)}
                style={[styles.langBtn, currentLang === lang && styles.langBtnActive]}
              >
                <Text style={[styles.langText, currentLang === lang && styles.langTextActive]}>
                  {lang.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Notification Bell */}
          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => setNotificationModalVisible(true)}
          >
            <Text style={styles.bellIcon}>🔔</Text>
            {unreadCount > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Body */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#0284c7" />
          <Text style={styles.loadingText}>Syncing procurement safety data...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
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
          {/* KPI Summary Cards */}
          <Text style={styles.sectionHeader}>Procurement Safety Status</Text>
          <View style={styles.kpiGrid}>
            {/* Milk Summary Card */}
            <View style={styles.kpiCard}>
              <View style={styles.kpiCardTop}>
                <Text style={styles.kpiIcon}>🥛</Text>
                <Text style={styles.kpiTitle}>MILK</Text>
              </View>
              <View style={styles.kpiStatsRow}>
                <View style={[styles.kpiStatBox, { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }]}>
                  <Text style={[styles.kpiVal, { color: '#16a34a' }]}>{milkSafeCount}</Text>
                  <Text style={styles.kpiLbl}>Safe</Text>
                </View>
                <View style={[styles.kpiStatBox, { backgroundColor: '#fef2f2', borderColor: '#fecaca' }]}>
                  <Text style={[styles.kpiVal, { color: '#dc2626' }]}>{milkUnsafeCount}</Text>
                  <Text style={styles.kpiLbl}>Not Safe</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.kpiActionBtn}
                onPress={() => onNavigate && onNavigate('purchase-milk')}
              >
                <Text style={styles.kpiActionText}>+ Procure Milk</Text>
              </TouchableOpacity>
            </View>

            {/* Eggs Summary Card */}
            <View style={styles.kpiCard}>
              <View style={styles.kpiCardTop}>
                <Text style={styles.kpiIcon}>🥚</Text>
                <Text style={styles.kpiTitle}>EGGS</Text>
              </View>
              <View style={styles.kpiStatsRow}>
                <View style={[styles.kpiStatBox, { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }]}>
                  <Text style={[styles.kpiVal, { color: '#16a34a' }]}>{eggsSafeCount}</Text>
                  <Text style={styles.kpiLbl}>Safe</Text>
                </View>
                <View style={[styles.kpiStatBox, { backgroundColor: '#fef2f2', borderColor: '#fecaca' }]}>
                  <Text style={[styles.kpiVal, { color: '#dc2626' }]}>{eggsUnsafeCount}</Text>
                  <Text style={styles.kpiLbl}>Not Safe</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.kpiActionBtn}
                onPress={() => onNavigate && onNavigate('purchase-eggs')}
              >
                <Text style={styles.kpiActionText}>+ Procure Eggs</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Quick Action Navigation Grid */}
          <View style={styles.quickNavRow}>
            <TouchableOpacity
              style={styles.quickNavTile}
              onPress={() => onNavigate && onNavigate('farmers')}
            >
              <Text style={styles.quickNavIcon}>👥</Text>
              <Text style={styles.quickNavText}>Supplier Directory</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickNavTile}
              onPress={() => onNavigate && onNavigate('safety')}
            >
              <Text style={styles.quickNavIcon}>🛡️</Text>
              <Text style={styles.quickNavText}>MRL Safety Portal</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickNavTile}
              onPress={() => onNavigate && onNavigate('history')}
            >
              <Text style={styles.quickNavIcon}>📋</Text>
              <Text style={styles.quickNavText}>Purchase History</Text>
            </TouchableOpacity>
          </View>

          {/* Search Bar */}
          <View style={styles.searchBar}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search Farmer, Farm ID, Village, District..."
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

          {/* Product Filter Tabs */}
          <View style={styles.filterTabs}>
            {['ALL', 'MILK', 'EGGS'].map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[styles.filterTab, productFilter === tab && styles.filterTabActive]}
                onPress={() => setProductFilter(tab)}
              >
                <Text style={[styles.filterTabText, productFilter === tab && styles.filterTabTextActive]}>
                  {tab === 'ALL' ? 'All Products' : tab === 'MILK' ? 'Milk Suppliers' : 'Egg Suppliers'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Connected Farmer Safety Cards */}
          <View style={styles.farmersHeaderRow}>
            <Text style={styles.sectionHeader}>Connected Supplier Herd & MRL Status</Text>
            <Text style={styles.farmerCountText}>({filteredFarmers.length})</Text>
          </View>

          {filteredFarmers.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🌾</Text>
              <Text style={styles.emptyTitle}>No Suppliers Found</Text>
              <Text style={styles.emptyDesc}>
                {searchQuery
                  ? 'No connected suppliers match your search filters.'
                  : 'You have not connected any farmers yet. Tap below to connect registered suppliers.'}
              </Text>
              <TouchableOpacity
                style={styles.addFarmerBtn}
                onPress={() => onNavigate && onNavigate('farmers')}
              >
                <Text style={styles.addFarmerBtnText}>+ Connect Farmers</Text>
              </TouchableOpacity>
            </View>
          ) : (
            filteredFarmers.map((f, idx) => (
              <View key={f.farmerId || f.id || `f-${idx}`} style={styles.farmerCard}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.farmerName}>{f.farmerName || f.fullName || 'Farmer Partner'}</Text>
                    <Text style={styles.farmerSub}>
                      ID: {f.farmerId || f.id || '—'} • Farm: {f.farmName || f.farmId || '—'}
                    </Text>
                    <Text style={styles.locationText}>
                      📍 {f.village ? `${f.village}, ` : ''}{f.district || f.state || 'Maharashtra'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.detailsBtn}
                    onPress={() => setSelectedFarmerDetails(f)}
                  >
                    <Text style={styles.detailsBtnText}>Details ℹ️</Text>
                  </TouchableOpacity>
                </View>

                {/* Safety Status Badges */}
                <View style={styles.statusBoxRow}>
                  {/* Milk Status */}
                  <TouchableOpacity
                    style={[
                      styles.productStatusBox,
                      f.isMilkSafe ? styles.statusSafe : styles.statusRestricted,
                    ]}
                    onPress={() => {
                      if (!f.isMilkSafe) {
                        setSelectedRestriction({
                          farmer: f,
                          product: 'Milk',
                          reason: f.restrictionInfo,
                          drugName: f.drugName,
                          resumeDate: f.resumeDate,
                          tag: f.animalTag,
                        });
                      }
                    }}
                  >
                    <Text style={styles.statusBoxTitle}>MILK STATUS</Text>
                    <Text style={[styles.statusBoxVal, { color: f.isMilkSafe ? '#16a34a' : '#dc2626' }]}>
                      {f.isMilkSafe ? 'SAFE TO COLLECT' : 'NOT SAFE TO SELL/COLLECT'}
                    </Text>
                    {!f.isMilkSafe && <Text style={styles.clickRestriction}>Tap for Restriction Details ⚠️</Text>}
                  </TouchableOpacity>

                  {/* Egg Status */}
                  <TouchableOpacity
                    style={[
                      styles.productStatusBox,
                      f.isEggSafe ? styles.statusSafe : styles.statusRestricted,
                    ]}
                    onPress={() => {
                      if (!f.isEggSafe) {
                        setSelectedRestriction({
                          farmer: f,
                          product: 'Eggs',
                          reason: f.restrictionInfo,
                          drugName: f.drugName,
                          resumeDate: f.resumeDate,
                          tag: f.batchNo || f.animalTag,
                        });
                      }
                    }}
                  >
                    <Text style={styles.statusBoxTitle}>EGG STATUS</Text>
                    <Text style={[styles.statusBoxVal, { color: f.isEggSafe ? '#16a34a' : '#dc2626' }]}>
                      {f.isEggSafe ? 'SAFE TO COLLECT' : 'NOT SAFE TO SELL/COLLECT'}
                    </Text>
                    {!f.isEggSafe && <Text style={styles.clickRestriction}>Tap for Restriction Details ⚠️</Text>}
                  </TouchableOpacity>
                </View>

                {/* Metadata Row */}
                <View style={styles.metaRow}>
                  <Text style={styles.metaItem}>Tag: <Text style={styles.bold}>{f.animalTag}</Text></Text>
                  <Text style={styles.metaItem}>Audit: <Text style={styles.bold}>{f.lastAudit}</Text></Text>
                </View>

                {/* Footer Navigation */}
                <TouchableOpacity
                  style={styles.cardFooterBtn}
                  onPress={() => {
                    if (onSelectFarmer) onSelectFarmer(f);
                    if (onNavigate) onNavigate('farmer-safety', { farmer: f });
                  }}
                >
                  <Text style={styles.cardFooterText}>View Farmer Details →</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </ScrollView>
      )}

      {/* Critical Safety Restriction Modal */}
      {selectedRestriction && (
        <Modal visible={true} transparent={true} animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.restrictionModal}>
              <View style={styles.restrictionHeader}>
                <Text style={styles.restrictionWarningIcon}>⛔</Text>
                <Text style={styles.restrictionTitle}>Critical Safety Restriction</Text>
              </View>

              <ScrollView style={{ maxHeight: 380 }}>
                <View style={styles.restrictionRow}>
                  <Text style={styles.rLabel}>Product Restricted:</Text>
                  <Text style={[styles.rVal, { color: '#dc2626', fontWeight: '800' }]}>
                    {selectedRestriction.product}
                  </Text>
                </View>

                <View style={styles.restrictionRow}>
                  <Text style={styles.rLabel}>Farmer / Supplier:</Text>
                  <Text style={styles.rVal}>{selectedRestriction.farmer?.farmerName || '—'}</Text>
                </View>

                <View style={styles.restrictionRow}>
                  <Text style={styles.rLabel}>Farm ID:</Text>
                  <Text style={styles.rVal}>{selectedRestriction.farmer?.farmId || '—'}</Text>
                </View>

                <View style={styles.restrictionRow}>
                  <Text style={styles.rLabel}>Animal Tag / Batch:</Text>
                  <Text style={styles.rVal}>{selectedRestriction.tag || 'Herd Batch'}</Text>
                </View>

                <View style={styles.restrictionRow}>
                  <Text style={styles.rLabel}>Administered Drug:</Text>
                  <Text style={styles.rVal}>{selectedRestriction.drugName}</Text>
                </View>

                <View style={styles.restrictionRow}>
                  <Text style={styles.rLabel}>Withdrawal End Date:</Text>
                  <Text style={[styles.rVal, { color: '#b91c1c', fontWeight: '800' }]}>
                    {selectedRestriction.resumeDate ? new Date(selectedRestriction.resumeDate).toDateString() : 'Active Period'}
                  </Text>
                </View>

                <View style={styles.clinicalBox}>
                  <Text style={styles.clinicalTitle}>Clinical Safety Explanation:</Text>
                  <Text style={styles.clinicalDesc}>
                    {selectedRestriction.reason ||
                      'Antimicrobial or veterinary chemical residues are above MRL safety thresholds. Commercial collection or sale during this period violates FSSAI Food Safety regulations.'}
                  </Text>
                </View>
              </ScrollView>

              <TouchableOpacity
                style={styles.acknowledgeBtn}
                onPress={() => setSelectedRestriction(null)}
              >
                <Text style={styles.acknowledgeText}>Acknowledge Restriction</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Farmer Quick-Details Modal */}
      {selectedFarmerDetails && (
        <Modal visible={true} transparent={true} animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.detailsModal}>
              <Text style={styles.detailsModalTitle}>Farmer Supplier Dossier</Text>
              <Text style={styles.detailsModalName}>
                {selectedFarmerDetails.farmerName || selectedFarmerDetails.fullName}
              </Text>

              <View style={styles.detailsField}>
                <Text style={styles.dfLabel}>Farmer ID:</Text>
                <Text style={styles.dfVal}>{selectedFarmerDetails.farmerId || selectedFarmerDetails.id}</Text>
              </View>
              <View style={styles.detailsField}>
                <Text style={styles.dfLabel}>Farm ID:</Text>
                <Text style={styles.dfVal}>{selectedFarmerDetails.farmId || '—'}</Text>
              </View>
              <View style={styles.detailsField}>
                <Text style={styles.dfLabel}>Mobile Phone:</Text>
                <Text style={styles.dfVal}>{selectedFarmerDetails.phone || selectedFarmerDetails.mobile || '—'}</Text>
              </View>
              <View style={styles.detailsField}>
                <Text style={styles.dfLabel}>Village & District:</Text>
                <Text style={styles.dfVal}>
                  {selectedFarmerDetails.village || '—'}, {selectedFarmerDetails.district || '—'}
                </Text>
              </View>
              <View style={styles.detailsField}>
                <Text style={styles.dfLabel}>Available Products:</Text>
                <Text style={styles.dfVal}>
                  {Array.isArray(selectedFarmerDetails.products)
                    ? selectedFarmerDetails.products.join(', ')
                    : 'Milk, Eggs'}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.closeDetailsBtn}
                onPress={() => setSelectedFarmerDetails(null)}
              >
                <Text style={styles.closeDetailsText}>Close Details</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Notification Drawer Modal */}
      {notificationModalVisible && (
        <Modal visible={true} transparent={true} animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.notifSheet}>
              <View style={styles.notifSheetHeader}>
                <Text style={styles.notifSheetTitle}>Notifications ({notifications.length})</Text>
                {unreadCount > 0 && (
                  <TouchableOpacity onPress={handleMarkAllRead}>
                    <Text style={styles.markAllReadText}>Mark all read</Text>
                  </TouchableOpacity>
                )}
              </View>

              <ScrollView style={{ maxHeight: 420 }}>
                {notifications.length === 0 ? (
                  <Text style={styles.noNotifsText}>No new notifications.</Text>
                ) : (
                  notifications.map((n, i) => (
                    <View
                      key={n._id || n.id || i}
                      style={[styles.notifItem, !n.read && styles.notifItemUnread]}
                    >
                      <Text style={styles.notifTitle}>{n.title || 'Procurement Notice'}</Text>
                      <Text style={styles.notifBody}>{n.message || n.body || ''}</Text>
                      <Text style={styles.notifTime}>
                        {n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </Text>
                    </View>
                  ))
                )}
              </ScrollView>

              <TouchableOpacity
                style={styles.closeNotifBtn}
                onPress={() => setNotificationModalVisible(false)}
              >
                <Text style={styles.closeNotifText}>Done</Text>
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
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  headerLeft: {
    flex: 1,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  greetingText: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  badgeRow: {
    marginTop: 6,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
    marginRight: 6,
  },
  activeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
  },
  headerRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  langSelector: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 6,
    padding: 2,
  },
  langBtn: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  langBtnActive: {
    backgroundColor: '#0284c7',
  },
  langText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
  },
  langTextActive: {
    color: '#ffffff',
  },
  bellBtn: {
    position: 'relative',
    backgroundColor: '#f1f5f9',
    padding: 8,
    borderRadius: 8,
  },
  bellIcon: {
    fontSize: 18,
  },
  unreadBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    backgroundColor: '#ef4444',
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  unreadBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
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
  sectionHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
  },
  kpiGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  kpiCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  kpiIcon: {
    fontSize: 20,
  },
  kpiTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  kpiStatsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  kpiStatBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
  },
  kpiVal: {
    fontSize: 18,
    fontWeight: '800',
  },
  kpiLbl: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '600',
  },
  kpiActionBtn: {
    backgroundColor: '#f0f9ff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: 'center',
  },
  kpiActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284c7',
  },
  quickNavRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickNavTile: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  quickNavIcon: {
    fontSize: 18,
    marginBottom: 4,
  },
  quickNavText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#334155',
    textAlign: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 42,
  },
  searchIcon: {
    fontSize: 14,
    marginRight: 8,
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
  filterTabs: {
    flexDirection: 'row',
    gap: 6,
  },
  filterTab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
  },
  filterTabActive: {
    backgroundColor: '#0284c7',
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  filterTabTextActive: {
    color: '#ffffff',
  },
  farmersHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  farmerCountText: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
  },
  emptyContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 8,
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
  addFarmerBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  addFarmerBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  farmerCard: {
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
    fontWeight: '700',
    color: '#0f172a',
  },
  farmerSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 1,
  },
  locationText: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  detailsBtn: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  detailsBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#334155',
  },
  statusBoxRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  productStatusBox: {
    flex: 1,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusSafe: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
  },
  statusRestricted: {
    backgroundColor: '#fef2f2',
    borderColor: '#fca5a5',
  },
  statusBoxTitle: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 2,
  },
  statusBoxVal: {
    fontSize: 11,
    fontWeight: '800',
  },
  clickRestriction: {
    fontSize: 9,
    fontWeight: '700',
    color: '#b91c1c',
    marginTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  metaItem: {
    fontSize: 11,
    color: '#64748b',
  },
  bold: {
    fontWeight: '700',
    color: '#0f172a',
  },
  cardFooterBtn: {
    backgroundColor: '#f8fafc',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 4,
  },
  cardFooterText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0284c7',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  restrictionModal: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    width: '100%',
    padding: 20,
    borderWidth: 2,
    borderColor: '#ef4444',
  },
  restrictionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#fecaca',
  },
  restrictionWarningIcon: {
    fontSize: 24,
  },
  restrictionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#991b1b',
  },
  restrictionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  rLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  rVal: {
    fontSize: 12,
    color: '#0f172a',
    fontWeight: '600',
  },
  clinicalBox: {
    backgroundColor: '#fef2f2',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  clinicalTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#991b1b',
    marginBottom: 4,
  },
  clinicalDesc: {
    fontSize: 11,
    color: '#7f1d1d',
    lineHeight: 16,
  },
  acknowledgeBtn: {
    backgroundColor: '#dc2626',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  acknowledgeText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  detailsModal: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    width: '100%',
    padding: 20,
  },
  detailsModalTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
  },
  detailsModalName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 16,
  },
  detailsField: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  dfLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  dfVal: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0f172a',
  },
  closeDetailsBtn: {
    backgroundColor: '#0284c7',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 18,
  },
  closeDetailsText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  notifSheet: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    width: '100%',
    padding: 16,
    maxHeight: '80%',
  },
  notifSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  notifSheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  markAllReadText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0284c7',
  },
  noNotifsText: {
    textAlign: 'center',
    color: '#64748b',
    paddingVertical: 24,
    fontSize: 13,
  },
  notifItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  notifItemUnread: {
    backgroundColor: '#f0f9ff',
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  notifTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  notifBody: {
    fontSize: 12,
    color: '#475569',
    marginTop: 2,
  },
  notifTime: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 4,
  },
  closeNotifBtn: {
    backgroundColor: '#f1f5f9',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  closeNotifText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
});
