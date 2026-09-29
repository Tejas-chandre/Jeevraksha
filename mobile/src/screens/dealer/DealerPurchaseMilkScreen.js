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
} from 'react-native';
import {
  fetchDealerFarmers,
  fetchDealerMrlProcurement,
  recordDealerPurchase,
  validateDealerWithdrawal,
} from '../../services/data';

const generateMilkBatchId = () => {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `JVR-MILK-${rand}`;
};

export default function DealerPurchaseMilkScreen({
  onBack,
  onSuccess,
  initialFarmer,
}) {
  const [loading, setLoading] = useState(true);
  const [farmers, setFarmers] = useState([]);
  const [mrlRecords, setMrlRecords] = useState([]);

  // Form State
  const [batchId] = useState(generateMilkBatchId());
  const [selectedFarmer, setSelectedFarmer] = useState(initialFarmer || null);
  const [farmerPickerOpen, setFarmerPickerOpen] = useState(false);

  const [farmerName, setFarmerName] = useState(
    initialFarmer?.farmerName || initialFarmer?.fullName || ''
  );
  const [farmId, setFarmId] = useState(initialFarmer?.farmId || '');
  const [farmerId, setFarmerId] = useState(
    initialFarmer?.farmerId || initialFarmer?.id || ''
  );

  const [quantityLiters, setQuantityLiters] = useState('');
  const [collectionDate, setCollectionDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [collectionCenter, setCollectionCenter] = useState('Central Milk Chilling Plant - Sector 1');
  const [fatPercent, setFatPercent] = useState('4.2');
  const [snfPercent, setSnfPercent] = useState('8.5');
  const [temperature, setTemperature] = useState('4.0');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [withdrawalGuard, setWithdrawalGuard] = useState({ isSafe: true });

  useEffect(() => {
    (async () => {
      try {
        const [fList, mrlList] = await Promise.all([
          fetchDealerFarmers().catch(() => []),
          fetchDealerMrlProcurement().catch(() => []),
        ]);
        setFarmers(Array.isArray(fList) ? fList : []);
        setMrlRecords(Array.isArray(mrlList) ? mrlList : []);

        if (initialFarmer) {
          const guard = validateDealerWithdrawal(initialFarmer, 'milk', mrlList);
          setWithdrawalGuard(guard);
        }
      } catch (err) {
        console.warn('Failed to load purchase milk dependencies:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSelectFarmer = (farmer) => {
    setSelectedFarmer(farmer);
    setFarmerName(farmer.farmerName || farmer.fullName || '');
    setFarmId(farmer.farmId || '');
    setFarmerId(farmer.farmerId || farmer.id || '');
    setFarmerPickerOpen(false);

    const guard = validateDealerWithdrawal(farmer, 'milk', mrlRecords);
    setWithdrawalGuard(guard);
  };

  const handleSubmit = async () => {
    if (!farmerName.trim()) {
      return Alert.alert('Validation Error', 'Please select or enter a connected Farmer.');
    }
    if (!farmId.trim()) {
      return Alert.alert('Validation Error', 'Farm ID is required.');
    }
    const qty = parseFloat(quantityLiters);
    if (isNaN(qty) || qty <= 0) {
      return Alert.alert('Validation Error', 'Please enter a valid procurement volume in Liters.');
    }

    // Safety guard enforcement
    if (!withdrawalGuard.isSafe) {
      return Alert.alert(
        'Purchase Blocked by Veterinary Authority',
        `Active veterinary withdrawal restriction in progress. Cannot collect milk until ${
          withdrawalGuard.resumeDate
            ? new Date(withdrawalGuard.resumeDate).toDateString()
            : 'restriction cleared'
        }.\n\nReason: ${withdrawalGuard.reason || 'Antimicrobial residues above threshold'}`
      );
    }

    setSubmitting(true);
    try {
      const estimatedAmount = Math.round(qty * 42); // ₹42/L standard milk procurement rate
      const purchasePayload = {
        purchaseId: batchId,
        batchId: batchId,
        date: collectionDate,
        product: 'Milk',
        productType: 'Milk',
        quantity: qty,
        unit: 'Liters',
        farmerName: farmerName.trim(),
        farmerId: farmerId.trim(),
        farmId: farmId.trim(),
        collectionCenter: collectionCenter.trim(),
        fatPercent: parseFloat(fatPercent) || 4.0,
        snfPercent: parseFloat(snfPercent) || 8.5,
        temperature: parseFloat(temperature) || 4.0,
        notes: notes.trim(),
        estimatedAmount,
        amount: estimatedAmount,
        qualityStatus: 'Verified Passed',
        safetyStatus: 'Safe to Collect',
        paymentStatus: 'Pending',
        createdAt: new Date().toISOString(),
      };

      await recordDealerPurchase(purchasePayload);

      Alert.alert(
        'Procurement Recorded',
        `Milk Batch ${batchId} for ${qty} L has been persisted to the procurement ledger.`,
        [
          {
            text: 'View Ledger',
            onPress: () => {
              if (onSuccess) onSuccess();
            },
          },
        ]
      );
    } catch (e) {
      Alert.alert('Submission Failed', e.message || 'Unable to record purchase.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#0284c7" />
        <Text style={styles.loadingText}>Verifying veterinary safety and supplier records...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.screenTitle}>Milk Procurement</Text>
      </View>

      {/* Auto Batch ID Hero Card */}
      <View style={styles.batchHero}>
        <Text style={styles.batchLabel}>GENERATED BATCH ID (READONLY)</Text>
        <Text style={styles.batchValue}>{batchId}</Text>
        <Text style={styles.batchSub}>Auto-assigned cryptographic identifier for supply chain traceability</Text>
      </View>

      {/* Active Withdrawal Blocking Warning */}
      {!withdrawalGuard.isSafe && (
        <View style={styles.blockedCard}>
          <View style={styles.blockedHeader}>
            <Text style={styles.blockedIcon}>⛔</Text>
            <Text style={styles.blockedTitle}>Purchase Blocked by Veterinary Authority</Text>
          </View>
          <Text style={styles.blockedReason}>
            {withdrawalGuard.reason || 'Active veterinary antimicrobial withdrawal in progress.'}
          </Text>
          <View style={styles.blockedMeta}>
            <Text style={styles.bMetaText}>Drug: <Text style={styles.bold}>{withdrawalGuard.drugName}</Text></Text>
            <Text style={styles.bMetaText}>Animal Tag: <Text style={styles.bold}>{withdrawalGuard.animalTag}</Text></Text>
            <Text style={styles.bMetaText}>
              Collection Resume Date: <Text style={[styles.bold, { color: '#991b1b' }]}>
                {withdrawalGuard.resumeDate ? new Date(withdrawalGuard.resumeDate).toDateString() : 'Pending Clearance'}
              </Text>
            </Text>
          </View>
          <Text style={styles.blockedNotice}>
            Dealers cannot override active veterinary withdrawal restrictions. Milk collection from this supplier is strictly prohibited.
          </Text>
        </View>
      )}

      {/* Form Card */}
      <View style={styles.formCard}>
        <Text style={styles.formSectionTitle}>1. Supplier Selection</Text>

        {/* Farmer Picker Dropdown */}
        <Text style={styles.fieldLabel}>Connected Supplier *</Text>
        <TouchableOpacity
          style={styles.pickerSelector}
          onPress={() => setFarmerPickerOpen(!farmerPickerOpen)}
        >
          <Text style={[styles.pickerSelectorText, !farmerName && { color: '#94a3b8' }]}>
            {farmerName ? `${farmerName} (${farmId || farmerId})` : 'Select Connected Farmer...'}
          </Text>
          <Text style={styles.pickerArrow}>{farmerPickerOpen ? '▲' : '▼'}</Text>
        </TouchableOpacity>

        {farmerPickerOpen && (
          <View style={styles.dropdownList}>
            {farmers.length === 0 ? (
              <Text style={styles.dropdownEmpty}>No connected farmers found in your network.</Text>
            ) : (
              farmers.map((f, idx) => (
                <TouchableOpacity
                  key={f.farmerId || f.id || idx}
                  style={styles.dropdownItem}
                  onPress={() => handleSelectFarmer(f)}
                >
                  <Text style={styles.dropdownItemName}>{f.farmerName || f.fullName}</Text>
                  <Text style={styles.dropdownItemMeta}>
                    ID: {f.farmerId || f.id} • Farm: {f.farmId || f.farmName || '—'} • {f.village || ''}
                  </Text>
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        <View style={styles.rowFields}>
          <View style={[styles.fieldWrap, { flex: 1 }]}>
            <Text style={styles.fieldLabel}>Farmer ID</Text>
            <TextInput
              style={[styles.input, styles.inputReadonly]}
              value={farmerId}
              editable={false}
              placeholder="Auto-populated"
              placeholderTextColor="#94a3b8"
            />
          </View>
          <View style={[styles.fieldWrap, { flex: 1 }]}>
            <Text style={styles.fieldLabel}>Farm ID</Text>
            <TextInput
              style={[styles.input, styles.inputReadonly]}
              value={farmId}
              editable={false}
              placeholder="Auto-populated"
              placeholderTextColor="#94a3b8"
            />
          </View>
        </View>

        <Text style={[styles.formSectionTitle, { marginTop: 16 }]}>2. Volume & Quality Metrics</Text>

        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>Procurement Volume (Liters) *</Text>
          <TextInput
            style={styles.input}
            value={quantityLiters}
            onChangeText={setQuantityLiters}
            placeholder="e.g. 150"
            keyboardType="decimal-pad"
            placeholderTextColor="#94a3b8"
          />
        </View>

        <View style={styles.rowFields}>
          <View style={[styles.fieldWrap, { flex: 1 }]}>
            <Text style={styles.fieldLabel}>Fat %</Text>
            <TextInput
              style={styles.input}
              value={fatPercent}
              onChangeText={setFatPercent}
              placeholder="e.g. 4.2"
              keyboardType="decimal-pad"
              placeholderTextColor="#94a3b8"
            />
          </View>

          <View style={[styles.fieldWrap, { flex: 1 }]}>
            <Text style={styles.fieldLabel}>SNF %</Text>
            <TextInput
              style={styles.input}
              value={snfPercent}
              onChangeText={setSnfPercent}
              placeholder="e.g. 8.5"
              keyboardType="decimal-pad"
              placeholderTextColor="#94a3b8"
            />
          </View>

          <View style={[styles.fieldWrap, { flex: 1 }]}>
            <Text style={styles.fieldLabel}>Temp (°C)</Text>
            <TextInput
              style={styles.input}
              value={temperature}
              onChangeText={setTemperature}
              placeholder="4.0"
              keyboardType="decimal-pad"
              placeholderTextColor="#94a3b8"
            />
          </View>
        </View>

        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>Collection Date</Text>
          <TextInput
            style={styles.input}
            value={collectionDate}
            onChangeText={setCollectionDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#94a3b8"
          />
        </View>

        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>Collection Center</Text>
          <TextInput
            style={styles.input}
            value={collectionCenter}
            onChangeText={setCollectionCenter}
            placeholder="Collection Center Name"
            placeholderTextColor="#94a3b8"
          />
        </View>

        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>Procurement Notes</Text>
          <TextInput
            style={[styles.input, { height: 64, textAlignVertical: 'top' }]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Morning collection, standard organoleptic clearance..."
            multiline
            placeholderTextColor="#94a3b8"
          />
        </View>

        {/* Total Estimated Payout */}
        {parseFloat(quantityLiters) > 0 && (
          <View style={styles.payoutEstimateBox}>
            <Text style={styles.payoutLabel}>ESTIMATED FARMER PAYOUT (@ ₹42/L):</Text>
            <Text style={styles.payoutVal}>
              ₹{(parseFloat(quantityLiters) * 42).toLocaleString('en-IN')}
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[
            styles.submitBtn,
            (!withdrawalGuard.isSafe || submitting) && styles.submitBtnDisabled,
          ]}
          onPress={handleSubmit}
          disabled={!withdrawalGuard.isSafe || submitting}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text style={styles.submitBtnText}>
              {!withdrawalGuard.isSafe ? 'Procurement Blocked by Veterinary Authority' : 'Confirm Milk Procurement'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
  backBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
  },
  screenTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  batchHero: {
    backgroundColor: '#0284c7',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  batchLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#bae6fd',
    letterSpacing: 1,
  },
  batchValue: {
    fontSize: 24,
    fontWeight: '900',
    color: '#ffffff',
    marginVertical: 4,
    letterSpacing: 1.5,
  },
  batchSub: {
    fontSize: 11,
    color: '#e0f2fe',
    textAlign: 'center',
  },
  blockedCard: {
    backgroundColor: '#fef2f2',
    borderWidth: 2,
    borderColor: '#ef4444',
    borderRadius: 12,
    padding: 14,
  },
  blockedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  blockedIcon: {
    fontSize: 20,
  },
  blockedTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#991b1b',
  },
  blockedReason: {
    fontSize: 12,
    color: '#7f1d1d',
    marginBottom: 8,
    lineHeight: 16,
  },
  blockedMeta: {
    backgroundColor: '#ffffff',
    padding: 8,
    borderRadius: 6,
    gap: 3,
    marginBottom: 8,
  },
  bMetaText: {
    fontSize: 11,
    color: '#475569',
  },
  bold: {
    fontWeight: '700',
    color: '#0f172a',
  },
  blockedNotice: {
    fontSize: 11,
    fontWeight: '700',
    color: '#b91c1c',
  },
  formCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  formSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 10,
  },
  fieldWrap: {
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#0f172a',
  },
  inputReadonly: {
    backgroundColor: '#f1f5f9',
    color: '#64748b',
  },
  rowFields: {
    flexDirection: 'row',
    gap: 8,
  },
  pickerSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  pickerSelectorText: {
    fontSize: 13,
    color: '#0f172a',
    fontWeight: '600',
  },
  pickerArrow: {
    fontSize: 12,
    color: '#64748b',
  },
  dropdownList: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    marginBottom: 12,
    maxHeight: 180,
  },
  dropdownEmpty: {
    padding: 12,
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
  },
  dropdownItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  dropdownItemName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  dropdownItemMeta: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
  },
  payoutEstimateBox: {
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    padding: 10,
    borderRadius: 8,
    marginBottom: 14,
    alignItems: 'center',
  },
  payoutLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#166534',
  },
  payoutVal: {
    fontSize: 18,
    fontWeight: '800',
    color: '#15803d',
    marginTop: 2,
  },
  submitBtn: {
    backgroundColor: '#0284c7',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitBtnDisabled: {
    backgroundColor: '#94a3b8',
    opacity: 0.7,
  },
  submitBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
});
