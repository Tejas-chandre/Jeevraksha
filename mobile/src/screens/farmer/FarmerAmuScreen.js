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
import { fetchFarmerAmuHistory } from '../../services/data';

export default function FarmerAmuScreen({ onBack, user }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAnimalFilter, setSelectedAnimalFilter] = useState('All');
  const [fetchError, setFetchError] = useState('');

  const loadAmu = async () => {
    setLoading(true);
    setFetchError('');
    try {
      const data = await fetchFarmerAmuHistory();
      // Filter strictly AMU records (model: AMU ML Model or contains recommendedDose / maxTreatmentDays)
      const amuOnly = (Array.isArray(data) ? data : []).filter(
        (r) => r.model === 'AMU ML Model' || r.recommendedDose !== undefined || r.maxTreatmentDays !== undefined
      );
      setRecords(amuOnly);
    } catch (err) {
      setFetchError(err.message || 'Unable to load AMU assessment history.');
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAmu();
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
            <Title sub="Official veterinary antimicrobial prescriptions and AI evaluation results.">
              💊 Antimicrobial Usage (AMU)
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
            Loading AMU prescriptions from backend…
          </Text>
        </Card>
      ) : fetchError ? (
        <Card style={{ backgroundColor: '#FEF2F2', borderColor: '#FCA5A5', alignItems: 'center', padding: 24 }}>
          <Text style={{ fontSize: 28 }}>⚠️</Text>
          <Text style={{ fontSize: 13, fontWeight: '800', color: '#991B1B', marginTop: 6, textAlign: 'center' }}>
            {fetchError}
          </Text>
          <Button title="Retry 🔄" onPress={loadAmu} style={{ marginTop: 14 }} />
        </Card>
      ) : filteredRecords.length === 0 ? (
        <Card style={{ alignItems: 'center', padding: 32, borderStyle: 'dashed' }}>
          <Text style={{ fontSize: 36 }}>💊</Text>
          <Text style={{ fontSize: 14, fontWeight: '900', color: '#334155', marginTop: 10 }}>
            No AMU records found
          </Text>
          <Text style={{ fontSize: 11, color: '#64748B', textAlign: 'center', marginTop: 4, lineHeight: 16 }}>
            Antimicrobial usage records will appear here automatically after an attending veterinarian creates an antimicrobial prescription for your animal.
          </Text>
        </Card>
      ) : (
        filteredRecords.map((record, index) => {
          const isNormal = (record.status || 'Normal').toLowerCase() === 'normal';

          return (
            <Card
              key={record.id || record._id || index}
              style={[
                s.amuCard,
                { borderColor: isNormal ? '#10B981' : '#F59E0B' },
              ]}
            >
              {/* CARD HEADER */}
              <View style={[s.cardHeader, { backgroundColor: isNormal ? '#F0FDF4' : '#FFFBEB' }]}>
                <View style={{ flex: 1 }}>
                  <Text style={s.cardMetaTop}>
                    ANIMAL ID: {record.animalId || 'General Herd'} ({record.animalType || 'Livestock'})
                  </Text>
                  <Text style={s.cardDrugTitle}>
                    💊 {record.drug} ({record.doseMl || record.dose || '—'} ml • {record.treatmentDays || '—'} Days)
                  </Text>
                  <Text style={s.cardDate}>Prescription Date: {record.prescriptionDate || '—'}</Text>
                </View>
                <View style={[s.statusPill, { backgroundColor: isNormal ? '#DCFCE7' : '#FEF3C7', borderColor: isNormal ? '#86EFAC' : '#FCD34D' }]}>
                  <Text style={[s.statusPillText, { color: isNormal ? '#166534' : '#92400E' }]}>
                    {record.status || 'Evaluated'}
                  </Text>
                </View>
              </View>

              {/* CARD BODY */}
              <View style={{ padding: 14 }}>
                <View style={s.evalBox}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <Text style={{ fontSize: 13, fontWeight: '900', color: '#0F172A' }}>
                      🧪 AMU Evaluation Detail
                    </Text>
                    <Text style={{ fontSize: 10, color: '#059669', fontWeight: '800' }}>
                      Generated by AMU ML Model
                    </Text>
                  </View>

                  <View style={s.evalGrid}>
                    <View style={s.evalTile}>
                      <Text style={s.evalTileLabel}>AMU RISK SCORE</Text>
                      <Text style={s.riskScoreVal}>{record.riskScore || '—'} / 100</Text>
                    </View>

                    <View style={s.evalTile}>
                      <Text style={s.evalTileLabel}>TARGET TISSUE</Text>
                      <Text style={s.evalTileVal}>{record.tissue || 'Milk'}</Text>
                    </View>

                    <View style={s.evalTile}>
                      <Text style={s.evalTileLabel}>RECOMMENDED DOSE</Text>
                      <Text style={s.evalTileVal}>{record.recommendedDose || 2.0} ml/100kg</Text>
                    </View>

                    <View style={s.evalTile}>
                      <Text style={s.evalTileLabel}>MAX TREATMENT DAYS</Text>
                      <Text style={s.evalTileVal}>{record.maxTreatmentDays || 7} Days</Text>
                    </View>

                    <View style={s.evalTile}>
                      <Text style={s.evalTileLabel}>FSSAI COMPLIANCE</Text>
                      <Text style={[s.evalTileVal, { color: isNormal ? '#059669' : '#D97706' }]}>
                        {record.fssaiCompliance || 'Compliant'}
                      </Text>
                    </View>
                  </View>

                  <View style={s.guidelinesRow}>
                    <Text style={s.guidelinesText}>
                      💡 <Text style={{ fontWeight: '800' }}>Reason & Guidelines: </Text>
                      {record.reason || record.fssaiRule || 'Veterinary prescription evaluated according to recommended dosage guidelines.'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* FOOTER */}
              <View style={s.cardFooter}>
                <Text style={{ fontSize: 11, color: '#64748B' }}>
                  Prescription ID: <Text style={{ fontWeight: '800' }}>{record.prescriptionId || record.id}</Text>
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
    backgroundColor: '#064E3B',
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
  amuCard: {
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
  },
  cardMetaTop: {
    fontSize: 10,
    fontWeight: '900',
    color: '#475569',
    letterSpacing: 0.5,
  },
  cardDrugTitle: {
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
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
  },
  statusPillText: {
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
  riskScoreVal: {
    fontSize: 15,
    fontWeight: '900',
    color: '#7C3AED',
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
