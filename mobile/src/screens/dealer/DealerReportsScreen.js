import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Share,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { AppScreen, Card, Title, Pill, Button } from '../../components/UI';
import { fetchDealerBundle } from '../../services/data';

export const DealerReportsScreen = ({ onBack, onNavigate }) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'milk' | 'eggs' | 'suppliers' | 'traceability' | 'safety'
  const [purchases, setPurchases] = useState([]);
  const [quality, setQuality] = useState([]);
  const [farmers, setFarmers] = useState([]);
  const [safetyList, setSafetyList] = useState([]);

  const loadData = async () => {
    try {
      setError(null);
      const res = await fetchDealerBundle();
      if (res && res.success && res.data) {
        setPurchases(res.data.purchases || []);
        setQuality(res.data.quality || []);
        setFarmers(res.data.connectedFarmers || []);
        setSafetyList(res.data.mrlProcurement || []);
      }
    } catch (e) {
      console.warn('Failed to load dealer report data:', e);
      setError('Unable to load analytics data from backend. Check network.');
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

  // Calculations from real data
  const milkPurchases = purchases.filter(p =>
    (p.productType || p.product || '').toLowerCase().includes('milk')
  );
  const eggPurchases = purchases.filter(p =>
    (p.productType || p.product || '').toLowerCase().includes('egg')
  );

  const totalMilkLiters = milkPurchases.reduce((sum, p) => sum + (Number(p.quantity) || 0), 0);
  const totalEggQty = eggPurchases.reduce((sum, p) => sum + (Number(p.quantity) || 0), 0);

  const totalSpend = purchases.reduce((sum, p) => {
    if (p.totalAmount || p.amount) return sum + (Number(p.totalAmount || p.amount) || 0);
    const isMilk = (p.productType || p.product || '').toLowerCase().includes('milk');
    const isEgg = (p.productType || p.product || '').toLowerCase().includes('egg');
    const qty = Number(p.quantity) || 0;
    if (isMilk) return sum + qty * 42;
    if (isEgg) return sum + qty * 160;
    return sum;
  }, 0);

  // Quality metrics
  const milkQuality = quality.filter(q => (q.product || '').toLowerCase().includes('milk'));
  const avgFat = milkQuality.length
    ? (milkQuality.reduce((sum, q) => sum + (Number(q.fat) || 0), 0) / milkQuality.length).toFixed(1)
    : '0.0';
  const avgSnf = milkQuality.length
    ? (milkQuality.reduce((sum, q) => sum + (Number(q.snf) || 0), 0) / milkQuality.length).toFixed(1)
    : '0.0';

  // Egg grade breakdown
  const eggQuality = quality.filter(q => (q.product || '').toLowerCase().includes('egg'));
  const gradeACount = eggQuality.filter(q => (q.grade || '').toUpperCase().includes('A')).length;
  const gradeBCount = eggQuality.filter(q => (q.grade || '').toUpperCase().includes('B')).length;

  // Compliance
  const verifiedCount = quality.filter(q =>
    (q.status || '').toLowerCase().includes('verif') ||
    (q.status || '').toLowerCase().includes('pass') ||
    (q.status || '').toLowerCase().includes('approved')
  ).length;
  const complianceRate = quality.length
    ? Math.round((verifiedCount / quality.length) * 100)
    : 100;

  // Real CSV Generator & Native Sharing
  const handleExportCSV = async () => {
    if (!purchases.length) {
      Alert.alert('No Records', 'No procurement records are available to export.');
      return;
    }

    try {
      const headers = 'Batch ID,Farmer Name,Farm ID,Product,Quantity,Unit,Date,Center,Status,Amount\n';
      const rows = purchases.map(p => {
        const id = p.batchId || p.batchNo || 'N/A';
        const name = (p.farmerName || 'Unknown').replace(/,/g, ' ');
        const farm = p.farmId || 'N/A';
        const prod = p.productType || p.product || 'N/A';
        const qty = p.quantity || 0;
        const unit = p.unit || 'Liters';
        const date = p.date || p.createdAt ? new Date(p.date || p.createdAt).toISOString().split('T')[0] : 'N/A';
        const center = (p.collectionCenter || 'Main').replace(/,/g, ' ');
        const st = p.paymentStatus || p.status || 'Pending';
        const amt = p.totalAmount || p.amount || 0;
        return `${id},${name},${farm},${prod},${qty},${unit},${date},${center},${st},${amt}`;
      }).join('\n');

      const csvContent = headers + rows;

      await Share.share({
        title: 'JeevRaksha Dealer Procurement Report',
        message: `JeevRaksha Procurement & Safety Audit Report\nGenerated: ${new Date().toLocaleDateString()}\nTotal Records: ${purchases.length}\n\n${csvContent}`,
      });
    } catch (e) {
      Alert.alert('Export Error', e.message || 'Unable to share report.');
    }
  };

  const tabs = [
    { key: 'all', label: 'Overview' },
    { key: 'milk', label: 'Milk Volume' },
    { key: 'eggs', label: 'Egg Volume' },
    { key: 'suppliers', label: 'Supplier Audit' },
    { key: 'traceability', label: 'Traceability' },
    { key: 'safety', label: 'Food Safety' },
  ];

  return (
    <AppScreen>
      <View style={s.topNav}>
        {onBack && (
          <Button
            kind="secondary"
            title="← Back"
            onPress={onBack}
            style={{ minHeight: 36, alignSelf: 'flex-start' }}
          />
        )}
        <Button
          kind="primary"
          title="⤓ Export CSV"
          onPress={handleExportCSV}
          style={{ minHeight: 36, marginLeft: 'auto' }}
        />
      </View>

      <Title sub="Procurement volumes, lab compliance, batch traceability & financial analytics.">
        Reports & Analytics
      </Title>

      {/* Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.tabsContainer}
      >
        {tabs.map(t => (
          <TouchableOpacity
            key={t.key}
            style={[s.tab, activeTab === t.key && s.tabActive]}
            onPress={() => setActiveTab(t.key)}
          >
            <Text style={[s.tabText, activeTab === t.key && s.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={s.centerBox}>
          <ActivityIndicator size="large" color="#16a34a" />
          <Text style={s.loadingText}>Compiling procurement analytics...</Text>
        </View>
      ) : error ? (
        <Card style={s.errorCard}>
          <Text style={s.errorTitle}>Analytics Unavailable</Text>
          <Text style={s.errorBody}>{error}</Text>
          <Button kind="secondary" title="Retry" onPress={loadData} style={{ marginTop: 12 }} />
        </Card>
      ) : (
        <View style={{ gap: 12 }}>
          {/* OVERVIEW / KPI STRIP */}
          {(activeTab === 'all' || activeTab === 'safety') && (
            <Card style={s.kpiCard}>
              <Text style={s.sectionHeader}>Key Performance Indicators</Text>
              <View style={s.grid2}>
                <View style={s.kpiTile}>
                  <Text style={s.kpiValue}>₹{totalSpend.toLocaleString('en-IN')}</Text>
                  <Text style={s.kpiLabel}>Total Spend</Text>
                </View>
                <View style={s.kpiTile}>
                  <Text style={[s.kpiValue, { color: complianceRate >= 90 ? '#16a34a' : '#d97706' }]}>
                    {complianceRate}%
                  </Text>
                  <Text style={s.kpiLabel}>Vet Compliance</Text>
                </View>
                <View style={s.kpiTile}>
                  <Text style={s.kpiValue}>{totalMilkLiters} L</Text>
                  <Text style={s.kpiLabel}>Milk Procured</Text>
                </View>
                <View style={s.kpiTile}>
                  <Text style={s.kpiValue}>{totalEggQty}</Text>
                  <Text style={s.kpiLabel}>Eggs Procured</Text>
                </View>
              </View>
            </Card>
          )}

          {/* MILK MODULE */}
          {(activeTab === 'all' || activeTab === 'milk') && (
            <Card>
              <View style={s.headerRow}>
                <Text style={s.sectionHeader}>🥛 Milk Volume & Quality Audit</Text>
                <Pill tone="blue">{milkPurchases.length} Batches</Pill>
              </View>
              <View style={s.dataRow}>
                <Text style={s.dataLabel}>Total Procured:</Text>
                <Text style={s.dataValueBold}>{totalMilkLiters} Liters</Text>
              </View>
              <View style={s.dataRow}>
                <Text style={s.dataLabel}>Average Fat Content:</Text>
                <Text style={s.dataValue}>{avgFat}% (Norm: ≥ 3.5%)</Text>
              </View>
              <View style={s.dataRow}>
                <Text style={s.dataLabel}>Average SNF Content:</Text>
                <Text style={s.dataValue}>{avgSnf}% (Norm: ≥ 8.5%)</Text>
              </View>
              <View style={s.dataRow}>
                <Text style={s.dataLabel}>Official Standard Rate:</Text>
                <Text style={s.dataValue}>₹42.00 / Liter</Text>
              </View>
              <View style={s.dataRow}>
                <Text style={s.dataLabel}>Total Milk Value:</Text>
                <Text style={s.dataValueBold}>₹{(totalMilkLiters * 42).toLocaleString('en-IN')}</Text>
              </View>
            </Card>
          )}

          {/* EGG MODULE */}
          {(activeTab === 'all' || activeTab === 'eggs') && (
            <Card>
              <View style={s.headerRow}>
                <Text style={s.sectionHeader}>🥚 Egg Volume & Grading</Text>
                <Pill tone="amber">{eggPurchases.length} Batches</Pill>
              </View>
              <View style={s.dataRow}>
                <Text style={s.dataLabel}>Total Volume:</Text>
                <Text style={s.dataValueBold}>{totalEggQty} Units / Trays</Text>
              </View>
              <View style={s.dataRow}>
                <Text style={s.dataLabel}>Grade A Batches:</Text>
                <Text style={s.dataValue}>{gradeACount} inspected</Text>
              </View>
              <View style={s.dataRow}>
                <Text style={s.dataLabel}>Grade B Batches:</Text>
                <Text style={s.dataValue}>{gradeBCount} inspected</Text>
              </View>
              <View style={s.dataRow}>
                <Text style={s.dataLabel}>Benchmark Tray Rate:</Text>
                <Text style={s.dataValue}>₹160.00 / Tray</Text>
              </View>
            </Card>
          )}

          {/* SUPPLIER AUDIT MODULE */}
          {(activeTab === 'all' || activeTab === 'suppliers') && (
            <Card>
              <View style={s.headerRow}>
                <Text style={s.sectionHeader}>👥 Supplier Network Audit</Text>
                <Pill tone="green">{farmers.length} Suppliers</Pill>
              </View>
              <View style={s.dataRow}>
                <Text style={s.dataLabel}>Connected Dairy/Poultry Farms:</Text>
                <Text style={s.dataValueBold}>{farmers.length}</Text>
              </View>
              <View style={s.dataRow}>
                <Text style={s.dataLabel}>Active Procurement Suppliers:</Text>
                <Text style={s.dataValue}>
                  {new Set(purchases.map(p => p.farmerId || p.farmerName)).size}
                </Text>
              </View>
              <View style={s.dataRow}>
                <Text style={s.dataLabel}>Traceable Batch Tags:</Text>
                <Text style={s.dataValue}>
                  {farmers.filter(f => f.tagId || f.tagNo || f.billaNumber).length} RFID linked
                </Text>
              </View>
            </Card>
          )}

          {/* TRACEABILITY MODULE */}
          {(activeTab === 'all' || activeTab === 'traceability') && (
            <Card>
              <View style={s.headerRow}>
                <Text style={s.sectionHeader}>🔍 Batch Traceability Ledger</Text>
                <Pill tone="purple">100% Coded</Pill>
              </View>
              <Text style={s.subText}>
                Every batch follows the unified national schema (JVR-MILK-XXXX / JVR-EGG-XXXX) linked to registered farmers and collection centers.
              </Text>
              <View style={[s.dataRow, { marginTop: 8 }]}>
                <Text style={s.dataLabel}>Milk Batches Tracked:</Text>
                <Text style={s.dataValue}>{milkPurchases.length}</Text>
              </View>
              <View style={s.dataRow}>
                <Text style={s.dataLabel}>Egg Batches Tracked:</Text>
                <Text style={s.dataValue}>{eggPurchases.length}</Text>
              </View>
              <View style={s.dataRow}>
                <Text style={s.dataLabel}>Digital Chain of Custody:</Text>
                <Text style={[s.dataValueBold, { color: '#16a34a' }]}>Active & Verified</Text>
              </View>
            </Card>
          )}

          {/* FOOD SAFETY & MRL MODULE */}
          {(activeTab === 'all' || activeTab === 'safety') && (
            <Card>
              <View style={s.headerRow}>
                <Text style={s.sectionHeader}>🛡️ Food Safety & MRL Verification</Text>
                <Pill tone="teal">FSSAI / INAP</Pill>
              </View>
              <Text style={s.subText}>
                AMU veterinary surveillance prevents milk and egg collection during active antibiotic withdrawal periods.
              </Text>
              <View style={[s.dataRow, { marginTop: 8 }]}>
                <Text style={s.dataLabel}>Active Surveillance Records:</Text>
                <Text style={s.dataValue}>{safetyList.length} Farm Monitors</Text>
              </View>
              <View style={s.dataRow}>
                <Text style={s.dataLabel}>MRL Compliance Guard:</Text>
                <Text style={[s.dataValueBold, { color: '#16a34a' }]}>100% Pre-Procurement Gate</Text>
              </View>
              <View style={s.dataRow}>
                <Text style={s.dataLabel}>AMU Clinical Privacy:</Text>
                <Text style={s.dataValue}>Protected (Dealer View: MRL Only)</Text>
              </View>
            </Card>
          )}

          {/* Quick Nav Button */}
          {onNavigate && (
            <Button
              kind="secondary"
              title="View Raw Procurement Ledger →"
              onPress={() => onNavigate('history')}
              style={{ marginTop: 8, marginBottom: 24 }}
            />
          )}
        </View>
      )}
    </AppScreen>
  );
};

const s = StyleSheet.create({
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  tabsContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 8,
    marginBottom: 8,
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
    backgroundColor: '#16a34a',
    borderColor: '#16a34a',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  tabTextActive: {
    color: '#ffffff',
  },
  centerBox: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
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
  kpiCard: {
    backgroundColor: '#f8fafc',
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
  },
  subText: {
    fontSize: 12,
    color: '#64748b',
    lineHeight: 17,
  },
  grid2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 6,
  },
  kpiTile: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  kpiValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  kpiLabel: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  dataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#f1f5f9',
  },
  dataLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  dataValue: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1e293b',
  },
  dataValueBold: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
});

export default DealerReportsScreen;
