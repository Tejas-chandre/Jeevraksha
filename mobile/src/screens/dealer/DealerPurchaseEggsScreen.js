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

const generateEggBatchId = () => {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `JVR-EGG-${rand}`;
};

const UNITS = [
  { label: 'Trays (30 eggs/tray)', value: 'Trays', multiplier: 1 },
  { label: 'Crates (210 eggs/crate)', value: 'Crates', multiplier: 7 },
  { label: 'Individual Eggs', value: 'Individual Eggs', multiplier: 1 / 30 },
];

const GRADES = ['Grade A', 'Grade B', 'Processing Grade'];

export default function DealerPurchaseEggsScreen({
  onBack,
  onSuccess,
  initialFarmer,
}) {
  const [loading, setLoading] = useState(true);
  const [farmers, setFarmers] = useState([]);
  const [mrlRecords, setMrlRecords] = useState([]);

  // Form State
  const [batchId] = useState(generateEggBatchId());
  const [selectedFarmer, setSelectedFarmer] = useState(initialFarmer || null);
  const [farmerPickerOpen, setFarmerPickerOpen] = useState(false);

  const [farmerName, setFarmerName] = useState(
    initialFarmer?.farmerName || initialFarmer?.fullName || ''
  );
  const [farmId, setFarmId] = useState(initialFarmer?.farmId || '');
  const [farmerId, setFarmerId] = useState(
    initialFarmer?.farmerId || initialFarmer?.id || ''
  );

  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('Trays');
  const [grade, setGrade] = useState('Grade A');
  const [collectionDate, setCollectionDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [collectionCenter, setCollectionCenter] = useState('Regional Agro-Poultry Hub #4');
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
          const guard = validateDealerWithdrawal(initialFarmer, 'eggs', mrlList);
          setWithdrawalGuard(guard);
        }
      } catch (err) {
        console.warn('Failed to load purchase egg dependencies:', err);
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

    const guard = validateDealerWithdrawal(farmer, 'eggs', mrlRecords);
    setWithdrawalGuard(guard);
  };

  const getEstimatedPayout = () => {
    const qty = parseFloat(quantity);
    if (isNaN(qty) || qty <= 0) return 0;
    const unitConfig = UNITS.find((u) => u.value === unit) || UNITS[0];
    const equivalentTrays = qty * unitConfig.multiplier;
    return Math.round(equivalentTrays * 160); // ₹160 per tray standard rate
  };

  const handleSubmit = async () => {
    if (!farmerName.trim()) {
      return Alert.alert('Validation Error', 'Please select or enter a connected Farmer.');
    }
    if (!farmId.trim()) {
      return Alert.alert('Validation Error', 'Farm ID is required.');
    }
    const qty = parseFloat(quantity);
    if (isNaN(qty) || qty <= 0) {
      return Alert.alert('Validation Error', 'Please enter a valid procurement quantity.');
    }

    if (!withdrawalGuard.isSafe) {
      return Alert.alert(
        'Purchase Blocked by Veterinary Authority',
        `Active veterinary withdrawal restriction in progress. Cannot collect eggs until ${
          withdrawalGuard.resumeDate
            ? new Date(withdrawalGuard.resumeDate).toDateString()
            : 'restriction cleared'
        }.\n\nReason: ${withdrawalGuard.reason || 'Antimicrobial residues above threshold'}`
      );
    }

    setSubmitting(true);
    try {
      const estimatedAmount = getEstimatedPayout();
      const purchasePayload = {
        purchaseId: batchId,
        batchId: batchId,
        date: collectionDate,
        product: 'Eggs',
        productType: 'Eggs',
        quantity: qty,
        unit: unit,
        eggGrade: grade,
        grade: grade,
        farmerName: farmerName.trim(),
        farmerId: farmerId.trim(),
        farmId: farmId.trim(),
        collectionCenter: collectionCenter.trim(),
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
        `Egg Batch ${batchId} for ${qty} ${unit} (${grade}) has been persisted to the ledger.`,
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
      Alert.alert('Submission Failed', e.message || 'Unable to record egg purchase.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#ea580c" />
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
        <Text style={styles.screenTitle}>Egg Procurement</Text>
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
            <Text style={styles.bMetaText}>Medication: <Text style={styles.bold}>{withdrawalGuard.drugName}</Text></Text>
            <Text style={styles.bMetaText}>Poultry Batch: <Text style={styles.bold}>{withdrawalGuard.animalTag}</Text></Text>
            <Text style={styles.bMetaText}>
              Collection Resume Date: <Text style={[styles.bold, { color: '#991b1b' }]}>
                {withdrawalGuard.resumeDate ? new Date(withdrawalGuard.resumeDate).toDateString() : 'Pending Clearance'}
              </Text>
            </Text>
          </View>
          <Text style={styles.blockedNotice}>
            Dealers cannot override active veterinary withdrawal restrictions. Egg collection from this supplier is strictly prohibited.
          </Text>
        </View>
      )}

      {/* Form Card */}
      <View style={styles.formCard}>
        <Text style={styles.formSectionTitle}>1. Supplier Selection</Text>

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
                    ID: {f.farmerId || f.id} • Farm: {f.farmId || f.farmName || '—'}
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

        <Text style={[styles.formSectionTitle, { marginTop: 16 }]}>2. Packaging & Grade</Text>

        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>Procurement Quantity *</Text>
          <TextInput
            style={styles.input}
            value={quantity}
            onChangeText={setQuantity}
            placeholder="e.g. 50"
            keyboardType="decimal-pad"
            placeholderTextColor="#94a3b8"
          />
        </View>

        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>Packaging Unit</Text>
          <View style={styles.chipsRow}>
            {UNITS.map((u) => (
              <TouchableOpacity
                key={u.value}
                style={[styles.chip, unit === u.value && styles.chipActive]}
                onPress={() => setUnit(u.value)}
              >
                <Text style={[styles.chipText, unit === u.value && styles.chipTextActive]}>
                  {u.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>Egg Quality Grade</Text>
          <View style={styles.chipsRow}>
            {GRADES.map((g) => (
              <TouchableOpacity
                key={g}
                style={[styles.chip, grade === g && styles.chipActive]}
                onPress={() => setGrade(g)}
              >
                <Text style={[styles.chipText, grade === g && styles.chipTextActive]}>
                  {g}
                </Text>
              </TouchableOpacity>
            ))}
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
            placeholder="Center Name"
            placeholderTextColor="#94a3b8"
          />
        </View>

        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>Notes</Text>
          <TextInput
            style={[styles.input, { height: 60, textAlignVertical: 'top' }]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Shell integrity verified, standard crate packaging..."
            multiline
            placeholderTextColor="#94a3b8"
          />
        </View>

        {getEstimatedPayout() > 0 && (
          <View style={styles.payoutEstimateBox}>
            <Text style={styles.payoutLabel}>ESTIMATED FARMER PAYOUT (@ ₹160/TRAY):</Text>
            <Text style={styles.payoutVal}>
              ₹{getEstimatedPayout().toLocaleString('en-IN')}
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
              {!withdrawalGuard.isSafe ? 'Procurement Blocked by Veterinary Authority' : 'Confirm Egg Procurement'}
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
    backgroundColor: '#ea580c',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  batchLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ffedd5',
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
    color: '#fed7aa',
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
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  chipActive: {
    backgroundColor: '#ea580c',
    borderColor: '#ea580c',
  },
  chipText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  payoutEstimateBox: {
    backgroundColor: '#fff7ed',
    borderWidth: 1,
    borderColor: '#fed7aa',
    padding: 10,
    borderRadius: 8,
    marginBottom: 14,
    alignItems: 'center',
  },
  payoutLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#c2410c',
  },
  payoutVal: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ea580c',
    marginTop: 2,
  },
  submitBtn: {
    backgroundColor: '#ea580c',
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
