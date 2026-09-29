import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppScreen, Button, Card, Empty, Field, Pill, Title, styles as ui } from './UI';
import { C } from '../config/theme';
import { transitionCaseStatus, verifyCaseRisk, updateUserStatus } from '../services/data';

const pretty = (v) => {
  if (v === null || v === undefined || v === '') return '—';
  if (Array.isArray(v)) return v.map((x) => typeof x === 'object' ? (x.label || x.name || x.id || JSON.stringify(x)) : x).join(', ');
  if (typeof v === 'object') return Object.values(v).filter((x) => typeof x !== 'object' && x !== '').slice(0, 4).join(' • ') || 'Details available';
  return String(v);
};

export function AnimalDetail({ animal, bundle, onBack, onReport }) {
  if (!animal) return null;
  const tag = animal.tagNumber || animal.billaNumber || animal.animalId || '—';
  const name = animal.name || animal.animalName || `Animal ${tag !== '—' ? tag : ''}`;
  const species = animal.species || animal.category || 'Livestock';
  const breed = animal.breed || '—';
  const age = animal.age ? `${animal.age} yr` : '—';
  const sex = animal.gender || animal.sex || '—';
  const healthStatus = animal.healthStatus || animal.status || 'Healthy';
  const birds = animal.numberOfBirds || animal.quantity;

  const relevantCases = (bundle?.cases || bundle?.health_reports || []).filter((c) =>
    String(c.animalId || c.selectedAnimalId || '').includes(String(animal.id || animal._recordId || animal.animalId)) ||
    (c.animalIds && c.animalIds.includes(String(animal.id || animal._recordId || animal.animalId)))
  );

  return (
    <AppScreen>
      <Button kind="secondary" title="← Back to list" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 40, marginBottom: 12 }} />

      <Card style={{ borderLeftWidth: 4, borderLeftColor: C.primary }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={s.idBadge}>
            <Text style={s.idBadgeText}>Tag / ID: {tag}</Text>
          </View>
          <Pill tone={healthStatus.toLowerCase().includes('high') ? 'red' : 'green'}>{healthStatus}</Pill>
        </View>
        <Text style={s.mainTitle}>{name}</Text>
        <Text style={s.subMeta}>{[species, breed, sex].filter((x) => x && x !== '—').join(' • ')}</Text>
      </Card>

      <Card>
        <Text style={s.sectionTitle}>Animal Profile & Identification</Text>
        <View style={s.kv}>
          <View style={s.kvRow}><Text style={s.k}>Species</Text><Text style={s.v}>{species}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Breed</Text><Text style={s.v}>{breed}</Text></View>
          {species === 'Poultry' ? (
            <View style={s.kvRow}><Text style={s.k}>Number of birds</Text><Text style={s.v}>{birds || 1}</Text></View>
          ) : (
            <>
              <View style={s.kvRow}><Text style={s.k}>Age</Text><Text style={s.v}>{age}</Text></View>
              <View style={s.kvRow}><Text style={s.k}>Sex / Gender</Text><Text style={s.v}>{sex}</Text></View>
            </>
          )}
          <View style={s.kvRow}><Text style={s.k}>Tag / Billa</Text><Text style={s.v}>{tag}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Health Status</Text><Text style={s.v}>{healthStatus}</Text></View>
          {animal.location ? <View style={s.kvRow}><Text style={s.k}>Location</Text><Text style={s.v}>{pretty(animal.location)}</Text></View> : null}
          {animal.createdAt ? <View style={s.kvRow}><Text style={s.k}>Registered Date</Text><Text style={s.v}>{animal.createdAt.slice(0, 10)}</Text></View> : null}
        </View>
      </Card>

      {relevantCases.length > 0 ? (
        <Card>
          <Text style={s.sectionTitle}>Linked Health Cases ({relevantCases.length})</Text>
          {relevantCases.map((c, i) => (
            <View key={c.caseId || i} style={s.linkedRow}>
              <View>
                <Text style={s.linkedTitle}>{c.caseId || `Case ${i + 1}`}</Text>
                <Text style={s.subMeta}>{Array.isArray(c.symptoms) ? c.symptoms.join(', ') : c.details || 'Health record'}</Text>
              </View>
              <Pill tone="blue">{c.status || 'Reported'}</Pill>
            </View>
          ))}
        </Card>
      ) : null}

      {onReport ? (
        <Button title="＋ Report Health Issue for this Animal" onPress={() => onReport(animal)} style={{ marginTop: 6 }} />
      ) : null}
      <Button kind="secondary" title="Close" onPress={onBack} style={{ marginTop: 10 }} />
    </AppScreen>
  );
}

export function CaseDetail({ caseItem, bundle, onBack, onOpenRisk, onRefresh }) {
  if (!caseItem) return null;
  const [busy, setBusy] = useState(false);
  const caseId = caseItem.caseId || caseItem.id;
  const status = caseItem.status || caseItem.caseStatus || 'ACTIVE';
  const priority = caseItem.priority || caseItem.severity || 'Normal';
  const animalName = caseItem.animalName || caseItem.species || 'Livestock';
  const farmer = caseItem.farmerName || 'Registered Farmer';
  const symptoms = Array.isArray(caseItem.symptoms) ? caseItem.symptoms.join(', ') : (caseItem.symptoms || '—');

  const handleStatusChange = async (nextStatus) => {
    Alert.alert(
      'Update Case Status',
      `Change case ${caseId} status to "${nextStatus}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            setBusy(true);
            try {
              await transitionCaseStatus(caseId, nextStatus, `Updated from mobile by clinical staff.`);
              Alert.alert('Status Updated', `Case ${caseId} is now ${nextStatus}.`);
              await onRefresh?.();
              onBack?.();
            } catch (e) {
              Alert.alert('Status Update Failed', e.message);
            } finally {
              setBusy(false);
            }
          },
        },
      ]
    );
  };

  const handleVerify = async () => {
    setBusy(true);
    try {
      await verifyCaseRisk(caseId, { verified: true, notes: 'Verified via JeevRaksha mobile clinical review.' });
      Alert.alert('Risk Verified', `Risk assessment for ${caseId} was confirmed.`);
      await onRefresh?.();
    } catch (e) {
      Alert.alert('Verification Failed', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen>
      <Button kind="secondary" title="← Back to list" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 40, marginBottom: 12 }} />

      <Card style={{ borderLeftWidth: 4, borderLeftColor: priority.toLowerCase().includes('high') ? C.red : C.primary }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={s.idBadge}>
            <Text style={s.idBadgeText}>Case: {caseId}</Text>
          </View>
          <Pill tone={priority.toLowerCase().includes('high') ? 'red' : 'blue'}>{status}</Pill>
        </View>
        <Text style={s.mainTitle}>{animalName} • {farmer}</Text>
        <Text style={s.subMeta}>Priority: {priority} • Symptoms: {symptoms}</Text>
      </Card>

      <Card>
        <Text style={s.sectionTitle}>Clinical Case Details</Text>
        <View style={s.kv}>
          <View style={s.kvRow}><Text style={s.k}>Case ID</Text><Text style={s.v}>{caseId}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Status</Text><Text style={s.v}>{status}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Priority</Text><Text style={s.v}>{priority}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Animal / Species</Text><Text style={s.v}>{caseItem.species || animalName}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Symptoms</Text><Text style={s.v}>{symptoms}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Severity</Text><Text style={s.v}>{caseItem.severity || '—'}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Reported Date</Text><Text style={s.v}>{caseItem.date || caseItem.createdAt?.slice(0, 10) || '—'}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Farmer</Text><Text style={s.v}>{farmer}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Location</Text><Text style={s.v}>{pretty(caseItem.location)}</Text></View>
        </View>
      </Card>

      {/* Clinical Actions */}
      <Card>
        <Text style={s.sectionTitle}>Clinical & Field Actions</Text>
        <Button
          title="⚡ View Explainable AI Risk & Fingerprint →"
          onPress={() => onOpenRisk(caseItem)}
          style={{ marginBottom: 8 }}
        />
        <Button
          kind="secondary"
          title="✓ Verify Risk Assessment"
          onPress={handleVerify}
          disabled={busy}
          style={{ marginBottom: 8 }}
        />

        <Text style={[s.sectionTitle, { fontSize: 13, marginTop: 10, marginBottom: 8 }]}>Transition Workflow Status</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {['UNDER_TREATMENT', 'INVESTIGATING', 'RESOLVED', 'CLOSED'].map((st) => (
            <Pressable
              key={st}
              onPress={() => handleStatusChange(st)}
              disabled={busy || status === st}
              style={[s.statusBtn, status === st && s.statusBtnActive]}
            >
              <Text style={[s.statusBtnText, status === st && s.statusBtnTextActive]}>{st.replace(/_/g, ' ')}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Button kind="secondary" title="Close" onPress={onBack} style={{ marginTop: 10 }} />
    </AppScreen>
  );
}

export function SampleDetail({ sample, userRole, onBack, onCustody, onResult }) {
  if (!sample) return null;
  const sampleId = sample.sampleId || sample.id;
  const status = String(sample.status || 'COLLECTED').toUpperCase();

  const canDispatch = status === 'COLLECTED';
  const canReceive = ['COLLECTED', 'IN_TRANSIT'].includes(status);
  const canStartTesting = status === 'RECEIVED';
  const canPublishResult = ['RECEIVED', 'PROCESSING', 'REPORTED'].includes(status);

  return (
    <AppScreen>
      <Button kind="secondary" title="← Back to list" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 40, marginBottom: 12 }} />

      <Card style={{ borderLeftWidth: 4, borderLeftColor: C.blue }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={s.idBadge}>
            <Text style={s.idBadgeText}>Sample: {sampleId}</Text>
          </View>
          <Pill tone="blue">{status}</Pill>
        </View>
        <Text style={s.mainTitle}>{sample.sampleType || 'Diagnostic Sample'}</Text>
        <Text style={s.subMeta}>Case: {sample.caseId || '—'} • Test Required: {sample.testRequired || 'Screening'}</Text>
      </Card>

      <Card>
        <Text style={s.sectionTitle}>Sample Chain of Custody & Information</Text>
        <View style={s.kv}>
          <View style={s.kvRow}><Text style={s.k}>Sample ID</Text><Text style={s.v}>{sampleId}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Case ID</Text><Text style={s.v}>{sample.caseId || '—'}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Animal ID</Text><Text style={s.v}>{sample.animalId || '—'}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Sample Type</Text><Text style={s.v}>{sample.sampleType || '—'}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Test Required</Text><Text style={s.v}>{sample.testRequired || '—'}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Custody Status</Text><Text style={s.v}>{status}</Text></View>
          {sample.collectedAt ? <View style={s.kvRow}><Text style={s.k}>Collected At</Text><Text style={s.v}>{sample.collectedAt.slice(0, 16).replace('T', ' ')}</Text></View> : null}
          {sample.dispatchedAt ? <View style={s.kvRow}><Text style={s.k}>Dispatched At</Text><Text style={s.v}>{sample.dispatchedAt.slice(0, 16).replace('T', ' ')}</Text></View> : null}
          {sample.receivedAt ? <View style={s.kvRow}><Text style={s.k}>Received At</Text><Text style={s.v}>{sample.receivedAt.slice(0, 16).replace('T', ' ')}</Text></View> : null}
        </View>
      </Card>

      {sample.result || sample.outcome ? (
        <Card>
          <Text style={s.sectionTitle}>Test Results</Text>
          <View style={s.kv}>
            <View style={s.kvRow}><Text style={s.k}>Outcome</Text><Text style={[s.v, { color: String(sample.result || sample.outcome).includes('POS') ? C.red : C.primaryDark }]}>{sample.result || sample.outcome}</Text></View>
            {sample.findings ? <View style={s.kvRow}><Text style={s.k}>Findings</Text><Text style={s.v}>{sample.findings}</Text></View> : null}
            {sample.method ? <View style={s.kvRow}><Text style={s.k}>Method</Text><Text style={s.v}>{sample.method}</Text></View> : null}
          </View>
        </Card>
      ) : null}

      {/* Custody Actions */}
      <Card>
        <Text style={s.sectionTitle}>Custody Actions</Text>
        {canDispatch ? <Button kind="secondary" title="📦 Dispatch to Laboratory" onPress={() => onCustody(sample, 'DISPATCH')} style={{ marginBottom: 8 }} /> : null}
        {canReceive ? <Button title="📥 Receive in Laboratory" onPress={() => onCustody(sample, 'RECEIVE')} style={{ marginBottom: 8 }} /> : null}
        {canStartTesting ? <Button title="🔬 Start Testing" onPress={() => onCustody(sample, 'START_TESTING')} style={{ marginBottom: 8 }} /> : null}
        {canPublishResult ? <Button kind="secondary" title="📝 Enter / Publish Test Result" onPress={() => onResult(sample)} style={{ marginBottom: 8 }} /> : null}
        {!canDispatch && !canReceive && !canStartTesting && !canPublishResult ? (
          <Text style={ui.muted}>No further custody actions are required for this sample status.</Text>
        ) : null}
      </Card>

      <Button kind="secondary" title="Close" onPress={onBack} style={{ marginTop: 10 }} />
    </AppScreen>
  );
}

export function PurchaseDetail({ purchase, onBack }) {
  if (!purchase) return null;
  const purId = purchase.purchaseId || purchase.id || 'Purchase';
  return (
    <AppScreen>
      <Button kind="secondary" title="← Back to list" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 40, marginBottom: 12 }} />

      <Card style={{ borderLeftWidth: 4, borderLeftColor: C.primary }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={s.idBadge}><Text style={s.idBadgeText}>Procurement: {purId}</Text></View>
          <Pill tone={purchase.withdrawalVerified ? 'green' : 'amber'}>{purchase.withdrawalVerified ? 'MRL Safe' : 'Verification Needed'}</Pill>
        </View>
        <Text style={s.mainTitle}>{purchase.productType || 'Product'} • {purchase.farmerName || 'Farmer'}</Text>
        <Text style={s.subMeta}>Batch: {purchase.batchId || '—'} • Quantity: {purchase.quantity} {purchase.unit || ''}</Text>
      </Card>

      <Card>
        <Text style={s.sectionTitle}>Procurement & Food Safety Records</Text>
        <View style={s.kv}>
          <View style={s.kvRow}><Text style={s.k}>Purchase ID</Text><Text style={s.v}>{purId}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Farmer Name</Text><Text style={s.v}>{purchase.farmerName || '—'}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Farm</Text><Text style={s.v}>{purchase.farmName || '—'}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Product Type</Text><Text style={s.v}>{purchase.productType || '—'}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Quantity</Text><Text style={s.v}>{purchase.quantity} {purchase.unit || ''}</Text></View>
          {purchase.amount ? <View style={s.kvRow}><Text style={s.k}>Amount</Text><Text style={s.v}>₹{purchase.amount}</Text></View> : null}
          <View style={s.kvRow}><Text style={s.k}>Batch ID</Text><Text style={s.v}>{purchase.batchId || '—'}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Quality Status</Text><Text style={s.v}>{purchase.qualityStatus || 'Verified'}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>AMU / MRL Safety</Text><Text style={s.v}>{purchase.withdrawalVerified ? 'Compliant / Withdrawn Clear' : 'Review Required'}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Procured Date</Text><Text style={s.v}>{purchase.collectionDate || purchase.date || '—'}</Text></View>
        </View>
      </Card>

      <Button kind="secondary" title="Close" onPress={onBack} style={{ marginTop: 10 }} />
    </AppScreen>
  );
}

export function UserDetail({ userItem, onBack, onRefresh }) {
  if (!userItem) return null;
  const [busy, setBusy] = useState(false);
  const userId = userItem.id || userItem._id;
  const status = userItem.status || 'active';
  const isSuspended = status === 'suspended';

  const toggleStatus = async () => {
    const nextStatus = isSuspended ? 'active' : 'suspended';
    Alert.alert(
      `${isSuspended ? 'Activate' : 'Suspend'} User`,
      `Change ${userItem.fullName || userItem.name}'s status to ${nextStatus}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            setBusy(true);
            try {
              await updateUserStatus(userId, nextStatus);
              Alert.alert('Status Updated', `User account is now ${nextStatus}.`);
              await onRefresh?.();
              onBack?.();
            } catch (e) {
              Alert.alert('Error', e.message);
            } finally {
              setBusy(false);
            }
          },
        },
      ]
    );
  };

  return (
    <AppScreen>
      <Button kind="secondary" title="← Back to list" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 40, marginBottom: 12 }} />

      <Card style={{ borderLeftWidth: 4, borderLeftColor: isSuspended ? C.red : C.primary }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={s.idBadge}><Text style={s.idBadgeText}>Role: {userItem.role}</Text></View>
          <Pill tone={isSuspended ? 'red' : 'green'}>{status.toUpperCase()}</Pill>
        </View>
        <Text style={s.mainTitle}>{userItem.fullName || userItem.name || 'User'}</Text>
        <Text style={s.subMeta}>Mobile: {userItem.mobile || '—'} • Email: {userItem.email || '—'}</Text>
      </Card>

      <Card>
        <Text style={s.sectionTitle}>User Account & Authorization</Text>
        <View style={s.kv}>
          <View style={s.kvRow}><Text style={s.k}>User ID</Text><Text style={s.v}>{userId}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Full Name</Text><Text style={s.v}>{userItem.fullName || userItem.name || '—'}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Role</Text><Text style={s.v}>{userItem.role}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Account Status</Text><Text style={s.v}>{status}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Mobile</Text><Text style={s.v}>{userItem.mobile || '—'}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Email</Text><Text style={s.v}>{userItem.email || '—'}</Text></View>
          {userItem.district ? <View style={s.kvRow}><Text style={s.k}>District</Text><Text style={s.v}>{userItem.district}</Text></View> : null}
          {userItem.state ? <View style={s.kvRow}><Text style={s.k}>State</Text><Text style={s.v}>{userItem.state}</Text></View> : null}
          {userItem.createdAt ? <View style={s.kvRow}><Text style={s.k}>Created Date</Text><Text style={s.v}>{userItem.createdAt.slice(0, 10)}</Text></View> : null}
        </View>
      </Card>

      <Card>
        <Text style={s.sectionTitle}>Administrative Action</Text>
        <Button
          kind={isSuspended ? 'primary' : 'danger'}
          title={busy ? 'Please wait…' : isSuspended ? 'Activate User Account' : 'Suspend User Account'}
          onPress={toggleStatus}
          disabled={busy}
        />
      </Card>

      <Button kind="secondary" title="Close" onPress={onBack} style={{ marginTop: 10 }} />
    </AppScreen>
  );
}

export function AdvisoryDetail({ advisory, onBack }) {
  if (!advisory) return null;
  return (
    <AppScreen>
      <Button kind="secondary" title="← Back to list" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 40, marginBottom: 12 }} />

      <Card style={{ borderLeftWidth: 4, borderLeftColor: C.primary }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={s.idBadge}><Text style={s.idBadgeText}>{advisory.type || 'Advisory'}</Text></View>
          <Pill tone="green">{advisory.status || 'Published'}</Pill>
        </View>
        <Text style={s.mainTitle}>{advisory.title || advisory.message || 'Health Advisory'}</Text>
        <Text style={s.subMeta}>Target: {advisory.target || advisory.district || 'All Districts'} • Language: {advisory.language || 'English'}</Text>
      </Card>

      <Card>
        <Text style={s.sectionTitle}>Advisory Content</Text>
        <Text style={{ fontSize: 14, color: C.ink, lineHeight: 22, marginTop: 6, marginBottom: 14 }}>
          {advisory.message || advisory.details || advisory.description || advisory.title}
        </Text>
        <View style={s.kv}>
          <View style={s.kvRow}><Text style={s.k}>Advisory Type</Text><Text style={s.v}>{advisory.type || '—'}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Target Area</Text><Text style={s.v}>{advisory.target || advisory.district || 'All'}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Language</Text><Text style={s.v}>{advisory.language || 'English'}</Text></View>
          <View style={s.kvRow}><Text style={s.k}>Published</Text><Text style={s.v}>{advisory.publishedAt?.slice(0, 10) || advisory.date || '—'}</Text></View>
          {advisory.expiresAt ? <View style={s.kvRow}><Text style={s.k}>Expires</Text><Text style={s.v}>{advisory.expiresAt.slice(0, 10)}</Text></View> : null}
        </View>
      </Card>

      <Button kind="secondary" title="Close" onPress={onBack} style={{ marginTop: 10 }} />
    </AppScreen>
  );
}

export function GenericDetail({ record, onBack }) {
  if (!record) return null;
  return (
    <AppScreen>
      <Button kind="secondary" title="← Back to list" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 40, marginBottom: 12 }} />

      <Card>
        <Text style={s.mainTitle}>{record.title || record.name || record.id || 'Record Details'}</Text>
        <View style={s.kv}>
          {Object.entries(record)
            .filter(([k, v]) => typeof v !== 'function' && k !== '_id' && k !== '__v')
            .slice(0, 16)
            .map(([k, v]) => (
              <View key={k} style={s.kvRow}>
                <Text style={s.k}>{k.replace(/([A-Z])/g, ' $1')}</Text>
                <Text style={s.v}>{pretty(v)}</Text>
              </View>
            ))}
        </View>
      </Card>

      <Button kind="secondary" title="Close" onPress={onBack} style={{ marginTop: 10 }} />
    </AppScreen>
  );
}

const s = StyleSheet.create({
  idBadge: { backgroundColor: '#E2E8F0', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 6 },
  idBadgeText: { fontSize: 11, fontWeight: '800', color: '#334155' },
  mainTitle: { fontSize: 20, fontWeight: '900', color: C.ink, marginTop: 10 },
  subMeta: { fontSize: 12, color: C.muted, marginTop: 4 },
  sectionTitle: { fontSize: 15, fontWeight: '900', color: C.ink, marginBottom: 10 },
  kv: { borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8 },
  kvRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 6 },
  k: { fontSize: 12, color: C.muted, textTransform: 'capitalize', flex: 1 },
  v: { fontSize: 12, color: C.ink, fontWeight: '700', textAlign: 'right', flex: 1.5 },
  linkedRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line },
  linkedTitle: { fontSize: 14, fontWeight: '800', color: C.ink },
  statusBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: '#fff' },
  statusBtnActive: { backgroundColor: C.primary, borderColor: C.primary },
  statusBtnText: { fontSize: 11, fontWeight: '800', color: C.ink },
  statusBtnTextActive: { color: '#fff' },
});
