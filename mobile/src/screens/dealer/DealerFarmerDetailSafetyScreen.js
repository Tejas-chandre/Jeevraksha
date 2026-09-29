import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { fetchDealerMrlProcurement } from '../../services/data';

export default function DealerFarmerDetailSafetyScreen({
  farmer,
  onBack,
  onProcureMilk,
  onProcureEggs,
}) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [mrlRecord, setMrlRecord] = useState(null);

  const fid = String(farmer?.farmerId || farmer?.id || '').trim();
  const farmId = String(farmer?.farmId || '').trim();

  const loadFarmerMrl = async () => {
    try {
      const records = await fetchDealerMrlProcurement();
      if (Array.isArray(records)) {
        const found = records.find((r) => {
          const rfId = String(r.farmerId || '').trim();
          const rFarmId = String(r.farmId || '').trim();
          return (fid && rfId === fid) || (farmId && rFarmId === farmId);
        });
        setMrlRecord(found || null);
      }
    } catch (e) {
      console.warn('Failed to load farmer MRL dossier:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadFarmerMrl();
  }, [fid, farmId]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadFarmerMrl();
  };

  const isMilkRestricted =
    mrlRecord?.milkSafetyStatus === 'RESTRICTED' ||
    mrlRecord?.milkSafetyStatus === 'DO NOT COLLECT' ||
    mrlRecord?.milkSafetyStatus === 'WITHDRAWAL_ACTIVE' ||
    (mrlRecord?.withdrawalActive && mrlRecord?.productType === 'Milk');

  const isEggRestricted =
    mrlRecord?.eggSafetyStatus === 'RESTRICTED' ||
    mrlRecord?.eggSafetyStatus === 'DO NOT COLLECT' ||
    mrlRecord?.eggSafetyStatus === 'WITHDRAWAL_ACTIVE' ||
    (mrlRecord?.withdrawalActive && mrlRecord?.productType === 'Eggs');

  // Exact mathematical withdrawal calculation
  let daysElapsed = 0;
  let daysRemaining = mrlRecord?.daysRemaining || 0;
  let resumeDateStr = mrlRecord?.resumeDate ? new Date(mrlRecord.resumeDate).toDateString() : 'Immediate Clearance';

  if (mrlRecord?.prescriptionDate && mrlRecord?.withdrawalPeriodDays) {
    const pDate = new Date(mrlRecord.prescriptionDate);
    daysElapsed = Math.max(0, Math.floor((Date.now() - pDate.getTime()) / 86400000));
    daysRemaining = Math.max(0, mrlRecord.withdrawalPeriodDays - daysElapsed);
    const rDate = new Date(pDate.getTime() + mrlRecord.withdrawalPeriodDays * 86400000);
    resumeDateStr = rDate.toDateString();
  }

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Supplier MRL Safety Dossier</Text>
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#0284c7" />
          <Text style={styles.loadingText}>Loading safety assessment for {farmer?.farmerName || 'supplier'}...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollList}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#0284c7']} />
          }
        >
          {/* Farmer Identity Banner */}
          <View style={styles.identityCard}>
            <Text style={styles.farmerName}>{farmer?.farmerName || farmer?.fullName || 'Verified Farmer'}</Text>
            <Text style={styles.farmerMeta}>Farmer ID: <Text style={styles.bold}>{fid || '—'}</Text></Text>
            <Text style={styles.farmerMeta}>Farm ID: <Text style={styles.bold}>{farmId || '—'}</Text></Text>
            <Text style={styles.farmerMeta}>
              Location: <Text style={styles.bold}>{farmer?.village ? `${farmer.village}, ` : ''}{farmer?.district || farmer?.state || 'Maharashtra'}</Text>
            </Text>
            <Text style={styles.farmerMeta}>
              Mobile: <Text style={styles.bold}>{farmer?.phone || farmer?.mobile || '—'}</Text>
            </Text>
          </View>

          {/* Safety Status Cards */}
          <Text style={styles.sectionTitle}>Authoritative MRL Clearance</Text>

          <View style={styles.dualCardRow}>
            {/* Milk Card */}
            <View style={[styles.dualCard, isMilkRestricted ? styles.cardRestricted : styles.cardSafe]}>
              <Text style={styles.dualCardProduct}>🥛 RAW MILK</Text>
              <Text style={[styles.dualCardStatus, { color: isMilkRestricted ? '#b91c1c' : '#15803d' }]}>
                {isMilkRestricted ? 'NOT SAFE TO COLLECT' : 'SAFE TO COLLECT'}
              </Text>
              <TouchableOpacity
                style={[styles.procureActionBtn, isMilkRestricted && styles.procureActionDisabled]}
                disabled={isMilkRestricted}
                onPress={() => onProcureMilk && onProcureMilk(farmer)}
              >
                <Text style={styles.procureActionText}>
                  {isMilkRestricted ? 'Blocked by Authority' : '+ Procure Milk'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Egg Card */}
            <View style={[styles.dualCard, isEggRestricted ? styles.cardRestricted : styles.cardSafe]}>
              <Text style={styles.dualCardProduct}>🥚 TABLE EGGS</Text>
              <Text style={[styles.dualCardStatus, { color: isEggRestricted ? '#b91c1c' : '#15803d' }]}>
                {isEggRestricted ? 'NOT SAFE TO COLLECT' : 'SAFE TO COLLECT'}
              </Text>
              <TouchableOpacity
                style={[styles.procureActionBtn, isEggRestricted && styles.procureActionDisabled]}
                disabled={isEggRestricted}
                onPress={() => onProcureEggs && onProcureEggs(farmer)}
              >
                <Text style={styles.procureActionText}>
                  {isEggRestricted ? 'Blocked by Authority' : '+ Procure Eggs'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Active Withdrawal Banner if applicable */}
          {(isMilkRestricted || isEggRestricted) && (
            <View style={styles.withdrawalCard}>
              <View style={styles.wHeader}>
                <Text style={styles.wIcon}>⛔</Text>
                <Text style={styles.wTitle}>Veterinary Withdrawal Enforcement</Text>
              </View>

              <View style={styles.wGrid}>
                <View style={styles.wRow}>
                  <Text style={styles.wLbl}>Restricted Chemical:</Text>
                  <Text style={styles.wVal}>{mrlRecord?.drugName || 'Veterinary Antimicrobial'}</Text>
                </View>
                <View style={styles.wRow}>
                  <Text style={styles.wLbl}>Animal Tag / Batch:</Text>
                  <Text style={styles.wVal}>{mrlRecord?.animalTag || mrlRecord?.tagId || 'Herd Unit'}</Text>
                </View>
                <View style={styles.wRow}>
                  <Text style={styles.wLbl}>Days Remaining:</Text>
                  <Text style={[styles.wVal, { color: '#b91c1c', fontWeight: '800' }]}>
                    {daysRemaining} day{daysRemaining === 1 ? '' : 's'}
                  </Text>
                </View>
                <View style={styles.wRow}>
                  <Text style={styles.wLbl}>Procurement Resume Date:</Text>
                  <Text style={[styles.wVal, { fontWeight: '700' }]}>{resumeDateStr}</Text>
                </View>
              </View>

              <Text style={styles.wLegalNotice}>
                Dealer access rules strictly forbid collection of food products while antimicrobial residues exceed legal tolerance limits.
              </Text>
            </View>
          )}

          {/* Rationale and FSSAI Compliance */}
          <View style={styles.complianceCard}>
            <Text style={styles.compTitle}>FSSAI & AMU Compliance Assessment</Text>
            <Text style={styles.compDesc}>
              {mrlRecord?.procurementRationale ||
                (!isMilkRestricted && !isEggRestricted
                  ? 'All recent clinical and preventive treatments for this supplier have completed their statutory withdrawal periods. Commodity is legally clear for procurement, chilling, and retail distribution.'
                  : 'Veterinary withdrawal is active. Commercial sale prohibited until end-of-withdrawal date.')}
            </Text>
          </View>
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
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backBtn: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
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
  scrollList: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  identityCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 4,
  },
  farmerName: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0f172a',
    marginBottom: 4,
  },
  farmerMeta: {
    fontSize: 12,
    color: '#64748b',
  },
  bold: {
    color: '#0f172a',
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1e293b',
  },
  dualCardRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dualCard: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    justifyContent: 'space-between',
    minHeight: 130,
  },
  cardSafe: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
  },
  cardRestricted: {
    backgroundColor: '#fef2f2',
    borderColor: '#fca5a5',
  },
  dualCardProduct: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748b',
  },
  dualCardStatus: {
    fontSize: 13,
    fontWeight: '900',
    marginVertical: 6,
  },
  procureActionBtn: {
    backgroundColor: '#0284c7',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  procureActionDisabled: {
    backgroundColor: '#94a3b8',
    opacity: 0.7,
  },
  procureActionText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  withdrawalCard: {
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    padding: 14,
    borderWidth: 2,
    borderColor: '#ef4444',
  },
  wHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  wIcon: {
    fontSize: 20,
  },
  wTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#991b1b',
  },
  wGrid: {
    backgroundColor: '#ffffff',
    padding: 10,
    borderRadius: 8,
    gap: 4,
    marginBottom: 10,
  },
  wRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  wLbl: {
    fontSize: 11,
    color: '#64748b',
  },
  wVal: {
    fontSize: 11,
    color: '#0f172a',
    fontWeight: '600',
  },
  wLegalNotice: {
    fontSize: 10,
    color: '#991b1b',
    fontWeight: '700',
    lineHeight: 14,
  },
  complianceCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  compTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 6,
  },
  compDesc: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 17,
  },
});
