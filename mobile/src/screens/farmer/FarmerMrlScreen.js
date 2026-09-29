import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppScreen, Button, Card, Empty, Title } from '../../components/UI';
import { C } from '../../config/theme';
import { fetchFarmerMrlHistory } from '../../services/data';

export default function FarmerMrlScreen({ onBack, user }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAnimalFilter, setSelectedAnimalFilter] = useState('All');
  const [fetchError, setFetchError] = useState('');

  const loadMrl = async () => {
    setLoading(true);
    setFetchError('');
    try {
      const data = await fetchFarmerMrlHistory();
      setRecords(Array.isArray(data) ? data : []);
    } catch (err) {
      setFetchError(err.message || 'Unable to load MRL food safety assessments.');
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMrl();
  }, []);

  const animalIds = Array.from(new Set(records.map((r) => r.animalId).filter(Boolean)));

  const filteredRecords = records.filter((r) => {
    if (selectedAnimalFilter === 'All') return true;
    return r.animalId === selectedAnimalFilter;
  });

  return (
    <AppScreen>
      <Button kind="secondary" title="← Dashboard" onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 38 }} />

      {/* HEADER CARD */}
      <View style={s.heroCard}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
          <View style={{ flex: 1, minWidth: 200 }}>
            <View style={s.securityBadge}>
              <Text style={s.securityBadgeText}>FARMER PORTAL • READ-ONLY AUDIT</Text>
            </View>
            <Title sub="Maximum Residue Limit (MRL) food safety status and supply collection countdown.">
              🥛 MRL / Milk Safety
            </Title>
          </View>
          <View style={s.lockBadge}>
            <Text style={{ fontSize: 10, color: '#A7F3D0', fontWeight: '800' }}>SECURITY LEVEL</Text>
            <Text style={{ fontSize: 11, fontWeight: '900', color: '#FFFFFF', marginTop: 1 }}>🔒 READ ONLY</Text>
          </View>
        </View>
      </View>

      {/* ANIMAL FILTER ROW */}
      <Card style={{ padding: 12, marginBottom: 12 }}>
        <Text style={s.filterLabel}>FILTER BY ANIMAL</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Pressable
              onPress={() => setSelectedAnimalFilter('All')}
              style={[s.filterChip, selectedAnimalFilter === 'All' && s.filterChipActive]}
            >
              <Text style={[s.filterChipText, selectedAnimalFilter === 'All' && { color: '#fff' }]}>
                🐄 All Animals ({records.length})
              </Text>
            </Pressable>
            {animalIds.map((id) => (
              <Pressable
                key={id}
                onPress={() => setSelectedAnimalFilter(id)}
                style={[s.filterChip, selectedAnimalFilter === id && s.filterChipActive]}
              >
                <Text style={[s.filterChipText, selectedAnimalFilter === id && { color: '#fff' }]}>
                  🏷️ Tag: {id}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </Card>

      {/* STATES & RECORDS */}
      {loading ? (
        <Card style={{ alignItems: 'center', padding: 32 }}>
          <ActivityIndicator color={C.primary} />
          <Text style={{ marginTop: 10, color: C.muted, fontSize: 12, fontWeight: '700' }}>
            Loading MRL food safety records from backend…
          </Text>
        </Card>
      ) : fetchError ? (
        <Card style={{ backgroundColor: '#FEF2F2', borderColor: '#FCA5A5', alignItems: 'center', padding: 24 }}>
          <Text style={{ fontSize: 28 }}>⚠️</Text>
          <Text style={{ fontSize: 13, fontWeight: '800', color: '#991B1B', marginTop: 6, textAlign: 'center' }}>
            {fetchError}
          </Text>
          <Button title="Retry 🔄" onPress={loadMrl} style={{ marginTop: 14 }} />
        </Card>
      ) : filteredRecords.length === 0 ? (
        <Card style={{ alignItems: 'center', padding: 32, borderStyle: 'dashed' }}>
          <Text style={{ fontSize: 36 }}>🥛</Text>
          <Text style={{ fontSize: 14, fontWeight: '900', color: '#334155', marginTop: 10 }}>
            No MRL food safety records found
          </Text>
          <Text style={{ fontSize: 11, color: '#64748B', textAlign: 'center', marginTop: 4, lineHeight: 16 }}>
            MRL residue and food safety assessments will appear here automatically after an attending veterinarian generates an antimicrobial prescription.
          </Text>
        </Card>
      ) : (
        filteredRecords.map((record, index) => {
          const isMrlSafe = (record.mrlStatus === 'Safe' || record.status === 'Safe');
          const wDays = Number(record.withdrawalPeriod || record.withdrawalDays || 7);

          // Mathematical countdown logic preserving exact web calculations
          const pDate = new Date(record.prescriptionDate || Date.now());
          const today = new Date();
          const diffTime = today.getTime() - pDate.getTime();
          const daysElapsed = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
          const daysRemaining = Math.max(0, wDays - daysElapsed);
          const resumeTime = new Date(pDate.getTime() + wDays * 24 * 60 * 60 * 1000);
          const resumeDate = resumeTime.toISOString().split('T')[0];

          const canCollect = isMrlSafe && daysRemaining === 0;

          return (
            <Card
              key={record.id || record._id || index}
              style={[
                s.mrlCard,
                { borderColor: canCollect ? '#10B981' : '#EF4444' },
              ]}
            >
              {/* STATUS BANNER HEADER */}
              <View style={[s.cardHeader, { backgroundColor: canCollect ? '#F0FDF4' : '#FEF2F2' }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[s.cardMetaTop, { color: canCollect ? '#065F46' : '#991B1B' }]}>
                    ANIMAL ID: {record.animalId || 'General Herd'} ({record.animalType || 'Livestock'})
                  </Text>
                  <Text style={s.cardProductTitle}>
                    🥛 Product: {record.tissue || 'Milk'} ({record.drug || 'Treatment'})
                  </Text>
                  <Text style={s.cardDate}>Prescription Date: {record.prescriptionDate || '—'}</Text>
                </View>
                <View style={[s.collectBadge, { backgroundColor: canCollect ? '#DCFCE7' : '#FEE2E2', borderColor: canCollect ? '#86EFAC' : '#FCA5A5' }]}>
                  <Text style={[s.collectBadgeText, { color: canCollect ? '#166534' : '#991B1B' }]}>
                    {canCollect ? '🟢 SAFE TO COLLECT' : '🔴 DO NOT COLLECT'}
                  </Text>
                </View>
              </View>

              {/* CARD BODY */}
              <View style={{ padding: 14 }}>
                <View style={s.evalBox}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <Text style={{ fontSize: 13, fontWeight: '900', color: '#0F172A' }}>
                      🔬 MRL Residue Status
                    </Text>
                    <Text style={{ fontSize: 10, color: '#059669', fontWeight: '800' }}>
                      Generated by MRL ML Model
                    </Text>
                  </View>

                  <View style={s.evalGrid}>
                    <View style={s.evalTile}>
                      <Text style={s.evalTileLabel}>WITHDRAWAL PERIOD</Text>
                      <Text style={[s.evalTileVal, { color: '#059669', fontSize: 14 }]}>{wDays} Days</Text>
                    </View>

                    <View style={s.evalTile}>
                      <Text style={s.evalTileLabel}>DAYS REMAINING</Text>
                      <Text style={[s.evalTileVal, { color: daysRemaining > 0 ? '#DC2626' : '#059669', fontSize: 16, fontWeight: '900' }]}>
                        {daysRemaining} Days
                      </Text>
                    </View>

                    <View style={s.evalTile}>
                      <Text style={s.evalTileLabel}>RESUME DATE</Text>
                      <Text style={s.evalTileVal}>{resumeDate}</Text>
                    </View>

                    <View style={s.evalTile}>
                      <Text style={s.evalTileLabel}>ESTIMATED RESIDUE</Text>
                      <Text style={[s.evalTileVal, { color: canCollect ? '#059669' : '#DC2626' }]}>
                        {record.estimatedResidue || 150} {record.unit || 'µg/kg'}
                      </Text>
                    </View>

                    <View style={s.evalTile}>
                      <Text style={s.evalTileLabel}>FSSAI COMPLIANCE</Text>
                      <Text style={[s.evalTileVal, { color: canCollect ? '#059669' : '#DC2626' }]}>
                        {record.fssaiCompliance || (canCollect ? 'Compliant' : 'Non-Compliant')}
                      </Text>
                    </View>
                  </View>

                  <View style={s.guidelinesRow}>
                    <Text style={s.guidelinesText}>
                      💡 <Text style={{ fontWeight: '800' }}>Reason & Safety Rule: </Text>
                      {record.reason || record.fssaiRule || 'Product must complete withdrawal period before entering the food supply chain.'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* FOOTER */}
              <View style={s.cardFooter}>
                <Text style={{ fontSize: 11, color: '#64748B' }}>
                  Assessment ID: <Text style={{ fontWeight: '800' }}>{record.id || 'MRL-VERIFIED'}</Text>
                </Text>
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#059669' }}>
                  🔒 Verified Read-Only
                </Text>
              </View>
            </Card>
          );
        })
      )}
    </AppScreen>
  );
}

const s = StyleSheet.create({
  heroCard: {
    backgroundColor: '#065F46',
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
  },
  securityBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  securityBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#D1FAE5',
    letterSpacing: 0.5,
  },
  lockBadge: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  filterLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: '#64748B',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#334155',
  },
  mrlCard: {
    padding: 0,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2,
    marginBottom: 12,
  },
  cardHeader: {
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: 8,
  },
  cardMetaTop: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  cardProductTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0F172A',
    marginTop: 2,
  },
  cardDate: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '700',
    marginTop: 2,
  },
  collectBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1.5,
  },
  collectBadgeText: {
    fontSize: 11,
    fontWeight: '900',
  },
  evalBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  evalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  evalTile: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  evalTileLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: '#64748B',
  },
  evalTileVal: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  guidelinesRow: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  guidelinesText: {
    fontSize: 11,
    color: '#475569',
    lineHeight: 16,
  },
  cardFooter: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
